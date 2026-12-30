# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Conversa (Fase 5) com PostgreSQL de verdade e LLM falso: POST /conversation/ask em SSE, o
orçamento por usuário, o Monitor no banco e as rotas /optimizer/monitor e /optimizer/budget."""

from __future__ import annotations

import json
import os
import uuid
from types import SimpleNamespace

import httpx
import openai
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from test_grafo_temporal_db import _noticia, banco, documento_id, fabrica, grafo
from test_prospectiva_api_db import _respostas_para_o_grafo, limpo
from test_prospectiva_motor import sdk_em_sequencia

from backend.api import routes_conversa, routes_prospectiva
from backend.main import create_app
from database.models import OptimizerEvent, OptimizerReservation, ProspectiveAnalysis
from optimizer.cache import CacheEmMemoria
from optimizer.cache_semantico import CacheSemanticoEmMemoria
from prospective_engine import conversa_servico
from prospective_engine.esquema import AnaliseProspectiva
from prospective_engine.frontend import para_resultado
from shared.llm.provedores import ClienteLLM, criar_provedor

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]

PRIMEIRA = {
    "pergunta": "O que vem depois das sanções entre Brasil e China?",
    "contexto": {
        "anteriores": [],
        "horizonte": 3,
        "delimitacao": {"recorte": "América do Sul e Ásia-Pacífico", "atores": ["Brasil", "China"]},
    },
}
ANA = {"X-Iris-Usuario": "ana"}


def _app(make_settings, tmp_path, sdk, **config):
    settings = make_settings(
        database_url=URL,
        storage_dir=tmp_path / "pdfs",
        deepseek_api_key="proxy-injected",
        **config,
    )
    app = create_app(settings)

    def cliente_falso(settings_, fabrica_, monitor_=None):
        return ClienteLLM(
            criar_provedor(settings_, sdk=sdk),
            settings=settings_,
            cache=CacheEmMemoria(),
            monitor=monitor_,
        )

    app.dependency_overrides[routes_conversa.fabrica_de_cliente_dep] = lambda: cliente_falso
    app.dependency_overrides[routes_prospectiva.fabrica_de_cliente_dep] = lambda: cliente_falso
    cache = CacheSemanticoEmMemoria()
    app.dependency_overrides[routes_conversa.cache_semantico_dep] = lambda: cache
    return app


def _eventos(resposta) -> list[dict]:
    assert resposta.status_code == 200, resposta.text
    assert resposta.headers["content-type"].startswith("text/event-stream")
    blocos = [b for b in resposta.text.split("\n\n") if b]
    assert all(b.startswith("data: ") for b in blocos)
    return [json.loads(b[6:]) for b in blocos]


def _perguntar(c, corpo, cabecalhos=ANA):
    return _eventos(c.post("/conversation/ask", json=corpo, headers=cabecalhos))


def _complemento(*afirmacoes):
    return json.dumps({"afirmacoes": list(afirmacoes)})


def test_primeira_pergunta_abre_a_investigacao_com_etapas(
    make_settings, tmp_path, limpo, grafo, fabrica
):
    sdk = sdk_em_sequencia(*_respostas_para_o_grafo())
    with TestClient(_app(make_settings, tmp_path, sdk)) as c:
        eventos = _perguntar(c, PRIMEIRA)
        etapas = [e["etapa"] for e in eventos if e["tipo"] == "etapa"]
        assert etapas == ["pergunta", "evidencias", "atores", "cenarios"]
        final = eventos[-1]["resposta"]
        assert final["tipo"] == "analise" and final["cenarios"] == "prontos", final
        assert final["versao"] == 1 and final["demonstracao"] is False
        r = c.get(
            f"/prospective/analyses/{final['investigacaoId']}",
            params={"formato": "frontend"},
            headers=ANA,
        )
        assert r.json()["estado"] == "pronta"
        assert r.json()["delimitacao"]["atores"] == ["Brasil", "China"]
        assert sorted(r.json()["delimitacao"]["regiao"]) == ["america-sul", "asia-pacifico"]
    with fabrica() as s:
        eventos_bd = s.scalars(select(OptimizerEvent)).all()
        reservas = s.scalars(select(OptimizerReservation)).all()
    assert {(e.user_id, e.origin, e.task) for e in eventos_bd} == {
        ("ana", "conversa", "extracao"),
        ("ana", "conversa", "raciocinio"),
    }
    assert len(reservas) == 1 and reservas[0].released_at is not None


def test_a_mesma_pergunta_em_andamento_e_acompanhada_e_nao_paga_de_novo(
    make_settings, tmp_path, limpo, grafo, fabrica
):
    """A conexão caiu no meio (celular que bloqueia, rede que troca) e a pessoa tocou em "Tentar de
    novo" com a primeira ainda no servidor: as duas esperas terminam na mesma análise."""
    import threading

    sdk = sdk_em_sequencia(*_respostas_para_o_grafo())
    original = sdk.chat.completions.create
    comecou, liberar = threading.Event(), threading.Event()

    def lento(**pedido):
        comecou.set()
        assert liberar.wait(10)
        return original(**pedido)

    sdk.chat.completions.create = lento
    saidas = {}
    # cota para UMA reserva só: a segunda espera não pode depender de haver saldo para outra
    app = _app(make_settings, tmp_path, sdk, optimizer_user_daily_usd=0.3)
    with TestClient(app) as c:
        primeira = threading.Thread(target=lambda: saidas.update(um=_perguntar(c, PRIMEIRA)))
        primeira.start()
        assert comecou.wait(10)
        segunda = threading.Thread(target=lambda: saidas.update(dois=_perguntar(c, PRIMEIRA)))
        segunda.start()
        segunda.join(0.5)
        assert segunda.is_alive()  # espera a que está em andamento
        liberar.set()
        primeira.join(20)
        segunda.join(20)
    um, dois = saidas["um"], saidas["dois"]
    assert um[-1]["resposta"]["tipo"] == "analise"
    assert dois[-1] == um[-1]
    etapas = [e["etapa"] for e in dois[:-1]]
    assert etapas[:3] == ["pergunta", "evidencias", "atores"]  # a tela mostra onde ela já está
    assert len(sdk.chamadas) == 2  # as duas etapas de UMA análise
    with fabrica() as s:
        assert s.scalar(select(func.count()).select_from(ProspectiveAnalysis)) == 1


