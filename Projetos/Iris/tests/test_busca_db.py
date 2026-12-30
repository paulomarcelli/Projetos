"""Busca da base única com PostgreSQL + pgvector: PDF e notícias juntos, pt/en/es, filtros,
recuperação adaptativa, índice BM25 atualizado e a rota GET /search."""

from __future__ import annotations

import os
import uuid
from datetime import UTC, datetime

import pytest
from alembic import command
from fastapi.testclient import TestClient
from pdfs import gerar_pdf
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from test_base_db import cfg_alembic
from test_news_db import EmbeddingsFalsos

import rag.base as base
from backend.main import create_app
from database.models import NewsArticle, Source
from rag import busca
from rag.busca import Filtros

URL = os.environ.get("IRIS_TEST_DATABASE_URL")

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not URL, reason="defina IRIS_TEST_DATABASE_URL para rodar os testes com banco"
    ),
]

NOTICIAS = [
    # (veículo, idioma, data, título, trecho)
    (
        "a.example",
        "pt",
        datetime(2026, 11, 2, tzinfo=UTC),
        "Mercosul e União Europeia retomam negociações",
        "O Brasil e a Argentina pediram mudanças nas cláusulas ambientais do acordo comercial.",
    ),
    (
        "b.example",
        "en",
        datetime(2026, 10, 5, tzinfo=UTC),
        "Argentina and Chile sign lithium agreement",
        "The two governments agreed on joint exploration of lithium in the Andes.",
    ),
    (
        "c.example",
        "es",
        datetime(2025, 5, 20, tzinfo=UTC),
        "México y Estados Unidos discuten aranceles al acero",
        "Washington amenazó con nuevos aranceles; Ciudad de México prepara una respuesta.",
    ),
]
PDF = [
    ["Relatório sobre o conflito no Sudão.", "A guerra civil provocou deslocamento em massa."],
    ["O Conselho de Segurança da ONU discutiu um cessar-fogo no Sudão."],
]


@pytest.fixture
def banco():
    command.upgrade(cfg_alembic(), "head")
    eng = create_engine(URL)
    limpar = "DELETE FROM documents; TRUNCATE news_articles, sources, optimizer_cache CASCADE"
    with eng.begin() as conn:
        conn.execute(text(limpar))
    yield eng
    with eng.begin() as conn:
        conn.execute(text(limpar))
    eng.dispose()


@pytest.fixture
def fabrica(banco):
    return sessionmaker(bind=banco, expire_on_commit=False)


@pytest.fixture
def corpus(fabrica, make_settings, tmp_path):
    """3 notícias (pt, en, es) e 1 PDF de 2 páginas, indexados com embeddings falsos."""
    emb = EmbeddingsFalsos()
    ids: dict[str, uuid.UUID] = {}
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs"))
    with TestClient(app) as c:
        r = c.post(
            "/documents/upload",
            files={"file": ("sudao.pdf", gerar_pdf(PDF), "application/pdf")},
            data={
                "origin": "https://exemplo.org/teste",
                "license": "dominio_publico",
                "title": "Relatório Sudão",
                "publication_year": "2024",
                "language": "pt",
            },
        )
    ids["pdf"] = uuid.UUID(r.json()["id"])
    with fabrica() as s:
        for veiculo, idioma, data, titulo, trecho in NOTICIAS:
            artigo = NewsArticle(
                url=f"https://{veiculo}/1",
                canonical_url=f"https://{veiculo}/1",
                title=titulo,
                outlet=veiculo,
                origin="rss",
                excerpt=trecho,
                language=idioma,
                published_at=data,
            )
            s.add(artigo)
            s.flush()
            ids[idioma] = artigo.id
            fonte = base.registrar_noticia(s, artigo)
            base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        base.indexar_fonte(s, s.get(Source, ids["pdf"]), emb, modelo=emb.nome, dimensao=768)
        s.commit()
    return ids, emb


def fontes(resultados) -> list[uuid.UUID]:
    return list(dict.fromkeys(r.fonte_id for r in resultados))


@pytest.mark.parametrize(
    ("pergunta", "esperada"),
    [
        ("negociações do acordo Mercosul", "pt"),
        ("lithium agreement Chile", "en"),
        ("aranceles al acero", "es"),
        ("cessar-fogo no Sudão", "pdf"),
    ],
)
@pytest.mark.parametrize("com_vetores", [False, True])
def test_acha_em_pt_en_es_e_no_pdf(corpus, fabrica, pergunta, esperada, com_vetores):
    ids, emb = corpus
    with fabrica() as s:
        r = busca.buscar(s, pergunta, embeddings=emb if com_vetores else None, k=3)
        assert fontes(r)[0] == ids[esperada]


