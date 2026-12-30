"""Notícias sob demanda: buscadas só quando uma análise é criada, sobre o tema dela.

Em vez de coletar o tempo todo, a Iris pergunta à GDELT (e filtra os feeds RSS e as fontes oficiais
e de análise do catálogo `fontes_oficiais`) apenas pelo tema
da análise — "guerra entre Rússia e Ucrânia" — e devolve as poucas notícias mais aderentes (5 a 10),
cada uma com um trecho curto e o link. Esse é o contexto recente que a análise junta com o RAG dos
documentos.

Sem banco e sem LLM: o tema vira consulta por código (entidades e palavras conhecidas, em português
e inglês), o resultado passa pelo filtro de relevância e pela deduplicação, e fica em cache por
algumas horas. Duas análises sobre o mesmo tema não buscam de novo.

A GDELT aceita um pedido a cada ~5 s por IP: os pedidos esperam a vez (trava global).
"""

from __future__ import annotations

import logging
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Literal

import httpx

from daily_intelligence import extracao
from daily_intelligence.deduplicacao import Deduplicador, texto_de_comparacao
from daily_intelligence.fontes import gdelt, rss
from daily_intelligence.fontes.gdelt import ErroDeFonte
from daily_intelligence.modelos import NoticiaColetada
from daily_intelligence.relevancia import _achados, _siglas, avaliar, paises_em
from daily_intelligence.texto import cortar
from daily_intelligence.urls import canonica
from fontes_oficiais.catalogo import FONTES
from fontes_oficiais.servico import Fontes
from shared.config import Settings

logger = logging.getLogger(__name__)

# Quem fala: a imprensa, um ator (governo ou organismo: é a posição dele, não a prova do fato) ou
# um centro de análise.
TipoDeNoticia = Literal["imprensa", "oficial", "analise"]
TIPOS_DAS_FONTES: tuple[TipoDeNoticia, ...] = ("oficial", "analise")

INTERVALO_DA_GDELT = 5.0  # segundos entre pedidos (limite da própria GDELT)
IDIOMAS_DA_CONSULTA = "(sourcelang:portuguese OR sourcelang:english OR sourcelang:spanish)"

# Entidade (forma canônica, sem acento) → como pedir à GDELT, em português e inglês.
# Termos com menos de 3 letras ficam de fora: a GDELT recusa.
ENTIDADES: dict[str, tuple[str, ...]] = {
    "russia": ("Rússia", "Russia"),
    "ucrania": ("Ucrânia", "Ukraine"),
    "estados unidos": ("Estados Unidos", "United States"),
    "china": ("China",),
    "brasil": ("Brasil", "Brazil"),
    "argentina": ("Argentina",),
    "venezuela": ("Venezuela",),
    "colombia": ("Colômbia", "Colombia"),
    "mexico": ("México", "Mexico"),
    "cuba": ("Cuba",),
    "chile": ("Chile",),
    "bolivia": ("Bolívia", "Bolivia"),
    "peru": ("Peru",),
    "paraguai": ("Paraguai", "Paraguay"),
    "uruguai": ("Uruguai", "Uruguay"),
    "canada": ("Canadá", "Canada"),
    "alemanha": ("Alemanha", "Germany"),
    "franca": ("França", "France"),
    "reino unido": ("Reino Unido", "United Kingdom", "Britain"),
    "italia": ("Itália", "Italy"),
    "espanha": ("Espanha", "Spain"),
    "portugal": ("Portugal",),
    "polonia": ("Polônia", "Poland"),
    "turquia": ("Turquia", "Turkey"),
    "israel": ("Israel",),
    "palestina": ("Palestina", "Palestinian", "Gaza"),
    "libano": ("Líbano", "Lebanon"),
    "siria": ("Síria", "Syria"),
    "ira": ("Irã", "Iran"),
    "iraque": ("Iraque", "Iraq"),
    "iemen": ("Iêmen", "Yemen"),
    "arabia saudita": ("Arábia Saudita", "Saudi Arabia"),
    "egito": ("Egito", "Egypt"),
    "india": ("Índia", "India"),
    "paquistao": ("Paquistão", "Pakistan"),
    "afeganistao": ("Afeganistão", "Afghanistan"),
    "japao": ("Japão", "Japan"),
    "coreia do sul": ("Coreia do Sul", "South Korea"),
    "coreia do norte": ("Coreia do Norte", "North Korea"),
    "taiwan": ("Taiwan",),
    "sudao": ("Sudão", "Sudan"),
    "etiopia": ("Etiópia", "Ethiopia"),
    "nigeria": ("Nigéria", "Nigeria"),
    "africa do sul": ("África do Sul", "South Africa"),
    "angola": ("Angola",),
    "mocambique": ("Moçambique", "Mozambique"),
    "groenlandia": ("Groenlândia", "Greenland"),
    "onu": ("ONU", "Nações Unidas", "United Nations"),
    "otan": ("OTAN", "NATO"),
    "ue": ("União Europeia", "European Union"),
    "mercosul": ("Mercosul", "Mercosur"),
    "brics": ("BRICS",),
    "g20": ("G20",),
    "fmi": ("FMI", "IMF"),
    "omc": ("OMC", "WTO"),
}

