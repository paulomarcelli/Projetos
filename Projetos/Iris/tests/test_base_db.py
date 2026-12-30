"""Base documental única com PostgreSQL + pgvector de verdade: PDF e notícia como fontes,
incremental, cache de vetores, nível original imutável e migração 0004 com dados."""

from __future__ import annotations

import hashlib
import os
import uuid
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from pdfs import gerar_pdf
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import sessionmaker
from test_news_db import EmbeddingsFalsos

import rag.base as base
from backend.main import create_app
from database.models import ChunkEmbedding, Document, Source, SourceChunk
from optimizer.cache import CacheNoBanco, ChaveDeCache, hash_do_conteudo

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
RAIZ = Path(__file__).resolve().parents[1]
TEXTO = "Brasil e China\n\nAcordo."  # texto_da_materia(título, trecho), um trecho só

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not URL, reason="defina IRIS_TEST_DATABASE_URL para rodar os testes com banco"
    ),
]

PAGINAS = [
    ["Relatório sobre o Mercosul e a União Europeia.", "O Brasil e a Argentina negociam tarifas."],
    None,  # página escaneada, sem texto
    ["La Argentina y Chile firmaron un acuerdo sobre el litio.", "Las sanciones no cambiaron."],
]


def cfg_alembic() -> Config:
    cfg = Config(str(RAIZ / "alembic.ini"))
    cfg.set_main_option("script_location", str(RAIZ / "database" / "migrations"))
    cfg.attributes["database_url"] = URL
    return cfg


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
def documento_id(make_settings, banco, tmp_path):
    """Envia um PDF pela API. A tarefa em segundo plano registra a fonte (embeddings desligados
    nos testes: entra só no BM25)."""
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs"))
    with TestClient(app) as c:
        r = c.post(
            "/documents/upload",
            files={"file": ("relatorio.pdf", gerar_pdf(PAGINAS), "application/pdf")},
            data={
                "origin": "https://exemplo.org/teste",
                "license": "dominio_publico",
                "title": "Relatório Mercosul",
                "publication_year": "2024",
                "language": "pt",
            },
        )
    assert r.status_code == 201
    return uuid.UUID(r.json()["id"])


def test_upload_de_pdf_vira_fonte_com_trechos_por_pagina(documento_id, fabrica):
    with fabrica() as s:
        fonte = s.get(Source, documento_id)
        assert fonte.kind == "pdf" and fonte.document_id == documento_id
        assert fonte.date_precision == "ano" and fonte.published_at.year == 2024
        assert fonte.index_status == "skipped"  # sem embeddings: só BM25
        assert {"BRA", "ARG", "CHL"} <= set(fonte.countries)
        assert "america-sul" in fonte.regions and "diplomacia" in fonte.themes
        trechos = s.scalars(select(SourceChunk).where(SourceChunk.source_id == documento_id)).all()
        assert [t.page_number for t in trechos] == [1, 3]
        paginas = {p.page_number: p.text for p in s.get(Document, documento_id).pages}
        for t in trechos:
            assert paginas[t.page_number][t.start_char : t.end_char] == t.text
            assert t.bm25_tokens and t.tokenizer_version
        assert "litio" in trechos[1].bm25_tokens


def test_incremental_nao_refaz_trechos_nem_vetores(documento_id, fabrica):
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        fonte = s.get(Source, documento_id)
        primeira = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        ids = [t.id for t in primeira.trechos]
        assert primeira.vetores_calculados == 2 and emb.textos_vetorizados == 2

        segunda = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        assert not segunda.trechos_recriados and segunda.vetores_existentes == 2
        assert emb.textos_vetorizados == 2 and [t.id for t in segunda.trechos] == ids
        assert s.get(Source, documento_id).index_status == "done"


