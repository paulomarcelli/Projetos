"""Resolução simples de entidades: a mesma entidade com grafias diferentes vira uma só.

Conservadora de propósito: sem acento, minúsculas, espaços únicos e um dicionário pequeno de
apelidos comuns em RI. Fundir entidades erradas é pior do que deixar duas parecidas separadas.
"""

from __future__ import annotations

import re
import unicodedata

_ESPACOS = re.compile(r"\s+")
_PONTUACAO = re.compile(r"[\"'“”‘’.,;:()\[\]]")

APELIDOS = {
    "eua": "estados unidos",
    "usa": "estados unidos",
    "united states": "estados unidos",
    "us": "estados unidos",
    "estados unidos da america": "estados unidos",
    "reino unido": "reino unido",
    "uk": "reino unido",
    "united kingdom": "reino unido",
    "onu": "nacoes unidas",
    "un": "nacoes unidas",
    "united nations": "nacoes unidas",
    "organizacao das nacoes unidas": "nacoes unidas",
    "otan": "otan",
    "nato": "otan",
    "ue": "uniao europeia",
    "eu": "uniao europeia",
    "european union": "uniao europeia",
    "china": "china",
    "republica popular da china": "china",
    "russia": "russia",
    "federacao russa": "russia",
    "brasil": "brasil",
    "brazil": "brasil",
}


def normalizar(nome: str) -> str:
    sem_acento = unicodedata.normalize("NFKD", nome.casefold())
    sem_acento = "".join(c for c in sem_acento if not unicodedata.combining(c))
    limpo = _ESPACOS.sub(" ", _PONTUACAO.sub(" ", sem_acento)).strip()
    return APELIDOS.get(limpo, limpo)


def evidencia_no_texto(evidencia: str, texto: str) -> bool:
    """A citação precisa estar no trecho (ignorando acento, caixa, aspas e espaços)."""
    alvo = normalizar(evidencia)
    return len(alvo) >= 8 and alvo in normalizar(texto)