# Outros nomes que o tema pode trazer para as mesmas entidades ("un" e "eu" só como sigla, abaixo).
SINONIMOS = {
    "nacoes unidas": "onu",
    "united nations": "onu",
    "naciones unidas": "onu",
    "nato": "otan",
    "uniao europeia": "ue",
    "european union": "ue",
    "union europea": "ue",
    "mercosur": "mercosul",
    "imf": "fmi",
    "wto": "omc",
    "united kingdom": "reino unido",
    "britain": "reino unido",
    "britanico": "reino unido",
    "british": "reino unido",
    "turkey": "turquia",
    "poland": "polonia",
    "italy": "italia",
    "spain": "espanha",
    "japan": "japao",
    "india": "india",
    "iraq": "iraque",
    "egypt": "egito",
    "sudan": "sudao",
    "venezuelan": "venezuela",
    "uk": "reino unido",
}
SIGLAS = {
    "ONU": "onu",
    "UN": "onu",
    "OTAN": "otan",
    "NATO": "otan",
    "UE": "ue",
    "EU": "ue",
    "FMI": "fmi",
    "IMF": "fmi",
    "OMC": "omc",
    "WTO": "omc",
    "BRICS": "brics",
    "G20": "g20",
}
_NOMES = (set(SINONIMOS) | set(ENTIDADES)) - {"ira", "ue"}  # "ira"/"ue" só pelos países e siglas

# Palavras do assunto com tradução conhecida (só estas entram na consulta: uma palavra em português
# sem a versão em inglês cortaria as matérias em inglês).
PALAVRAS: dict[str, tuple[str, ...]] = {
    "guerra": ("war",),
    "conflito": ("conflict",),
    "paz": ("peace",),
    "cessar fogo": ("ceasefire",),
    "sancoes": ("sanctions",),
    "acordo": ("agreement", "deal"),
    "eleicoes": ("election", "elections"),
    "eleicao": ("election",),
    "tarifas": ("tariffs",),
    "comercio": ("trade",),
    "petroleo": ("oil",),
    "nuclear": ("nuclear",),
    "refugiados": ("refugees",),
    "migracao": ("migration",),
    "fronteira": ("border",),
    "ataque": ("attack",),
    "ataques": ("attacks",),
    "drones": ("drones",),
    "cupula": ("summit",),
    "negociacoes": ("talks", "negotiations"),
    "golpe": ("coup",),
    "protestos": ("protests",),
    "inflacao": ("inflation",),
    "clima": ("climate",),
    "armas": ("weapons",),
    "invasao": ("invasion",),
    "terrorismo": ("terrorism",),
    "diplomacia": ("diplomacy",),
    "energia": ("energy",),
    "fome": ("hunger", "famine"),
    "ajuda humanitaria": ("humanitarian aid",),
}
# Como a palavra se escreve (a GDELT compara o texto literal, com acento).
GRAFIA = {
    "cessar fogo": "cessar-fogo",
    "sancoes": "sanções",
    "eleicoes": "eleições",
    "eleicao": "eleição",
    "comercio": "comércio",
    "petroleo": "petróleo",
    "migracao": "migração",
    "cupula": "cúpula",
    "negociacoes": "negociações",
    "inflacao": "inflação",
    "invasao": "invasão",
    "ajuda humanitaria": "ajuda humanitária",
}
# Palavras que não dizem o assunto (para o tema fora do vocabulário).
VAZIAS = {
    "sobre",
    "entre",
    "contra",
    "para",
    "como",
    "qual",
    "quais",
    "quando",
    "onde",
    "porque",
    "pode",
    "podem",
    "seria",
    "vai",
    "isso",
    "essa",
    "esse",
    "esta",
    "este",
    "análise",
    "analise",
    "cenario",
    "cenário",
    "cenarios",
    "cenários",
    "impacto",
    "impactos",
    "futuro",
    "situação",
    "situacao",
    "relação",
    "relacao",
    "relações",
    "relacoes",
    "with",
    "about",
    "between",
    "what",
    "will",
    "that",
    "this",
    "the",
    "and",
}
LIDE = 300  # caracteres do resumo que ainda contam como o assunto da matéria
# Palavras do mesmo assunto: "drones contra Kiev" é da guerra, "tarifas" é do comércio.
ASSUNTOS = (
    {"guerra", "conflito", "paz", "cessar fogo", "ataque", "ataques", "drones", "armas"}
    | {"invasao", "terrorismo", "negociacoes"},
    {"nuclear", "armas", "sancoes", "negociacoes", "acordo"},
    {"comercio", "tarifas", "sancoes", "acordo", "petroleo", "inflacao"},
    {"petroleo", "energia", "clima"},
    {"refugiados", "migracao", "fronteira", "fome", "ajuda humanitaria"},
    {"eleicoes", "eleicao", "protestos", "golpe"},
    {"diplomacia", "cupula", "negociacoes", "acordo"},
)
_PALAVRA_DO_INGLES = {en: pt for pt, ens in PALAVRAS.items() for en in ens}


