# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Ligações do grafo temporal (Fase 3, tarefa 7) com PostgreSQL de verdade e LLM falso:
rotas /graph/..., /search?grafo=true, coletor de notícias com o extrator temporal e a consulta
antiga do /news/ask sem depender de news_articles."""

from __future__ import annotations

import os
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from test_grafo_temporal_db import (
    ExtratorFalso,
    _noticia,
    banco,
    documento_id,
    fabrica,
    grafo,
)

from backend.main import create_app
from database.models import GraphEntity, GraphRelation, NewsArticle
from graphrag import consulta, temporal_bd

URL = os.environ.get("IRIS_TEST_DATABASE_URL")

SANCAO = "O Brasil impôs sanções à China."

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not URL, reason="defina IRIS_TEST_DATABASE_URL para rodar os testes com banco"
    ),
]


def grafo_fabrica(cliente):
    return cliente.app.state.session_factory()


@pytest.fixture
def cliente(make_settings, tmp_path, banco):
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs"))
    with TestClient(app) as c:
        yield c


# ------------------------------------------------------------------ rotas /graph/...


def test_vizinhanca_pela_api_com_periodo(cliente, grafo):
    r = cliente.get(f"/graph/entities/{grafo['BRA']}/neighborhood")
    assert r.status_code == 200
    vizinhos = {v["entidade"]["iso3"]: v for v in r.json()}
    assert set(vizinhos) == {"CHN", "ARG"}
    assert sorted(vizinhos["CHN"]["tipos"]) == ["conflito", "cooperacao"]
    afirmacao = vizinhos["CHN"]["afirmacoes"][0]
    for campo in ("assercao", "vigencia", "confianca", "evidencia", "titulo", "data", "url"):
        assert campo in afirmacao

    # data sem fuso é UTC (como no /search) e o período filtra
    recente = cliente.get(
        f"/graph/entities/{grafo['BRA']}/neighborhood", params={"desde": "2026-11-25T00:00:00"}
    ).json()
    assert [(v["entidade"]["iso3"], v["tipos"]) for v in recente] == [("CHN", ["conflito"])]


def test_periodo_invertido_e_entidade_inexistente(cliente, grafo):
    r = cliente.get(
        f"/graph/entities/{grafo['BRA']}/neighborhood",
        params={"desde": "2026-12-02T00:00:00Z", "ate": "2026-12-01T00:00:00Z"},
    )
    assert r.status_code == 422 and r.json()["code"] == "invalid_period"
    assert cliente.get("/graph/entities/999999/neighborhood").status_code == 404
    inexistente = {"a": grafo["BRA"], "b": 999999}
    assert cliente.get("/graph/evolution", params=inexistente).status_code == 404
    assert cliente.get("/graph/signals").status_code == 422  # desde é obrigatório


def test_evolucao_e_sinais_pela_api(cliente, grafo):
    ev = cliente.get("/graph/evolution", params={"a": grafo["CHN"], "b": grafo["BRA"]}).json()
    assert [a["predicado"] for a in ev["afirmacoes"]] == ["coopera_com", "sanciona"]
    assert [(m["tipo"], m["antes"]["predicado"]) for m in ev["mudancas"]] == [
        ("inversao", "coopera_com")
    ]
    sinais = cliente.get("/graph/signals", params={"desde": "2026-11-25T00:00:00Z"}).json()
    assert [(n["tipo"], n["afirmacao"]["predicado"]) for n in sinais["novas"]] == [
        ("conflito", "sanciona")
    ]
    assert [m["tipo"] for m in sinais["mudancas"]] == ["inversao"]


def test_relacoes_entre_paises_pela_api_sem_numero_de_probabilidade(cliente, grafo):
    r = cliente.get("/graph/countries")
    assert r.status_code == 200
    chave = {(x["origem"], x["destino"], x["tipo"]): x for x in r.json()}
    assert ("BRA", "CHN", "conflito") in chave
    conflito = chave[("BRA", "CHN", "conflito")]
    assert conflito["intensidade"] in {"baixa", "moderada", "alta"}
    assert "plausibilidade" not in conflito or conflito["plausibilidade"] is None
    # fontes de cada relação (pedido da Sofia): citação literal gravada, veículo, data e url
    assert conflito["fontes"], conflito
    for f in conflito["fontes"]:
        assert set(f) <= {"citacao", "veiculo", "data", "titulo", "url", "documento", "pagina"}
        assert f["citacao"] and f["veiculo"] is not None and f["data"]
    with grafo_fabrica(cliente) as s:
        evidencias = set(s.scalars(select(GraphRelation.evidence)))
    assert {f["citacao"] for f in conflito["fontes"]} <= evidencias  # nada inventado
    so_novembro = cliente.get(
        "/graph/countries", params={"desde": "2026-11-01T00:00:00Z", "ate": "2026-11-30T00:00:00Z"}
    ).json()
    assert {(x["origem"], x["destino"], x["tipo"]) for x in so_novembro} == {
        ("BRA", "CHN", "cooperacao")
    }


def test_rotas_novas_na_documentacao(cliente):
    caminhos = cliente.get("/openapi.json").json()["paths"]
    for c in (
        "/graph/entities/{entidade_id}/neighborhood",
        "/graph/evolution",
        "/graph/signals",
        "/graph/countries",
    ):
        assert c in caminhos


# ------------------------------------------------------------------ busca híbrida + grafo


def test_busca_com_grafo_traz_evidencias_do_grafo(cliente, grafo):
    sem = cliente.get("/search", params={"q": "Brasil China"}).json()
    assert sem["itens"] and sem.get("grafo") is None
    com = cliente.get("/search", params={"q": "Brasil China", "grafo": "true"}).json()
    # da pergunta (Brasil e China) e dos trechos achados (o PDF também fala do Brasil)
    assert {a["predicado"] for a in com["grafo"]} >= {"coopera_com", "sanciona"}
    # o período do filtro vale também para o grafo
    periodo = cliente.get(
        "/search", params={"q": "Brasil China", "grafo": "true", "desde": "2026-11-25T00:00:00"}
    ).json()
    assert [a["predicado"] for a in periodo["grafo"]] == ["sanciona"]


# ------------------------------------------------------------------ consulta antiga (/news/ask)


def test_contexto_do_news_ask_sobrevive_a_retencao(fabrica):
    artigo = _noticia(fabrica)
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        antes = consulta.contexto(s, "Brasil e China")
        assert [r.article_id for r in antes.relacoes] == [artigo]
        s.delete(s.get(NewsArticle, artigo))  # a retenção apaga a matéria
        s.commit()
        depois = consulta.contexto(s, "Brasil e China")
        assert len(depois.relacoes) == 1
        r = depois.relacoes[0]
        assert r.article_id is None and r.titulo == "Brasil e China" and r.url


def test_contexto_do_news_ask_ignora_pdf(fabrica, documento_id):
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        assert s.scalar(select(GraphRelation).where(GraphRelation.doc_kind == "pdf"))
        assert consulta.contexto(s, "Brasil e Argentina").relacoes == []


def test_detalhe_da_entidade_mostra_relacao_de_pdf_e_de_noticia_apagada(
    cliente,
    fabrica,
    documento_id,
):
    artigo = _noticia(fabrica)
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        s.delete(s.get(NewsArticle, artigo))
        s.commit()
        brasil = s.scalar(select(GraphEntity.id).where(GraphEntity.iso3 == "BRA"))
    r = cliente.get(f"/graph/entities/{brasil}")
    assert r.status_code == 200
    rel = {
        x["destino"] if x["origem"] == "Brasil" else x["origem"]: x for x in r.json()["relacoes"]
    }
    assert rel["China"]["article_id"] is None and rel["China"]["titulo"] == "Brasil e China"
    assert rel["Argentina"]["titulo"] == "Relatório Mercosul"


# ------------------------------------------------------------------ coletor


def test_coletor_extrai_com_o_extrator_temporal_e_registra_mudancas(fabrica, make_settings):
    from daily_intelligence.pipeline import Coletor, Relatorio
    from database.models import GraphRelationChange

    _noticia(fabrica, publicada=datetime(2026, 11, 20, tzinfo=UTC))  # fica pendente
    coletor = Coletor.__new__(Coletor)  # sem rede: só a etapa do grafo
    coletor.settings = make_settings(graph_extraction_enabled=True)
    coletor.fabrica = fabrica
    coletor.extrator = ExtratorFalso()

    nova = _noticia(fabrica, excerpt=SANCAO, publicada=datetime(2026, 12, 1, tzinfo=UTC))
    relatorio = Relatorio()
    with fabrica() as s:
        coletor._grafo(s, s.get(NewsArticle, nova), [], relatorio)
    assert relatorio.relacoes_novas == 1 and relatorio.falhas_de_grafo == 0
    with fabrica() as s:
        assert s.get(NewsArticle, nova).graph_status == "done"
        r = s.scalar(select(GraphRelation).where(GraphRelation.kind == "sanciona"))
        assert r.assertion == "fato" and r.doc_source_id == nova
        # a outra notícia (ainda pendente) não foi extraída nesta etapa: só a matéria nova
        assert s.scalar(select(GraphRelation).where(GraphRelation.kind == "coopera_com")) is None
    assert coletor.extrator.chamadas == ["Brasil e China\n\nO Brasil impôs sanções à China."]

    # a primeira notícia extraída depois: a mudança aparece pela data do documento
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        relacao_mudou = s.scalars(select(GraphRelationChange)).all()
    assert relacao_mudou == []  # o recálculo vem do coletor; aqui não foi pedido
    relatorio = Relatorio()
    terceira = _noticia(fabrica, excerpt=SANCAO, publicada=datetime(2026, 12, 3, tzinfo=UTC))
    with fabrica() as s:
        coletor._grafo(s, s.get(NewsArticle, terceira), [], relatorio)
    with fabrica() as s:
        assert [m.kind for m in s.scalars(select(GraphRelationChange))] == ["inversao"]


def test_coletor_marca_falha_do_grafo_sem_parar(fabrica, make_settings):
    from daily_intelligence.pipeline import Coletor, Relatorio

    coletor = Coletor.__new__(Coletor)
    coletor.settings = make_settings(graph_extraction_enabled=True)
    coletor.fabrica = fabrica
    coletor.extrator = ExtratorFalso(falhar_com="China")
    artigo = _noticia(fabrica, publicada=datetime.now(UTC) - timedelta(days=1))
    relatorio = Relatorio()
    with fabrica() as s:
        coletor._grafo(s, s.get(NewsArticle, artigo), [], relatorio)
    assert relatorio.falhas_de_grafo == 1
    with fabrica() as s:
        assert s.get(NewsArticle, artigo).graph_status == "failed"


def test_servico_monta_o_extrator_temporal_com_cache_no_banco(make_settings, fabrica):
    from daily_intelligence.servicos import extrator_ou_nada
    from graphrag.extracao_temporal import ExtratorTemporal
    from optimizer.cache import CacheNoBanco

    assert extrator_ou_nada(make_settings(), fabrica) is None  # sem chave
    s = make_settings(deepseek_api_key="proxy-injected", graph_extraction_enabled=True)
    extrator = extrator_ou_nada(s, fabrica)
    assert isinstance(extrator, ExtratorTemporal)
    assert isinstance(extrator.cliente.cache, CacheNoBanco)
    from graphrag.extracao_temporal import VERSAO_DO_EXTRATOR

    assert extrator.nome.endswith(f"/{VERSAO_DO_EXTRATOR}")


# ------------------------------------------------------------------ revisão da Sabrina (Fase 3)


def test_busca_com_grafo_respeita_o_filtro_de_tipo(cliente, grafo):
    r = cliente.get("/search", params={"q": "Brasil China", "tipo": "pdf", "grafo": "true"})
    assert r.status_code == 200
    tipos = {a["tipo_da_fonte"] for a in r.json()["grafo"] or []}
    assert tipos == {"pdf"}  # o PDF tem relações; as das notícias saem


def test_busca_com_grafo_respeita_credibilidade_idioma_e_pais(cliente, grafo):
    for params in (
        {"credibilidade_minima": "alta"},
        {"idioma": "es"},
        {"pais": "JPN"},
    ):
        r = cliente.get("/search", params={"q": "Brasil China", "grafo": "true"} | params)
        assert r.status_code == 200, params
        assert r.json()["itens"] == [] and not r.json()["grafo"], params


@pytest.mark.parametrize(
    "rota",
    [
        f"/graph/entities/{2**63}/neighborhood",
        f"/graph/evolution?a={2**63}&b=1",
        "/graph/entities/-1/neighborhood",
        "/graph/countries?limite=0",
    ],
)
def test_ids_fora_do_bigint_e_limites_dao_422(cliente, rota):
    assert cliente.get(rota).status_code == 422
