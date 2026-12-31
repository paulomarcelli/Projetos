"""Camada de provedores (shared/llm): DeepSeek primeiro, OpenAI mantida. SDK sempre simulado."""

from __future__ import annotations

import json
import logging
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from types import SimpleNamespace

import httpx
import openai
import pytest
from pydantic import SecretStr

from optimizer.cache import CacheEmMemoria, ChaveDeCache, hash_do_conteudo
from optimizer.monitor import MonitorEmMemoria
from optimizer.token_guard import LimitesDeTokens, OrcamentoExcedido
from shared.llm import provedores
from shared.llm.client import (
    LLMAuthenticationError,
    LLMNotConfiguredError,
    LLMRateLimitError,
    LLMSaldoInsuficienteError,
    LLMUnavailableError,
)
from shared.llm.provedores import (
    DEEPSEEK,
    NVIDIA,
    ClienteLLM,
    PedidoLLM,
    ProvedorCompativelOpenAI,
    criar_cliente,
    criar_provedor,
    modelo_da_tarefa,
)
from shared.llm.tokens import estimar_mensagens, estimar_tokens

REQ = httpx.Request("POST", "https://api.deepseek.test/chat/completions")
CHAVE = "sk-CHAVE-MUITO-SECRETA-123"


def sdk_falso(resultado=None, erro=None):
    chamadas: list[dict] = []

    def create(**pedido):
        chamadas.append(pedido)
        if erro is not None:
            raise erro
        return resultado

    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    sdk.chamadas = chamadas
    return sdk


def resposta(texto="ok", modelo="deepseek-flash", entrada=100, saida=10, acerto=60, falha=40):
    return SimpleNamespace(
        model=modelo,
        choices=[SimpleNamespace(message=SimpleNamespace(content=texto))],
        usage=SimpleNamespace(
            prompt_tokens=entrada,
            completion_tokens=saida,
            prompt_cache_hit_tokens=acerto,
            prompt_cache_miss_tokens=falha,
            completion_tokens_details=SimpleNamespace(reasoning_tokens=0),
        ),
    )


# ---------------------------------------------------------------- configuração


def test_padrao_e_deepseek_com_modelos_por_tarefa(make_settings):
    s = make_settings()
    assert s.llm_provider == "deepseek"
    assert s.deepseek_base_url == "https://api.deepseek.com"
    assert modelo_da_tarefa(s, "extracao") == "deepseek-flash"
    assert modelo_da_tarefa(s, "resposta") == "deepseek-flash"
    assert modelo_da_tarefa(s, "raciocinio") == "deepseek-v4-pro"
    assert not s.llm_configured


def test_modelo_por_tarefa_configuravel(make_settings):
    s = make_settings(llm_model_extracao="deepseek-v4-pro")
    assert modelo_da_tarefa(s, "extracao") == "deepseek-v4-pro"
    with pytest.raises(ValueError):
        modelo_da_tarefa(s, "tarefa-inexistente")


def test_openai_usa_o_modelo_da_openai_por_padrao(make_settings):
    s = make_settings(llm_provider="openai", openai_api_key="x", openai_model="gpt-teste")
    assert s.llm_configured
    assert modelo_da_tarefa(s, "raciocinio") == "gpt-teste"


def test_llm_configured_segue_o_provedor(make_settings):
    assert make_settings(deepseek_api_key="proxy-injected").llm_configured
    assert not make_settings(openai_api_key="x").llm_configured  # provedor padrão é DeepSeek


def test_repr_nao_mostra_a_chave_da_deepseek(make_settings):
    s = make_settings(deepseek_api_key=CHAVE)
    assert CHAVE not in f"{s!r} {s}"


# ---------------------------------------------------------------- estimativa de tokens


def test_estimativa_de_tokens():
    assert estimar_tokens("") == 0
    # documentação da DeepSeek: ~0,3 token por caractere latino, ~0,6 por caractere chinês
    assert estimar_tokens("a" * 1000) == 300
    assert estimar_tokens("中" * 100) == 60
    msgs = [{"role": "system", "content": "a" * 100}, {"role": "user", "content": "b" * 100}]
    assert estimar_mensagens(msgs) == 30 + 30 + 2 * 4


# ---------------------------------------------------------------- provedor DeepSeek


