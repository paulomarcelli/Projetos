"""Feeds RSS/Atom de veículos (lista em `RSS_FEEDS`). O feedparser lê RSS 0.9x/1.0/2.0 e Atom."""

from __future__ import annotations

import calendar
from datetime import UTC, datetime

import feedparser
import httpx

from daily_intelligence.fontes.gdelt import ErroDeFonte
from daily_intelligence.modelos import NoticiaColetada
from daily_intelligence.texto import sem_html
from daily_intelligence.urls import eh_http, veiculo


def _data(entrada) -> datetime | None:
    for campo in ("published_parsed", "updated_parsed"):
        valor = entrada.get(campo)
        if valor:
            return datetime.fromtimestamp(calendar.timegm(valor), tz=UTC)
    return None


def interpretar(conteudo: bytes, *, feed: str) -> list[NoticiaColetada]:
    lido = feedparser.parse(conteudo)
    if lido.bozo and not lido.entries:
        raise ErroDeFonte("feed ilegível")
    idioma_do_feed = (lido.feed.get("language") or "").split("-")[0].lower() or None
    noticias = []
    for entrada in lido.entries:
        url = (entrada.get("link") or "").strip()
        if "/*http" in url:  # contador de cliques da Folha: o link da matéria vem depois do "*"
            url = url.partition("/*")[2]
        titulo = sem_html(entrada.get("title"))
        if not eh_http(url) or not titulo:
            continue
        resumo = sem_html(entrada.get("summary") or entrada.get("description")) or None
        noticias.append(
            NoticiaColetada(
                url=url,
                titulo=titulo,
                veiculo=veiculo(url),
                origem="rss",
                publicada_em=_data(entrada),
                idioma=idioma_do_feed,
                resumo=resumo,
                feed=feed,
            )
        )
    return noticias


def veiculo_do_feed(feed: str) -> str:
    return veiculo(feed) or "feed"


def coletar(http: httpx.Client, feed: str) -> list[NoticiaColetada]:
    try:
        resposta = http.get(feed)
        resposta.raise_for_status()
    except httpx.HTTPError as erro:
        raise ErroDeFonte(f"feed indisponível ({type(erro).__name__})") from erro
    return interpretar(resposta.content, feed=feed)
