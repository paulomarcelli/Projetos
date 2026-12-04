"""Modelo de chat da LangChain criado a partir da mesma configuração da camada de provedores.

Só aqui o código conhece `langchain_openai`; o resto recebe `BaseChatModel`, o que permite trocar
de provedor ou usar modelos falsos nos testes. A DeepSeek fala a API da OpenAI, então o mesmo
`ChatOpenAI` serve, com `base_url` da DeepSeek e o raciocínio (`thinking`) dito explicitamente.
Cada resposta é registrada no Monitor do Optimizer pelo `MonitorDaLangChain`.

Os embeddings não passam mais por aqui: são locais (rag/modelos_locais.py).
"""

from __future__ import annotations

import time
from typing import Any

from langchain_core.callbacks import BaseCallbackHandler
from langchain_core.language_models import BaseChatModel
from langchain_core.outputs import LLMResult

from optimizer.monitor import EventoDeChamada, Monitor, monitor_padrao
from optimizer.precos import custo_estimado
from shared.config import Settings
from shared.llm.erros import LLMNotConfiguredError
from shared.llm.provedores import PENSA_POR_PADRAO, modelo_da_tarefa


class MonitorDaLangChain(BaseCallbackHandler):
    """Leva o uso de tokens de cada resposta da LangChain para o Monitor (sem texto)."""

    def __init__(self, monitor: Monitor, *, provedor: str, modelo: str, tarefa: str) -> None:
        self.monitor = monitor
        self.base = {"provedor": provedor, "modelo": modelo, "tarefa": tarefa}
        self._inicio = time.perf_counter()

    def _duracao(self) -> float:
        return (time.perf_counter() - self._inicio) * 1000

    def on_llm_start(self, serialized: dict[str, Any], prompts: list[str], **kwargs: Any) -> None:
        self._inicio = time.perf_counter()

    def on_chat_model_start(self, serialized: dict[str, Any], messages, **kwargs: Any) -> None:
        self._inicio = time.perf_counter()

    def on_llm_end(self, response: LLMResult, **kwargs: Any) -> None:
        saida = response.llm_output or {}
        uso = saida.get("token_usage") or {}
        modelo = saida.get("model_name") or self.base["modelo"]
        entrada = uso.get("prompt_tokens") or 0
        gerados = uso.get("completion_tokens") or 0
        acerto = uso.get("prompt_cache_hit_tokens") or 0
        falha = uso.get("prompt_cache_miss_tokens") or max(entrada - acerto, 0)
        self.monitor.registrar(
            EventoDeChamada(
                **self.base | {"modelo": modelo},
                tokens_entrada=entrada,
                tokens_saida=gerados,
                tokens_cache_acerto=acerto,
                tokens_cache_falha=falha,
                duracao_ms=self._duracao(),
                custo_usd=custo_estimado(self.base["provedor"], modelo, acerto, falha, gerados),
            )
        )

    def on_llm_error(self, error: BaseException, **kwargs: Any) -> None:
        self.monitor.registrar(
            EventoDeChamada(
                **self.base, duracao_ms=self._duracao(), sucesso=False, erro=type(error).__name__
            )
        )


def criar_chat(
    settings: Settings,
    *,
    tarefa: str = "resposta",
    temperatura: float = 0.0,
    monitor: Monitor | None = None,
) -> BaseChatModel:
    from langchain_openai import ChatOpenAI

    modelo = modelo_da_tarefa(settings, tarefa)
    extra: dict | None = None
    if settings.llm_provider == "openai":
        if settings.openai_api_key is None:
            raise LLMNotConfiguredError("OPENAI_API_KEY não está configurada.")
        chave, base_url = settings.openai_api_key, settings.openai_base_url
        timeout, tentativas = settings.openai_timeout_seconds, settings.openai_max_retries
    else:
        if settings.deepseek_api_key is None:
            raise LLMNotConfiguredError("DEEPSEEK_API_KEY não está configurada.")
        chave, base_url = settings.deepseek_api_key, settings.deepseek_base_url
        timeout, tentativas = settings.llm_timeout_seconds, settings.llm_max_retries
        pensar = tarefa in PENSA_POR_PADRAO
        extra = {"thinking": {"type": "enabled" if pensar else "disabled"}}

    return ChatOpenAI(
        model=modelo,
        api_key=chave,
        base_url=base_url,
        timeout=timeout,
        max_retries=tentativas,
        temperature=temperatura,
        extra_body=extra,
        callbacks=[
            MonitorDaLangChain(
                monitor or monitor_padrao(),
                provedor=settings.llm_provider,
                modelo=modelo,
                tarefa=tarefa,
            )
        ],
    )