@dataclass(frozen=True)
class Tema:
    entidades: tuple[str, ...]  # formas canônicas: ("russia", "ucrania")
    palavras: tuple[str, ...]  # em português, sem acento: ("guerra",)
    livres: tuple[str, ...] = ()  # só quando o tema não tem nada do vocabulário

    @property
    def vazio(self) -> bool:
        return not self.entidades and not self.palavras and not self.livres

    @property
    def chave(self) -> str:
        partes = (self.entidades, self.palavras, tuple(p.casefold() for p in self.livres))
        return "#".join("|".join(sorted(p)) for p in partes)


def _entidades_em(texto: str) -> set[str]:
    achados = paises_em(texto) | _achados(texto, _NOMES)
    siglas = {SIGLAS[s.upper()] for s in _siglas(texto, set(SIGLAS))}
    return {SINONIMOS.get(a, a) for a in achados} | siglas


def _palavras_em(texto: str) -> set[str]:
    pt = _achados(texto, set(PALAVRAS))
    en = {_PALAVRA_DO_INGLES[e] for e in _achados(texto, set(_PALAVRA_DO_INGLES))}
    return pt | en


def _fala_do_assunto(titulo: str, resumo: str | None, tema: Tema, quem: str = "") -> bool:
    """Citar os países de passagem não basta: o assunto do tema está no título ou no começo do
    resumo (há feed que manda a matéria inteira), ou o título já é sobre os países do tema (dois,
    ou o único que houver). `quem` publica, se for um ator, conta como um deles."""
    if not tema.entidades or not tema.palavras:
        return True  # sem um dos dois, quem chama já exigiu o que havia
    parentes = set(tema.palavras).union(*(a for a in ASSUNTOS if a & set(tema.palavras)))
    if _palavras_em(f"{titulo} {(resumo or '')[:LIDE]}") & parentes:
        return True
    return len(_entidades_em(f"{titulo} {quem}") & set(tema.entidades)) >= min(
        2, len(tema.entidades)
    )


def entender(tema: str) -> Tema:
    """Do texto livre da análise para entidades e palavras conhecidas (pt, en ou es)."""
    entidades = tuple(sorted(_entidades_em(tema)))[:4]
    palavras = tuple(sorted(_palavras_em(tema)))[:3]
    if entidades or palavras:
        return Tema(entidades, palavras)
    livres = [p for p in re.findall(r"[^\W\d_]{4,}", tema) if p.casefold() not in VAZIAS]
    return Tema((), (), tuple(dict.fromkeys(livres))[:3])


