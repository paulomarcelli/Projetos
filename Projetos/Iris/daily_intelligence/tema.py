"""Do que a pergunta trata: os atores, o assunto, a consulta à GDELT e o filtro das notícias.

A pergunta vira atores (países, regiões e organizações) e assunto: palavras conhecidas (`ASSUNTOS`,
em pt, en e es) e, para o resto, os próprios substantivos ("fertilizantes"). Sem LLM.

A regra do filtro: a notícia fala dos atores e do assunto no título ou no começo do resumo. Citar os
países de passagem não basta, e se nada servir, nada entra.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from functools import lru_cache
from os.path import commonprefix

from daily_intelligence.relevancia import ORGANIZACOES, REGIOES, atores_em, fora_dos_atores
from rag.tokenizacao import substantivos
from shared.geografia import Nomes, paises, sem_acento

IDIOMAS_DA_CONSULTA = "(sourcelang:portuguese OR sourcelang:english OR sourcelang:spanish)"
LIDE = 300  # caracteres do resumo que ainda contam como o assunto da matéria

# Assuntos por família: "tarifas" é comércio, "drones" é guerra. Antes do ponto e vírgula, como
# pedir à GDELT, em português e inglês: ela busca na tradução inglesa de cada matéria, então uma
# palavra só em português cortaria tudo. Depois, as outras formas que a imprensa usa em pt, en e es
# (o plural simples não precisa).
ASSUNTOS: dict[str, dict[str, str]] = {
    "guerra": {
        "guerra": "guerra, war",
        "conflito": "conflito, conflict; conflicto, disputa, dispute, tensao, tension, combate, "
        "fighting, confronto, hostilidade, hostilities",
        "paz": "paz, peace",
        "cessar fogo": "cessar-fogo, ceasefire; tregua, truce, alto el fuego",
        "ataque": "ataque, attack; strike, airstrike, bombardeio, bombardeo, bombing, ofensiva, "
        "offensive",
        "invasao": "invasão, invasion; invadir, invade, ocupacao, occupation, anexacao, anexar, "
        "annexation",
        "tropas": "tropas, troops; soldado, soldier",
        "defesa": "defesa, defense, defence; defensa, militar, militares, military, exercito, "
        "army, forcas armadas, armed forces, marinha, naval, navales, navy, patrulha, patrulla, "
        "patrol, warship",
        "armas": "armas, weapons; armamento, missil, misseis, missile, misil, misiles",
        "drones": "drones, drones; drone",
        "terrorismo": "terrorismo, terrorism; terrorista, terrorist",
    },
    "nuclear": {
        "nuclear": "nuclear, nuclear; nucleares, uranio, uranium, enriquecimento, enriquecimiento",
    },
    "comercio": {
        "comercio": "comércio, trade; comercial, comerciais, comerciales, venda, venta, sale, "
        "compra, exportacao, exportacion, exportaciones, exportar, exportador, export, "
        "importacao, importacion, importaciones, importar, import, "
        "reciprocidade, reciprocidad, reciprocity, antidumping",
        "tarifas": "tarifas, tariffs; tarifa, tariff, tarifaco, arancel, aranceles, sobretaxa, "
        "guerra comercial, trade war, tregua comercial, trade truce",
    },
    "sancoes": {
        "sancoes": "sanções, sanctions; sancao, sanction, sancion, sanciones, embargo, bloqueio, "
        "bloqueo, blockade",
    },
    "diplomacia": {
        "diplomacia": "diplomacia, diplomacy; diplomatico, diplomatica, diplomatic, chanceler, "
        "canciller, embaixador, embajador, ambassador",
        "cupula": "cúpula, summit; cumbre",
        "negociacoes": "negociações, talks, negotiations; negociacao, negociacion, "
        "negociaciones, dialogo",
        "acordo": "acordo, agreement, deal; acuerdo, tratado, treaty, pacto, pact",
    },
    "eleicoes": {
        "eleicoes": "eleições, election, elections; eleicao, eleccion, elecciones, eleitor, "
        "eleitores, eleitoral, electoral, candidato, candidate, urnas, ballot, voto, voter",
        "protestos": "protestos, protests; protesto, protest, protesta, manifestacao",
        "golpe": "golpe, coup",
    },
    "energia": {
        "petroleo": "petróleo, oil; crude, petroleum, petroleiro",
        "gas": '"gás natural", "natural gas"; gas, gasoduto, gasoducto, pipeline, gnl, lng',
        "energia": "energia, energy; energetico, energetica",
    },
    "clima": {
        "clima": "clima, climate; climatico, climatica, aquecimento global, global warming, "
        "calentamiento global, emissoes, emisiones, emissions",
        "desmatamento": "desmatamento, deforestation; deforestacion, queimada",
    },
    "migracao": {
        "migracao": "migração, migration; migracion, imigracao, inmigracion, immigration, "
        "emigracao, migrante, migrant, imigrante, inmigrante, immigrant",
        "refugiados": "refugiados, refugees; refugiado, refugee, deslocados, desplazados, "
        "displaced, asilo, asylum",
        "fronteira": "fronteira, border; frontera",
    },
    "humanitaria": {
        "fome": "fome, hunger, famine; hambre, hambruna, inseguranca alimentar, food security, "
        "food insecurity, malnutrition, desnutricao",
        "ajuda humanitaria": '"ajuda humanitária", humanitarian; humanitario, humanitaria',
    },
    "economia": {
        "dolar": "dólar, dollar; dolares",
        "moeda": "moeda, currency; moneda, currencies, moeda de reserva, reserve currency, "
        "moneda de reserva, desdolarizacao, desdolarizacion, dedollarization, cambio",
        "inflacao": "inflação, inflation; inflacion, juros, interest rates",
        "divida": "dívida, debt; deuda",
    },
    "tecnologia": {
        "semicondutores": "semicondutores, semiconductors; semicondutor, semiconductor, "
        "semiconductores, chip, microchip",
        "inteligencia artificial": '"inteligência artificial", "artificial intelligence"',
    },
    "soja": {"soja": "soja, soybean, soybeans; soy"},
    "carne": {"carne": "carne, beef; meat"},
    "graos": {
        "trigo": "trigo, wheat",
        "milho": "milho, corn; maiz, maize",
        "graos": "grãos, grain; granos",
    },
    "minerais": {
        "litio": "lítio, lithium",
        "terras raras": '"terras raras", "rare earths"; rare earth, tierras raras, '
        "mineral critico, minerais criticos, minerales criticos, critical minerals",
    },
    "ferro": {"minerio de ferro": '"minério de ferro", "iron ore"; mineral de hierro'},
    "agua": {"agua": "água, water; hidrico, hidrica"},
    "saude": {"saude": "saúde, health; salud, sanitario, sanitaria"},
    "direitos": {"direitos humanos": '"direitos humanos", "human rights"; derechos humanos'},
    "independencia": {
        "independencia": "independência, independence; independente, independiente, independent, "
        "referendo, referendum, soberania, sovereignty",
    },
    "crime": {
        "narcotrafico": 'narcotráfico, "drug trafficking"; cartel, carteis, trafico de drogas, '
        "crime organizado, crimen organizado, organized crime",
    },
}
# Lugar que é o próprio assunto (cada um é uma família). Dito no título, basta um dos atores e algum
# outro assunto: a notícia da pista militar chinesa no mar do Sul da China não cita as Filipinas, e
# a da nevasca na Caxemira não é da disputa.
LUGARES: dict[str, str] = {
    "artico": "Ártico, Arctic; artica",
    "amazonia": 'Amazônia, "Amazon rainforest"; amazonico, amazonica, amazon forest',
    "canal do panama": '"canal do Panamá", "Panama Canal"; canal de panama',
    "caxemira": "Caxemira, Kashmir; cachemira",
    "crimeia": "Crimeia, Crimea",
    "essequibo": "Essequibo, Essequibo; esequibo",
    "malvinas": "Malvinas, Falklands; falkland",
    "mar do sul da china": '"mar do Sul da China", "South China Sea"; '
    "mar de china meridional, mar del sur de china, west philippine sea, scarborough, huangyan, "
    "spratly, paracel, second thomas, sabina shoal",
    "mar vermelho": '"mar Vermelho", "Red Sea"; mar rojo',
    "ormuz": "Ormuz, Hormuz",
    "saara ocidental": '"Saara Ocidental", "Western Sahara"; sahara occidental',
}
ASSUNTOS |= {lugar: {lugar: formas} for lugar, formas in LUGARES.items()}
CENARIO = {"onu", *REGIOES}
FAMILIA = {assunto: f for f, assuntos in ASSUNTOS.items() for assunto in assuntos}
# O que dois países fazem entre si: aqui, um título sobre os dois já é do assunto.
ENTRE_PAISES = {
    "guerra",
    "conflito",
    "paz",
    "acordo",
    "negociacoes",
    "cupula",
    "diplomacia",
    "comercio",
}

# Substantivos e adjetivos que uma pergunta sobre o futuro tem e que não dizem o assunto. Os longos
# valem pelo começo da palavra ("evoluc" → evolução, evolución).
_COMECOS = """
acontec aliad alliad aproxima aumento caminho cenari challeng chance conjunt consecuen consequen
contexto cooperac cooperat countries country crescente decad desafi desenvolv development diminuic
efecto efeito effect escenari espacio espaco estrateg estrecho estreito evoluc evolution extern
forma futur global gobiern govern grande impact influen intern lideranca longo maior mayor mercado
mudanca mundi mundo nacion nation neighbo nivel nova novo nueva nuevo outlook papel partir passad
perspect poder politic posibl posic posit possib possiv potenci potent pressao pressure principa
probl process product producto produto program proxim questao question reducao reduction regiao
region relac relation resultad riesgo risco scenari securit segur serie situac situat strait
strateg tendenc trend vecin vizinh world
"""
_INTEIRAS = """
allies ally ano anos area base cambio caso change cinco coisa crise crisis curto dez end fim fin
forca force fuerza ilha isla island lado leste limite mar medida medio meio modo new next norte
oeste ordem orden order pais paises part parte plano plazo ponto power prazo role sea sector
seculo setor sistema sul sur tema term tipo vez volta year years
"""
SEM_ASSUNTO, SEM_ASSUNTO_INTEIRAS = tuple(_COMECOS.split()), frozenset(_INTEIRAS.split())


def _aspas(forma: str) -> str:
    return f'"{forma}"' if " " in forma else forma


def _para_pedir(formas: str) -> list[str]:
    return [f.strip().strip('"') for f in formas.partition(";")[0].split(",")]


def _separadas(formas: str) -> list[str]:
    return [f.strip() for f in formas.replace(";", ",").replace('"', "").split(",")]


@lru_cache
def _assuntos() -> Nomes:
    valores: dict[str, str] = {}
    for assuntos in ASSUNTOS.values():
        for assunto, formas in assuntos.items():
            for forma in _separadas(formas):
                termo = " ".join(sem_acento(forma).replace("-", " ").split())
                plural = f"{termo[:-2]}oes" if termo.endswith("ao") else f"{termo}s"
                valores[termo] = valores[plural] = assunto
    return Nomes(valores)


@lru_cache
def _nomes_de_lugares() -> re.Pattern[str]:
    formas = {re.escape(f) for lugar in LUGARES.values() for f in _separadas(lugar)}
    return re.compile("|".join(sorted(formas, key=len, reverse=True)), re.IGNORECASE)


def assuntos_em(texto: str) -> list[str]:
    """Os assuntos conhecidos que o texto cita, na ordem da primeira menção."""
    return _assuntos().em(texto)


def _esqueleto(palavra: str) -> str:
    """A palavra sem o que muda na grafia entre pt, es e en ("hydrogen" → "idrogen")."""
    p = sem_acento(palavra).removeprefix("h")
    for de, para in (("ph", "f"), ("th", "t"), ("ck", "c"), ("k", "c"), ("y", "i")):
        p = p.replace(de, para)
    return "".join(c for i, c in enumerate(p) if i == 0 or c != p[i - 1]).removesuffix("s")


def _mesma_palavra(a: str, b: str) -> bool:
    """A mesma palavra em pt, es ou en: igual, ou com o começo em comum ("fertilizantes",
    "fertilizer"). Recebe esqueletos."""
    comum = len(commonprefix([a, b]))
    return a == b or (comum >= 5 and comum >= 0.65 * max(len(a), len(b)))


@dataclass(frozen=True)
class Tema:
    entidades: tuple[str, ...]  # atores, na forma canônica e na ordem: ("brasil", "china")
    palavras: tuple[str, ...]  # assuntos conhecidos, em português, sem acento: ("soja",)
    livres: tuple[str, ...] = ()  # o resto do assunto, como a pessoa escreveu

    @property
    def vazio(self) -> bool:
        return not self.entidades and not self.palavras and not self.livres

    @property
    def chave(self) -> str:
        partes = (self.entidades, self.palavras, tuple(p.casefold() for p in self.livres))
        return "#".join("|".join(sorted(p)) for p in partes)

    @property
    def especificas(self) -> list[str]:
        """Os assuntos que não são só a relação entre os atores."""
        return [p for p in self.palavras if p not in ENTRE_PAISES]

    def livres_em(self, texto: str) -> int:
        """Quantas das palavras livres o texto traz, em pt, es ou en."""
        if not self.livres:
            return 0
        do_texto = {_esqueleto(p) for p in _assuntos().fora(texto)}
        esqueletos = [_esqueleto(livre) for livre in self.livres]
        return sum(any(_mesma_palavra(e, p) for p in do_texto) for e in esqueletos)


def _diz_o_assunto(palavra: str) -> bool:
    p = sem_acento(palavra)
    return len(p) >= 3 and p not in SEM_ASSUNTO_INTEIRAS and not p.startswith(SEM_ASSUNTO)


def entender(tema: str) -> Tema:
    """Do texto livre da pergunta (pt, en ou es) para os atores e o assunto."""
    entidades = tuple(atores_em(tema))[:5]
    palavras = tuple(assuntos_em(tema))[:4]
    de_fora = fora_dos_atores(tema) & _assuntos().fora(tema)
    livres = [p for p in substantivos(tema) if sem_acento(p) in de_fora and _diz_o_assunto(p)]
    return Tema(entidades, palavras, tuple(livres)[:3])


@lru_cache
def _pedir_ator(ator: str) -> tuple[str, ...]:
    """Como pedir o ator à GDELT, em português e inglês."""
    if nomes := ORGANIZACOES.get(ator) or REGIOES.get(ator):
        return nomes[:2]
    pais = next(p for p in paises().values() if sem_acento(p.nome_pt) == ator)
    outros = {"GBR": ["Britain"], "PSE": ["Palestinian", "Gaza"], "TUR": ["Turkey"]}
    outros["COD"] = ["DR Congo"]
    return (pais.nome_pt, pais.nome_en, *outros.get(pais.iso3, []))


def _grupo(formas) -> str:
    # a GDELT recusa termo com menos de 3 letras
    termos = list(dict.fromkeys(_aspas(f) for f in formas if len(f) >= 3))
    return termos[0] if len(termos) == 1 else "(" + " OR ".join(termos) + ")"


def _pedir_assunto(assunto: str) -> list[str]:
    return _para_pedir(ASSUNTOS[FAMILIA[assunto]][assunto])


def consulta_da_gdelt(tema: Tema) -> str | None:
    """Os dois primeiros atores (todos de uma vez não deixam sobrar matéria) e o assunto, o mais
    preciso que houver. Uma palavra sem tradução conhecida só vai quando é tudo o que se tem."""
    grupos = [_grupo(_pedir_ator(e)) for e in tema.entidades[:2]]
    assuntos = (tema.especificas or list(tema.palavras))[:2]
    if grupos and assuntos:
        grupos.append(_grupo([f for a in assuntos for f in _pedir_assunto(a)]))
    elif tema.palavras:
        grupos += [_grupo(_pedir_assunto(a)) for a in tema.palavras[:3]]
    elif not grupos:
        grupos = [_grupo((p,)) for p in tema.livres]
    return f"{' '.join(grupos)} {IDIOMAS_DA_CONSULTA}" if grupos else None


def serve(
    tema: Tema, titulo: str, resumo: str | None, *, quem: str = "", da_gdelt: bool = False
) -> bool:
    """A notícia é do tema? `quem` publica, se for um ator (governo ou organismo), conta como
    citado: a nota do Itamaraty sobre a China é de um tema Brasil e China. Na matéria `da_gdelt` só
    se vê o título, mas a consulta garante que o corpo cita os atores e o assunto."""
    cabeca = f"{titulo} {(resumo or '')[:LIDE]}"
    ditos = set(assuntos_em(cabeca))
    conhecidos = ditos & set(tema.palavras)
    livres = tema.livres_em(cabeca)
    atores = set(tema.entidades)
    no_titulo_ditos = set(assuntos_em(titulo))
    if not atores:
        if not da_gdelt and not no_titulo_ditos and not tema.livres_em(titulo):
            return False  # o título não diz assunto nenhum: é uma retrospectiva, uma lista
        partes = len(tema.palavras) + len(tema.livres)
        return len(conhecidos) + livres >= (1 if da_gdelt else min(2, partes))

    # a região e a ONU, no título, dizem onde ou com quem, não que a matéria é de outro país
    # e quem governa diz que a matéria é do tema, mas não que ela é de outro país: "Trump prorroga a
    # trégua com a China" interessa a quem pergunta do Brasil e da China
    outros = set(atores_em(titulo, governantes=False)) - CENARIO
    no_titulo = [a for a in atores_em(titulo) if a in atores or a in outros]
    publica = set(atores_em(quem)) & atores
    citados = set(atores_em(cabeca)) & atores
    # o título é de outro país (com uma região no tema não dá para saber: a Espanha é Europa)
    if no_titulo and not atores & {*no_titulo, *CENARIO}:
        return False
    if not da_gdelt and (not citados or len(citados | publica) < min(2, len(atores))):
        do_lugar = no_titulo_ditos & set(tema.palavras) & set(LUGARES)
        # "South China Sea" não cita a China: o ator tem de estar fora do nome do lugar
        fora_do_nome = atores_em(_nomes_de_lugares().sub(" ", cabeca)) if do_lugar else []
        if atores.isdisjoint(fora_do_nome) or ditos <= set(LUGARES):
            return False
    familias = {FAMILIA[p] for p in tema.palavras}
    # há um terceiro país no título, e o assunto dele é outro: "Brasil e China condenam o ataque a
    # Cuba" não é do comércio entre Brasil e China
    # (numa pergunta só sobre Cuba, qualquer assunto de Cuba serve)
    tem_foco = len(atores) > 1 or bool(tema.palavras or tema.livres)
    terceiro = set(no_titulo) - atores - CENARIO
    if tem_foco and terceiro and not tema.livres_em(titulo):
        do_titulo = {FAMILIA[d] for d in no_titulo_ditos}
        alheios = {FAMILIA[d] for d in no_titulo_ditos if d not in ENTRE_PAISES}
        if alheios and do_titulo.isdisjoint(familias):
            return False
    # o título é sobre os atores do tema: são os dois primeiros que ele cita. Com dois países no
    # tema, a região não faz par ("China e Ásia Central" não é a China com a Coreia do Norte)
    paises = atores - CENARIO
    primeiros = set(no_titulo[:2])
    par = (primeiros | (publica if primeiros else set())) & (paises if len(paises) > 1 else atores)
    do_par = primeiros <= atores and len(par) >= 2
    ditas = {FAMILIA[d] for d in ditos}
    da_relacao = not ditas.isdisjoint(FAMILIA[p] for p in tema.palavras if p in ENTRE_PAISES)
    if tema.especificas or tema.livres:
        # "fome" aceita "ajuda humanitária"; da guerra, só a própria palavra (tropa não é ataque)
        proximas = {FAMILIA[p] for p in tema.especificas} - {"guerra"}
        preciso = bool(ditos & set(tema.especificas)) or not ditas.isdisjoint(proximas)
        no_assunto = preciso or livres > 0 or (do_par and da_relacao)
    elif tema.palavras:
        no_assunto = da_relacao or do_par
    else:
        no_assunto = do_par or (len(atores) == 1 and bool(atores & set(no_titulo)))
    if no_assunto or not da_gdelt:
        return no_assunto
    # o corpo é do assunto se ele foi na consulta; falta o título não ser de outro país nem de outra
    # coisa ("Trump não veta a lei dos chips da China" cita a soja no meio do texto)
    foi_na_consulta = bool(tema.especificas or (tema.palavras and not tema.livres))
    outra_coisa = {FAMILIA[d] for d in ditos if d not in ENTRE_PAISES} - familias
    do_tema = set(no_titulo) <= atores and bool(set(no_titulo) - CENARIO)
    return foi_na_consulta and do_tema and not outra_coisa