def test_resultado_do_pdf_traz_pagina_e_posicao(corpus, fabrica):
    ids, emb = corpus
    with fabrica() as s:
        r = busca.buscar(s, "cessar-fogo Conselho de Segurança", embeddings=emb, k=1)[0]
        # sem source_url, o link da origem informada no envio vira o link do resultado
        assert r.tipo == "pdf" and r.pagina == 2 and r.url == "https://exemplo.org/teste"
        assert r.publicada_em.year == 2024 and "SDN" in r.paises
        assert set(r.origens) == {"lexical", "vetorial"}


@pytest.mark.parametrize(
    ("filtros", "esperadas"),
    [
        ({"paises": ["CHL"]}, {"en"}),
        ({"paises": ["Argentina"]}, {"pt", "en"}),
        ({"regioes": ["america-norte"]}, {"es"}),
        ({"regioes": ["mena"]}, {"pdf"}),  # Sudão fica em "mena" no mapa da interface
        ({"tipos": ["pdf"]}, {"pdf"}),
        ({"tipos": ["noticia"], "idiomas": ["pt"]}, {"pt"}),
        ({"idiomas": ["es"]}, {"es"}),
        ({"desde": datetime(2026, 1, 1, tzinfo=UTC)}, {"pt", "en"}),
        ({"ate": datetime(2025, 12, 31, tzinfo=UTC)}, {"es", "pdf"}),
        ({"temas": ["seguranca"]}, {"pdf"}),
        ({"credibilidade_minima": "baixa"}, set()),  # nada avaliado ainda
    ],
)
def test_filtros(corpus, fabrica, filtros, esperadas):
    """Pergunta genérica que casa com tudo; só os filtros decidem o que volta."""
    ids, emb = corpus
    pergunta = "acordo aranceles lithium Sudão Mercosul guerra"
    with fabrica() as s:
        for e in (None, emb):
            r = busca.buscar(s, pergunta, embeddings=e, k=10, filtros=Filtros(**filtros))
            assert set(fontes(r)) == {ids[x] for x in esperadas}


def test_credibilidade_minima(corpus, fabrica):
    ids, emb = corpus
    with fabrica() as s:
        s.get(Source, ids["en"]).credibility = "alta"
        s.get(Source, ids["es"]).credibility = "media"
        s.commit()
        r = busca.buscar(
            s,
            "acordo aranceles lithium",
            embeddings=emb,
            k=10,
            filtros=Filtros(credibilidade_minima="media"),
        )
        assert set(fontes(r)) == {ids["en"], ids["es"]}
        r = busca.buscar(
            s,
            "acordo aranceles lithium",
            embeddings=emb,
            k=10,
            filtros=Filtros(credibilidade_minima="alta"),
        )
        assert set(fontes(r)) == {ids["en"]}


def test_diversidade_e_adaptativa_no_banco(corpus, fabrica):
    ids, emb = corpus
    with fabrica() as s:
        rec = busca.recuperar(
            s, "Sudão guerra cessar-fogo", embeddings=emb, k_inicial=2, k_maximo=4, max_por_fonte=1
        )
        # o PDF tem 2 trechos relevantes, mas uma fonte só não basta: expande e diversifica
        assert rec.resultados[0].fonte_id == ids["pdf"]
        assert len({r.fonte_id for r in rec.resultados[:2]}) == 2
        assert rec.modo == "hibrida"


def _noticia(s, n: int, idioma: str, titulo: str, trecho: str) -> uuid.UUID:
    a = NewsArticle(
        url=f"https://{idioma}.example/{n}",
        canonical_url=f"https://{idioma}.example/{n}",
        title=titulo,
        outlet=f"{idioma}.example",
        origin="rss",
        excerpt=trecho,
        language=idioma,
    )
    s.add(a)
    s.flush()
    emb = EmbeddingsFalsos()
    base.indexar_fonte(s, base.registrar_noticia(s, a), emb, modelo=emb.nome, dimensao=768)
    return a.id


