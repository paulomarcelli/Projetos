"""Modelos da LangChain criados pela camada de provedores (sem rede)."""

from __future__ import annotations

import pytest
from langchain_core.messages import AIMessage
from langchain_core.outputs import ChatGeneration, LLMResult

from optimizer.monitor import MonitorEmMemoria
from shared.llm.client import LLMNotConfiguredError
from shared.llm.langchain import MonitorDaLangChain, criar_chat

CHAVE = "sk-CHAVE-LANGCHAIN"


def test_chat_deepseek_por_tarefa(make_settings):
    s = make_settings(deepseek_api_key=CHAVE)
    chat = criar_chat(s, tarefa="extracao")
    assert chat.model_name == "deepseek-flash"
    assert chat.openai_api_base == "https://api.deepseek.com"
    assert chat.extra_body == {"thinking": {"type": "disabled"}}
    pro = criar_chat(s, tarefa="raciocinio")
    assert pro.model_name == "deepseek-v4-pro"
    assert pro.extra_body == {"thinking": {"type": "enabled"}}
    assert CHAVE not in repr(chat)


def test_chat_openai_sem_thinking(make_settings):
    chat = criar_chat(make_settings(llm_provider="openai", openai_api_key="x", openai_model="g"))
    assert chat.model_name == "g" and not chat.extra_body


def test_sem_chave(make_settings):
    with pytest.raises(LLMNotConfiguredError):
        criar_chat(make_settings())


def test_monitor_recebe_o_uso_da_resposta():
    monitor = MonitorEmMemoria()
    cb = MonitorDaLangChain(monitor, provedor="deepseek", modelo="deepseek-flash", tarefa="resumo")
    cb.on_llm_start({}, ["x"])
    cb.on_llm_end(
        LLMResult(
            generations=[[ChatGeneration(message=AIMessage(content="ok"))]],
            llm_output={
                "token_usage": {
                    "prompt_tokens": 120,
                    "completion_tokens": 30,
                    "prompt_cache_hit_tokens": 100,
                    "prompt_cache_miss_tokens": 20,
                },
                "model_name": "deepseek-flash",
            },
        )
    )
    ev = monitor.eventos[0]
    assert ev.tokens_entrada == 120 and ev.tokens_cache_acerto == 100 and ev.custo_usd > 0
    cb.on_llm_error(RuntimeError("falhou com sk-x"))
    assert monitor.eventos[1].sucesso is False and monitor.eventos[1].erro == "RuntimeError"


def test_tokenguard_barra_o_caminho_da_langchain_antes_de_chamar(make_settings):
    """Revisão da Sabrina (I-1): /news/ask, resumos e o extrator antigo usam a LangChain, que
    passava ao largo do TokenGuard. A chamada grande é barrada antes de sair (sem rede)."""
    from optimizer.token_guard import OrcamentoExcedido

    monitor = MonitorEmMemoria()
    s = make_settings(deepseek_api_key=CHAVE, llm_max_input_tokens=1000)
    chat = criar_chat(s, tarefa="resposta", monitor=monitor)
    with pytest.raises(OrcamentoExcedido):
        chat.invoke("palavra " * 3000)  # ~7.200 tokens estimados
    assert monitor.eventos[-1].erro == "OrcamentoExcedido"


def test_tokenguard_da_langchain_soma_o_uso_e_respeita_o_orcamento(make_settings):
    from optimizer.token_guard import LimitesDeTokens, OrcamentoExcedido
    from shared.llm.langchain import GuardaDaLangChain

    limites = LimitesDeTokens(
        max_entrada_por_chamada=10_000, max_saida_por_chamada=2000, orcamento=3000
    )
    guarda = GuardaDaLangChain(limites, tarefa="resposta", saida_maxima=1000, monitor=None)
    resultado = LLMResult(
        generations=[[ChatGeneration(message=AIMessage(content="ok"))]],
        llm_output={"token_usage": {"prompt_tokens": 1500, "completion_tokens": 400}},
    )
    guarda.on_llm_end(resultado)
    assert limites.usados == 1900
    with pytest.raises(OrcamentoExcedido):  # 1900 + entrada + 1000 de saída > 3000
        guarda.on_chat_model_start({}, [[AIMessage(content="x" * 1000)]])


def test_chat_tem_teto_de_saida(make_settings):
    chat = criar_chat(make_settings(deepseek_api_key=CHAVE), tarefa="resposta")
    assert chat.max_tokens == 2000