def test_a_mesma_pergunta_de_outra_pessoa_e_outra_analise(
    make_settings, tmp_path, limpo, grafo, fabrica
):
    """Acompanhar a de outra conta mostraria a ela o que não é dela."""
    from prospective_engine import armazenamento
    from prospective_engine.conversa import delimitacao_da_pergunta

    pedido = conversa_servico.PedidoDeConversa.model_validate(PRIMEIRA)
    with fabrica() as s, s.begin():
        d = delimitacao_da_pergunta(pedido.pergunta, pedido.contexto, None)
        armazenamento.criar(s, d, "bia")
    sdk = sdk_em_sequencia(*_respostas_para_o_grafo())
    with TestClient(_app(make_settings, tmp_path, sdk)) as c:
        r = _perguntar(c, PRIMEIRA)[-1]["resposta"]
    assert r["tipo"] == "analise" and len(sdk.chamadas) == 2


@pytest.fixture
def investigacao(make_settings, tmp_path, limpo, grafo):
    """Uma investigação pronta, gerada pela conversa; devolve (app, id, ids de evidência, sdk)."""
    sdk = sdk_em_sequencia(*_respostas_para_o_grafo())
    app = _app(make_settings, tmp_path, sdk)
    with TestClient(app) as c:
        ident = _perguntar(c, PRIMEIRA)[-1]["resposta"]["investigacaoId"]
        analise = c.get(f"/prospective/analyses/{ident}", headers=ANA).json()["analise"]
    ids = sorted(
        e["id"] for e in para_resultado(AnaliseProspectiva.model_validate(analise))["evidencias"]
    )
    return app, ident, ids, sdk


def _seguinte(ident, pergunta="Como isso afeta o Brasil?", **contexto):
    return {
        "pergunta": pergunta,
        "contexto": {"investigacaoId": ident, "anteriores": []} | contexto,
    }