def test_outro_idioma_tem_vaga_entre_os_candidatos(fabrica):
    """Pergunta em português: os textos em português tomavam todas as vagas da busca por significado
    e o documento em inglês que respondia nem chegava ao reranqueador."""
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        for n in range(45):
            _noticia(s, n, "pt", f"Acordo de pesca {n}", "Acordo de pesca na costa, dizem todos.")
        ingles = _noticia(s, 99, "en", "Norway fishing deal", "The pesca agreement was renewed.")
        itens = busca._fundidos(
            s, "acordo de pesca", embeddings=emb, filtros=Filtros(), candidatos=40
        )
        assert ingles in [r.fonte_id for r in itens[: busca.JANELA_RERANK]]
        assert len({r.chunk_id for r in itens}) == len(itens) <= 80
        assert {o for r in itens for o in r.origens} <= {"lexical", "vetorial"}


def test_base_de_um_idioma_so_nao_conta_a_mesma_lista_duas_vezes(fabrica, monkeypatch):
    vistas = []
    original = busca.fundir_rrf
    monkeypatch.setattr(
        busca, "fundir_rrf", lambda listas: vistas.append(list(listas)) or original(listas)
    )
    with fabrica() as s:
        for n in range(3):
            _noticia(s, n, "pt", f"Acordo de pesca {n}", "Acordo de pesca na costa.")
        busca.buscar(s, "acordo de pesca", embeddings=EmbeddingsFalsos())
    assert vistas == [["lexical", "vetorial"]]


def test_indice_bm25_acompanha_a_base(corpus, fabrica):
    ids, emb = corpus
    with fabrica() as s:
        assert busca.buscar(s, "Groenlândia", embeddings=None) == []
        artigo = NewsArticle(
            url="https://d.example/1",
            canonical_url="https://d.example/1",
            title="Dinamarca e Groenlândia",
            outlet="d.example",
            origin="rss",
            language="pt",
        )
        s.add(artigo)
        s.flush()
        base.indexar_fonte(s, base.registrar_noticia(s, artigo), None, modelo="x", dimensao=768)
        s.commit()
        assert fontes(busca.buscar(s, "Groenlândia", embeddings=None)) == [artigo.id]


def test_rota_search(corpus, make_settings, tmp_path):
    ids, _ = corpus
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "x"))
    with TestClient(app) as c:
        r = c.get("/search", params={"q": "lithium agreement", "pais": ["CHL"]})
        assert r.status_code == 200
        corpo = r.json()
        assert corpo["modo"] == "lexical"  # embeddings e rerank desligados nos testes
        assert corpo["itens"][0]["fonte_id"] == str(ids["en"])
        assert corpo["itens"][0]["tipo"] == "noticia" and corpo["itens"][0]["idioma"] == "en"
        assert {"k_usado", "expansoes", "evidencia_suficiente", "fontes_distintas"} <= set(corpo)

        r = c.get("/search", params={"q": "lithium", "pais": ["XYZ"]})
        assert r.status_code == 422 and r.json()["code"] == "invalid_filter"
        assert "ISO alfa-3" in r.json()["detail"]
        r = c.get("/search", params={"q": "lithium", "tipo": ["video"]})
        assert r.status_code == 422 and "noticia" in r.json()["detail"]


def test_news_search_so_traz_noticias(corpus, make_settings, tmp_path):
    ids, _ = corpus
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "x"))
    with TestClient(app) as c:
        r = c.get("/news/search", params={"q": "Sudão cessar-fogo acordo"})
        assert r.status_code == 200
        assert str(ids["pdf"]) not in {i["article_id"] for i in r.json()["itens"]}


def test_cli_indexar(fabrica, monkeypatch, capsys):
    from rag import indexar

    artigo_id = uuid.uuid4()
    with fabrica() as s:
        s.add(
            NewsArticle(
                id=artigo_id,
                url="https://e.example/1",
                canonical_url="https://e.example/1",
                title="Notícia ainda não indexada sobre o Peru",
                outlet="e.example",
                origin="rss",
            )
        )
        s.flush()
        base.registrar_noticia(s, s.get(NewsArticle, artigo_id))
        s.commit()
    monkeypatch.setenv("DATABASE_URL", URL)
    monkeypatch.setenv("EMBEDDINGS_BACKEND", "desligado")
    with pytest.raises(SystemExit):
        indexar.main(["--limite", "0"])
    assert indexar.main([]) == 0
    assert "indexadas=1" in capsys.readouterr().out
    with fabrica() as s:
        assert s.get(Source, artigo_id).index_status == "skipped"
