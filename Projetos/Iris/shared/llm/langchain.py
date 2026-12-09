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
from optimizer.precos import custo_para_orcamento
from optimizer.token_guard import OrcamentoExcedido, TokenGuard
from shared.config import Settings
from shared.llm.erros import LLMNotConfiguredError
from shared.llm.provedores import PENSA_POR_PADRAO, SAIDA_PADRAO, guarda_padrao, modelo_da_tarefa
from shared.llm.tokens import estimar_mensagens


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
                custo_usd=custo_para_orcamento(
                    self.base["provedor"], modelo, acerto, falha, gerados
                ),
            )
        )

    def on_llm_error(self, error: BaseException, **kwargs: Any) -> None:
        self.monitor.registrar(
            EventoDeChamada(
                **self.base, duracao_ms=self._duracao(), sucesso=False, erro=type(error).__name__
            )
        )


def _texto_da_mensagem(mensagem) -> str:
    conteudo = getattr(mensagem, "content", mensagem)
    if isinstance(conteudo, str):
        return conteudo
    return " ".join(p.get("text", "") if isinstance(p, dict) else str(p) for p in conteudo or [])


class GuardaDaLangChain(BaseCallbackHandler):
    """TokenGuard no caminho da LangChain (revisão da Sabrina, I-1): confere a entrada estimada e a
    saída máxima ANTES de a chamada sair e soma o uso real depois. `raise_error` faz a exceção do
    TokenGuard interromper a chamada (sem ele, a LangChain só registraria o erro e seguiria)."""

    raise_error = True

    def __init__(
        self,
        guarda: TokenGuard,
        *,
        tarefa: str,
        saida_maxima: int,
        monitor: Monitor | None,
        base_do_evento: dict | None = None,
    ) -> None:
        self.guarda = guarda
        self.tarefa = tarefa
        self.saida_maxima = saida_maxima
        self.monitor = monitor
        self.base = base_do_evento or {"provedor": "?", "modelo": "?", "tarefa": tarefa}

    def on_chat_model_start(self, serialized: dict[str, Any], messages, **kwargs: Any) -> None:
        mensagens = [{"content": _texto_da_mensagem(m)} for lote in messages for m in lote]
        try:
            self.guarda.verificar(
                self.tarefa,
                entrada_estimada=estimar_mensagens(mensagens),
                saida_maxima=self.saida_maxima,
            )
        except OrcamentoExcedido:
            if self.monitor is not None:
                self.monitor.registrar(
                    EventoDeChamada(**self.base, sucesso=False, erro="OrcamentoExcedido")
                )
            raise

    def on_llm_end(self, response: LLMResult, **kwargs: Any) -> None:
        uso = (response.llm_output or {}).get("token_usage") or {}
        self.guarda.registrar(
            self.tarefa,
            entrada=uso.get("prompt_tokens") or 0,
            saida=uso.get("completion_tokens") or 0,
        )


def criar_chat(
    settings: Settings,
    *,
    tarefa: str = "resposta",
    temperatura: float = 0.0,
    monitor: Monitor | None = None,
    guarda: TokenGuard | None = None,
    max_tokens: int = SAIDA_PADRAO,
) -> BaseChatModel:
    """Chat da LangChain com o Monitor e o TokenGuard do Optimizer. O cache versionado fica só no
    `ClienteLLM` (shared/llm/provedores.py): quem precisa dele (a extração do grafo) usa o cliente.
    """
    from langchain_openai import ChatOpenAI

    modelo = modelo_da_tarefa(settings, tarefa)
    monitor = monitor or monitor_padrao()
    extra: dict | None = None
    if settings.llm_provider == "openai":
        if settings.openai_api_key is None:
            raise LLMNotConfiguredError("OPENAI_API_KEY não está configurada.")
        chave, base_url = settings.openai_api_key, settings.openai_base_url
        timeout, tentativas = settings.openai_timeout_seconds, settings.openai_max_retries
    elif settings.llm_provider == "catalysts":
        if settings.catalysts_api_key is None:
            raise LLMNotConfiguredError("CATALYSTS_API_KEY não está configurada.")
        chave, base_url = settings.catalysts_api_key, settings.catalysts_base_url
        timeout, tentativas = settings.llm_timeout_seconds, settings.llm_max_retries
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
        max_tokens=max_tokens,
        extra_body=extra,
        callbacks=[
            GuardaDaLangChain(
                guarda or guarda_padrao(settings),
                tarefa=tarefa,
                saida_maxima=max_tokens,
                monitor=monitor,
                base_do_evento={
                    "provedor": settings.llm_provider,
                    "modelo": modelo,
                    "tarefa": tarefa,
                },
            ),
            MonitorDaLangChain(
                monitor,
                provedor=settings.llm_provider,
                modelo=modelo,
                tarefa=tarefa,
            ),
        ],
    )