def test_pipeline_novo_mantem_ids_e_vetores(documento_id, fabrica, monkeypatch):
    """Versão nova do pipeline com o mesmo texto: trechos conciliados, ids e vetores mantidos (o
    grafo aponta para esses ids)."""
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        fonte = s.get(Source, documento_id)
        ids = [
            t.id for t in base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768).trechos
        ]
        s.commit()
        monkeypatch.setattr(base, "VERSAO_DO_PIPELINE", "base-teste")
        r = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        assert r.trechos_recriados and [t.id for t in r.trechos] == ids
        assert r.vetores_existentes == 2 and emb.textos_vetorizados == 2
        assert s.get(Source, documento_id).pipeline_version == "base-teste"


def test_titulo_entra_na_busca_e_nao_no_texto_do_trecho(documento_id, fabrica):
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        fonte = s.get(Source, documento_id)
        fonte.title = "Tratado de Assunção"
        r = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        assert all("Assunção" not in t.text for t in r.trechos)
        assert all({"tratado", "assuncao"} <= set(t.bm25_tokens) for t in r.trechos)
        assert r.trechos[0].bm25_tokens != r.trechos[1].bm25_tokens
        vetores = s.scalars(select(ChunkEmbedding)).all()
        for t in r.trechos:
            v = next(v for v in vetores if v.chunk_id == t.id)
            assert list(v.embedding) == pytest.approx(
                emb.embed_query(f"Tratado de Assunção\n\n{t.text}"), abs=1e-6
            )


def test_titulo_novo_refaz_os_vetores_sem_trocar_os_ids(documento_id, fabrica):
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        fonte = s.get(Source, documento_id)
        antes = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        ids = [t.id for t in antes.trechos]
        s.commit()
        fonte.title = "Outro título"
        depois = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        assert [t.id for t in depois.trechos] == ids and depois.vetores_calculados == 2
        assert s.scalar(select(func.count()).select_from(ChunkEmbedding)) == 2


def test_vetor_de_versao_antiga_e_refeito(documento_id, fabrica, monkeypatch):
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        fonte = s.get(Source, documento_id)
        monkeypatch.setattr(base, "VERSAO_DOS_VETORES", "vetores-antigos")
        base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        monkeypatch.setattr(base, "VERSAO_DOS_VETORES", "vetores-novos")
        r = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        assert r.vetores_calculados == 2
        assert set(s.scalars(select(ChunkEmbedding.pipeline_version))) == {"vetores-novos"}


def test_lista_de_referencias_fica_guardada_mas_fora_da_busca(fabrica, make_settings, tmp_path):
    referencias = (
        "SILVA, A. Lítio. Disponível em: x.example/1. Acesso em: 3 mar. 2024. "
        "SOUZA, B. Andes. Disponível em: x.example/2. Acesso em: 4 mar. 2024."
    )
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs3"))
    with TestClient(app) as c:
        r = c.post(
            "/documents/upload",
            files={
                "file": (
                    "r.pdf",
                    gerar_pdf([["O Chile negocia um acordo de lítio."], [referencias]]),
                    "application/pdf",
                )
            },
            data={
                "origin": "https://exemplo.org/teste",
                "license": "dominio_publico",
                "title": "Relatório",
            },
        )
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        fonte = s.get(Source, uuid.UUID(r.json()["id"]))
        res = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        texto, lista = res.trechos
        assert texto.bm25_tokens and lista.bm25_tokens == [] and "SOUZA" in lista.text
        assert list(s.scalars(select(ChunkEmbedding.chunk_id))) == [texto.id]


