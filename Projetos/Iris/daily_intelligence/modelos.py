"""Formato comum das notícias vindas de qualquer fonte, antes de irem para o banco."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Literal

# "fonte": do catálogo fontes_oficiais, só sob demanda (não vai ao banco)
Origem = Literal["gdelt", "rss", "fonte"]


@dataclass(frozen=True)
class NoticiaColetada:
    url: str
    titulo: str
    veiculo: str  # domínio, sem "www."
    origem: Origem
    publicada_em: datetime | None = None
    idioma: str | None = None
    pais_da_fonte: str | None = None
    resumo: str | None = None  # o que o feed traz (já sem HTML); pode faltar
    feed: str | None = None
