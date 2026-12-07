"""Notícias, RAG e GraphRAG com PostgreSQL + pgvector de verdade (fontes, embeddings e LLM falsos).

    IRIS_TEST_DATABASE_URL=postgresql+psycopg://USUARIO:SENHA@localhost:5432/iris_test \\
        uv run pytest -m integration
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import re
from pathlib import Path

import httpx
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from langchain_core.embeddings import Embeddings
from langchain_core.language_models.fake_chat_models import FakeListChatModel
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

from backend.api import routes_news
from backend.main import create_app
from daily_intelligence.pipeline import Coletor
from database.models import (
    ChunkEmbedding,
    GraphCommunity,
    GraphEntity,
    GraphRelation,
    NewsArticle,
    Source,
    SourceChunk,
)
from graphrag import comunidades, consulta
from graphrag.extracao_temporal import interpretar
from rag import busca

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
RAIZ = Path(__file__).resolve().parents[1]
FIX = Path(__file__).parent / "fixtures"

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not URL, reason="defina IRIS_TEST_DATABASE_URL para rodar os testes com banco"
    ),
]

TABELAS = (
    "graph_communities, graph_relations, graph_mentions, graph_entities, chunk_embeddings, "
    "source_chunks, sources, news_articles, optimizer_cache"
)
DIM = 768


class EmbeddingsFalsos(Embeddings):
    """Saco de palavras com hash em 768 dimensões, normalizado: textos com palavras em comum
    ficam próximos no cosseno. Determinístico e sem rede. Conta quantos textos vetorizou."""

    nome = "falso-768"

    def __init__(self):
        self.textos_vetorizados = 0

    def _vetor(self, texto: str) -> list[float]:
        v = [0.0] * DIM
        for palavra in re.findall(r"\w+", texto.casefold()):
            v[int(hashlib.md5(palavra.encode()).hexdigest(), 16) % DIM] += 1.0
        norma = math.sqrt(sum(x * x for x in v)) or 1.0
        return [x / norma for x in v]

    def embed_documents(self, textos):
        self.textos_vetorizados += len(textos)
        return [self._vetor(t) for t in textos]

    def embed_query(self, texto):
        return self._vetor(texto)


class ExtratorFalso:
    """Faz o papel do modelo no extrator temporal: acha países/organizações conhecidos no trecho,
    responde em JSON e passa pelo validador de verdade (graphrag/extracao_temporal.interpretar)."""

    nome = "falso/grafo-temporal-1"
    modelo = "falso"

    def extrair(self, *, titulo, trecho, data_do_documento, precisao_da_data=None):
        conhecidas = {
            "Brasil": "pais",
            "União Europeia": "organizacao",
            "Mercosul": "organizacao",
            "ONU": "organizacao",
            "Sudão": "pais",
        }
        entidades = [{"nome": n, "tipo": t} for n, t in conhecidas.items() if n in trecho]
        nomes = {e["nome"] for e in entidades}

        def rel(o, d, predicado, evidencia):
            return {
                "origem": o,
                "destino": d,
                "predicado": predicado,
                "assercao": "fato",
                "vigencia": "em_vigor",
                "intensidade": "moderada",
                "confianca": "moderada",
                "evidencia": evidencia,
            }

        relacoes = []
        if {"Brasil", "União Europeia"} <= nomes:
            relacoes.append(
                rel(
                    "Brasil",
                    "União Europeia",
                    "negocia_com",
                    "Brasil e União Europeia retomam negociações do acordo",
                )
            )
            relacoes.append(rel("Brasil", "União Europeia", "ataca", "frase que não está no texto"))
        if {"União Europeia", "Mercosul"} <= nomes:
            relacoes.append(
                rel("União Europeia", "Mercosul", "negocia_com", "acordo com o Mercosul")
            )
        if {"Brasil", "Mercosul"} <= nomes:  # predicado fora da lista fechada: descartado
            relacoes.append(rel("Brasil", "Mercosul", "membro_de", "acordo com o Mercosul"))
        return interpretar(json.dumps({"entidades": entidades, "relacoes": relacoes}), trecho)


GDELT = {
    "articles": [
        {
            "url": "https://reuters.example/brasil-ue?utm_source=gdelt",
            "title": "Brasil e União Europeia retomam negociações do acordo com o Mercosul",
            "seendate": "20261204T101500Z",
            "domain": "reuters.example",
            "language": "Portuguese",
            "sourcecountry": "Brazil",
        },
        {  # republicação quase igual em outro veículo: duplicata de texto
            "url": "https://outro.example/mundo/brasil-ue",
            "title": "Brasil e União Europeia retomam negociações do acordo com o Mercosul hoje",
            "seendate": "20261204T102000Z",
            "domain": "outro.example",
            "language": "Portuguese",
        },
    ]
}


def transporte(pedidos: list[str]):
    materia = (FIX / "materia.html").read_text()
    feed = (FIX / "feed.xml").read_bytes()

    def responder(pedido: httpx.Request) -> httpx.Response:
        url = str(pedido.url)
        pedidos.append(url)
        if url.startswith("https://gdelt.example"):
            return httpx.Response(200, json=GDELT)
        if url.startswith("https://feed.example"):
            return httpx.Response(
                200, content=feed, headers={"content-type": "application/rss+xml"}
            )
        if url.startswith("https://quebrado.example"):
            return httpx.Response(500)
        if url.startswith("https://reuters.example"):
            return httpx.Response(200, text=materia, headers={"content-type": "text/html"})
        return httpx.Response(404)

    return httpx.MockTransport(responder)


@pytest.fixture
def banco():
    cfg = Config(str(RAIZ / "alembic.ini"))
    cfg.set_main_option("script_location", str(RAIZ / "database" / "migrations"))
    cfg.attributes["database_url"] = URL
    command.upgrade(cfg, "head")
    eng = create_engine(URL)
    with eng.begin() as conn:
        conn.execute(text(f"TRUNCATE {TABELAS} RESTART IDENTITY CASCADE"))
    yield eng
    with eng.begin() as conn:
        conn.execute(text(f"TRUNCATE {TABELAS} RESTART IDENTITY CASCADE"))
    eng.dispose()


@pytest.fixture
def settings(make_settings):
    return make_settings(
        database_url=URL,
        embedding_model=EmbeddingsFalsos.nome,
        gdelt_base_url="https://gdelt.example/doc",
        rss_feeds=["https://feed.example/rss", "https://quebrado.example/rss"],
        # o padrão é não baixar a matéria (revisão jurídica, M1); aqui o caminho é testado
        news_fetch_article_text=True,
    )


@pytest.fixture
def fabrica(banco):
    return sessionmaker(bind=banco, expire_on_commit=False)


@pytest.fixture
def coleta(settings, fabrica):
    pedidos: list[str] = []
    coletor = Coletor(
        settings,
        fabrica,
        embeddings=EmbeddingsFalsos(),
        extrator=ExtratorFalso(),
        http=httpx.Client(transport=transporte(pedidos)),
    )
    return coletor, coletor.executar(), pedidos


def test_rodada_guarda_deduplica_indexa_e_extrai(coleta, fabrica):
    _, relatorio, pedidos = coleta
    assert relatorio.vistas == 3
    assert relatorio.novas == 2 and relatorio.duplicadas_texto == 1
    assert relatorio.falhas_de_fonte == ["quebrado.example: feed indisponível (HTTPStatusError)"]
    assert relatorio.relacoes_novas == 2 and relatorio.falhas_de_grafo == 0

    with fabrica() as s:
        artigos = {a.outlet: a for a in s.scalars(select(NewsArticle))}
        assert set(artigos) == {"reuters.example", "exemplo-noticias.org"}
        reuters = artigos["reuters.example"]
        assert reuters.canonical_url == "https://reuters.example/brasil-ue"
        assert reuters.excerpt_source == "trafilatura" and "Itamaraty" in reuters.excerpt
        assert "cookies" not in reuters.excerpt
        assert len(reuters.excerpt) <= 1501
        assert (reuters.index_status, reuters.graph_status) == ("done", "done")
        # o feed já trazia resumo curto: a página foi baixada só para a matéria do GDELT
        onu = artigos["exemplo-noticias.org"]
        assert onu.excerpt_source in {"feed", "trafilatura"}

        trechos = s.scalars(select(SourceChunk)).all()
        vetores = {v.chunk_id: v for v in s.scalars(select(ChunkEmbedding))}
        assert trechos and all(
            vetores[t.id].model == "falso-768" and vetores[t.id].text_sha256 == t.text_sha256
            for t in trechos
        )
        for t in trechos:
            artigo = s.get(NewsArticle, t.source_id)  # a fonte tem o id da matéria
            texto = f"{artigo.title}\n\n{artigo.excerpt}" if artigo.excerpt else artigo.title
            assert texto[t.start_char : t.end_char] == t.text  # posição exata
            assert t.level == "original" and t.bm25_tokens
        fonte = s.get(Source, reuters.id)
        assert fonte.kind == "noticia" and fonte.news_article_id == reuters.id
        assert "BRA" in fonte.countries and "america-sul" in fonte.regions
        assert fonte.index_status == "done" and fonte.content_sha256

        relacoes = s.scalars(select(GraphRelation)).all()
        # "ataca" sem evidência e "membro_de" fora da lista fechada saíram
        assert {r.kind for r in relacoes} == {"negocia_com"}
        assert all(r.extractor == "falso/grafo-temporal-1" for r in relacoes)
        assert all(r.assertion == "fato" and r.doc_kind == "noticia" for r in relacoes)
        brasil = s.scalar(select(GraphEntity).where(GraphEntity.normalized_name == "brasil"))
        assert brasil.mention_count >= 1


def test_segunda_rodada_nao_duplica(coleta, fabrica):
    coletor, _, _ = coleta
    de_novo = coletor.executar()
    assert de_novo.novas == 0 and de_novo.duplicadas_url == 2
    # um coletor novo (outro processo) carrega as recentes do banco e também não duplica
    outro = Coletor(coletor.settings, fabrica, embeddings=None, extrator=None, http=coletor.http)
    assert outro.executar().novas == 0
    with fabrica() as s:
        assert s.scalar(select(func.count()).select_from(NewsArticle)) == 2


def test_busca_hibrida_e_lexical(coleta, fabrica):
    with fabrica() as s:
        hibrida = busca.buscar(
            s, "negociações Mercosul União Europeia", embeddings=EmbeddingsFalsos(), k=3
        )
        assert hibrida and hibrida[0].veiculo == "reuters.example"
        assert set(hibrida[0].origens) == {"vetorial", "lexical"}
        lexical = busca.buscar(s, "Sudão", embeddings=None)
        assert [r.veiculo for r in lexical] == ["exemplo-noticias.org"]
        assert busca.buscar(s, "palavrainexistente", embeddings=None) == []
        # termos que nunca aparecem juntos: o OU completa a busca
        parcial = busca.buscar(s, "Sudão palavrainexistente", embeddings=None)
        assert [r.veiculo for r in parcial] == ["exemplo-noticias.org"]


def test_contexto_do_grafo_e_comunidades(coleta, fabrica):
    with fabrica() as s:
        ctx = consulta.contexto(s, "Como está a relação do Brasil com a União Europeia?")
        assert "Brasil" in ctx.entidades
        assert any(r.tipo == "negocia_com" and r.veiculo == "reuters.example" for r in ctx.relacoes)

        resultado = comunidades.atualizar(
            s, lambda _: "Acordo Mercosul–UE\nBrasil e UE negociam.", nome_do_resumidor="falso"
        )
        s.commit()
        assert resultado == {"comunidades": 1, "novas": 1, "removidas": 0}
        c = s.scalar(select(GraphCommunity))
        assert c.title == "Acordo Mercosul–UE" and len(c.member_ids) == 3
        # sem mudança no grafo, não resume de novo
        assert comunidades.atualizar(s, lambda _: pytest.fail("não deveria resumir"))["novas"] == 0


def test_api_lista_busca_grafo_e_pergunta(coleta, settings, monkeypatch):
    app = create_app(settings.model_copy(update={"deepseek_api_key": "proxy-injected"}))
    monkeypatch.setattr(routes_news, "embeddings_ou_nada", lambda _s: EmbeddingsFalsos())
    resposta_falsa = (
        "O Brasil e a União Europeia retomaram as negociações [1]. Fonte inventada [9]."
    )
    monkeypatch.setattr(
        routes_news,
        "criar_chat",
        lambda _s, **_k: FakeListChatModel(responses=[resposta_falsa]),
    )
    with TestClient(app) as c:
        lista = c.get("/news").json()
        assert lista["total"] == 2 and lista["itens"][0]["veiculo"] == "reuters.example"
        assert c.get("/news?veiculo=reuters.example").json()["total"] == 1

        achados = c.get("/news/search", params={"q": "Mercosul"}).json()
        assert achados["modo"] == "hibrida" and achados["itens"][0]["veiculo"] == "reuters.example"

        entidades = c.get("/graph/entities", params={"q": "brasil"}).json()
        assert entidades[0]["nome"] == "Brasil"
        detalhe = c.get(f"/graph/entities/{entidades[0]['id']}").json()
        assert any(
            r["evidencia"] == "Brasil e União Europeia retomam negociações do acordo"
            for r in detalhe["relacoes"]
        )
        assert c.get("/graph/entities/999999").status_code == 404

        r = c.post("/news/ask", json={"pergunta": "O Brasil negocia com a União Europeia?"}).json()
        assert r["citadas"] == [1] and r["citacoes_invalidas_removidas"] == 1
        assert "[9]" not in r["resposta"] and r["fontes"][0]["veiculo"] == "reuters.example"
        assert r["relacoes"] and r["modo_da_busca"] == "hibrida"


def test_b6_pergunta_reserva_no_orcamento_e_recusa_sem_espaco(coleta, settings, monkeypatch):
    """B6 da revisão: /news/ask reserva no orçamento (origem "news") e passa o Monitor no banco."""
    from database.models import OptimizerReservation

    with create_engine(settings.database_url.get_secret_value()).begin() as conn:
        conn.execute(text("TRUNCATE optimizer_events, optimizer_reservations"))
    monitores = []

    def chat(_s, **k):
        monitores.append(k.get("monitor"))
        return FakeListChatModel(responses=["O Brasil negocia [1]."])

    monkeypatch.setattr(routes_news, "embeddings_ou_nada", lambda _s: EmbeddingsFalsos())
    monkeypatch.setattr(routes_news, "criar_chat", chat)
    app = create_app(settings.model_copy(update={"deepseek_api_key": "proxy-injected"}))
    pergunta = {"pergunta": "O Brasil negocia com a União Europeia?"}
    with TestClient(app) as c:
        assert (
            c.post("/news/ask", json=pergunta, headers={"X-Iris-Usuario": "ana"}).status_code == 200
        )
    with sessionmaker(create_engine(settings.database_url.get_secret_value()))() as s:
        [reserva] = s.scalars(select(OptimizerReservation)).all()
    assert (reserva.user_id, reserva.origin, reserva.ip) == ("ana", "news", "testclient")
    assert reserva.released_at is not None and monitores[0] is not None

    pobre = settings.model_copy(
        update={"deepseek_api_key": "proxy-injected", "optimizer_user_daily_usd": 0.001}
    )
    with TestClient(create_app(pobre)) as c:
        r = c.post("/news/ask", json=pergunta, headers={"X-Iris-Usuario": "bia"})
    assert r.status_code == 429 and r.json()["code"] == "budget_exceeded"
    assert len(monitores) == 1  # sem espaço, nem cria o chat


def test_sem_chave_a_pergunta_responde_503(coleta, settings):
    with TestClient(create_app(settings)) as c:
        r = c.post("/news/ask", json={"pergunta": "O Brasil negocia com a UE?"})
        assert r.status_code == 503 and r.json()["code"] == "llm_not_configured"
        assert c.get("/news/search", params={"q": "Mercosul"}).json()["modo"] == "lexical"


def test_banco_recusa_trecho_sem_posicao_valida(coleta, banco):
    with banco.connect() as conn, pytest.raises(IntegrityError):
        artigo = conn.execute(text("SELECT id FROM news_articles LIMIT 1")).scalar_one()
        conn.execute(
            text(
                "INSERT INTO source_chunks (source_id, level, ordinal, text, start_char, "
                "end_char, text_sha256, splitter_version, countries) "
                "VALUES (:a, 'original', 99, 'x', 5, 5, 'h', 'v', '{}')"
            ),
            {"a": artigo},
        )


# --- crescimento controlado: relevância, teto, retenção e estatísticas -----------------------


def _noticia(n: int, titulo: str):
    from daily_intelligence.modelos import NoticiaColetada

    return NoticiaColetada(
        url=f"https://teste.example/{n}", titulo=titulo, veiculo="teste.example", origem="rss"
    )


def test_filtro_de_relevancia_e_teto_por_rodada(settings, fabrica, monkeypatch):
    from daily_intelligence import pipeline

    noticias = [
        _noticia(1, "Receita de bolo de cenoura com cobertura"),
        _noticia(2, "ONU pede cessar-fogo imediato em Gaza"),
        _noticia(3, "OTAN reforça tropas na fronteira da Polônia"),
        _noticia(4, "Chanceler do Brasil viaja à China para cúpula do BRICS"),
    ]
    monkeypatch.setattr(pipeline, "coletar_fontes", lambda *a: noticias)
    coletor = Coletor(
        settings.model_copy(update={"news_max_new_per_round": 2}),
        fabrica,
        embeddings=None,
        extrator=None,
        http=httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(404))),
    )
    relatorio = coletor.executar()
    assert relatorio.fora_de_tema == 1
    assert relatorio.novas == 2 and relatorio.acima_do_teto == 1
    with fabrica() as s:
        titulos = set(s.scalars(select(NewsArticle.title)))
    assert "Receita de bolo de cenoura com cobertura" not in titulos and len(titulos) == 2


def test_retencao_em_camadas(coleta, fabrica, settings):
    from datetime import UTC, datetime, timedelta

    from daily_intelligence import retencao

    with fabrica() as s:
        artigos = s.scalars(select(NewsArticle).order_by(NewsArticle.outlet)).all()
        assert len(artigos) == 2
        agora = datetime.now(UTC)
        artigos[0].collected_at = agora - timedelta(days=60)  # morna: perde o vetor
        artigos[1].collected_at = agora - timedelta(days=400)  # fria: sai do banco
        morna, fria = artigos[0].id, artigos[1].id
        s.commit()

        antes = retencao.estatisticas(s)
        resultado = retencao.aplicar(s, settings, agora)
        s.commit()
        s.expire_all()  # a fábrica dos testes não expira no commit

        assert resultado.materias_apagadas == 1 and resultado.vetores_apagados > 0
        assert s.get(NewsArticle, fria) is None
        trechos = s.scalars(select(SourceChunk).where(SourceChunk.source_id == morna)).all()
        assert (
            trechos
            and not s.scalars(
                select(ChunkEmbedding).where(ChunkEmbedding.chunk_id.in_([t.id for t in trechos]))
            ).all()
        )
        assert s.get(Source, fria) is None  # a fonte saiu junto com a matéria
        # entidades sem menção nem relação saem; as que ficaram têm a contagem refeita
        for e in s.scalars(select(GraphEntity)):
            mencoes = s.scalar(text(f"SELECT count(*) FROM graph_mentions WHERE entity_id={e.id}"))
            assert e.mention_count == mencoes
            relacoes = s.scalar(
                text(f"SELECT count(*) FROM graph_relations WHERE {e.id} IN (source_id, target_id)")
            )
            assert mencoes or relacoes

        depois = retencao.estatisticas(s)
        assert depois["tabelas"]["news_articles"]["linhas"] == 1
        assert depois["trechos_com_vetor"] == 0 < antes["trechos_com_vetor"]

        # a matéria morna continua achável pela busca lexical
        titulo = s.get(NewsArticle, morna).title
        palavra = max(re.findall(r"\w+", titulo), key=len)
        assert busca.buscar(s, palavra, embeddings=None)

        # rodar de novo não muda nada
        assert retencao.aplicar(s, settings, agora) == retencao.ResultadoDaRetencao(0, 0, 0)


def test_api_estatisticas(coleta, settings):
    app = create_app(settings)
    with TestClient(app) as cliente:
        dados = cliente.get("/news/stats").json()
    assert dados["tabelas"]["news_articles"]["linhas"] == 2
    assert dados["bytes_total"] > 0 and dados["dimensao_dos_vetores"] == 768
    assert dados["relevancia_minima"] == 4