def _grupo(variantes: tuple[str, ...]) -> str:
    termos = []
    for v in variantes:
        if len(v) < 3:
            continue
        termos.append(f'"{v}"' if " " in v else v)
    termos = list(dict.fromkeys(termos))
    if not termos:
        return ""
    return termos[0] if len(termos) == 1 else "(" + " OR ".join(termos) + ")"


def consulta_da_gdelt(tema: Tema) -> str | None:
    """Entidades em E (cada uma com as formas em português e inglês) e até 2 palavras do assunto."""
    grupos = []
    for e in tema.entidades:
        grupos.append(_grupo(ENTIDADES.get(e, (e,))))
    for p in tema.palavras[:2]:
        grupos.append(_grupo((GRAFIA.get(p, p), *PALAVRAS[p])))
    grupos += [_grupo((p,)) for p in tema.livres]
    grupos = [g for g in grupos if g]
    if not grupos:
        return None
    return " ".join(grupos) + " " + IDIOMAS_DA_CONSULTA


@dataclass(frozen=True)
class NoticiaDoTema:
    titulo: str
    veiculo: str
    url: str
    publicada_em: datetime | None
    idioma: str | None
    origem: str
    trecho: str | None
    origem_do_trecho: str | None
    aderencia: int  # quanto do tema aparece no título e no resumo
    pontos: int  # ordem final: aderência + relevância para RI + atualidade
    tipo: TipoDeNoticia = "imprensa"


@dataclass(frozen=True)
class ContextoDeNoticias:
    tema: Tema
    consulta: str | None
    noticias: tuple[NoticiaDoTema, ...]
    falhas_de_fonte: tuple[str, ...]
    buscado_em: datetime
    do_cache: bool = False


@dataclass
class _Candidata:
    noticia: NoticiaColetada
    aderencia: int
    pontos: int
    tipo: TipoDeNoticia = "imprensa"


def _pontuar(
    noticia: NoticiaColetada, tema: Tema, agora: datetime, tipo: TipoDeNoticia = "imprensa"
) -> _Candidata:
    texto = f"{noticia.titulo} {noticia.resumo or ''}"
    entidades = len(_entidades_em(texto) & set(tema.entidades))
    palavras = len(_palavras_em(texto) & set(tema.palavras))
    palavras += len(_achados(texto, set(tema.livres)))
    no_titulo = len(_entidades_em(noticia.titulo) & set(tema.entidades))
    aderencia = 2 * entidades + palavras + no_titulo
    atualidade = 0
    if noticia.publicada_em is not None:
        idade = agora - noticia.publicada_em
        atualidade = 2 if idade <= timedelta(hours=24) else 1 if idade <= timedelta(days=3) else 0
    relevancia = min(avaliar(noticia.titulo, noticia.resumo).pontos, 8) // 2
    return _Candidata(noticia, aderencia, 3 * aderencia + relevancia + atualidade, tipo)


