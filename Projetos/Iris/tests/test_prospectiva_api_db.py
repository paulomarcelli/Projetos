# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Análises prospectivas com PostgreSQL de verdade e LLM falso: armazenamento, geração em segundo
plano e as rotas /prospective/analyses."""

from __future__ import annotations

import json
import os
import threading
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from test_grafo_temporal_db import _noticia, banco, documento_id, fabrica, grafo
from test_prospectiva_motor import sdk_em_sequencia
from test_prospectiva_validacao import cenario_bruto, cenarios_brutos, estrutura_bruta

from backend.api import routes_prospectiva
from backend.main import create_app
from database.models import ProspectiveAnalysis
from optimizer.cache import CacheEmMemoria
from optimizer.monitor import MonitorEmMemoria
from prospective_engine import armazenamento
from prospective_engine.esquema import Delimitacao
from prospective_engine.frontend import CAMPOS_OBRIGATORIOS
from prospective_engine.motor import Geracao
from shared.llm.provedores import ClienteLLM, criar_provedor

URL = os.environ.get("IRIS_TEST_DATABASE_URL")

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]

PEDIDO = {
    "pergunta": "O que vem depois das sanções entre Brasil e China?",
    "horizonte": {"inicio": 2027, "fim": 2030},
    "regiao": ["america-sul", "asia-pacifico"],
    "atores": ["Brasil", "China"],
}
LIMPAR = "TRUNCATE prospective_analyses, optimizer_events, optimizer_reservations"
SANCAO = ("T1", "O Brasil impôs sanções à China")


def _af(texto, tipo="inferencia", *cits):
    return {"texto": texto, "tipo": tipo, "citacoes": [{"ref": r, "citacao": c} for r, c in cits]}


def _respostas_para_o_grafo() -> tuple[str, str]:
    """Estrutura e cenários que só citam o que o dossiê do `grafo` tem (o trecho das sanções)."""
    fato = _af("O Brasil impôs sanções à China.", "fato", SANCAO)
    estrutura = estrutura_bruta(
        problema=fato,
        relevancia=_af("A relação comercial fica sob tensão."),
        conjuntura=[fato],
        forcas=[
            {
                "id": "f1",
                "nome": "Sanções",
                "descricao": fato,
                "por_que_importa": "Abre a escalada.",
                "tendencia": "sobe",
            }
        ],
        incertezas=[
            {
                "id": "i1",
                "nome": "Escalada",
                "pergunta": "A China retalia?",
                "polos": ["Contida", "Aberta"],
                "por_que": _af("A resposta chinesa ainda não veio."),
            }
        ],
    )
    cenarios = cenarios_brutos(
        *(
            cenario_bruto(
                p,
                evidencias_a_favor=[fato],
                evidencias_contra=[_af("Não há retaliação documentada.", "inferencia", SANCAO)],
            )
            for p in "ABC"
        )
    )
    return json.dumps(estrutura), json.dumps(cenarios)


@pytest.fixture
def limpo(banco):
    with banco.begin() as conn:
        conn.execute(text(LIMPAR))
    yield banco
    with banco.begin() as conn:
        conn.execute(text(LIMPAR))


def _app(make_settings, tmp_path, sdk=None, **config):
    settings = make_settings(
        database_url=URL,
        storage_dir=tmp_path / "pdfs",
        deepseek_api_key="proxy-injected",
        **config,
    )
    app = create_app(settings)
    if sdk is not None:

        def cliente_falso(settings_, fabrica_, monitor_=None):
            return ClienteLLM(
                criar_provedor(settings_, sdk=sdk),
                settings=settings_,
                cache=CacheEmMemoria(),
                monitor=MonitorEmMemoria(),
            )

        app.dependency_overrides[routes_prospectiva.fabrica_de_cliente_dep] = lambda: cliente_falso
    return app


# ------------------------------------------------------------------ armazenamento


def test_criar_concluir_e_falhar(limpo, fabrica):
    d = Delimitacao(**PEDIDO)
    with fabrica() as s:
        ident = armazenamento.criar(s, d)
        s.commit()
    with fabrica() as s:
        r = armazenamento.obter(s, ident)
        assert r.status == "gerando" and r.question == PEDIDO["pergunta"]
        assert r.scope["atores"] == ["Brasil", "China"]

    outro = None
    with fabrica() as s:
        outro = armazenamento.criar(s, d)
        s.commit()
    armazenamento.falhar(fabrica, outro, "resposta_invalida")
    with fabrica() as s:
        r = armazenamento.obter(s, outro)
        assert r.status == "falhou" and r.error_code == "resposta_invalida" and r.finished_at


def test_gerando_ha_mais_de_30_minutos_e_lido_como_falhou(limpo, fabrica):
    with fabrica() as s:
        ident = armazenamento.criar(s, Delimitacao(**PEDIDO))
        s.get(ProspectiveAnalysis, ident).created_at = datetime.now(UTC) - timedelta(minutes=31)
        s.commit()
    with fabrica() as s:
        r = armazenamento.obter(s, ident)
        assert r.status == "falhou" and r.error_code == "tempo_esgotado"
        assert armazenamento.em_andamento(s) == 0


# ------------------------------------------------------------------ rotas


def test_gera_em_segundo_plano_e_consulta_nos_dois_formatos(make_settings, tmp_path, limpo, grafo):
    estrutura, cenarios = _respostas_para_o_grafo()
    sdk = sdk_em_sequencia(estrutura, cenarios)
    with TestClient(_app(make_settings, tmp_path, sdk)) as c:
        r = c.post("/prospective/analyses", json=PEDIDO)
        assert r.status_code == 202, r.text
        corpo = r.json()
        assert corpo["estado"] == "gerando" and corpo["analise"] is None
        ident = corpo["id"]

        r = c.get(f"/prospective/analyses/{ident}")  # o TestClient já rodou a tarefa
        assert r.status_code == 200
        corpo = r.json()
        assert corpo["estado"] == "pronta", corpo
        assert corpo["custo_usd"] > 0 and corpo["concluida_em"]
        assert corpo["modelos"] == {"estrutura": "deepseek-flash", "cenarios": "deepseek-v4-pro"}
        assert [x["papel"] for x in corpo["analise"]["cenarios"]] == ["A", "B", "C"]
        assert corpo["erro"] is None
        assert [ch["etapa"] for ch in corpo["chamadas"]] == ["estrutura", "cenarios"]

        r = c.get(f"/prospective/analyses/{ident}", params={"formato": "frontend"})
        resultado = r.json()["analise"]
        assert set(resultado) >= CAMPOS_OBRIGATORIOS
        assert resultado["id"] == ident and [x["id"] for x in resultado["cenarios"]] == list("ABC")
    assert len(sdk.chamadas) == 2


def test_regiao_escrita_e_objetivo_chegam_ao_modelo_e_voltam(make_settings, tmp_path, limpo, grafo):
    sdk = sdk_em_sequencia(*_respostas_para_o_grafo())
    pedido = {**PEDIDO, "recorte": "Amazônia", "objetivo": "Preparar uma nota para o conselho."}
    with TestClient(_app(make_settings, tmp_path, sdk)) as c:
        ident = c.post("/prospective/analyses", json=pedido).json()["id"]
        bruta = c.get(f"/prospective/analyses/{ident}").json()
        tela = c.get(f"/prospective/analyses/{ident}", params={"formato": "frontend"}).json()
    assert bruta["estado"] == "pronta", bruta
    for chamada in sdk.chamadas:  # as duas etapas
        texto = chamada["messages"][-1]["content"]
        assert "Região: Amazônia\n" in texto and '"Preparar uma nota para o conselho."' in texto
    assert bruta["delimitacao"]["recorte"] == "Amazônia"
    assert tela["analise"]["escopo"] == "Amazônia · atores: Brasil, China"
    assert tela["analise"]["objetivo"] == "Preparar uma nota para o conselho."


def test_base_sem_evidencia_nao_chama_o_modelo(make_settings, tmp_path, limpo):
    sdk = sdk_em_sequencia()
    with TestClient(_app(make_settings, tmp_path, sdk)) as c:
        ident = c.post("/prospective/analyses", json=PEDIDO).json()["id"]
        corpo = c.get(f"/prospective/analyses/{ident}").json()
    assert corpo["estado"] == "evidencia_insuficiente" and corpo["custo_usd"] == 0
    assert corpo["analise"]["cenarios"] == [] and sdk.chamadas == []


def test_resposta_ruim_vira_falhou_sem_texto_interno(make_settings, tmp_path, limpo, grafo):
    sdk = sdk_em_sequencia("isto não é JSON", "nem isto")
    with TestClient(_app(make_settings, tmp_path, sdk)) as c:
        ident = c.post("/prospective/analyses", json=PEDIDO).json()["id"]
        corpo = c.get(f"/prospective/analyses/{ident}").json()
    assert corpo["estado"] == "falhou" and corpo["analise"] is None
    assert corpo["erro"]["codigo"] == "resposta_invalida"
    assert "JSON" not in corpo["erro"]["mensagem"]  # mensagem fixa, não a da exceção


def test_teto_por_analise_vem_da_configuracao(make_settings, tmp_path, limpo, grafo):
    sdk = sdk_em_sequencia()
    app = _app(make_settings, tmp_path, sdk, prospective_max_usd=0.0001)
    with TestClient(app) as c:
        ident = c.post("/prospective/analyses", json=PEDIDO).json()["id"]
        corpo = c.get(f"/prospective/analyses/{ident}").json()
    assert corpo["estado"] == "falhou" and corpo["erro"]["codigo"] == "orcamento_excedido"
    assert sdk.chamadas == []


def test_limite_de_analises_simultaneas(make_settings, tmp_path, limpo, fabrica):
    with fabrica() as s:
        for _ in range(2):
            armazenamento.criar(s, Delimitacao(**PEDIDO))
        s.commit()
    with TestClient(_app(make_settings, tmp_path, sdk_em_sequencia())) as c:
        r = c.post("/prospective/analyses", json=PEDIDO)
    assert r.status_code == 429 and r.json()["code"] == "too_many_analyses"


def test_sem_llm_configurado_da_503(make_settings, tmp_path, limpo):
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs"))
    with TestClient(app) as c:
        r = c.post("/prospective/analyses", json=PEDIDO)
    assert r.status_code == 503 and r.json()["code"] == "llm_not_configured"


@pytest.mark.parametrize(
    "pedido",
    [
        PEDIDO | {"pergunta": "curta"},
        PEDIDO | {"regiao": ["marte"]},
        PEDIDO | {"horizonte": {"inicio": 2030, "fim": 2027}},
        PEDIDO | {"extra": 1},
        PEDIDO | {"pergunta": "Qual a chance de 70% de ruptura entre Brasil e China?"},
    ],
)
def test_pedido_invalido_da_422(make_settings, tmp_path, limpo, pedido):
    with TestClient(_app(make_settings, tmp_path, sdk_em_sequencia())) as c:
        assert c.post("/prospective/analyses", json=pedido).status_code == 422


def test_consulta_404_422_e_lista(make_settings, tmp_path, limpo, fabrica):
    with fabrica() as s:
        ids = [
            armazenamento.criar(s, Delimitacao(**PEDIDO), "anonimo@testclient") for _ in range(3)
        ]
        for i, ident in enumerate(ids):
            s.get(ProspectiveAnalysis, ident).created_at = datetime(2026, 12, 1 + i, tzinfo=UTC)
        s.commit()
    with TestClient(_app(make_settings, tmp_path)) as c:
        assert c.get(f"/prospective/analyses/{uuid.uuid4()}").status_code == 404
        assert c.get("/prospective/analyses/nao-e-uuid").status_code == 422
        r = c.get(f"/prospective/analyses/{ids[0]}", params={"formato": "xml"})
        assert r.status_code == 422
        lista = c.get("/prospective/analyses", params={"limite": 2}).json()
        assert [x["id"] for x in lista] == [str(ids[2]), str(ids[1])]
        assert lista[0]["pergunta"] == PEDIDO["pergunta"] and "analise" not in lista[0]
        assert c.get("/prospective/analyses", params={"limite": 0}).status_code == 422


def test_b4_falha_ao_gravar_o_resultado_vira_falhou(
    make_settings, tmp_path, limpo, fabrica, monkeypatch
):
    """B4: `executar` nunca levanta; se `concluir` falhar, a linha cai em `falhou`."""
    from prospective_engine import servico

    with fabrica() as s:
        ident = armazenamento.criar(s, Delimitacao(**PEDIDO))
        s.commit()

    def quebra(*a, **k):
        raise RuntimeError("banco caiu")

    monkeypatch.setattr(armazenamento, "concluir", quebra)
    settings = make_settings(database_url=URL, storage_dir=tmp_path / "pdfs")
    cliente = ClienteLLM(criar_provedor(settings, sdk=sdk_em_sequencia()), settings=settings)
    assert servico.executar(fabrica, settings, ident, cliente) == "falhou"
    with fabrica() as s:
        r = armazenamento.obter(s, ident)
        assert r.status == "falhou" and r.error_code == "erro_interno"


def test_noticias_sao_buscadas_enquanto_a_base_e_lida(
    make_settings, tmp_path, limpo, fabrica, grafo, monkeypatch
):
    """Os jornais podem levar 8 s para responder. Em fila, esse tempo entrava em toda análise."""
    from prospective_engine import servico

    with fabrica() as s:
        ident = armazenamento.criar(s, Delimitacao(**PEDIDO))
        s.commit()
    comecou, montar, juntas = threading.Event(), servico.montar, []

    def montar_devagar(*a, **k):
        juntas.append(comecou.wait(2))
        return montar(*a, **k)

    def buscar(tema, **_):
        comecou.set()
        raise RuntimeError("jornal fora do ar")

    monkeypatch.setattr(servico, "montar", montar_devagar)
    settings = make_settings(
        database_url=URL,
        storage_dir=tmp_path / "pdfs",
        deepseek_api_key="proxy-injected",
        news_analysis_max=5,
    )
    sdk = sdk_em_sequencia(*_respostas_para_o_grafo())
    cliente = ClienteLLM(
        criar_provedor(settings, sdk=sdk), settings=settings, monitor=MonitorEmMemoria()
    )
    assert servico.executar(fabrica, settings, ident, cliente, buscar_noticias=buscar) == "pronta"
    assert juntas == [True]
    with fabrica() as s:
        limites = armazenamento.obter(s, ident).analysis["limitacoes"]
    assert any("notícia da última semana" in x for x in limites)  # a falha continua sendo dita


def test_analise_traz_noticias_recentes_do_buscador(make_settings, tmp_path, limpo, grafo):
    """Fase 7: a rota passa o buscador da aplicação; a análise guarda até 5 notícias marcadas."""
    from daily_intelligence.sob_demanda import ContextoDeNoticias, NoticiaDoTema, entender

    pedidos: list[str] = []

    class BuscadorFalso:
        def buscar(self, tema, *, limite, horas):
            pedidos.append(tema)
            n = NoticiaDoTema(
                titulo="Brasil e China retomam conversa sobre sanções",
                veiculo="v.example",
                url="https://v.example/1",
                publicada_em=datetime(2026, 12, 6, tzinfo=UTC),
                idioma="pt",
                origem="gdelt",
                trecho="O Itamaraty confirmou a reunião com a China.",
                origem_do_trecho="feed",
                aderencia=4,
                pontos=12,
            )
            return ContextoDeNoticias(entender(tema), "q", (n,), (), datetime.now(UTC))

    estrutura, cenarios = _respostas_para_o_grafo()
    app = _app(make_settings, tmp_path, sdk_em_sequencia(estrutura, cenarios), news_analysis_max=5)
    app.state.buscador_de_noticias = BuscadorFalso()
    with TestClient(app) as c:
        ident = c.post("/prospective/analyses", json=PEDIDO).json()["id"]
        analise = c.get(f"/prospective/analyses/{ident}").json()["analise"]
        resultado = c.get(f"/prospective/analyses/{ident}", params={"formato": "frontend"}).json()
    assert pedidos and "Brasil" in pedidos[0]
    (n,) = analise["noticias_recentes"]
    assert n["marca"] == "notícia recente" and n["url"] == "https://v.example/1"
    (f,) = resultado["analise"]["noticiasRecentes"]
    assert f["marca"] == "notícia recente" and f["lide"].startswith("O Itamaraty")
    assert f["tipo"] == "imprensa"  # a tela separa imprensa, posição oficial e centro de análise
    assert set(f) == {"titulo", "lide", "veiculo", "data", "url", "marca", "tipo"}
