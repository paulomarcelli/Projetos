"""Modelos da LangChain (chat e embeddings) criados a partir da mesma configuração do projeto.

Só aqui o código conhece `langchain_openai`; o resto recebe `BaseChatModel`/`Embeddings`, o que
permite trocar de provedor ou usar modelos falsos nos testes.
"""

from __future__ import annotations

from langchain_core.embeddings import Embeddings
from langchain_core.language_models import BaseChatModel

from shared.config import Settings
from shared.llm.client import LLMNotConfiguredError


def criar_chat(settings: Settings, *, temperatura: float = 0.0) -> BaseChatModel:
    if settings.openai_api_key is None:
        raise LLMNotConfiguredError("OPENAI_API_KEY não está configurada.")
    from langchain_openai import ChatOpenAI

    return ChatOpenAI(
        model=settings.openai_model,
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        timeout=settings.openai_timeout_seconds,
        max_retries=settings.openai_max_retries,
        temperature=temperatura,
    )


def criar_embeddings(settings: Settings) -> Embeddings:
    if settings.openai_api_key is None:
        raise LLMNotConfiguredError("OPENAI_API_KEY não está configurada.")
    from langchain_openai import OpenAIEmbeddings

    return OpenAIEmbeddings(
        model=settings.embedding_model,
        dimensions=settings.embedding_dim,
        api_key=settings.openai_api_key,
        base_url=settings.openai_base_url,
        timeout=settings.openai_timeout_seconds,
        max_retries=settings.openai_max_retries,
    )
