"""Monta as peças de IA a partir da configuração (sem chave → None, e o sistema segue sem elas)."""

from __future__ import annotations

from langchain_core.embeddings import Embeddings

from graphrag.extracao_temporal import ExtratorTemporal
from optimizer.cache import CacheNoBanco
from optimizer.monitor_bd import MonitorComBanco
from shared.config import Settings
from shared.llm.provedores import criar_cliente


def embeddings_ou_nada(settings: Settings) -> Embeddings | None:
    """Embeddings locais (rag/modelos_locais.py), ou None quando desligados na configuração."""
    from rag.modelos_locais import embeddings_locais_ou_nada

    return embeddings_locais_ou_nada(settings)


def extrator_ou_nada(settings: Settings, fabrica_de_sessoes=None) -> ExtratorTemporal | None:
    """Extrator do grafo temporal pelo ClienteLLM (TokenGuard → cache → provedor → Monitor). Com
    a fábrica de sessões, o cache fica no banco (`optimizer_cache`): o que já foi pago não é pago
    de novo depois de reiniciar o processo."""
    if not (settings.llm_configured and settings.graph_extraction_enabled):
        return None
    if fabrica_de_sessoes is None:
        return ExtratorTemporal(criar_cliente(settings))
    # B6 da revisão: o gasto do grafo vai para optimizer_events e conta no limite global do dia
    monitor = MonitorComBanco(fabrica_de_sessoes, usuario="sistema", origem="grafo")
    return ExtratorTemporal(
        criar_cliente(settings, cache=CacheNoBanco(fabrica_de_sessoes), monitor=monitor)
    )
