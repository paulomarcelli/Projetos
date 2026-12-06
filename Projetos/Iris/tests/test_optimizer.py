"""Esqueleto do IRIS Optimizer: cache versionado, TokenGuard, Monitor e preços."""

from __future__ import annotations

from datetime import UTC, datetime

import pytest

from optimizer.cache import CacheEmMemoria, ChaveDeCache, hash_do_conteudo
from optimizer.monitor import EventoDeChamada, MonitorEmMemoria
from optimizer.precos import custo_estimado, em_horario_de_pico
from optimizer.token_guard import LimitesDeTokens, OrcamentoExcedido

PICO = datetime(2026, 12, 7, 2, tzinfo=UTC)  # segunda-feira, 02:00 UTC


def chave(**extra):
    dados = {
        "tarefa": "extracao",
        "modelo": "deepseek-flash",
        "versao_pipeline": "grafo-v1",
        "conteudo_sha256": hash_do_conteudo("texto"),
    }
    return ChaveDeCache(**(dados | extra))


def test_hash_do_conteudo_estavel_e_sensivel_a_ordem():
    assert hash_do_conteudo("a", "b") == hash_do_conteudo("a", "b")
    assert hash_do_conteudo("a", "b") != hash_do_conteudo("b", "a")
    assert hash_do_conteudo("ab") != hash_do_conteudo("a", "b")  # separador entre partes
    assert hash_do_conteudo({"x": 1, "y": 2}) == hash_do_conteudo({"y": 2, "x": 1})


@pytest.mark.parametrize("campo", ["tarefa", "modelo", "versao_pipeline", "conteudo_sha256"])
def test_qualquer_parte_da_chave_muda_o_digest(campo):
    outro = chave(**{campo: hash_do_conteudo("outro") if campo == "conteudo_sha256" else "outro"})
    assert chave().digest != outro.digest


def test_chave_recusa_hash_invalido():
    with pytest.raises(ValueError):
        chave(conteudo_sha256="nao-e-hash")


def test_cache_em_memoria_guarda_le_e_respeita_o_limite():
    cache = CacheEmMemoria(maximo=2)
    a, b, c = chave(tarefa="a"), chave(tarefa="b"), chave(tarefa="c")
    assert cache.obter(a) is None
    cache.guardar(a, {"texto": "1"})
    cache.guardar(b, {"texto": "2"})
    assert cache.obter(a) == {"texto": "1"}  # a foi usado: b é o mais antigo
    cache.guardar(c, {"texto": "3"})
    assert cache.obter(b) is None
    assert cache.obter(a) == {"texto": "1"} and cache.obter(c) == {"texto": "3"}


def test_cache_devolve_copia():
    cache = CacheEmMemoria()
    cache.guardar(chave(), {"lista": [1]})
    cache.obter(chave())["lista"].append(2)
    assert cache.obter(chave()) == {"lista": [1]}


def test_token_guard_limite_por_chamada_e_orcamento():
    guarda = LimitesDeTokens(max_entrada_por_chamada=100, max_saida_por_chamada=50, orcamento=300)
    guarda.verificar("resposta", entrada_estimada=90, saida_maxima=50)
    with pytest.raises(OrcamentoExcedido, match="entrada"):
        guarda.verificar("resposta", entrada_estimada=101, saida_maxima=10)
    with pytest.raises(OrcamentoExcedido, match="saída"):
        guarda.verificar("resposta", entrada_estimada=10, saida_maxima=51)
    guarda.registrar("resposta", entrada=150, saida=100)
    assert guarda.usados == 250
    with pytest.raises(OrcamentoExcedido, match="orçamento"):
        guarda.verificar("resposta", entrada_estimada=40, saida_maxima=20)


def test_monitor_em_memoria_resume():
    monitor = MonitorEmMemoria()
    base = {"provedor": "deepseek", "modelo": "deepseek-flash", "tarefa": "extracao"}
    monitor.registrar(
        EventoDeChamada(**base, tokens_entrada=100, tokens_saida=20, custo_usd=0.001, duracao_ms=5)
    )
    monitor.registrar(EventoDeChamada(**base, de_cache=True))
    monitor.registrar(EventoDeChamada(**base, sucesso=False, erro="LLMUnavailableError"))
    r = monitor.resumo()
    assert r["chamadas"] == 3 and r["do_cache"] == 1 and r["falhas"] == 1
    assert r["tokens_entrada"] == 100 and r["custo_usd"] == pytest.approx(0.001)


def test_evento_nao_aceita_texto_livre_de_erro_longo():
    e = EventoDeChamada(provedor="p", modelo="m", tarefa="t", erro="x" * 500)
    assert len(e.erro) <= 80