def test_pergunta_seguinte_vira_complemento_e_a_reformulacao_vem_do_cache(investigacao):
    app, ident, ids, sdk = investigacao
    sdk_fila = sdk.chamadas
    resposta = _complemento(
        {"texto": "As sanções pesam no comércio.", "tipo": "fato", "evidencias": [ids[0]]},
        {"texto": "A análise não cobre o agronegócio.", "tipo": "limitacao"},
    )
    novo = sdk_em_sequencia(resposta)
    sdk.chat = novo.chat
    with TestClient(app) as c:
        eventos = _perguntar(c, _seguinte(ident))
        assert [e["tipo"] for e in eventos] == ["etapa", "resposta"]
        assert eventos[0]["etapa"] == "evidencias"
        r = eventos[-1]["resposta"]
        assert r["tipo"] == "complemento" and r["intencao"] == "brasil", r
        assert r["investigacaoId"] == ident and r["demonstracao"] is False
        assert r["afirmacoes"][0] == {
            "tipo": "fato",
            "texto": "As sanções pesam no comércio.",
            "evidencias": [ids[0]],
        }
        # reformulação próxima: cache semântico, sem chamar o modelo de novo
        r2 = _perguntar(c, _seguinte(ident, "E como isso afeta o Brasil?"))[-1]["resposta"]
        assert r2["afirmacoes"] == r["afirmacoes"]
    assert len(novo.chamadas) == 1
    assert novo.chamadas[0]["model"] == "deepseek-flash"
    assert len(sdk_fila) == 2  # as duas da investigação, nenhuma a mais


def test_complemento_invalido_vira_erro_fixo(investigacao):
    app, ident, _, sdk = investigacao
    sdk.chat = sdk_em_sequencia('{"afirmacoes": [{"texto": "70% de chance", "tipo": "fato"}]}').chat
    with TestClient(app) as c:
        r = _perguntar(c, _seguinte(ident))[-1]["resposta"]
    assert r == {
        "tipo": "erro",
        "mensagem": "O modelo não devolveu uma resposta válida. Tente reformular.",
    }


@pytest.mark.parametrize("ident", ["nao-e-uuid", str(uuid.uuid4())])
def test_investigacao_inexistente(make_settings, tmp_path, limpo, ident):
    with TestClient(_app(make_settings, tmp_path, sdk_em_sequencia())) as c:
        r = _perguntar(c, _seguinte(ident))[-1]["resposta"]
    assert r["tipo"] == "erro" and "não encontrada" in r["mensagem"]


def test_orcamento_do_usuario_esgotado_nao_cria_nem_chama(make_settings, tmp_path, limpo, fabrica):
    sdk = sdk_em_sequencia()
    app = _app(make_settings, tmp_path, sdk, optimizer_user_daily_usd=0.1)
    with TestClient(app) as c:
        r = _perguntar(c, PRIMEIRA)[-1]["resposta"]
        assert r["tipo"] == "erro"
        assert r["mensagem"] == (
            "A sua cota de IA para hoje (US$ 0,10) não chega para esta pergunta. "
            "Ela recomeça às 21h de Brasília."
        )
        p = c.post(
            "/prospective/analyses",
            json={
                "pergunta": PRIMEIRA["pergunta"],
                "horizonte": {"inicio": 2027, "fim": 2029},
            },
            headers=ANA,
        )
        assert p.status_code == 429 and p.json()["code"] == "budget_exceeded"
    with fabrica() as s:
        assert s.scalars(select(ProspectiveAnalysis)).all() == []
    assert sdk.chamadas == []


def test_sem_llm_configurado_responde_indisponivel(make_settings, tmp_path, limpo):
    app = create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs"))
    with TestClient(app) as c:
        eventos = _perguntar(c, PRIMEIRA)
    assert eventos == [{"tipo": "resposta", "resposta": {"tipo": "indisponivel"}}]


