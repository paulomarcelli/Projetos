"""Trecho da matéria quando o feed só traz o título: baixa a página e extrai o texto principal com
o trafilatura (sem menus, anúncios e comentários). Guarda só `NEWS_EXCERPT_CHARS` caracteres."""

from __future__ import annotations

import logging
import re

import httpx
import trafilatura

from daily_intelligence.texto import cortar

logger = logging.getLogger(__name__)

MINIMO_UTIL = 200

# Restos de layout que alguns veículos põem antes do texto (ex.: "- Published" na BBC).
_ABERTURA_DE_LAYOUT = re.compile(
    r"^(?:[-–•]\s*)?(?:published|updated|publicado|atualizado)\b[:\s-]*", re.I
)  # menos que isso o feed já basta (ou a página é só um aviso de cookies)


def trecho_da_pagina(conteudo_html: str, *, limite: int) -> str | None:
    texto = trafilatura.extract(
        conteudo_html, include_comments=False, include_tables=False, favor_precision=True
    )
    if not texto or len(texto.strip()) < MINIMO_UTIL:
        return None
    return cortar(_ABERTURA_DE_LAYOUT.sub("", " ".join(texto.split())), limite)


def baixar_trecho(http: httpx.Client, url: str, *, limite: int) -> str | None:
    try:
        resposta = http.get(url)
        resposta.raise_for_status()
    except httpx.HTTPError as erro:
        logger.info("Página da matéria indisponível (%s)", type(erro).__name__)
        return None
    if "html" not in resposta.headers.get("content-type", "html") or not resposta.text.strip():
        return None
    return trecho_da_pagina(resposta.text, limite=limite)
