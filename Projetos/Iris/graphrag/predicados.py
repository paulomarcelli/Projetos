"""Predicados fechados do grafo temporal. A tabela mora em `shared/esquemas/predicados.py` (o
esquema `RelacaoTemporal` também a usa); aqui só é reexportada para quem trabalha no grafo."""

from shared.esquemas.predicados import (
    PREDICADOS,
    Predicado,
    lista_para_prompt,
    polaridade,
    predicado,
)

__all__ = ["PREDICADOS", "Predicado", "lista_para_prompt", "polaridade", "predicado"]