@pytest.mark.parametrize(
    ("corpo", "cabecalhos"),
    [
        (PRIMEIRA | {"pergunta": "oi"}, ANA),
        (PRIMEIRA | {"extra": 1}, ANA),
        ({"pergunta": "Qual o futuro?", "contexto": {"anteriores": [], "horizonte": 7}}, ANA),
        (PRIMEIRA, {"X-Iris-Usuario": "ana; drop"}),
    ],
)
def test_pedido_invalido_da_422_em_sse(make_settings, tmp_path, limpo, corpo, cabecalhos):
    """M4: o erro antes do fluxo também chega como evento SSE (o frontend só lê `data: `)."""
    with TestClient(_app(make_settings, tmp_path, sdk_em_sequencia())) as c:
        r = c.post("/conversation/ask", json=corpo, headers=cabecalhos)
    assert r.status_code == 422
    assert r.headers["content-type"].startswith("text/event-stream")
    [evento] = [json.loads(b[6:]) for b in r.text.split("\n\n") if b]
    assert evento["resposta"]["tipo"] == "erro" and evento["resposta"]["mensagem"]
    assert "drop" not in r.text and "extra" not in r.text  # não ecoa o que veio


def test_monitor_e_orcamento_depois_de_uma_investigacao(investigacao):
    app, *_ = investigacao
    with TestClient(app) as c:
        m = c.get("/optimizer/monitor", params={"por": "usuario"}, headers=ANA).json()
        assert [g["grupo"] for g in m["grupos"]] == ["ana"]
        assert m["total_chamadas"] == 2 and m["total_custo_usd"] > 0
        t = c.get(
            "/optimizer/monitor", params={"por": "tarefa", "usuario": "ana"}, headers=ANA
        ).json()
        assert {g["grupo"] for g in t["grupos"]} == {"extracao", "raciocinio"}
        o = c.get("/optimizer/budget", headers=ANA).json()
        assert o["usuario"] == "ana" and o["gasto_usd"] == pytest.approx(m["total_custo_usd"])
        assert o["reservado_usd"] == 0 and o["disponivel_usd"] < o["limite_usuario_usd"]
        assert c.get("/optimizer/budget").json()["gasto_usd"] == 0  # anonimo
        assert c.get("/optimizer/monitor", params={"por": "senha"}).status_code == 422
        r = c.get(
            "/optimizer/monitor",
            params={"desde": "2026-12-06T00:00:00Z", "ate": "2026-12-05T00:00:00Z"},
        )
        assert r.status_code == 422 and r.json()["code"] == "invalid_period"


def _sdk_lento(segundos, *textos):
    import time

    base = sdk_em_sequencia(*textos)
    original = base.chat.completions.create

    def create(**pedido):
        time.sleep(segundos)
        return original(**pedido)

    base.chat.completions.create = create
    return base


@pytest.mark.parametrize("rota", ["analise", "conversa"])
def test_limite_de_analises_simultaneas_vale_sob_corrida(
    make_settings, tmp_path, limpo, grafo, fabrica, rota
):
    """A4: contar, reservar e criar sob a mesma trava; 6 pedidos simultâneos, limite 2."""
    import threading

    sdk = _sdk_lento(0.5, *(_respostas_para_o_grafo() * 6))
    app = _app(make_settings, tmp_path, sdk, prospective_max_simultaneous=2)
    barreira, aceitos = threading.Barrier(6), []

    def um(i):
        with TestClient(app) as c:
            barreira.wait()
            cab = {"X-Iris-Usuario": f"u{i}"}
            if rota == "analise":
                r = c.post(
                    "/prospective/analyses",
                    json={
                        "pergunta": PRIMEIRA["pergunta"],
                        "horizonte": {"inicio": 2027, "fim": 2029},
                    },
                    headers=cab,
                )
                aceitos.append(r.status_code == 202)
            else:
                final = _perguntar(c, PRIMEIRA, cab)[-1]["resposta"]
                aceitos.append(final["tipo"] == "analise")

    ts = [threading.Thread(target=um, args=(i,)) for i in range(6)]
    for t in ts:
        t.start()
    for t in ts:
        t.join()
    with fabrica() as s:
        criadas = s.scalar(select(func.count()).select_from(ProspectiveAnalysis))
    assert criadas <= 2 and sum(aceitos) <= 2, (criadas, aceitos)
    with fabrica() as s:
        abertas = s.scalars(
            select(OptimizerReservation).where(OptimizerReservation.released_at.is_(None))
        ).all()
    assert abertas == []  # as recusadas não deixam reserva