def test_deepseek_monta_o_pedido(make_settings):
    sdk = sdk_falso(resposta("feito"))
    prov = criar_provedor(make_settings(deepseek_api_key=CHAVE), sdk=sdk)
    r = prov.completar(
        PedidoLLM(mensagens=[{"role": "user", "content": "oi"}], max_tokens=50, json=True),
        modelo="deepseek-flash",
        pensar=False,
    )
    pedido = sdk.chamadas[0]
    assert pedido["model"] == "deepseek-flash"
    assert pedido["max_tokens"] == 50 and "max_completion_tokens" not in pedido
    assert pedido["response_format"] == {"type": "json_object"}
    assert pedido["extra_body"] == {"thinking": {"type": "disabled"}}
    assert r.texto == "feito" and r.tokens_cache_acerto == 60 and r.tokens_cache_falha == 40


def test_openai_usa_max_completion_tokens_e_sem_thinking(make_settings):
    sdk = sdk_falso(resposta(modelo="gpt-x", acerto=None, falha=None))
    prov = criar_provedor(make_settings(llm_provider="openai", openai_api_key="x"), sdk=sdk)
    prov.completar(
        PedidoLLM(mensagens=[{"role": "user", "content": "oi"}], max_tokens=50),
        modelo="gpt-x",
        pensar=False,
    )
    pedido = sdk.chamadas[0]
    assert pedido["max_completion_tokens"] == 50
    assert "extra_body" not in pedido


def test_sem_chave_erro_claro(make_settings):
    with pytest.raises(LLMNotConfiguredError, match="DEEPSEEK_API_KEY"):
        criar_provedor(make_settings())


def resposta_http(status):
    return httpx.Response(status, request=REQ)


@pytest.mark.parametrize(
    ("erro", "esperado"),
    [
        (
            openai.AuthenticationError(
                f"Authentication Fails, key {CHAVE}", response=resposta_http(401), body=None
            ),
            LLMAuthenticationError,
        ),
        (
            openai.APIStatusError("Insufficient Balance", response=resposta_http(402), body=None),
            LLMSaldoInsuficienteError,
        ),
        (openai.RateLimitError("x", response=resposta_http(429), body=None), LLMRateLimitError),
    ],
)
def test_erros_traduzidos_sem_vazar_a_chave(make_settings, erro, esperado, caplog):
    prov = criar_provedor(make_settings(deepseek_api_key=CHAVE), sdk=sdk_falso(erro=erro))
    caplog.set_level(logging.DEBUG)
    with pytest.raises(esperado) as capturado:
        prov.completar(PedidoLLM(mensagens=[{"role": "user", "content": "oi"}]), modelo="m")
    assert "DeepSeek" in str(capturado.value)
    assert CHAVE not in str(capturado.value)
    assert CHAVE not in caplog.text


# ---------------------------------------------------------------- cliente com o Optimizer


def cliente(make_settings, sdk, **extra):
    s = make_settings(deepseek_api_key=CHAVE)
    monitor = MonitorEmMemoria()
    c = ClienteLLM(
        criar_provedor(s, sdk=sdk),
        settings=s,
        cache=extra.get("cache", CacheEmMemoria()),
        guarda=extra.get(
            "guarda", LimitesDeTokens(max_entrada_por_chamada=10_000, max_saida_por_chamada=4000)
        ),
        monitor=monitor,
    )
    return c, monitor


def test_cliente_registra_no_monitor_com_custo(make_settings):
    sdk = sdk_falso(resposta())
    c, monitor = cliente(make_settings, sdk)
    r = c.completar("pergunta", tarefa="resposta", system="seja breve", max_tokens=100)
    assert r.texto == "ok"
    ev = monitor.eventos[0]
    assert ev.provedor == "deepseek" and ev.modelo == "deepseek-flash" and ev.tarefa == "resposta"
    assert ev.tokens_cache_acerto == 60 and ev.custo_usd is not None and ev.custo_usd > 0
    assert sdk.chamadas[0]["messages"][0] == {"role": "system", "content": "seja breve"}


def test_cache_evita_segunda_chamada_e_muda_com_a_versao(make_settings):
    sdk = sdk_falso(resposta("primeira"))
    c, monitor = cliente(make_settings, sdk)
    a = c.completar("mesmo texto", tarefa="extracao", versao_pipeline="v1", max_tokens=50)
    b = c.completar("mesmo texto", tarefa="extracao", versao_pipeline="v1", max_tokens=50)
    assert a.texto == b.texto == "primeira" and len(sdk.chamadas) == 1
    assert monitor.eventos[1].de_cache
    c.completar("mesmo texto", tarefa="extracao", versao_pipeline="v2", max_tokens=50)
    assert len(sdk.chamadas) == 2


