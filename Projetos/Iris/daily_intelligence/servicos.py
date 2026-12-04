"""Monta as peças de IA a partir da configuração (sem chave → None, e o sistema segue sem elas)."""

from __future__ import annotations

from langchain_core.embeddings import Embeddings

from graphrag.extracao import ExtratorDeGrafo
from shared.config import Settings
from shared.llm.langchain import criar_chat, criar_embeddings


def embeddings_ou_nada(settings: Settings) -> Embeddings | None:
    return criar_embeddings(settings) if settings.llm_configured else None


def extrator_ou_nada(settings: Settings) -> ExtratorDeGrafo | None:
    if not (settings.llm_configured and settings.graph_extraction_enabled):
        return None
    return ExtratorDeGrafo.com_modelo(criar_chat(settings), nome_do_modelo=settings.openai_model)