def test_b1_evidencia_insuficiente_vira_erro_com_a_limitacao(make_settings, tmp_path, limpo):
    """B1: base vazia → a análise sai sem cenários; a conversa não diz "prontos"."""
    with TestClient(_app(make_settings, tmp_path, sdk_em_sequencia())) as c:
        final = _perguntar(c, PRIMEIRA)[-1]["resposta"]
    assert final["tipo"] == "erro", final
    assert "evid" in final["mensagem"].lower()


# --- revisão da Sabrina (Fases 4 e 5): B3 dono por usuário e M2 IP no orçamento

BIA = {"X-Iris-Usuario": "bia"}
TOKEN = "token-de-teste-" + "x" * 20
ADMIN = {"X-Iris-Admin": TOKEN}


def _com_admin(app):
    from pydantic import SecretStr

    app.state.settings = app.state.settings.model_copy(
        update={"optimizer_admin_token": SecretStr(TOKEN)}
    )
    return app


def test_b3_analise_e_monitor_so_do_dono(investigacao, fabrica):
    app, ident, _, _ = investigacao
    with TestClient(app) as c:
        assert [a["id"] for a in c.get("/prospective/analyses", headers=ANA).json()] == [ident]
        assert c.get("/prospective/analyses", headers=BIA).json() == []
        assert c.get(f"/prospective/analyses/{ident}", headers=BIA).status_code == 404
        assert c.get(f"/prospective/analyses/{ident}", headers=ANA).status_code == 200
        final = _perguntar(c, _seguinte(ident), BIA)[-1]["resposta"]
        assert final == {"tipo": "erro", "mensagem": conversa_servico.MENSAGENS["nao_encontrada"]}
        m = c.get("/optimizer/monitor", params={"por": "usuario"}, headers=BIA).json()
        assert m["grupos"] == [] and m["usuario"] == "bia"
        m = c.get("/optimizer/monitor", params={"por": "usuario"}, headers=ANA).json()
        assert [g["grupo"] for g in m["grupos"]] == ["ana"]
        r = c.get("/optimizer/monitor", params={"usuario": "ana"}, headers=BIA)
        assert r.status_code == 403 and r.json()["code"] == "admin_required"
        # sem OPTIMIZER_ADMIN_TOKEN, a visão global fica desligada
        assert c.get("/optimizer/monitor", headers=BIA | ADMIN).json()["grupos"] == []
    with fabrica() as s:
        assert s.get(ProspectiveAnalysis, uuid.UUID(ident)).owner == "ana"
        assert {r.ip for r in s.scalars(select(OptimizerReservation))} == {"testclient"}
        assert {e.ip for e in s.scalars(select(OptimizerEvent))} == {"testclient"}


def test_b3_visao_global_com_o_token_de_admin(investigacao):
    app, ident, _, _ = investigacao
    with TestClient(_com_admin(app)) as c:
        todas = c.get("/prospective/analyses", headers=BIA | ADMIN).json()
        assert [a["id"] for a in todas] == [ident]
        assert c.get(f"/prospective/analyses/{ident}", headers=BIA | ADMIN).status_code == 200
        m = c.get("/optimizer/monitor", params={"por": "usuario"}, headers=BIA | ADMIN).json()
        assert [g["grupo"] for g in m["grupos"]] == ["ana"] and m["usuario"] is None
        errado = {"X-Iris-Admin": TOKEN + "y"}
        assert c.get("/prospective/analyses", headers=BIA | errado).json() == []


# --- revisão da Sabrina (Fases 4 e 5): M4 contrato SSE e M3 vagas sem prender thread