def test_trecho_apagado_na_reindexacao_volta_o_grafo_para_pendente(fabrica, monkeypatch):
    """Revisão da Sabrina (I-2): reindexar com segmentador novo apaga trechos (e, em cascata, as
    menções do grafo); a notícia não pode continuar com o grafo `done`."""
    from database.models import NewsArticle

    emb = EmbeddingsFalsos()
    with fabrica() as s:
        a = NewsArticle(
            url="https://n.example/r",
            canonical_url="https://n.example/r",
            title="Brasil e China",
            outlet="n.example",
            origin="rss",
            excerpt="Brasil e China assinaram acordo.",
            graph_status="done",
        )
        s.add(a)
        s.flush()
        fonte = base.registrar_noticia(s, a)
        r = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        assert not r.trechos_apagados and s.get(NewsArticle, a.id).graph_status == "done"

        # mesmo texto, pipeline novo: nada apagado, o grafo continua valendo
        monkeypatch.setattr(base, "VERSAO_DO_PIPELINE", "base-teste")
        r = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768, forcar=True)
        s.commit()
        assert not r.trechos_apagados and s.get(NewsArticle, a.id).graph_status == "done"

        # segmentador novo que corta diferente (trechos de 20 caracteres): apaga, grafo pendente
        from rag.segmentacao import segmentar as original

        monkeypatch.setattr(
            base, "segmentar", lambda texto: original(texto, tamanho=20, sobreposicao=0)
        )
        r = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768, forcar=True)
        s.commit()
        assert r.trechos_apagados >= 1
        assert s.get(NewsArticle, a.id).graph_status == "pending"


def test_mesmo_texto_em_outra_fonte_usa_o_vetor_do_cache(
    documento_id, fabrica, make_settings, tmp_path
):
    emb = EmbeddingsFalsos()
    with fabrica() as s:
        base.indexar_fonte(s, s.get(Source, documento_id), emb, modelo=emb.nome, dimensao=768)
        s.commit()
    with fabrica() as s:
        titulo = s.get(Source, documento_id).title  # o vetor é do título com o trecho
    outro = [PAGINAS[0], ["Uma página que só este relatório tem, sobre o Paraguai."]]
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs2"))
    with TestClient(app) as c:
        r = c.post(
            "/documents/upload",
            files={"file": ("outro.pdf", gerar_pdf(outro), "application/pdf")},
            data={
                "origin": "https://exemplo.org/teste",
                "license": "dominio_publico",
                "title": titulo,
            },
        )
    with fabrica() as s:
        fonte = s.get(Source, uuid.UUID(r.json()["id"]))
        res = base.indexar_fonte(s, fonte, emb, modelo=emb.nome, dimensao=768)
        s.commit()
        assert res.vetores_do_cache == 1 and res.vetores_calculados == 1
        assert emb.textos_vetorizados == 3


def test_trecho_original_e_imutavel(documento_id, banco):
    with banco.connect() as conn, pytest.raises(DBAPIError, match="imutável"):
        conn.execute(
            text("UPDATE source_chunks SET text = 'outro' WHERE source_id = :f"),
            {"f": documento_id},
        )
    with banco.begin() as conn:  # apagar pode (reprocessamento, retenção)
        conn.execute(text("DELETE FROM source_chunks WHERE source_id = :f"), {"f": documento_id})


def test_nivel_do_trecho_nao_muda_nos_dois_sentidos(documento_id, banco):
    """Revisão da Sabrina (I-5): um sintético não pode virar original (texto inventado com selo de
    original), nem um original virar sintético para escapar da imutabilidade."""
    t = "Resumo gerado"
    with banco.begin() as conn:
        original = conn.execute(
            text("SELECT id FROM source_chunks WHERE source_id = :f LIMIT 1"), {"f": documento_id}
        ).scalar_one()
        sintetico = conn.execute(
            text(
                "INSERT INTO source_chunks (source_id, level, ordinal, text, start_char, end_char, "
                "text_sha256, splitter_version, countries, derived_from, generator) VALUES "
                "(:s, 'sintetico', 0, :t, 0, 13, :h, 'x', '{}', :d, 'teste') RETURNING id"
            ),
            {
                "s": documento_id,
                "t": t,
                "h": hashlib.sha256(t.encode()).hexdigest(),
                "d": f"[{original}]",
            },
        ).scalar_one()
    for ident, nivel in ((sintetico, "original"), (original, "sintetico")):
        with banco.connect() as conn, pytest.raises(DBAPIError, match="nível"):
            conn.execute(
                text(
                    "UPDATE source_chunks SET level = :n, ordinal = 99, derived_from = '[1]', "
                    "generator = 'x' WHERE id = :i"
                ),
                {"n": nivel, "i": ident},
            )
    with banco.begin() as conn:  # o sintético pode ser corrigido sem trocar de nível
        conn.execute(
            text("UPDATE source_chunks SET text = 'Resumo revisto' WHERE id = :i"), {"i": sintetico}
        )