def test_raciocinio_liga_thinking_e_usa_o_pro(make_settings):
    sdk = sdk_falso(resposta(modelo="deepseek-v4-pro"))
    c, _ = cliente(make_settings, sdk)
    c.completar("cenários", tarefa="raciocinio", max_tokens=100, usar_cache=False)
    assert sdk.chamadas[0]["model"] == "deepseek-v4-pro"
    assert sdk.chamadas[0]["extra_body"] == {"thinking": {"type": "enabled"}}


def test_esforco_diz_quanto_pensar_e_so_vale_para_quem_pensa(make_settings):
    sdk = sdk_falso(resposta())
    c, _ = cliente(make_settings, sdk)
    for tarefa, esforco in (("raciocinio", "low"), ("raciocinio", None), ("resposta", "low")):
        c.completar("oi", tarefa=tarefa, max_tokens=100, usar_cache=False, esforco=esforco)
    assert [p.get("reasoning_effort") for p in sdk.chamadas] == ["low", None, None]


def test_esforco_entra_na_chave_do_cache_sem_perder_o_que_ja_estava_guardado(make_settings):
    cache = CacheEmMemoria()
    antes = hash_do_conteudo([{"role": "user", "content": "cenários"}], 100, False, True)
    guardada = ChaveDeCache("raciocinio", "deepseek-v4-pro", "v1", antes)
    cache.guardar(guardada, {"texto": "de antes", "modelo": "deepseek-v4-pro"})
    sdk = sdk_falso(resposta("nova", modelo="deepseek-v4-pro"))
    c, _ = cliente(make_settings, sdk, cache=cache)
    textos = [
        c.completar(
            "cenários", tarefa="raciocinio", max_tokens=100, versao_pipeline="v1", esforco=esforco
        ).texto
        for esforco in (None, "low", "low")
    ]
    assert textos == ["de antes", "nova", "nova"] and len(sdk.chamadas) == 1


def test_token_guard_barra_antes_de_chamar(make_settings):
    sdk = sdk_falso(resposta())
    c, monitor = cliente(
        make_settings,
        sdk,
        guarda=LimitesDeTokens(max_entrada_por_chamada=10, max_saida_por_chamada=100),
    )
    with pytest.raises(OrcamentoExcedido):
        c.completar("x" * 1000, tarefa="resposta", max_tokens=10)
    assert sdk.chamadas == []
    assert monitor.eventos[0].sucesso is False and monitor.eventos[0].erro == "OrcamentoExcedido"


def test_falha_do_provedor_registrada_sem_texto(make_settings):
    erro = openai.RateLimitError(f"limit {CHAVE}", response=resposta_http(429), body=None)
    c, monitor = cliente(make_settings, sdk_falso(erro=erro))
    with pytest.raises(LLMRateLimitError):
        c.completar("oi", tarefa="resposta", max_tokens=10)
    assert monitor.eventos[0].erro == "LLMRateLimitError"


# ---------------------------------------------------------------- a chamada longa e cara


@pytest.fixture
def servidor(monkeypatch):
    """Um provedor de verdade em 127.0.0.1, com o SDK de verdade: é ele que repete sozinho.

    `roteiro`: o que fazer em cada pedido. Um número é o status HTTP; "mudo" segura a resposta;
    "cai" manda o status 200 e uma linha em branco, como a DeepSeek enquanto pensa, e desliga."""
    pedidos: list[dict] = []
    roteiro: list = []
    solta = threading.Event()

    class Atende(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_POST(self):
            pedidos.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            passo = roteiro.pop(0)
            corpo = json.dumps(
                {
                    "id": "1",
                    "object": "chat.completion",
                    "created": 1,
                    "model": pedidos[-1]["model"],
                    "choices": [
                        {
                            "index": 0,
                            "finish_reason": "stop",
                            "message": {"role": "assistant", "content": "ok"},
                        }
                    ],
                    "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
                }
            ).encode()
            if passo == "mudo":
                solta.wait(5)
                return
            self.send_response(200 if passo == "cai" else passo)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(corpo) + 1))
            self.end_headers()
            self.wfile.write(b"\n" if passo == "cai" else b"\n" + corpo)

    monkeypatch.setenv("NO_PROXY", "127.0.0.1")
    monkeypatch.setattr("openai._base_client.BaseClient._calculate_retry_timeout", lambda *a: 0)
    monkeypatch.setattr(provedores, "ESPERA_ENTRE_TENTATIVAS", 0)
    http = ThreadingHTTPServer(("127.0.0.1", 0), Atende)
    http.daemon_threads = True
    threading.Thread(target=http.serve_forever, daemon=True).start()

    def provedor(*passos, perfil=DEEPSEEK, timeout=5.0, porta=http.server_port):
        roteiro[:] = passos
        pedidos.clear()
        return ProvedorCompativelOpenAI(
            perfil,
            SecretStr("proxy-injected"),
            base_url=f"http://127.0.0.1:{porta}",
            timeout=timeout,
            max_retries=2,
        )

    yield SimpleNamespace(provedor=provedor, pedidos=pedidos)
    solta.set()
    http.shutdown()
    http.server_close()