def test_m4_anteriores_longas_e_rotulo_longo_nao_dao_422(investigacao):
    app, ident, ids, sdk = investigacao
    novo = sdk_em_sequencia(
        _complemento({"texto": "A análise não cobre o agronegócio.", "tipo": "limitacao"})
    )
    sdk.chat = novo.chat
    corpo = _seguinte(
        ident,
        anteriores=[f"pergunta {i} " + "x" * 3000 for i in range(60)],
        foco={"tipo": "trecho", "rotulo": "y" * 800},
    )
    with TestClient(app) as c:
        r = c.post("/conversation/ask", json=corpo, headers=ANA)
    assert r.status_code == 200, r.text[:300]
    assert _eventos(r)[-1]["resposta"]["tipo"] == "complemento"
    prompt = json.dumps(novo.chamadas[0]["messages"], ensure_ascii=False)
    assert "pergunta 59" in prompt and "y" * 501 not in prompt


def test_m4_banco_fora_vira_evento_sse_503(make_settings, tmp_path):
    app = create_app(
        make_settings(storage_dir=tmp_path / "pdfs", deepseek_api_key="proxy-injected")
    )
    with TestClient(app) as c:
        r = c.post("/conversation/ask", json=PRIMEIRA, headers=ANA)
    assert r.status_code == 503 and r.headers["content-type"].startswith("text/event-stream")
    assert json.loads(r.text.strip()[6:])["resposta"]["tipo"] == "erro"


def test_m3_vagas_por_usuario_respondem_ocupado_na_hora(investigacao):
    import threading
    import time

    app, ident, *_ = investigacao
    app.state.settings = app.state.settings.model_copy(
        update={"conversation_max_streams_per_user": 1}
    )
    liberar = threading.Event()
    original = conversa_servico.perguntar

    def lento(pedido, s, **k):
        liberar.wait(10)
        yield from original(pedido, s, **k)

    conversa_servico.perguntar = lento
    try:
        with TestClient(app) as c:
            primeira = threading.Thread(
                target=lambda: c.post("/conversation/ask", json=_seguinte(ident), headers=ANA)
            )
            primeira.start()
            time.sleep(0.5)
            inicio = time.monotonic()
            r = c.post("/conversation/ask", json=_seguinte(ident), headers=ANA)
            demora = time.monotonic() - inicio
            liberar.set()
            primeira.join(10)
    finally:
        conversa_servico.perguntar = original
    assert r.status_code == 429 and demora < 2
    assert _eventos_sem_status(r) == [
        {
            "tipo": "resposta",
            "resposta": {"tipo": "erro", "mensagem": conversa_servico.MENSAGENS["ocupado"]},
        }
    ]


def _eventos_sem_status(r):
    return [json.loads(b[6:]) for b in r.text.split("\n\n") if b]


def test_m3_perguntas_em_curso_nao_prendem_o_pool_de_threads(investigacao):
    """Pool do AnyIO com 2 threads e 4 perguntas paradas no modelo: /health ainda responde."""
    import threading
    import time

    import anyio.to_thread

    app, ident, *_ = investigacao
    liberar = threading.Event()
    original = conversa_servico.perguntar

    def lento(pedido, s, **k):
        liberar.wait(10)
        yield from original(pedido, s, **k)

    conversa_servico.perguntar = lento
    try:
        with TestClient(app) as c:

            def limitar():
                anyio.to_thread.current_default_thread_limiter().total_tokens = 2

            c.portal.call(limitar)
            nomes = ["u1", "u2", "u3", "u4"]
            threads = [
                threading.Thread(
                    target=lambda n=n: c.post(
                        "/conversation/ask", json=_seguinte(ident), headers={"X-Iris-Usuario": n}
                    )
                )
                for n in nomes
            ]
            for t in threads:
                t.start()
            time.sleep(1.0)
            inicio = time.monotonic()
            saude = c.get("/health")
            demora = time.monotonic() - inicio
            liberar.set()
            for t in threads:
                t.join(10)
    finally:
        conversa_servico.perguntar = original
    assert saude.status_code == 200 and demora < 2, demora