def test_sintetico_exige_rastreio_e_fonte_exige_origem_coerente(documento_id, banco):
    with banco.connect() as conn, pytest.raises(IntegrityError):
        conn.execute(
            text(
                "INSERT INTO source_chunks (source_id, level, ordinal, text, start_char, end_char, "
                "text_sha256, splitter_version, countries) "
                "VALUES (:f, 'sintetico', 0, 'resumo', 0, 6, 'h', 'v', '{}')"
            ),
            {"f": documento_id},
        )
    with banco.connect() as conn, pytest.raises(IntegrityError):
        conn.execute(
            text(
                "INSERT INTO sources (id, kind, document_id, title, authors, countries, regions, "
                "themes, credibility, index_status) VALUES (:i, 'noticia', :d, 't', '[]', '{}', "
                "'{}', '{}', 'nao_avaliada', 'pending')"
            ),
            {"i": uuid.uuid4(), "d": documento_id},
        )


def test_remover_o_documento_remove_a_fonte(documento_id, make_settings, fabrica, tmp_path):
    with fabrica() as s:
        s.execute(text("DELETE FROM documents WHERE id = :i"), {"i": documento_id})
        s.commit()
        assert s.get(Source, documento_id) is None


def test_indexar_pendentes_refaz_o_que_e_de_outra_versao_do_pipeline(
    documento_id, fabrica, monkeypatch
):
    """Países, idioma e temas são calculados na indexação: quando a versão muda, o comando refaz as
    fontes prontas (uma vez), sem calcular de novo os vetores."""
    emb = EmbeddingsFalsos()
    opcoes = {"modelo": emb.nome, "dimensao": 768}
    base.indexar_pendentes(fabrica, emb, **opcoes)
    assert base.indexar_pendentes(fabrica, emb, **opcoes)["indexadas"] == 0
    monkeypatch.setattr(base, "VERSAO_DO_PIPELINE", "base-teste")
    r = base.indexar_pendentes(fabrica, emb, **opcoes)
    assert (r["indexadas"], r["vetores"]) == (1, 0)
    assert base.indexar_pendentes(fabrica, emb, **opcoes)["indexadas"] == 0


def test_indexar_pendentes_registra_e_isola_falhas(documento_id, fabrica):
    with fabrica() as s:
        s.execute(text("DELETE FROM sources"))
        s.commit()

    class Quebrado(EmbeddingsFalsos):
        def embed_documents(self, textos):
            raise RuntimeError("modelo fora do ar")

    r = base.indexar_pendentes(fabrica, Quebrado(), modelo="falso-768", dimensao=768)
    assert r["registradas"] == 1 and r["falhas"] == 1
    with fabrica() as s:
        fonte = s.get(Source, documento_id)
        assert fonte.index_status == "failed" and fonte.index_error == "RuntimeError"
    r = base.indexar_pendentes(fabrica, EmbeddingsFalsos(), modelo="falso-768", dimensao=768)
    assert r["indexadas"] == 1 and r["vetores"] == 2


def test_cache_do_optimizer_no_banco(fabrica):
    cache = CacheNoBanco(fabrica)
    chave = ChaveDeCache("extracao", "deepseek-flash", "grafo-1", hash_do_conteudo("x"))
    assert cache.obter(chave) is None
    cache.guardar(chave, {"texto": "ok"})
    cache.guardar(chave, {"texto": "outro"})  # a primeira versão fica
    assert cache.obter(chave) == {"texto": "ok"}
    outra = ChaveDeCache("extracao", "deepseek-flash", "grafo-2", hash_do_conteudo("x"))
    assert cache.obter(outra) is None


