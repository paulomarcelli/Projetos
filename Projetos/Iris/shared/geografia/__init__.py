"""Países (ISO 3166-1 alfa-3), regiões do mapa e um detector de países num texto.

Sem rede e sem LLM. `paises.json` é gerado por `scripts/gerar_paises.mjs` (iso-codes, CLDR e as
regiões do mapa da interface). O detector procura nomes de países e gentílicos comuns em pt, en e
es (palavra inteira, sem acento, sem diferença de maiúsculas). É um sinal para filtros de busca,
não uma análise: "governo brasileiro" conta como BRA; um texto que só cita a capital não conta.
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

REGIOES = {
    "america-norte": "América do Norte, Central e Caribe",
    "america-sul": "América do Sul",
    "europa": "Europa",
    "eurasia": "Rússia e Ásia Central",
    "mena": "Oriente Médio e Norte da África",
    "africa": "África Subsaariana",
    "asia-sul": "Sul da Ásia",
    "asia-pacifico": "Ásia-Pacífico e Oceania",
}

# Gentílicos frequentes na cobertura internacional (forma sem acento). Lista curta de propósito: os
# ambíguos (ex.: "americano", que pode ser do continente) ficam de fora.
GENTILICOS = {
    "BRA": "brasileiro brasileira brasileiros brasileiras brazilian brasileno brasilena brasilenos",
    "ARG": "argentino argentina argentinos argentinas argentinian argentine",
    "CHL": "chileno chilena chilenos chilenas chilean",
    "COL": "colombiano colombiana colombianos colombian",
    "VEN": "venezuelano venezuelana venezuelanos venezolano venezolana venezuelan",
    "MEX": "mexicano mexicana mexicanos mexican",
    "CAN": "canadense canadenses canadian canadiense",
    "USA": "estadunidense norte-americano norte-americana norte-americanos estadounidense",
    "GBR": "britanico britanica britanicos british",
    "FRA": "frances francesa franceses french",
    "DEU": "alemao alema alemaes german aleman alemana",
    "ITA": "italiano italiana italianos italian",
    "ESP": "espanhol espanhola espanhois spanish espanol espanola",
    "PRT": "portugues portuguesa portugueses portuguese",
    "RUS": "russo russa russos russas russian ruso rusa",
    "UKR": "ucraniano ucraniana ucranianos ukrainian",
    "POL": "polones polonesa poloneses polish polaco",
    "TUR": "turco turca turcos turkish",
    "CHN": "chines chinesa chineses chinese chino china chinos",
    "JPN": "japones japonesa japoneses japanese",
    "KOR": "sul-coreano sul-coreana south korean surcoreano",
    "PRK": "norte-coreano norte-coreana north korean norcoreano",
    "IND": "indiano indianos",  # "Indiana", "Indian Ocean" e "índio" ficam de fora
    "PAK": "paquistanes paquistanesa pakistani pakistani",
    "IRN": "iraniano iraniana iranianos iranian irani",
    "ISR": "israelense israelenses israeli israelita",
    "PSE": "palestino palestina palestinos palestinian",
    "SAU": "saudita sauditas saudi",
    "EGY": "egipcio egipcia egipcios egyptian",
    "ZAF": "sul-africano sul-africana south african sudafricano",
    "NGA": "nigeriano nigeriana nigerian",
    "SDN": "sudanes sudanesa sudaneses sudanese",
    "AUS": "australiano australiana australian",
}

# Siglas curtas que só significam o país (as outras de 2-3 letras são ambíguas e ficam de fora).
SIGLAS_PERMITIDAS = {"eua", "rdc"}

_PALAVRA = r"(?<![\w-]){}(?![\w-])"


def sem_acento(texto: str) -> str:
    decomposto = unicodedata.normalize("NFKD", texto.casefold())
    return "".join(c for c in decomposto if not unicodedata.combining(c))


@dataclass(frozen=True)
class Pais:
    iso3: str
    iso2: str
    numerico: str
    nome_pt: str
    nome_en: str
    nome_es: str
    regiao: str | None
    nomes: tuple[str, ...]


@lru_cache
def paises() -> dict[str, Pais]:
    dados = json.loads((Path(__file__).parent / "paises.json").read_text("utf-8"))
    return {p["iso3"]: Pais(**{**p, "nomes": tuple(p["nomes"])}) for p in dados}


def iso3_valido(codigo: str) -> bool:
    return codigo.upper() in paises()


def normalizar_iso3(codigo: str) -> str:
    """Código em maiúsculas, ou ValueError se não existe no ISO 3166-1."""
    if not isinstance(codigo, str) or not re.fullmatch(r"[A-Za-z]{3}", codigo.strip()):
        raise ValueError("país deve ser um código ISO 3166-1 alfa-3 (ex.: BRA)")
    maiusculo = codigo.strip().upper()
    if maiusculo not in paises():
        raise ValueError(f"código ISO alfa-3 desconhecido: {maiusculo}")
    return maiusculo


def regiao_de(iso3: str) -> str | None:
    pais = paises().get(iso3.upper())
    return pais.regiao if pais else None


@lru_cache
def _padrao() -> tuple[re.Pattern[str], dict[str, str]]:
    termo_para_iso: dict[str, str] = {}
    for pais in paises().values():
        for nome in pais.nomes:
            chave = sem_acento(nome).strip()
            if len(chave) >= 4 or "." in chave or chave in SIGLAS_PERMITIDAS:
                termo_para_iso.setdefault(chave, pais.iso3)
    for iso3, lista in GENTILICOS.items():
        for termo in lista.split():
            termo_para_iso.setdefault(termo, iso3)
    # Mais longos primeiro: "Papua-Nova Guiné" antes de "Guiné", "Guiné-Bissau" antes de "Guiné".
    termos = sorted(termo_para_iso, key=len, reverse=True)
    corpo = "|".join(re.escape(t) for t in termos)
    return re.compile(_PALAVRA.format(f"(?:{corpo})")), termo_para_iso


def detectar_paises(texto: str) -> list[str]:
    """Códigos ISO3 dos países citados, na ordem da primeira menção, sem repetição."""
    padrao, mapa = _padrao()
    achados: list[str] = []
    for m in padrao.finditer(sem_acento(texto or "")):
        iso3 = mapa[m.group(0)]
        if iso3 not in achados:
            achados.append(iso3)
    return achados


def regioes_de(iso3s: list[str]) -> list[str]:
    vistas: list[str] = []
    for codigo in iso3s:
        r = regiao_de(codigo)
        if r and r not in vistas:
            vistas.append(r)
    return vistas