def test_b3_anonimos_nao_dividem_dono_cada_ip_e_um(make_settings, tmp_path, limpo, grafo, fabrica):
    """Sem X-Iris-Usuario (o frontend de hoje), o dono é `anonimo@<ip>`: outro IP sem cabeçalho
    não vê a análise, nem na lista, nem pelo id, nem no complemento, nem no Monitor."""
    app = _app(make_settings, tmp_path, sdk_em_sequencia(*_respostas_para_o_grafo()))
    with TestClient(app, client=("10.0.0.1", 5000)) as c:
        ident = _perguntar(c, PRIMEIRA, {})[-1]["resposta"]["investigacaoId"]
        assert c.get(f"/prospective/analyses/{ident}").status_code == 200
        assert [a["id"] for a in c.get("/prospective/analyses").json()] == [ident]
        assert c.get("/optimizer/budget").json()["usuario"] == "anonimo@10.0.0.1"
    with TestClient(app, client=("10.0.0.2", 5000)) as c:
        assert c.get("/prospective/analyses").json() == []
        assert c.get(f"/prospective/analyses/{ident}").status_code == 404
        final = _perguntar(c, _seguinte(ident), {})[-1]["resposta"]
        assert final["mensagem"] == conversa_servico.MENSAGENS["nao_encontrada"]
        assert c.get("/optimizer/monitor").json()["grupos"] == []
        assert c.get("/optimizer/budget").json()["gasto_usd"] == 0
    with fabrica() as s:
        assert s.get(ProspectiveAnalysis, uuid.UUID(ident)).owner == "anonimo@10.0.0.1"


def test_corpo_grande_e_recusado_sem_ler_tudo(make_settings, tmp_path, limpo):
    """Reteste da Sabrina (R1): pelo Content-Length, ou, sem ele, lendo em partes e parando ao
    passar de 1 MB."""
    import asyncio

    from starlette.requests import Request

    from backend.api.routes_conversa import MAXIMO_DO_CORPO, CorpoGrandeDemais, ler_corpo

    with TestClient(_app(make_settings, tmp_path, sdk_em_sequencia())) as c:
        r = c.post(
            "/conversation/ask",
            content=b"x" * (MAXIMO_DO_CORPO + 1),
            headers=ANA | {"content-type": "application/json"},
        )
    assert r.status_code == 413 and r.headers["content-type"].startswith("text/event-stream")
    assert _eventos_sem_status(r)[0]["resposta"]["tipo"] == "erro"

    lidos = []

    async def receber():  # 64 x 64 KiB = 4 MiB, sem Content-Length (transferência em partes)
        lidos.append(1)
        return {"type": "http.request", "body": b"x" * 65536, "more_body": len(lidos) < 64}

    pedido = Request({"type": "http", "method": "POST", "headers": []}, receber)
    with pytest.raises(CorpoGrandeDemais):
        asyncio.run(ler_corpo(pedido))
    assert len(lidos) == MAXIMO_DO_CORPO // 65536 + 1  # parou logo depois de passar do limite


@pytest.mark.parametrize(
    ("status", "trecho"),
    [(402, "sem saldo"), (401, "recusou a chave"), (429, "pedidos demais"), (503, "não respondeu")],
)
def test_erro_do_provedor_diz_o_que_aconteceu(
    status, trecho, make_settings, tmp_path, limpo, grafo, fabrica
):
    def create(**_):
        pedido = httpx.Request("POST", "https://api.exemplo/v1")
        resposta = httpx.Response(status, request=pedido)
        tipo = {
            401: openai.AuthenticationError,
            429: openai.RateLimitError,
            503: openai.InternalServerError,
        }.get(status, openai.APIStatusError)
        raise tipo("falhou", response=resposta, body=None)

    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    with TestClient(_app(make_settings, tmp_path, sdk)) as c:
        final = _perguntar(c, PRIMEIRA)[-1]["resposta"]
        assert final["tipo"] == "erro" and trecho in final["mensagem"], final
        [analise] = c.get("/prospective/analyses", headers=ANA).json()
        assert analise["estado"] == "falhou"
    with fabrica() as s:
        assert all(r.released_at is not None for r in s.scalars(select(OptimizerReservation)))