def com_reserva(itens: list, limite: int) -> list:
    """Os primeiros `limite` itens, com até um terço dos lugares guardado para as posições oficiais
    e análises: a imprensa, sempre em maior número, não as tira da lista. Mantém a ordem."""
    fora = [i for i in range(len(itens)) if itens[i].tipo != "imprensa"]
    guardados = set(fora[: max(1, limite // 3)]) if limite > 1 else set()
    for i in range(len(itens)):
        if len(guardados) >= limite:
            break
        guardados.add(i)
    return [itens[i] for i in sorted(guardados)]


@dataclass
class _Entrada:
    contexto: ContextoDeNoticias
    expira: float


@dataclass
class BuscadorDeNoticias:
    """Uma instância por processo (guarda o cache e a vez da GDELT)."""

    settings: Settings
    http: httpx.Client
    fontes: Fontes | None = None
    _cache: dict[str, _Entrada] = field(default_factory=dict)
    _trava_do_cache: threading.Lock = field(default_factory=threading.Lock)
    _trava_da_gdelt: threading.Lock = field(default_factory=threading.Lock)
    _ultima_gdelt: float = 0.0

    def buscar(self, tema_livre: str, *, limite: int = 8, horas: int = 72) -> ContextoDeNoticias:
        tema = entender(tema_livre)
        chave = f"{tema.chave}@{limite}@{horas}"
        agora_monotonico = time.monotonic()
        with self._trava_do_cache:
            entrada = self._cache.get(chave)
            if entrada and entrada.expira > agora_monotonico:
                return ContextoDeNoticias(**{**entrada.contexto.__dict__, "do_cache": True})

        contexto = self._buscar_sem_cache(tema, limite=limite, horas=horas)
        if contexto.noticias:  # resultado vazio (ou fonte fora do ar) não fica guardado
            validade = self.settings.news_context_cache_minutes * 60
            with self._trava_do_cache:
                self._cache[chave] = _Entrada(contexto, agora_monotonico + validade)
                self._podar(agora_monotonico)
        return contexto

    def _podar(self, agora: float) -> None:
        for chave in [c for c, e in self._cache.items() if e.expira <= agora]:
            del self._cache[chave]
        while len(self._cache) > 256:  # teto de memória: sai a mais antiga
            del self._cache[next(iter(self._cache))]

    def _gdelt(self, consulta: str, horas: int) -> list[NoticiaColetada]:
        with self._trava_da_gdelt:
            for tentativa in (1, 2):  # 429 (muitos pedidos): espera a vez e tenta só mais uma
                espera = INTERVALO_DA_GDELT - (time.monotonic() - self._ultima_gdelt)
                if espera > 0:
                    time.sleep(espera)
                try:
                    return gdelt.coletar(
                        self.http,
                        base_url=self.settings.gdelt_base_url,
                        consulta=consulta,
                        janela_minutos=horas * 60,
                        max_registros=self.settings.news_context_candidates,
                        ordem="hybridrel",
                    )
                except ErroDeFonte as erro:
                    causa = erro.__cause__
                    limite = (
                        isinstance(causa, httpx.HTTPStatusError)
                        and causa.response.status_code == 429
                    )
                    if not limite or tentativa == 2:
                        raise
                finally:
                    self._ultima_gdelt = time.monotonic()
        return []

    def _rss(self, tema: Tema) -> tuple[list[NoticiaColetada], list[str]]:
        noticias: list[NoticiaColetada] = []
        falhas: list[str] = []

        def ler(feed: str):
            try:
                return rss.coletar(self.http, feed), None
            except ErroDeFonte as erro:
                return [], f"{rss.veiculo_do_feed(feed)}: {erro}"

        with ThreadPoolExecutor(max_workers=6) as grupo:
            for itens, falha in grupo.map(ler, self.settings.rss_feeds):
                if falha:
                    falhas.append(falha)
                for n in itens:  # dos feeds, só o que fala do tema no título ou no resumo
                    texto = f"{n.titulo} {n.resumo or ''}"
                    if tema.entidades:
                        if set(tema.entidades) <= _entidades_em(texto) and _fala_do_assunto(
                            n.titulo, n.resumo, tema
                        ):
                            noticias.append(n)
                    elif tema.palavras:
                        if _palavras_em(texto) & set(tema.palavras):
                            noticias.append(n)
                    elif len(_achados(texto, set(tema.livres))) == len(tema.livres):
                        noticias.append(n)
        return noticias, falhas

    def _das_fontes(
        self, tema: Tema
    ) -> tuple[list[tuple[NoticiaColetada, TipoDeNoticia]], list[str]]:
        """Posições oficiais e análises do tema. Quem publica conta como ator citado: a nota do
        Itamaraty sobre a China é de um tema Brasil e China, mesmo sem dizer "Brasil"."""
        if self.fontes is None:
            return [], []
        try:
            achado = self.fontes.recentes(TIPOS_DAS_FONTES)
        except Exception as erro:  # um defeito aqui não pode tirar as notícias da análise
            logger.warning("Fontes oficiais indisponíveis (%s)", type(erro).__name__)
            return [], ["fontes oficiais: indisponíveis"]
        saida: list[tuple[NoticiaColetada, TipoDeNoticia]] = []
        for item in achado.itens:
            fonte = FONTES[item.fonte]
            if item.publicado_em is None:  # sem data, não dá para dizer que é recente
                continue
            texto = f"{item.titulo} {item.resumo or ''}"
            if tema.entidades:
                citadas = _entidades_em(texto) & set(tema.entidades)
                atores = citadas | (_entidades_em(fonte.origem) & set(tema.entidades))
                serve = (
                    bool(citadas)
                    and len(atores) >= min(2, len(tema.entidades))
                    and _fala_do_assunto(item.titulo, item.resumo, tema, fonte.origem)
                )
            elif tema.palavras:
                serve = bool(_palavras_em(texto) & set(tema.palavras))
            else:
                serve = len(_achados(texto, set(tema.livres))) == len(tema.livres)
            if serve:
                noticia = NoticiaColetada(
                    url=item.url,
                    titulo=item.titulo,
                    veiculo=fonte.nome,
                    origem="fonte",
                    publicada_em=item.publicado_em,
                    idioma=item.idioma,
                    resumo=item.resumo,
                )
                saida.append((noticia, fonte.tipo))
        return saida, [f"{FONTES[i].nome}: {motivo}" for i, motivo in achado.falhas.items()]

    def _buscar_sem_cache(self, tema: Tema, *, limite: int, horas: int) -> ContextoDeNoticias:
        agora = datetime.now(UTC)
        consulta = consulta_da_gdelt(tema)
        if tema.vazio or consulta is None:
            return ContextoDeNoticias(tema, None, (), (), agora)

        # as fontes correm ao lado da GDELT, que faz a busca esperar a vez
        ao_lado = ThreadPoolExecutor(max_workers=1)
        das_fontes = ao_lado.submit(self._das_fontes, tema)
        ao_lado.shutdown(wait=False)
        limite_de_idade = agora - timedelta(hours=horas)
        candidatas: list[NoticiaColetada] = []
        falhas: list[str] = []
        if self.settings.gdelt_enabled:
            try:
                candidatas += self._gdelt(consulta, horas)
            except ErroDeFonte as erro:
                falhas.append(f"gdelt: {erro}")
        if self.settings.news_context_use_rss:
            do_rss, falhas_rss = self._rss(tema)
            candidatas += [
                n for n in do_rss if n.publicada_em is None or n.publicada_em >= limite_de_idade
            ]
            falhas += falhas_rss

        oficiais, falhas_das_fontes = das_fontes.result()
        falhas += falhas_das_fontes

        pontuadas = sorted(
            [_pontuar(n, tema, agora) for n in candidatas]
            + [
                _pontuar(n, tema, agora, t)
                for n, t in oficiais
                if n.publicada_em >= limite_de_idade
            ],
            key=lambda c: (c.pontos, c.noticia.publicada_em or datetime.min.replace(tzinfo=UTC)),
            reverse=True,
        )
        unicas: list[_Candidata] = []
        dedup = Deduplicador()
        for c in pontuadas:
            url = canonica(c.noticia.url)
            if dedup.duplicata_de(url, texto_de_comparacao(c.noticia.titulo)) is not None:
                continue
            dedup.conhecer(url, texto_de_comparacao(c.noticia.titulo))
            unicas.append(c)
        escolhidas = com_reserva(unicas, limite)

        with ThreadPoolExecutor(max_workers=6) as grupo:
            trechos = list(grupo.map(self._trecho, (c.noticia for c in escolhidas)))
        noticias = tuple(
            NoticiaDoTema(
                titulo=c.noticia.titulo,
                veiculo=c.noticia.veiculo,
                url=c.noticia.url,
                publicada_em=c.noticia.publicada_em,
                idioma=c.noticia.idioma,
                origem=c.noticia.origem,
                trecho=trecho,
                origem_do_trecho=origem,
                aderencia=c.aderencia,
                pontos=c.pontos,
                tipo=c.tipo,
            )
            for c, (trecho, origem) in zip(escolhidas, trechos, strict=True)
        )
        logger.info(
            "Notícias do tema %s: %d candidatas, %d escolhidas",
            tema.chave,
            len(candidatas) + len(oficiais),
            len(noticias),
        )
        return ContextoDeNoticias(tema, consulta, noticias, tuple(falhas), agora)

    def _trecho(self, noticia: NoticiaColetada) -> tuple[str | None, str | None]:
        limite = self.settings.news_excerpt_chars
        resumo = noticia.resumo or ""
        so_o_resumo = noticia.origem == "fonte" or not self.settings.news_fetch_article_text
        if len(resumo) >= extracao.MINIMO_UTIL or so_o_resumo:
            return (cortar(resumo, limite), "feed") if resumo else (None, None)
        da_pagina = extracao.baixar_trecho(self.http, noticia.url, limite=limite)
        if da_pagina:
            return da_pagina, "trafilatura"
        return (cortar(resumo, limite), "feed") if resumo else (None, None)
