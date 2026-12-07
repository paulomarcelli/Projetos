"""Provedor NVIDIA (API compatível com a OpenAI) com roteamento por tarefa e a DeepSeek como reserva
quando a NVIDIA falha (429, 5xx, tempo esgotado). SDK sempre simulado."""

from __future__ import annotations

import httpx
import openai
import pytest
from test_provedores import CHAVE, resposta, sdk_falso

from optimizer.cache import CacheEmMemoria
from optimizer.monitor import MonitorEmMemoria
from optimizer.precos import custo_para_orcamento, tem_preco
from shared.llm.erros import LLMRequestError, LLMUnavailableError
from shared.llm.provedores import criar_cliente

REQ = httpx.Request("POST", "https://integrate.api.nvidia.com/v1/chat/completions")
NEMOTRON = "nvidia/nemotron-3.5-super-vl-120b-a12b"
MISTRAL = "mistralai/mistral-large-4-1t-a52b"


def _settings(make_settings, **extra):
    return make_settings(
        deepseek_api_key="proxy-injected", nvidia_api_key="proxy-injected", **extra
    )


def _cliente(settings, sdk_deepseek, sdk_nvidia):
    monitor = MonitorEmMemoria()
    c = criar_cliente(
        settings, sdk=sdk_deepseek, sdk_nvidia=sdk_nvidia, cache=CacheEmMemoria(), monitor=monitor
    )
    return c, monitor


def _nv(texto="ok", modelo=MISTRAL):
    r = resposta(texto, modelo=modelo, acerto=0, falha=100)
    del r.usage.prompt_cache_hit_tokens, r.usage.prompt_cache_miss_tokens
    return r


def test_configuracao_por_tarefa_e_url_so_https(make_settings):
    s = _settings(make_settings, nvidia_model_extracao=MISTRAL, nvidia_model_resposta="")
    assert s.nvidia_model_extracao == MISTRAL and s.nvidia_model_resposta is None
    assert s.nvidia_base_url == "https://integrate.api.nvidia.com/v1"
    with pytest.raises(ValueError):
        _settings(make_settings, nvidia_base_url="http://integrate.api.nvidia.com/v1")
    assert CHAVE not in repr(_settings(make_settings).model_dump())


def test_sem_modelo_nvidia_tudo_continua_na_deepseek(make_settings):
    ds, nv = sdk_falso(resposta("ds")), sdk_falso(_nv("nv"))
    c, _ = _cliente(_settings(make_settings), ds, nv)
    assert c.completar("oi", tarefa="extracao").texto == "ds"
    assert nv.chamadas == []


def test_tarefa_roteada_vai_para_a_nvidia_com_raciocinio_baixo(make_settings):
    ds, nv = sdk_falso(resposta("ds")), sdk_falso(_nv("nv"))
    c, monitor = _cliente(_settings(make_settings, nvidia_model_extracao=MISTRAL), ds, nv)
    r = c.completar("oi", tarefa="extracao", max_tokens=500, json=True)
    assert (r.texto, r.provedor, r.modelo) == ("nv", "nvidia", MISTRAL)
    pedido = nv.chamadas[0]
    assert pedido["model"] == MISTRAL and pedido["reasoning_effort"] == "low"
    assert pedido["max_tokens"] == 500 and "extra_body" not in pedido
    assert ds.chamadas == []
    e = monitor.eventos[0]
    assert (e.provedor, e.modelo) == ("nvidia", MISTRAL)
    # sem preço documentado: não inventa um preço da NVIDIA; para o orçamento, conta pelo pior
    # preço da tabela (A2 da revisão), nunca US$ 0
    assert not tem_preco("nvidia", MISTRAL)
    assert (
        e.custo_usd
        == pytest.approx(
            custo_para_orcamento("nvidia", MISTRAL, 0, e.tokens_cache_falha, e.tokens_saida)
        )
        and e.custo_usd > 0
    )


