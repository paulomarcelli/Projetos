# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Optimizer completo (Fase 5) com PostgreSQL: eventos do Monitor no banco, orçamento por usuário
com reserva (inclusive concorrente) e o agregado da rota do Monitor."""

from __future__ import annotations

import os
import threading
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select, text
from test_grafo_temporal_db import banco, fabrica

from database.models import OptimizerEvent, OptimizerReservation
from optimizer import monitor_bd
from optimizer.monitor import EventoDeChamada
from optimizer.monitor_bd import MonitorNoBanco, agregar
from optimizer.orcamento import PRAZO_DA_RESERVA, Orcamento, usuario_valido
from optimizer.token_guard import OrcamentoExcedido

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]
AGORA = datetime(2026, 12, 6, 15, tzinfo=UTC)


@pytest.fixture
def limpo(banco):
    sql = "TRUNCATE optimizer_events, optimizer_reservations"
    with banco.begin() as conn:
        conn.execute(text(sql))
    yield banco
    with banco.begin() as conn:
        conn.execute(text(sql))


def _evento(custo, **extra):
    base = dict(
        provedor="deepseek",
        modelo="deepseek-flash",
        tarefa="resposta",
        tokens_entrada=100,
        tokens_saida=10,
        custo_usd=custo,
        momento=AGORA - timedelta(hours=1),
    )
    return EventoDeChamada(**base | extra)


def test_monitor_no_banco_grava_numeros_com_usuario_e_origem(limpo, fabrica):
    MonitorNoBanco(fabrica, usuario="ana", origem="conversa").registrar(_evento(0.01))
    with fabrica() as s:
        e = s.scalars(select(OptimizerEvent)).one()
    assert (e.user_id, e.origin, e.task, e.model) == (
        "ana",
        "conversa",
        "resposta",
        "deepseek-flash",
    )
    assert e.cost_usd == pytest.approx(0.01) and e.success and e.input_tokens == 100


def test_monitor_no_banco_nao_derruba_a_chamada_se_o_banco_cair():
    def fabrica_quebrada():
        raise RuntimeError("banco fora")

    MonitorNoBanco(fabrica_quebrada, usuario="ana", origem="x").registrar(_evento(0.01))


def test_situacao_soma_o_dia_utc_do_usuario_e_o_global(limpo, fabrica):
    MonitorNoBanco(fabrica, usuario="ana", origem="x").registrar(_evento(0.10))
    MonitorNoBanco(fabrica, usuario="ana", origem="x").registrar(
        _evento(0.50, momento=AGORA - timedelta(days=1))  # ontem: não conta
    )
    MonitorNoBanco(fabrica, usuario="bia", origem="x", ip="10.0.0.2").registrar(_evento(0.20))
    o = Orcamento(fabrica, limite_usuario_usd=1.0, limite_global_usd=5.0, agora=lambda: AGORA)
    s = o.situacao("ana")
    assert s["gasto_usd"] == pytest.approx(0.10)
    assert s["gasto_global_usd"] == pytest.approx(0.30)
    assert s["disponivel_usd"] == pytest.approx(0.90)
    assert s["dia"] == "2026-12-06"


def test_reserva_respeita_o_limite_do_usuario_e_o_global(limpo, fabrica):
    o = Orcamento(fabrica, limite_usuario_usd=1.0, limite_global_usd=1.5, agora=lambda: AGORA)
    r1 = o.reservar("ana", 0.8, origem="conversa", ip="10.0.0.1")
    with pytest.raises(OrcamentoExcedido, match="sua cota de IA"):
        o.reservar("ana", 0.3, origem="conversa", ip="10.0.0.1")
    o.reservar("bia", 0.6, origem="conversa", ip="10.0.0.2")
    with pytest.raises(OrcamentoExcedido, match="cota de IA da Iris"):
        o.reservar("caio", 0.2, origem="conversa", ip="10.0.0.3")
    o.liberar(r1)
    o.reservar("caio", 0.2, origem="conversa", ip="10.0.0.3")  # liberou espaço


def test_reserva_esquecida_ha_mais_que_o_prazo_nao_conta(limpo, fabrica):
    o = Orcamento(fabrica, limite_usuario_usd=1.0, limite_global_usd=5.0, agora=lambda: AGORA)
    o.reservar("ana", 0.9, origem="conversa")
    depois = Orcamento(
        fabrica,
        limite_usuario_usd=1.0,
        limite_global_usd=5.0,
        agora=lambda: AGORA + PRAZO_DA_RESERVA + timedelta(minutes=1),
    )
    depois.reservar("ana", 0.9, origem="conversa")


def test_reservas_simultaneas_nao_passam_juntas_do_limite(limpo, fabrica):
    o = Orcamento(fabrica, limite_usuario_usd=1.0, limite_global_usd=5.0, agora=lambda: AGORA)
    barreira, resultados = threading.Barrier(4), []

    def tentar():
        barreira.wait()
        try:
            o.reservar("ana", 0.6, origem="conversa")
            resultados.append("ok")
        except OrcamentoExcedido:
            resultados.append("recusada")

    threads = [threading.Thread(target=tentar) for _ in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sorted(resultados) == ["ok", "recusada", "recusada", "recusada"]
    with fabrica() as s:
        assert len(s.scalars(select(OptimizerReservation)).all()) == 1


@pytest.mark.parametrize(
    ("bruto", "esperado"),
    [(None, "anonimo"), ("", "anonimo"), ("ana.silva-01", "ana.silva-01")],
)
def test_usuario_do_cabecalho(bruto, esperado):
    assert usuario_valido(bruto) == esperado


@pytest.mark.parametrize("bruto", ["a b", "x" * 65, "ana;drop", "ána"])
def test_usuario_invalido(bruto):
    with pytest.raises(ValueError):
        usuario_valido(bruto)


def test_agregado_do_monitor_por_tarefa_e_periodo(limpo, fabrica):
    m = MonitorNoBanco(fabrica, usuario="ana", origem="conversa")
    m.registrar(_evento(0.01))
    m.registrar(_evento(0.0, de_cache=True))
    m.registrar(_evento(None, sucesso=False, erro="LLMUnavailableError"))
    m.registrar(_evento(0.05, tarefa="raciocinio", modelo="deepseek-v4-pro"))
    with fabrica() as s:
        linhas = agregar(s, por="tarefa", desde=AGORA - timedelta(days=1), ate=AGORA)
    por = {x["grupo"]: x for x in linhas}
    assert por["resposta"]["chamadas"] == 3 and por["resposta"]["do_cache"] == 1
    assert por["resposta"]["falhas"] == 1 and por["resposta"]["custo_usd"] == pytest.approx(0.01)
    assert por["raciocinio"]["custo_usd"] == pytest.approx(0.05)
    with fabrica() as s:
        assert agregar(s, por="dia", desde=AGORA, ate=AGORA + timedelta(hours=1)) == []
    with pytest.raises(ValueError), fabrica() as s:
        agregar(s, por="senha")


# --- revisão da Sabrina (Fases 4 e 5): M2 limite por IP e B5 gasto que escapava


def test_m2_trocar_o_nome_no_mesmo_ip_nao_multiplica_o_limite(limpo, fabrica):
    o = Orcamento(fabrica, limite_usuario_usd=1.0, limite_global_usd=5.0, agora=lambda: AGORA)
    for nome in "abcd":
        o.reservar(nome, 0.25, origem="t", ip="10.0.0.9")
    with pytest.raises(OrcamentoExcedido, match="sua rede"):
        o.reservar("e", 0.25, origem="t", ip="10.0.0.9")
    o.reservar("e", 0.25, origem="t", ip="10.0.0.10")  # outro IP passa


def test_m2_limite_por_ip_configuravel_e_gasto_do_ip_conta(limpo, fabrica):
    MonitorNoBanco(fabrica, usuario="ana", origem="x", ip="10.0.0.9").registrar(_evento(0.30))
    o = Orcamento(
        fabrica,
        limite_usuario_usd=1.0,
        limite_global_usd=5.0,
        limite_ip_usd=0.5,
        agora=lambda: AGORA,
    )
    with pytest.raises(OrcamentoExcedido, match="sua rede"):
        o.reservar("bia", 0.25, origem="t", ip="10.0.0.9")
    o.reservar("bia", 0.15, origem="t", ip="10.0.0.9")
    with fabrica() as s:
        assert s.scalars(select(OptimizerReservation.ip)).one() == "10.0.0.9"


def test_o_disponivel_conta_o_limite_da_rede_e_o_aviso_diz_quando_volta(limpo, fabrica):
    o = Orcamento(
        fabrica,
        limite_usuario_usd=1.0,
        limite_global_usd=5.0,
        limite_ip_usd=0.5,
        agora=lambda: AGORA,
    )
    o.reservar("ana", 0.4, origem="t", ip="10.0.0.9")
    assert o.situacao("bia", ip="10.0.0.9")["disponivel_usd"] == pytest.approx(0.1)
    assert o.situacao("bia", ip="10.0.0.1")["disponivel_usd"] == pytest.approx(0.5)
    with pytest.raises(OrcamentoExcedido) as erro:
        o.reservar("bia", 0.25, origem="t", ip="10.0.0.9")
    assert str(erro.value) == (
        "A cota de IA da sua rede para hoje (US$ 0,50) não chega para esta pergunta. "
        "Ela recomeça às 21h de Brasília."
    )


def test_b5_reserva_dura_mais_que_a_geracao():
    from prospective_engine.armazenamento import PRAZO_DA_GERACAO

    assert PRAZO_DA_RESERVA > PRAZO_DA_GERACAO


def test_b5_evento_que_o_banco_recusou_fica_pendente_e_conta_no_orcamento(limpo, fabrica):
    monitor_bd.PENDENTES.clear()
    estado = {"fora": True}

    def fabrica_instavel():
        if estado["fora"]:
            raise RuntimeError("banco fora")
        return fabrica()

    MonitorNoBanco(fabrica_instavel, usuario="ana", origem="x").registrar(_evento(0.95))
    assert len(monitor_bd.PENDENTES) == 1
    o = Orcamento(fabrica, limite_usuario_usd=1.0, limite_global_usd=5.0, agora=lambda: AGORA)
    assert o.situacao("ana")["gasto_usd"] == pytest.approx(0.95)
    with pytest.raises(OrcamentoExcedido, match="sua cota de IA"):
        o.reservar("ana", 0.1, origem="t", ip="10.0.0.1")
    estado["fora"] = False
    MonitorNoBanco(fabrica_instavel, usuario="ana", origem="x").registrar(_evento(0.01))
    assert monitor_bd.PENDENTES == []
    with fabrica() as s:
        assert len(s.scalars(select(OptimizerEvent)).all()) == 2
    assert o.situacao("ana")["gasto_usd"] == pytest.approx(0.96)


def test_b6_cli_e_coletor_gravam_o_gasto_no_banco(limpo, fabrica, make_settings):
    """O grafo (coletor e CLI) e a CLI `gerar` não reservam (têm o --teto-usd), mas o gasto vai
    para `optimizer_events` e entra no limite global do dia."""
    from daily_intelligence.servicos import extrator_ou_nada
    from optimizer.monitor_bd import MonitorComBanco

    m = MonitorComBanco(fabrica, usuario="sistema", origem="cli:gerar")
    m.registrar(_evento(0.02))
    assert len(m.eventos) == 1
    with fabrica() as s:
        e = s.scalars(select(OptimizerEvent)).one()
    assert (e.user_id, e.origin, e.ip) == ("sistema", "cli:gerar", "local")
    o = Orcamento(fabrica, limite_usuario_usd=1.0, limite_global_usd=5.0, agora=lambda: AGORA)
    assert o.situacao("ana")["gasto_global_usd"] == pytest.approx(0.02)

    settings = make_settings(deepseek_api_key="proxy-injected")
    extrator = extrator_ou_nada(settings, fabrica)
    assert isinstance(extrator.cliente.monitor, MonitorComBanco)
    assert extrator.cliente.monitor.origem == "grafo"