PEDIDO = PedidoLLM([{"role": "user", "content": "x"}], max_tokens=10)


@pytest.mark.parametrize("passo", ["cai", "mudo", 504])
def test_chamada_que_pensa_nunca_se_repete_depois_de_chegar_ao_provedor(
    servidor, monkeypatch, passo
):
    """O SDK repetia sozinho, até duas vezes, uma chamada de US$ 0,06 que podia já ter sido cobrada;
    só a última entrava na conta."""
    monkeypatch.setattr(provedores, "SILENCIO_AO_PENSAR", 0.3)
    provedor = servidor.provedor(passo, 200, 200, timeout=0.3)
    with pytest.raises(LLMUnavailableError) as erro:
        provedor.completar(PEDIDO, modelo="deepseek-v4-pro", pensar=True)
    assert len(servidor.pedidos) == 1
    assert erro.value.pode_ter_cobrado


def test_chamada_que_pensa_se_repete_quando_foi_recusada_na_porta(servidor):
    provedor = servidor.provedor(503, 429, 200)
    assert provedor.completar(PEDIDO, modelo="deepseek-v4-pro", pensar=True).texto == "ok"
    assert len(servidor.pedidos) == 3
    provedor = servidor.provedor(503, 503, 503, 200)
    with pytest.raises(LLMUnavailableError) as erro:
        provedor.completar(PEDIDO, modelo="deepseek-v4-pro", pensar=True)
    assert len(servidor.pedidos) == 3 and not erro.value.pode_ter_cobrado


def test_provedor_fora_do_ar_nao_conta_como_cobrado(servidor):
    provedor = servidor.provedor(porta=9)  # porta sem ninguém: o pedido nem sai
    for pensar in (True, False):
        with pytest.raises(LLMUnavailableError) as erro:
            provedor.completar(PEDIDO, modelo="deepseek-v4-pro", pensar=pensar)
        assert not erro.value.pode_ter_cobrado


def test_pensar_aguenta_o_silencio_que_a_deepseek_faz(servidor):
    """Ela manda uma linha em branco por minuto; com 120 s, perder uma parecia queda."""
    assert provedores.SILENCIO_AO_PENSAR >= 300
    provedor = servidor.provedor(timeout=120.0)
    assert provedor._sdk.timeout == 120.0 and provedor._sdk.max_retries == 2
    assert (provedor._sdk_que_pensa.timeout, provedor._sdk_que_pensa.max_retries) == (300.0, 0)
    # A NVIDIA tem reserva: demorou, a chamada vai para a DeepSeek no tempo dela.
    assert servidor.provedor(perfil=NVIDIA, timeout=120.0)._sdk_que_pensa.timeout == 120.0


def test_chamada_curta_continua_repetindo_sozinha(servidor):
    provedor = servidor.provedor("cai", 503, 200)
    assert provedor.completar(PEDIDO, modelo="deepseek-flash").texto == "ok"
    assert len(servidor.pedidos) == 3


def test_resposta_que_se_perdeu_conta_o_maximo_no_orcamento(make_settings, monkeypatch):
    """Sem saber se foi cobrada, o orçamento do dia supõe que sim: tentar de novo não é de graça."""
    monkeypatch.setattr("optimizer.precos.em_horario_de_pico", lambda momento: True)
    perdida = openai.APITimeoutError(request=REQ)
    c, monitor = cliente(make_settings, sdk_falso(erro=perdida))
    with pytest.raises(LLMUnavailableError):
        c.completar("x" * 1000, tarefa="raciocinio", max_tokens=1000)
    (evento,) = monitor.eventos
    assert not evento.sucesso and (evento.tokens_entrada, evento.tokens_saida) == (304, 1000)
    assert evento.custo_usd == pytest.approx((304 * 1.32 + 1000 * 3.96) / 1e6)
    recusada = openai.RateLimitError("limite", response=resposta_http(429), body=None)
    c, monitor = cliente(make_settings, sdk_falso(erro=recusada))
    with pytest.raises(LLMRateLimitError):
        c.completar("x" * 1000, tarefa="raciocinio", max_tokens=1000)
    assert not monitor.eventos[0].custo_usd and monitor.eventos[0].tokens_saida == 0


