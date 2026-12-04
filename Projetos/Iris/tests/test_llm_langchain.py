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