def test_pico_da_deepseek():
    # Pico: 01:00–04:00 e 06:00–10:00 UTC, segunda a sexta.
    assert em_horario_de_pico(datetime(2026, 12, 7, 2, 30, tzinfo=UTC))  # segunda
    assert em_horario_de_pico(datetime(2026, 12, 7, 9, 59, tzinfo=UTC))
    assert not em_horario_de_pico(datetime(2026, 12, 7, 4, 0, tzinfo=UTC))
    assert not em_horario_de_pico(datetime(2026, 12, 7, 12, 0, tzinfo=UTC))
    assert not em_horario_de_pico(datetime(2026, 12, 5, 2, 0, tzinfo=UTC))  # sábado


def test_custo_estimado_deepseek():
    fora = datetime(2026, 12, 7, 12, 0, tzinfo=UTC)
    pico = datetime(2026, 12, 7, 2, 0, tzinfo=UTC)
    # flash fora do pico: acerto 0,003; falha 0,15; saída 0,6 (USD por milhão)
    c = custo_estimado("deepseek", "deepseek-flash", 1_000_000, 1_000_000, 1_000_000, momento=fora)
    assert c == pytest.approx(0.003 + 0.15 + 0.6)
    assert custo_estimado(
        "deepseek", "deepseek-flash", 0, 1_000_000, 0, momento=pico
    ) == pytest.approx(0.3)
    assert custo_estimado(
        "deepseek", "deepseek-v4-pro", 0, 0, 1_000_000, momento=fora
    ) == pytest.approx(1.98)
    assert custo_estimado("openai", "gpt-x", 1, 1, 1) is None  # sem tabela: não inventa
    assert custo_estimado("deepseek", "modelo-novo", 1, 1, 1) is None


def test_teto_de_saida_proprio_por_tarefa():
    from optimizer.token_guard import LimitesDeTokens, OrcamentoExcedido

    g = LimitesDeTokens(
        max_entrada_por_chamada=1000,
        max_saida_por_chamada=16_000,
        max_saida_por_tarefa={"raciocinio": 32_000},
    )
    g.verificar("raciocinio", entrada_estimada=10, saida_maxima=32_000)  # o raciocínio conta
    with pytest.raises(OrcamentoExcedido):
        g.verificar("raciocinio", entrada_estimada=10, saida_maxima=32_001)
    with pytest.raises(OrcamentoExcedido):
        g.verificar("extracao", entrada_estimada=10, saida_maxima=20_000)


def test_guarda_padrao_usa_o_teto_do_raciocinio(make_settings):
    from shared.llm.provedores import guarda_padrao

    g = guarda_padrao(make_settings(llm_max_output_tokens_raciocinio=24_000))
    g.verificar("raciocinio", entrada_estimada=10, saida_maxima=24_000)
    assert g.max_saida == 16_000


def test_modelo_sem_preco_conta_pelo_preco_mais_alto_da_tabela():
    """A2: falha fechada. Sem preço, o orçamento e o teto contam o pior caso, nunca zero."""
    from optimizer.precos import custo_para_orcamento

    pro = custo_estimado("deepseek", "deepseek-v4-pro", 0, 1000, 1000, momento=PICO)
    assert custo_estimado("deepseek", "deepseek-reasoner", 0, 1000, 1000) is None
    assert custo_para_orcamento("deepseek", "deepseek-reasoner", 0, 1000, 1000) == pytest.approx(
        pro
    )
    assert custo_para_orcamento("openai", "gpt-4o-mini", 0, 1000, 1000) == pytest.approx(pro)
    flash = custo_estimado("deepseek", "deepseek-flash", 0, 1000, 1000, momento=PICO)
    assert custo_para_orcamento("deepseek", "deepseek-flash", 0, 1000, 1000, momento=PICO) == flash


def test_cliente_registra_custo_do_modelo_sem_preco(make_settings):
    from test_provedores import resposta, sdk_falso

    from shared.llm.provedores import ClienteLLM, criar_provedor

    s = make_settings(deepseek_api_key="proxy-injected", llm_model_resposta="deepseek-reasoner")
    m = MonitorEmMemoria()
    sdk = sdk_falso(resposta(modelo="deepseek-reasoner"))
    ClienteLLM(criar_provedor(s, sdk=sdk), settings=s, monitor=m).completar("oi")
    assert m.eventos[0].custo_usd and m.eventos[0].custo_usd > 0


def test_teto_do_motor_vale_com_modelo_sem_preco(make_settings):
    from test_prospectiva_motor import CENARIOS, ESTRUTURA, sdk_em_sequencia
    from test_prospectiva_validacao import dossie

    from prospective_engine.motor import MotorProspectivo
    from shared.llm.provedores import ClienteLLM, criar_provedor

    s = make_settings(deepseek_api_key="proxy-injected", llm_model_raciocinio="deepseek-reasoner")
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    motor = MotorProspectivo(
        ClienteLLM(criar_provedor(s, sdk=sdk), settings=s, monitor=MonitorEmMemoria()),
        teto_usd=0.01,
    )
    with pytest.raises(OrcamentoExcedido):
        motor.gerar(dossie())
