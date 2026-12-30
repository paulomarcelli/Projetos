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
    # organizações com sigla e nome em várias línguas (entidades duplicadas no iris_dev)
    "oim": "organizacao internacional para as migracoes",
    "iom": "organizacao internacional para as migracoes",
    "international organization for migration": "organizacao internacional para as migracoes",
    "organizacion internacional para las migraciones": (
        "organizacao internacional para as migracoes"
    ),
    "msf": "medicos sem fronteiras",
    "doctors without borders": "medicos sem fronteiras",
    "medecins sans frontieres": "medicos sem fronteiras",
    "medicos sin fronteras": "medicos sem fronteiras",
    "acnur": "acnur",
    "unhcr": "acnur",
    "oms": "organizacao mundial da saude",
    "who": "organizacao mundial da saude",
    "world health organization": "organizacao mundial da saude",
    "unicef": "unicef",
    "pma": "programa mundial de alimentos",
    "wfp": "programa mundial de alimentos",
    "world food programme": "programa mundial de alimentos",
}


# Siglas que em minúsculas são palavra comum ("un", "eu", "who", "let us go").
SO_EM_MAIUSCULAS = {"un", "eu", "ue", "us", "who"}


def normalizar(nome: str) -> str:
    sem_acento = unicodedata.normalize("NFKD", nome.casefold())
    sem_acento = "".join(c for c in sem_acento if not unicodedata.combining(c))
    limpo = _ESPACOS.sub(" ", _PONTUACAO.sub(" ", sem_acento)).strip()
    return APELIDOS.get(limpo, limpo)


def evidencia_no_texto(evidencia: str, texto: str) -> bool:
    """A citação precisa estar no trecho (ignorando acento, caixa, aspas e espaços)."""
    alvo = normalizar(evidencia)
    return len(alvo) >= 8 and alvo in normalizar(texto)


def _com_mapa(texto: str) -> tuple[str, list[int]]:
    """Texto normalizado como em `normalizar` (sem os apelidos) e, para cada caractere dele, a
    posição de origem no texto original."""
    saida: list[str] = []
    posicoes: list[int] = []
    for i, c in enumerate(texto or ""):
        for d in unicodedata.normalize("NFKD", c.casefold()):
            if unicodedata.combining(d):
                continue
            if d.isspace() or _PONTUACAO.match(d):
                d = " "
            if d == " " and (not saida or saida[-1] == " "):
                continue
            saida.append(d)
            posicoes.append(i)
    while saida and saida[-1] == " ":
        saida.pop()
        posicoes.pop()
    return "".join(saida), posicoes


def trecho_literal(evidencia: str, texto: str) -> str | None:
    """A citação como ela está no texto (com a pontuação, o acento e a caixa originais), ou None
    se não está. O modelo às vezes devolve a citação normalizada; o grafo guarda a literal."""
    alvo = _com_mapa(evidencia)[0].strip()
    if len(alvo) < 8:
        return None
    normal, posicoes = _com_mapa(texto)
    achou = normal.find(alvo)
    if achou < 0:
        return None
    return texto[posicoes[achou] : posicoes[achou + len(alvo) - 1] + 1]


def nomeia(nome: str, texto: str) -> bool:
    """O nome aparece no texto como palavra inteira (sem acento, caixa ou pontuação). As siglas de
    `SO_EM_MAIUSCULAS` só contam em maiúsculas."""
    alvo = _com_mapa(nome)[0].strip()
    if alvo in SO_EM_MAIUSCULAS:
        return re.search(rf"(?<!\w){alvo.upper()}(?!\w|\$)", texto or "") is not None
    return bool(alvo) and f" {alvo} " in f" {_com_mapa(texto)[0]} "
