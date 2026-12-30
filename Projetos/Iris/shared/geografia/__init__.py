"""Países (ISO 3166-1 alfa-3, mais o Kosovo), regiões do mapa e um detector de países num texto.

Sem rede e sem LLM. `paises.json` é gerado por `scripts/gerar_paises.mjs` (iso-codes, CLDR e as
regiões e os apelidos escritos lá). O detector procura os nomes de países e os gentílicos
(`gentilicos.py`) em pt, es e en: palavra inteira, sem acento, sem diferença de maiúsculas, o nome
mais longo primeiro. É um sinal para filtros de busca, não uma análise: "governo brasileiro" conta
como BRA; um texto que só cita a capital não conta.

O que parece um país e não é: `SO_COM_ACENTO` e `SO_COM_MAIUSCULA` têm os nomes que só valem
escritos daquele jeito ("Irã" é o país; "irá" e "ira", não), e `NAO_SAO`, as expressões ("Novo
México").
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from shared.geografia.gentilicos import GENTILICOS, PREFIXOS, flexoes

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

# Nomes que, sem o acento, são outra palavra. À direita, um nome do mesmo país que não deixa dúvida.
SO_COM_ACENTO = {
    "irã": "iran",  # "irá", "ira"
    "omã": "oman",
    "frança": "france",  # "zona franca", "conversa franca"
    "sérvia": "serbia",  # "o acordo servia de base"
    "sérvias": "serbias",
    "camaronês": "camerunes",  # "camarones" (camarões, em espanhol)
    "ganês": "ghanes",
}
# Só com esta maiúscula: em minúscula são outra palavra ("gana las elecciones", "let us go"). O
# vazio é o contrário: assim escrito, não é o país ("Germán" é nome; "polish" é o verbo).
SO_COM_MAIUSCULA = {
    "Irão": "iran",  # "os ministros irão"
    "Gana": "ghana",
    "Camarões": "cameroon",
    "US": "united states",
    "USA": "united states",
    "UK": "united kingdom",
    "UAE": "united arab emirates",
    "EAU": "united arab emirates",
    "DRC": "dr congo",
    "DPRK": "north korea",
    "Indiana": "",
    "Germán": "",
    "Frances": "",  # sem acento e com maiúscula é o nome em inglês
    "polish": "",
    "turkey": "",
}
# Expressões que trazem o nome de um país e falam de outra coisa, e a forma que é outra palavra.
NAO_SAO = (
    "checa",  # "a agência checa os dados"; "República Checa" continua valendo
    "checas",
    "nova guine",
    "nueva guinea",
    "new guinea",
    "golfo da guine",
    "golfo de guinea",
    "gulf of guinea",
    "guinea pig",
    "guinea pigs",
    "novo mexico",
    "nuevo mexico",
    "new mexico",
    "linha do equador",
    "linea del ecuador",
    "indian ocean",
    "american indian",
    "american indians",
    "west indian",
    "west indians",
    "new england",
    "nova inglaterra",
    "nueva inglaterra",
    "dutch disease",
    "doenca holandesa",
    "enfermedad holandesa",
    "luis montenegro",
    "jordan bardella",
    "buarque de holanda",
    "rosa luxemburgo",
    "hospital sirio libanes",
)
# Siglas que valem em qualquer caixa (as outras de 2 ou 3 letras são ambíguas e ficam de fora).
SIGLAS_PERMITIDAS = {"eua", "rdc"}
_AMERICANO = flexoes("americano") | flexoes("american")
_PALAVRA = re.compile(r"\w+")
_COM_HIFEN = re.compile(r"\b([a-z]+)[-\u2010\u2011\u2013]\s*([a-z]+)\b")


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


class Nomes:
    """Procura nomes num texto já preparado (`preparar`): palavra inteira, o mais longo primeiro
    ("Sudão do Sul" antes de "Sudão"). Hífen, espaço e quebra de linha valem o mesmo entre as
    palavras de um nome. Valor vazio: o que parece um nome e não é."""

    def __init__(self, valores: dict[str, str]) -> None:
        self.valores = valores
        self._maior: dict[str, int] = {}  # primeira palavra → quantas palavras tem o nome maior
        for termo in valores:
            primeira, *resto = termo.split()
            self._maior[primeira] = max(self._maior.get(primeira, 0), 1 + len(resto))

    def em(self, preparado: str) -> list[str]:
        """Os valores achados, na ordem da primeira menção, sem repetição."""
        palavras = _PALAVRA.findall(preparado)
        achados: dict[str, None] = {}
        i, total = 0, len(palavras)
        while i < total:
            passo = 1
            for tamanho in range(min(self._maior.get(palavras[i], 0), total - i), 0, -1):
                valor = self.valores.get(" ".join(palavras[i : i + tamanho]))
                if valor is not None:
                    if valor:
                        achados.setdefault(valor)
                    passo = tamanho
                    break
            i += passo
        return list(achados)


def _termo(nome: str) -> str:
    return " ".join(_PALAVRA.findall(sem_acento(nome)))


@lru_cache
def _gentilicos() -> dict[str, str]:
    return {
        _termo(forma): iso3
        for iso3, basicas in GENTILICOS.items()
        for basica in basicas.split()
        for forma in flexoes(basica)
    }


@lru_cache
def nomes_de_paises() -> dict[str, str]:
    """Nome ou gentílico, sem acento → código ISO3 (vazio para o que parece um país e não é)."""
    valores = dict(_gentilicos())
    for pais in paises().values():
        for nome in pais.nomes:
            termo = _termo(nome)
            if len(termo) >= 4 or "." in nome or termo in SIGLAS_PERMITIDAS:
                valores.setdefault(termo, pais.iso3)
    # sem o acento ou a maiúscula, a palavra que chega aqui é a outra
    outras = {_termo(e) for e in (*SO_COM_ACENTO, *(e for e, n in SO_COM_MAIUSCULA.items() if n))}
    return valores | dict.fromkeys((*NAO_SAO, *outras), "")


@lru_cache
def _escritas() -> tuple[re.Pattern[str], dict[str, str]]:
    trocas = {
        forma: nome
        for escrita, nome in SO_COM_ACENTO.items()
        for forma in (escrita, escrita.capitalize(), escrita.upper())
    }
    for escrita, nome in SO_COM_MAIUSCULA.items():
        trocas[escrita] = nome
        if nome:
            trocas[escrita.upper()] = nome
    formas = "|".join(sorted(map(re.escape, trocas), key=len, reverse=True))
    # "US$" é moeda
    return re.compile(rf"(?<!\w)(?:{formas})(?!\w|\s?\$)"), trocas


def _separar_composto(m: re.Match[str]) -> str:
    """ "sino-brasileiras" → "china brasileiras"; "russo-americano" → "russo estados unidos"."""
    primeira, segunda = m.groups()
    gentilicos = _gentilicos()
    if segunda in _AMERICANO and primeira != "hispano":
        if primeira not in PREFIXOS and primeira not in gentilicos:
            return m[0]  # "latino-americano"
        segunda = "estados unidos"
    elif segunda not in gentilicos:
        return m[0]
    return f"{PREFIXOS.get(primeira, primeira)} {segunda}"


def preparar(texto: str) -> str:
    """O texto como `Nomes.em` espera: sem acento, em minúsculas, com as escritas que só valem com
    acento ou maiúscula já trocadas e os compostos separados."""
    padrao, trocas = _escritas()
    texto = padrao.sub(lambda m: trocas[m[0]], unicodedata.normalize("NFC", texto or ""))
    return _COM_HIFEN.sub(_separar_composto, sem_acento(texto))


@lru_cache
def _paises_por_nome() -> Nomes:
    return Nomes(nomes_de_paises())


def detectar_paises(texto: str) -> list[str]:
    """Códigos ISO3 dos países citados, na ordem da primeira menção, sem repetição."""
    return _paises_por_nome().em(preparar(texto))


def regioes_de(iso3s: list[str]) -> list[str]:
    vistas: list[str] = []
    for codigo in iso3s:
        r = regiao_de(codigo)
        if r and r not in vistas:
            vistas.append(r)
    return vistas
