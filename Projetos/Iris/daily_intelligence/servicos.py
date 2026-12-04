"""Monta as peças de IA a partir da configuração (sem chave → None, e o sistema segue sem elas)."""

from __future__ import annotations

from langchain_core.embeddings import Embeddings

from graphrag.extracao import ExtratorDeGrafo
from shared.config import Settings
from shared.llm.langchain import criar_chat
from shared.llm.provedores import modelo_da_tarefa


def embeddings_ou_nada(settings: Settings) -> Embeddings | None:
    """Embeddings locais (rag/modelos_locais.py), ou None quando desligados na configuração."""
    from rag.modelos_locais import embeddings_locais_ou_nada

    return embeddings_locais_ou_nada(settings)


def extrator_ou_nada(settings: Settings) -> ExtratorDeGrafo | None:
    if not (settings.llm_configured and settings.graph_extraction_enabled):
        return None
    return ExtratorDeGrafo.com_modelo(
        criar_chat(settings, tarefa="extracao"),
        nome_do_modelo=modelo_da_tarefa(settings, "extracao"),
    )