def test_nemotron_liga_e_desliga_o_raciocinio_pelo_modelo_de_template(make_settings):
    nv = sdk_falso(_nv("nv", modelo=NEMOTRON))
    s = _settings(make_settings, nvidia_model_extracao=NEMOTRON, nvidia_model_raciocinio=NEMOTRON)
    c, _ = _cliente(s, sdk_falso(resposta()), nv)
    c.completar("a", tarefa="extracao")
    c.completar("b", tarefa="raciocinio")
    assert nv.chamadas[0]["extra_body"] == {"chat_template_kwargs": {"enable_thinking": False}}
    assert nv.chamadas[1]["extra_body"] == {"chat_template_kwargs": {"enable_thinking": True}}
    assert "reasoning_effort" not in nv.chamadas[0]


def test_raciocinio_em_outros_modelos_usa_esforco_alto(make_settings):
    nv = sdk_falso(_nv())
    c, _ = _cliente(
        _settings(make_settings, nvidia_model_raciocinio=MISTRAL), sdk_falso(resposta()), nv
    )
    c.completar("a", tarefa="raciocinio")
    assert nv.chamadas[0]["reasoning_effort"] == "high"


@pytest.mark.parametrize(
    "erro",
    [
        openai.RateLimitError("x", response=httpx.Response(429, request=REQ), body=None),
        openai.InternalServerError("x", response=httpx.Response(503, request=REQ), body=None),
        openai.APITimeoutError(request=REQ),
    ],
)
def test_falha_da_nvidia_cai_na_deepseek(make_settings, erro):
    ds, nv = sdk_falso(resposta("ds")), sdk_falso(erro=erro)
    c, monitor = _cliente(_settings(make_settings, nvidia_model_resposta=MISTRAL), ds, nv)
    r = c.completar("oi", tarefa="resposta")
    assert (r.texto, r.provedor, r.modelo) == ("ds", "deepseek", "deepseek-flash")
    assert [(e.provedor, e.sucesso) for e in monitor.eventos] == [
        ("nvidia", False),
        ("deepseek", True),
    ]


def test_pedido_recusado_nao_cai_na_reserva(make_settings):
    erro = openai.BadRequestError("x", response=httpx.Response(400, request=REQ), body=None)
    ds, nv = sdk_falso(resposta("ds")), sdk_falso(erro=erro)
    c, _ = _cliente(_settings(make_settings, nvidia_model_resposta=MISTRAL), ds, nv)
    with pytest.raises(LLMRequestError):
        c.completar("oi", tarefa="resposta")
    assert ds.chamadas == []


def test_as_duas_fora_levanta_o_erro_da_reserva(make_settings):
    fora = openai.APITimeoutError(request=REQ)
    c, _ = _cliente(
        _settings(make_settings, nvidia_model_resposta=MISTRAL),
        sdk_falso(erro=fora),
        sdk_falso(erro=fora),
    )
    with pytest.raises(LLMUnavailableError):
        c.completar("oi", tarefa="resposta")


def test_resposta_so_com_raciocinio_vira_texto_vazio_e_a_validacao_recusa(make_settings):
    """Como no teste da coordenação: o Nemotron gastou o teto no raciocínio, content=None."""
    r = _nv(None, modelo=NEMOTRON)
    c, _ = _cliente(
        _settings(make_settings, nvidia_model_extracao=NEMOTRON),
        sdk_falso(resposta()),
        sdk_falso(r),
    )

    def validar(texto):
        if not texto:
            raise ValueError("vazio")

    with pytest.raises(ValueError):
        c.completar("oi", tarefa="extracao", validar=validar)


def test_cache_separado_por_modelo_e_a_chave_nunca_aparece(make_settings, caplog):
    nv = sdk_falso(_nv("nv"))
    c, monitor = _cliente(
        _settings(make_settings, nvidia_model_extracao=MISTRAL), sdk_falso(resposta()), nv
    )
    c.completar("oi", tarefa="extracao")
    assert c.completar("oi", tarefa="extracao").de_cache
    assert len(nv.chamadas) == 1
    assert "proxy-injected" not in caplog.text
