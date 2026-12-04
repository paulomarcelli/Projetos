"""GDELT DOC 2.0 (https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/).

Gratuita, sem chave, cobre veículos do mundo inteiro e atualiza a cada 15 minutos. Pedimos só a
janela desde a última coleta (`timespan`) no modo `artlist` (lista de matérias). A GDELT limita a
um pedido a cada ~5 s por IP: o coletor faz um pedido por rodada.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime

import httpx

from daily_intelligence.modelos import NoticiaColetada
from daily_intelligence.texto import sem_html
from daily_intelligence.urls import eh_http, veiculo

logger = logging.getLogger(__name__)

# A GDELT devolve o idioma por extenso, em inglês.
IDIOMAS = {
    "portuguese": "pt",
    "english": "en",
    "spanish": "es",
    "french": "fr",
    "german": "de",
    "italian": "it",
    "russian": "ru",
    "chinese": "zh",
    "arabic": "ar",
    "japanese": "ja",
}


class ErroDeFonte(Exception):
    """A fonte não respondeu ou respondeu algo que não dá para ler. A mensagem não traz a URL."""


def _data(valor: str | None) -> datetime | None:
    if not valor:
        return None
    try:
        return datetime.strptime(valor, "%Y%m%dT%H%M%SZ").replace(tzinfo=UTC)
    except ValueError:
        return None


def interpretar(dados: dict, *, consulta: str) -> list[NoticiaColetada]:
    noticias = []
    for item in dados.get("articles") or []:
        url = (item.get("url") or "").strip()
        titulo = sem_html(item.get("title"))
        if not eh_http(url) or not titulo:
            continue
        idioma = (item.get("language") or "").strip().lower()
        noticias.append(
            NoticiaColetada(
                url=url,
                titulo=titulo,
                veiculo=(item.get("domain") or veiculo(url)).lower().removeprefix("www."),
                origem="gdelt",
                publicada_em=_data(item.get("seendate")),
                idioma=IDIOMAS.get(idioma, idioma or None),
                pais_da_fonte=(item.get("sourcecountry") or None),
                feed=consulta,
            )
        )
    return noticias


def coletar(
    http: httpx.Client,
    *,
    base_url: str,
    consulta: str,
    janela_minutos: int,
    max_registros: int,
    ordem: str = "datedesc",
) -> list[NoticiaColetada]:
    parametros = {
        "query": consulta,
        "mode": "artlist",
        "format": "json",
        "sort": ordem,  # "hybridrel" = relevância com peso para as recentes
        "maxrecords": str(max_registros),
        # A GDELT aceita de 15 min para cima; menos que isso devolveria vazio.
        "timespan": f"{max(15, janela_minutos)}min",
    }
    try:
        resposta = http.get(base_url, params=parametros)
        resposta.raise_for_status()
        # Sem resultado a GDELT às vezes devolve corpo vazio, não um JSON vazio.
        dados = resposta.json() if resposta.content.strip() else {}
    except (httpx.HTTPError, ValueError) as erro:
        raise ErroDeFonte(f"GDELT indisponível ({type(erro).__name__})") from erro
    return interpretar(dados, consulta=consulta)