def test_migracao_0004_preserva_noticias_e_volta(banco):
    """Notícia, trecho, vetor antigo e relação do grafo gravados no esquema 0003 sobrevivem à ida
    e à volta, com os mesmos ids."""
    cfg = cfg_alembic()
    command.downgrade(cfg, "0003")
    try:
        artigo = uuid.uuid4()
        with banco.begin() as conn:
            conn.execute(
                text(
                    "INSERT INTO news_articles (id, url, canonical_url, title, outlet, origin, "
                    "excerpt, index_status, graph_status) VALUES (:i, 'https://x.example/a', "
                    "'https://x.example/a', 'Brasil e China', 'x.example', 'rss', 'Acordo.', "
                    "'done', 'done')"
                ),
                {"i": artigo},
            )
            chunk = conn.execute(
                text(
                    "INSERT INTO news_chunks (article_id, ordinal, text, start_char, end_char, "
                    "text_sha256, splitter_version, embedding, embedding_model, embedding_dim) "
                    "VALUES (:i, 0, :t, 0, :f, :h, 'rcts-1', :v, 'antigo', 512) RETURNING id"
                ),
                {
                    "i": artigo,
                    "t": TEXTO,
                    "f": len(TEXTO),
                    "h": hashlib.sha256(TEXTO.encode()).hexdigest(),
                    "v": "[" + ",".join(["0.1"] * 512) + "]",
                },
            ).scalar_one()
            for nome in ("Brasil", "China"):
                conn.execute(
                    text(
                        "INSERT INTO graph_entities (name, normalized_name, kind, aliases, "
                        "mention_count) VALUES (:n, lower(:n), 'pais', '[]', 1)"
                    ),
                    {"n": nome},
                )
            conn.execute(
                text(
                    "INSERT INTO graph_relations (source_id, target_id, kind, evidence, chunk_id, "
                    "article_id, extractor) SELECT a.id, b.id, 'coopera', 'Brasil e China', "
                    ":c, :i, 'x' FROM graph_entities a, graph_entities b WHERE a.name='Brasil' AND "
                    "b.name='China'"
                ),
                {"c": chunk, "i": artigo},
            )

        command.upgrade(cfg, "0004")
        with banco.connect() as conn:
            fonte = conn.execute(
                text("SELECT kind, news_article_id, title FROM sources WHERE id = :i"),
                {"i": artigo},
            ).one()
            assert tuple(fonte) == ("noticia", artigo, "Brasil e China")
            linha = conn.execute(
                text(
                    "SELECT source_id, level, legacy_embedding_model FROM source_chunks "
                    "WHERE id = :c"
                ),
                {"c": chunk},
            ).one()
            assert tuple(linha) == (artigo, "original", "antigo")
            assert (
                conn.execute(
                    text("SELECT count(*) FROM graph_relations WHERE chunk_id = :c"), {"c": chunk}
                ).scalar_one()
                == 1
            )

        # A primeira indexação da notícia migrada concilia o trecho: mesmo id, grafo intacto.
        # (o ORM acompanha o esquema mais novo: sobe até o fim antes de usá-lo)
        command.upgrade(cfg, "head")
        emb = EmbeddingsFalsos()
        with sessionmaker(bind=banco)() as s:
            r = base.indexar_fonte(s, s.get(Source, artigo), emb, modelo=emb.nome, dimensao=768)
            s.commit()
            assert [t.id for t in r.trechos] == [chunk] and r.trechos[0].bm25_tokens
        with banco.connect() as conn:
            assert conn.execute(text("SELECT count(*) FROM graph_relations")).scalar_one() == 1

        command.downgrade(cfg, "0003")
        with banco.connect() as conn:
            volta = conn.execute(
                text("SELECT article_id, embedding_model, embedding IS NOT NULL FROM news_chunks"),
            ).one()
            assert tuple(volta) == (artigo, "antigo", True)
            assert conn.execute(text("SELECT count(*) FROM graph_relations")).scalar_one() == 1
    finally:
        command.upgrade(cfg, "head")
        with banco.begin() as conn:
            conn.execute(text("TRUNCATE graph_entities CASCADE"))
