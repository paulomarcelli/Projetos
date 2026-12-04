"""Limpeza de texto vindo de feeds e páginas: sem HTML, espaços normalizados, tamanho limitado."""

from __future__ import annotations

import html
import re

_TAG = re.compile(r"<[^>]+>")
_ESPACOS = re.compile(r"\s+")


def sem_html(valor: str | None) -> str:
    if not valor:
        return ""
    return _ESPACOS.sub(" ", html.unescape(_TAG.sub(" ", valor))).strip()


def cortar(texto: str, limite: int) -> str:
    """Corta no último fim de frase (ou espaço) antes do limite, para não partir palavras."""
    if len(texto) <= limite:
        return texto
    trecho = texto[:limite]
    fim = max(trecho.rfind(". "), trecho.rfind("! "), trecho.rfind("? "))
    if fim >= limite * 0.6:
        return trecho[: fim + 1]
    espaco = trecho.rfind(" ")
    return (trecho[:espaco] if espaco > 0 else trecho).rstrip() + "…"
