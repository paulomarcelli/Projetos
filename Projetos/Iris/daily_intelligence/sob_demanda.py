"""Notícias sob demanda: buscadas só quando uma análise é criada, sobre o tema dela.

Em vez de coletar o tempo todo, a Iris pergunta à GDELT (e filtra os feeds RSS e as fontes oficiais
e de análise do catálogo `fontes_oficiais`) apenas pelo tema
da análise — "guerra entre Rússia e Ucrânia" — e devolve as poucas notícias mais aderentes (5 a 10),
cada uma com um trecho curto e o link. Esse é o contexto recente que a análise junta com o RAG dos
documentos.

Sem banco e sem LLM: `tema.py` diz os atores e o assunto da pergunta, monta a consulta e decide se
uma notícia é do tema; o resultado passa pela deduplicação e fica em cache por algumas horas. Duas
análises sobre o mesmo tema não buscam de novo.

A GDELT, os feeds e as fontes oficiais são lidos ao mesmo tempo. A GDELT aceita um pedido a cada
~5 s por IP (os pedidos marcam a vez) e às vezes demora ou recusa: o que ela não trouxer em
`gdelt_deadline_seconds` vira falha registrada, e a busca segue com o resto. Os feeds também têm
prazo (`news_feeds_deadline_seconds`): um jornal lento não segura a análise.
"""

from __future__ import annotations

import logging
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as PrazoEsgotado
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Literal

import httpx

from daily_intelligence import extracao
from daily_intelligence.deduplicacao import (
    Deduplicador,
    mesma_historia,
    texto_de_comparacao,
)
from daily_intelligence.fontes import gdelt, rss
from daily_intelligence.fontes.gdelt import ErroDeFonte
from daily_intelligence.modelos import NoticiaColetada
from daily_intelligence.relevancia import atores_em, avaliar
from daily_intelligence.tema import Tema, assuntos_em, consulta_da_gdelt, entender, serve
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
FEEDS_AO_MESMO_TEMPO = 12
FEED_VALE = 600.0  # segundos: duas análises seguidas não pedem o mesmo jornal duas vezes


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
    atores = set(tema.entidades)
    do_assunto = set(assuntos_em(texto))
    aderencia = (
        2 * len(atores & set(atores_em(texto)))
        + len(atores & set(atores_em(noticia.titulo)))
        + len(do_assunto & set(tema.palavras))
        + len(do_assunto & set(tema.especificas))  # o assunto preciso vale por dois
        + 2 * tema.livres_em(texto)
    )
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
    _feeds: dict[str, tuple[float, list[NoticiaColetada]]] = field(default_factory=dict)
    _trava_do_cache: threading.Lock = field(default_factory=threading.Lock)
    _trava_da_gdelt: threading.Lock = field(default_factory=threading.Lock)
    _proxima_gdelt: float = 0.0  # quando o próximo pedido pode sair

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

    def _vez_da_gdelt(self, ate: float) -> bool:
        """Marca a vez e espera por ela. Falso se ela só viria depois de `ate`."""
        with self._trava_da_gdelt:
            vez = max(time.monotonic(), self._proxima_gdelt)
            if vez > ate:
                return False
            self._proxima_gdelt = vez + INTERVALO_DA_GDELT
        time.sleep(max(0.0, vez - time.monotonic()))
        return True

    def _gdelt(self, tema: Tema, consulta: str, horas: int, ate: float) -> list[NoticiaColetada]:
        falha = ErroDeFonte("sem resposta no prazo da busca")
        for _ in range(2):  # 429 (muitos pedidos): espera a vez e tenta só mais uma
            if not self._vez_da_gdelt(ate):
                break
            try:
                noticias = gdelt.coletar(
                    self.http,
                    base_url=self.settings.gdelt_base_url,
                    consulta=consulta,
                    janela_minutos=horas * 60,
                    max_registros=self.settings.news_context_candidates,
                    ordem="hybridrel",
                )
                return [n for n in noticias if serve(tema, n.titulo, n.resumo, da_gdelt=True)]
            except ErroDeFonte as erro:
                falha = erro
                causa = erro.__cause__
                if (
                    not isinstance(causa, httpx.HTTPStatusError)
                    or causa.response.status_code != 429
                ):
                    break
        raise falha

    def _rss(self, tema: Tema) -> tuple[list[NoticiaColetada], list[str]]:
        noticias: list[NoticiaColetada] = []
        falhas: list[str] = []

        vale = min(FEED_VALE, self.settings.news_context_cache_minutes * 60)

        def ler(feed: str):
            expira, itens = self._feeds.get(feed, (0.0, []))
            if expira > time.monotonic():
                return itens, None
            try:
                itens = rss.coletar(self.http, feed)
            except ErroDeFonte as erro:
                return [], f"{rss.veiculo_do_feed(feed)}: {erro}"
            self._feeds[feed] = (time.monotonic() + vale, itens)
            return itens, None

        ate = time.monotonic() + self.settings.news_feeds_deadline_seconds
        grupo = ThreadPoolExecutor(max_workers=FEEDS_AO_MESMO_TEMPO)
        lidos = [(feed, grupo.submit(ler, feed)) for feed in self.settings.rss_feeds]
        grupo.shutdown(wait=False)  # o feed que passar do prazo termina sozinho
        for feed, lido in lidos:
            try:
                itens, falha = lido.result(timeout=max(0.0, ate - time.monotonic()))
            except PrazoEsgotado:
                itens, falha = [], f"{rss.veiculo_do_feed(feed)}: sem resposta no prazo da busca"
                lido.cancel()
            if falha:
                falhas.append(falha)
            noticias += [n for n in itens if serve(tema, n.titulo, n.resumo)]
        return noticias, falhas

    def _das_fontes(
        self, tema: Tema
    ) -> tuple[list[tuple[NoticiaColetada, TipoDeNoticia]], list[str]]:
        """Posições oficiais e análises do tema."""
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
            # o governo que publica é um ator; o país de um centro de análise, não
            quem = fonte.origem if fonte.tipo == "oficial" else ""
            if serve(tema, item.titulo, item.resumo, quem=quem):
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

        limite_de_idade = agora - timedelta(hours=horas)
        candidatas: list[NoticiaColetada] = []
        falhas: list[str] = []
        ate = time.monotonic() + self.settings.gdelt_deadline_seconds
        ao_lado = ThreadPoolExecutor(max_workers=3)
        das_fontes = ao_lado.submit(self._das_fontes, tema)
        dos_feeds = ao_lado.submit(self._rss, tema) if self.settings.news_context_use_rss else None
        da_gdelt = (
            ao_lado.submit(self._gdelt, tema, consulta, horas, ate)
            if self.settings.gdelt_enabled
            else None
        )
        ao_lado.shutdown(wait=False)  # o pedido que passar do prazo termina sozinho
        if da_gdelt is not None:
            try:
                candidatas += da_gdelt.result(timeout=max(0.0, ate - time.monotonic()))
            except PrazoEsgotado:
                falhas.append("gdelt: sem resposta no prazo da busca")
            except ErroDeFonte as erro:
                falhas.append(f"gdelt: {erro}")
        if dos_feeds is not None:
            do_rss, falhas_rss = dos_feeds.result()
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
            if any(
                c.tipo == u.tipo and mesma_historia(c.noticia.titulo, u.noticia.titulo)
                for u in unicas
            ):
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