def test_resposta_cortada_pelo_tamanho_sai_marcada(make_settings):
    inteira, cortada = resposta(), resposta()
    inteira.choices[0].finish_reason = "stop"
    cortada.choices[0].finish_reason = "length"
    for devolvida, marca in ((inteira, None), (cortada, True), (resposta(), None)):
        c, _ = cliente(make_settings, sdk_falso(devolvida))
        assert c.completar("x", max_tokens=10).extras.get("cortada") is marca


def test_cliente_cumpre_o_protocolo_antigo(make_settings):
    c, _ = cliente(make_settings, sdk_falso(resposta("compat")))
    r = c.complete("oi", system="s", max_output_tokens=5)
    assert r.text == "compat" and r.input_tokens == 100


def test_criar_cliente_sem_chave(make_settings):
    with pytest.raises(LLMNotConfiguredError):
        criar_cliente(make_settings())


# ---------------------------------------------------------------- Catalysts


def test_catalysts_usa_endereco_e_modelo_proprios(make_settings):
    s = make_settings(llm_provider="catalysts", catalysts_api_key="x")
    assert s.llm_configured
    assert s.catalysts_base_url == "https://api-mytokenscata.online/v1"
    assert all(modelo_da_tarefa(s, t) == "gpt-5.6-terra" for t in ("extracao", "raciocinio"))
    assert (
        modelo_da_tarefa(
            make_settings(llm_provider="catalysts", catalysts_model="gpt-6-sol"), "resposta"
        )
        == "gpt-6-sol"
    )
    assert not make_settings(llm_provider="catalysts", openai_api_key="x").llm_configured


def test_catalysts_exige_https(make_settings):
    with pytest.raises(ValueError, match="https"):
        make_settings(llm_provider="catalysts", catalysts_base_url="http://revenda.exemplo/v1")


def test_catalysts_sem_chave_erro_claro(make_settings):
    with pytest.raises(LLMNotConfiguredError, match="CATALYSTS_API_KEY"):
        criar_provedor(make_settings(llm_provider="catalysts"))


def test_catalysts_monta_o_pedido_com_max_tokens_e_sem_thinking(make_settings):
    sdk = sdk_falso(resposta(modelo="gpt-5.6-terra"))
    prov = criar_provedor(make_settings(llm_provider="catalysts", catalysts_api_key="x"), sdk=sdk)
    prov.completar(
        PedidoLLM(mensagens=[{"role": "user", "content": "oi"}], max_tokens=50),
        modelo="gpt-5.6-terra",
        pensar=True,
    )
    pedido = sdk.chamadas[0]
    assert pedido["max_tokens"] == 50 and "max_completion_tokens" not in pedido
    assert "extra_body" not in pedido and "reasoning_effort" not in pedido


def test_usage_zerado_vira_estimativa_e_entra_no_custo(make_settings):
    zerado = resposta(
        texto="resposta com algum texto",
        modelo="gpt-5.6-terra",
        entrada=0,
        saida=0,
        acerto=None,
        falha=None,
    )
    sdk = sdk_falso(zerado)
    s = make_settings(llm_provider="catalysts", catalysts_api_key="x")
    monitor = MonitorEmMemoria()
    c = criar_cliente(s, sdk=sdk, monitor=monitor)
    r = c.completar("pergunta da análise", tarefa="resposta", usar_cache=False)
    mensagens = [{"role": "user", "content": "pergunta da análise"}]
    assert r.tokens_entrada == estimar_mensagens(mensagens)
    assert r.tokens_saida == estimar_tokens("resposta com algum texto")
    assert r.extras.get("tokens_estimados") is True
    ev = monitor.eventos[0]
    assert ev.provedor == "catalysts" and ev.tokens_entrada > 0 and ev.tokens_saida > 0
    assert ev.custo_usd is not None and ev.custo_usd > 0


def test_usage_real_nao_e_substituido(make_settings):
    sdk = sdk_falso(resposta(entrada=100, saida=10))
    prov = criar_provedor(make_settings(), sdk=sdk)
    r = prov.completar(
        PedidoLLM(mensagens=[{"role": "user", "content": "oi"}]), modelo="deepseek-flash"
    )
    assert (r.tokens_entrada, r.tokens_saida) == (100, 10)
    assert "tokens_estimados" not in r.extras


def test_entrada_toda_servida_do_cache_nao_e_cobrada_duas_vezes(make_settings):
    sdk = sdk_falso(resposta(entrada=2000, saida=100, acerto=2000, falha=0))
    c, monitor = cliente(make_settings, sdk)
    r = c.completar("oi")
    assert (r.tokens_cache_acerto, r.tokens_cache_falha) == (2000, 0)
    assert monitor.eventos[0].tokens_cache_falha == 0
