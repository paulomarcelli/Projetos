"""Filtro de relevância para Relações Internacionais, ANTES de guardar a notícia.

É a primeira barreira contra o inchaço: matéria que não é de RI não ocupa banco, não gera embedding
nem chamada de LLM. Sem custo e sem rede: um vocabulário em português, inglês e espanhol.

Pontuação (título vale o dobro do resumo):
- termo de RI (diplomacia, sanções, cessar-fogo, refugiados, tarifas…): 2 pontos cada;
- organização internacional (ONU, OTAN, Mercosul, FMI…): 2 pontos cada;
- país ou região (distintos): 1 ponto cada.
Os países vêm de `shared/geografia` (nomes e gentílicos em pt, es e en); aqui ficam só as regiões,
as organizações e os nomes que dizem um país sem ser o dele ("Kremlin", "Putin"). As siglas que
também são palavras (UN, EU, WHO, US…) só contam em maiúsculas.
Passa quem chega a `NEWS_RELEVANCE_MIN` (padrão 4): por exemplo um termo de RI no título, ou um
país no título e outro no resumo.
Calibrado com 201 matérias reais de 6 feeds (ver docs/NOTICIAS.md).
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache

from shared.geografia import Nomes, escritas_de_paises, nomes_de_paises, paises, sem_acento
from shared.geografia.gentilicos import flexoes

TERMOS_RI = {
    "sahel",
    # pt
    "artico",
    "diplomacia",
    "diplomatico",
    "diplomatica",
    "chanceler",
    "chancelaria",
    "itamaraty",
    "embaixada",
    "embaixador",
    "embaixadora",
    "relacoes exteriores",
    "politica externa",
    "sancao",
    "sancoes",
    "embargo",
    "tratado",
    "acordo comercial",
    "acordo de paz",
    "cupula",
    "cessar fogo",
    "tregua",
    "negociacoes",
    "guerra",
    "conflito armado",
    "tropas",
    "militar",
    "militares",
    "ataque aereo",
    "bombardeio",
    "drones",
    "missil",
    "misseis",
    "nuclear",
    "armas",
    "refugiados",
    "deslocados",
    "migrantes",
    "fronteira",
    "soberania",
    "anexacao",
    "genocidio",
    "crimes de guerra",
    "crise humanitaria",
    "ajuda humanitaria",
    "tarifas",
    "tarifa",
    "exportacoes",
    "importacoes",
    "comercio exterior",
    "geopolitica",
    "multilateral",
    "bilateral",
    "golpe de estado",
    "taliba",
    "talibas",
    "terrorismo",
    "eleicoes presidenciais",
    # en
    "arctic",
    "diplomacy",
    "diplomatic",
    "foreign minister",
    "foreign policy",
    "ambassador",
    "embassy",
    "sanction",
    "sanctions",
    "treaty",
    "trade deal",
    "trade agreement",
    "peace deal",
    "summit",
    "ceasefire",
    "truce",
    "war",
    "invasion",
    "troops",
    "military",
    "airstrike",
    "airstrikes",
    "missile",
    "missiles",
    "refugees",
    "displaced",
    "migrants",
    "border",
    "sovereignty",
    "annexation",
    "genocide",
    "war crimes",
    "humanitarian",
    "tariffs",
    "tariff",
    "exports",
    "geopolitics",
    "coup",
    "taliban",
    "terrorism",
    "foreign aid",
    # es
    "canciller",
    "cancilleria",
    "embajada",
    "embajador",
    "politica exterior",
    "sanciones",
    "cumbre",
    "alto el fuego",
    "desplazados",
    "frontera",
    "aranceles",
}

# Nome curto → como a imprensa escreve, em pt, en e es (os dois primeiros vão para a GDELT).
ORGANIZACOES: dict[str, tuple[str, ...]] = {
    "onu": (
        "ONU",
        "United Nations",
        "Nações Unidas",
        "Naciones Unidas",
        "Conselho de Segurança",
        "Security Council",
        "Consejo de Seguridad",
        "Assembleia Geral",
        "General Assembly",
    ),
    "otan": ("OTAN", "NATO"),
    "ue": (
        "União Europeia",
        "European Union",
        "Unión Europea",
        "Comissão Europeia",
        "European Commission",
        "Comisión Europea",
        "Bruxelas",
        "Brussels",
    ),
    "mercosul": ("Mercosul", "Mercosur"),
    "brics": ("BRICS",),
    "g7": ("G7",),
    "g20": ("G20",),
    "fmi": (
        "FMI",
        "IMF",
        "Fundo Monetário Internacional",
        "International Monetary Fund",
        "Fondo Monetario Internacional",
    ),
    "banco mundial": ("Banco Mundial", "World Bank"),
    "omc": (
        "OMC",
        "WTO",
        "Organização Mundial do Comércio",
        "World Trade Organization",
        "Organización Mundial del Comercio",
    ),
    "oms": (
        "OMS",
        "World Health Organization",
        "Organização Mundial da Saúde",
        "Organización Mundial de la Salud",
    ),
    "aiea": ("AIEA", "IAEA", "OIEA"),
    "opep": ("OPEP", "OPEC"),
    "ocde": ("OCDE", "OECD"),
    "oea": ("Organização dos Estados Americanos", "Organization of American States"),
    "celac": ("CELAC",),
    "unasul": ("Unasul", "Unasur"),
    "asean": ("ASEAN",),
    "uniao africana": ("União Africana", "African Union", "Unión Africana"),
    "acnur": ("ACNUR", "UNHCR"),
    "unesco": ("UNESCO",),
    "unicef": ("UNICEF",),
    "unrwa": ("UNRWA",),
    "pnud": ("PNUD", "UNDP"),
    "pma": ("Programa Mundial de Alimentos", "World Food Programme"),
    "oim": (
        "Organização Internacional para as Migrações",
        "International Organization for Migration",
    ),
    "tpi": (
        "Tribunal Penal Internacional",
        "International Criminal Court",
        "Corte Penal Internacional",
    ),
    "cij": (
        "Corte Internacional de Justiça",
        "International Court of Justice",
        "Corte Internacional de Justicia",
    ),
}
# Siglas que também são palavra ou nome de outra coisa: só em maiúsculas.
SO_EM_MAIUSCULAS = {
    "UN": "onu",
    "UE": "uniao europeia",
    "EU": "uniao europeia",
    "WHO": "oms",
    "OEA": "organizacao dos estados americanos",
    "OAS": "organizacao dos estados americanos",
    "PMA": "programa mundial de alimentos",
    "WFP": "programa mundial de alimentos",
    "OIM": "organizacao internacional para as migracoes",
    "IOM": "organizacao internacional para as migracoes",
    "TPI": "tribunal penal internacional",
    "ICC": "tribunal penal internacional",
    "CIJ": "corte internacional de justica",
    "ICJ": "corte internacional de justica",
}
# Região → como a imprensa escreve (os dois primeiros vão para a GDELT).
REGIOES: dict[str, tuple[str, ...]] = {
    "europa": ("Europa", "Europe", "europeu", "europeia", "european", "europeo"),
    "africa": ("África", "Africa", "africano", "african"),
    "asia": ("Ásia", "Asia", "asiático", "asian"),
    "oriente medio": ("Oriente Médio", "Middle East", "Oriente Próximo"),
    "america latina": (
        "América Latina",
        "Latin America",
        "Latinoamérica",
        "latino-americano",
        "latinoamericano",
        "Latin American",
    ),
}
# O governo, a capital ou o grupo armado no lugar do país. "Americano", na imprensa, é dos Estados
# Unidos (no detector geral ele fica de fora: num livro, pode ser do continente).
NO_LUGAR_DO_PAIS = {
    "BRA": "Brasília Itamaraty",
    "CHN": "Pequim Beijing Pekín",
    "CUB": "Havana",
    "IRN": "Teerã Tehran Teherán",
    "ISR": "Jerusalém Jerusalem",
    "LBN": "Hezbollah",
    "PHL": "Manila",
    "PRK": "Pyongyang",
    "PSE": "Hamas",
    "RUS": "Kremlin Moscou Moscow Moscú",
    "TWN": "Taipei",
    "UKR": "Kiev Kyiv",
    "USA": "Washington Pentágono Pentagon americano american",
    "VEN": "Caracas",
    "YEM": "houthi",
}
# Quem governa no lugar do país, como a imprensa escreve (só com maiúscula). Nome que saiu do cargo
# pode ficar: a notícia continua sendo daquele país.
GOVERNANTES = {
    "Trump": "USA",
    "Putin": "RUS",
    "Zelensky": "UKR",
    "Zelenskyy": "UKR",
    "Zelenskiy": "UKR",
    "Zelenski": "UKR",
    "Xi Jinping": "CHN",
    "Netanyahu": "ISR",
    "Khamenei": "IRN",
    "Kim Jong-un": "PRK",
    "Kim Jong Un": "PRK",
    "Lula": "BRA",
    "Milei": "ARG",
    "Maduro": "VEN",
    "Modi": "IND",
    "Macron": "FRA",
    "Erdogan": "TUR",
    "Erdoğan": "TUR",
}
FRASES_DOS_ESTADOS_UNIDOS = ("casa branca", "white house", "casa blanca")

PESO_TERMO, PESO_ORGANIZACAO, PESO_PAIS = 2, 2, 1


def _formas(nome: str) -> set[str]:
    """O nome sem acento e, se for uma palavra só, com o feminino e o plural."""
    limpo = " ".join(sem_acento(nome).replace("-", " ").split())
    comeco, _, ultima = limpo.rpartition(" ")
    if nome[:1].isupper():
        return {limpo}
    return {f"{comeco} {forma}".strip() for forma in flexoes(ultima)}


@lru_cache
def nome_do_ator(iso3: str) -> str:
    return sem_acento(paises()[iso3].nome_pt)


@lru_cache
def _atores(governantes: bool = True) -> Nomes:
    valores = {t: nome_do_ator(iso3) if iso3 else "" for t, iso3 in nomes_de_paises().items()}
    for iso3, nomes in NO_LUGAR_DO_PAIS.items():
        for nome in nomes.split():
            valores |= dict.fromkeys(_formas(nome), nome_do_ator(iso3))
    valores |= dict.fromkeys(FRASES_DOS_ESTADOS_UNIDOS, nome_do_ator("USA"))
    for canonico, nomes in (*REGIOES.items(), *ORGANIZACOES.items()):
        valores |= {forma: canonico for nome in nomes for forma in _formas(nome)}
    escritas = escritas_de_paises() | SO_EM_MAIUSCULAS
    if governantes:
        escritas |= {nome: nome_do_ator(iso3) for nome, iso3 in GOVERNANTES.items()}
    return Nomes(valores, escritas)


def atores_em(texto: str, *, governantes: bool = True) -> list[str]:
    """Países, regiões e organizações citados, na forma canônica e na ordem da primeira menção.
    `governantes`: "Trump" vale como os Estados Unidos."""
    return _atores(governantes).em(texto)


def fora_dos_atores(texto: str) -> set[str]:
    return _atores().fora(texto)


_TERMOS = Nomes({termo: termo for termo in TERMOS_RI})


@dataclass(frozen=True)
class Relevancia:
    pontos: int
    sinais: tuple[str, ...]

    def passa(self, minimo: int) -> bool:
        return self.pontos >= minimo


def avaliar(titulo: str, resumo: str | None = None) -> Relevancia:
    pontos = 0
    sinais: set[str] = set()
    for texto, multiplicador in ((titulo, 2), (resumo or "", 1)):
        novos = (set(_TERMOS.em(texto)) | set(atores_em(texto))) - sinais
        for sinal in novos:
            if sinal in ORGANIZACOES:
                peso = PESO_ORGANIZACAO
            else:
                peso = PESO_TERMO if sinal in TERMOS_RI else PESO_PAIS
            pontos += multiplicador * peso
        sinais |= novos
    return Relevancia(pontos=pontos, sinais=tuple(sorted(sinais)))
