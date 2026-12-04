"""Estimativa de tokens ANTES da chamada (para o TokenGuard), sem baixar tokenizador.

Razões da documentação da DeepSeek (https://api-docs.deepseek.com/quick_start/token_usage):
~0,3 token por caractere latino e ~0,6 por caractere chinês. É uma estimativa: o número real vem
no `usage` da resposta. Somamos 4 tokens por mensagem pelo envelope (papel e separadores).
"""

from __future__ import annotations

import math
import re

_CJK = re.compile(r"[぀-ヿ㐀-䶿一-鿿가-힯豈-﫿]")
POR_CARACTERE = 0.3
POR_CARACTERE_CJK = 0.6
POR_MENSAGEM = 4


def estimar_tokens(texto: str) -> int:
    if not texto:
        return 0
    cjk = len(_CJK.findall(texto))
    return math.ceil((len(texto) - cjk) * POR_CARACTERE + cjk * POR_CARACTERE_CJK)


def estimar_mensagens(mensagens: list[dict[str, str]]) -> int:
    return sum(estimar_tokens(m.get("content") or "") + POR_MENSAGEM for m in mensagens)
