"""Cada formato de site vira o mesmo `Item` (publicação) ou `Ponto` (valor de um ano).

Texto de fonte é dado: sai sem HTML e cortado. Campo que falta fica vazio; nada é inventado.
"""

from __future__ import annotations

import re
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any
from urllib.parse import urljoin

from lxml import etree
from lxml import html as lxml_html
from pydantic import BaseModel

from daily_intelligence.fontes import rss
from daily_intelligence.fontes.gdelt import ErroDeFonte
from daily_intelligence.texto import cortar, sem_html
from daily_intelligence.urls import eh_http
from fontes_oficiais.catalogo import Fonte

MAX_RESUMO = 400
MAX_TITULO = 300


class Item(BaseModel):
    fonte: str
    titulo: str
    url: str
    publicado_em: datetime | None = None
    resumo: str | None = None
    idioma: str | None = None


class Ponto(BaseModel):
    ano: int
    valor: float
    rotulo: str | None = None  # por exemplo, o parceiro comercial


_MESES = {
    mes: numero
    for numero, mes in enumerate(
        (
            "january",
            "february",
            "march",
            "april",
            "may",
            "june",
            "july",
            "august",
            "september",
            "october",
            "november",
            "december",
        ),
        start=1,
    )  # fmt: skip
}
_NUMERICA = re.compile(r"\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b")  # dia/mês/ano
_DIA_MES = re.compile(r"\b(\d{1,2}) ([A-Za-z]+),? (\d{4})\b")
_MES_DIA = re.compile(r"\b([A-Za-z]+) (\d{1,2}), (\d{4})\b")


def data_do_texto(texto: str) -> datetime | None:
    """A última data escrita por extenso ou em dia/mês/ano: nas listas, ela vem depois do título."""
    achadas: list[tuple[int, datetime]] = []
    for padrao, ordem in ((_NUMERICA, "dma"), (_DIA_MES, "dma"), (_MES_DIA, "mda")):
        for m in padrao.finditer(texto):
            partes = dict(zip(ordem, m.groups(), strict=True))
            mes = partes["m"]
            numero = int(mes) if mes.isdigit() else _MESES.get(mes.lower())
            if numero is None:
                continue
            try:
                quando = datetime(int(partes["a"]), numero, int(partes["d"]), tzinfo=UTC)
            except ValueError:
                continue
            achadas.append((m.start(), quando))
    return max(achadas, key=lambda a: a[0])[1] if achadas else None


def _iso(valor: Any) -> datetime | None:
    if not isinstance(valor, str) or not valor.strip():
        return None
    texto = valor.strip()
    if re.fullmatch(r"\d{4}(-\d{2})?", texto):  # só ano ou ano-mês: a precisão não dá um dia
        return None
    try:
        quando = datetime.fromisoformat(texto)
    except ValueError:
        return None
    return quando if quando.tzinfo else quando.replace(tzinfo=UTC)


def _item(fonte: Fonte, titulo: Any, url: Any, quando=None, resumo: Any = None, idioma=None):
    titulo = cortar(sem_html(titulo if isinstance(titulo, str) else ""), MAX_TITULO)
    url = urljoin(fonte.url, url.strip()) if isinstance(url, str) and url.strip() else ""
    if not titulo or not eh_http(url):
        return None
    resumo = cortar(sem_html(resumo if isinstance(resumo, str) else ""), MAX_RESUMO)
    return Item(
        fonte=fonte.id, titulo=titulo, url=url, publicado_em=quando,
        resumo=resumo or None, idioma=idioma or fonte.idioma,
    )  # fmt: skip


def ler_feed(fonte: Fonte, conteudo: bytes) -> list[Item | None]:
    return [
        _item(fonte, n.titulo, n.url, n.publicada_em, n.resumo, n.idioma)
        for n in rss.interpretar(conteudo, feed=fonte.url)
    ]


def ler_pagina(fonte: Fonte, conteudo: bytes) -> list[Item | None]:
    """Lista de uma página. `linha`, `link` e `titulo` são XPath do catálogo, nunca da pessoa."""
    try:
        raiz = lxml_html.fromstring(conteudo.decode("utf-8", "replace"))
    except (etree.ParserError, ValueError) as erro:
        raise ErroDeFonte("página ilegível") from erro
    itens = []
    for linha in raiz.xpath(fonte.opcoes["linha"]):
        links = linha.xpath(fonte.opcoes["link"])
        if not links:
            continue
        titulos = linha.xpath(fonte.opcoes["titulo"]) if "titulo" in fonte.opcoes else links
        if not titulos:
            continue
        marcado = linha.xpath('.//time/@datetime | .//*[@property="dc:date"]/@content')
        quando = _iso(marcado[0]) if marcado else data_do_texto(" ".join(linha.itertext()))
        itens.append(_item(fonte, titulos[0].text_content(), links[0].get("href"), quando))
    return itens


def ler_oms(fonte: Fonte, dados: Any) -> list[Item | None]:
    base = "https://www.who.int/news/item"
    return [
        _item(fonte, d.get("Title"), base + d["ItemDefaultUrl"],
              _iso(d.get("PublicationDateAndTime")))
        for d in dados["value"] if d.get("ItemDefaultUrl")
    ]  # fmt: skip


def ler_otan(fonte: Fonte, dados: Any) -> list[Item | None]:
    # A resposta do site traz também configurações dele. Só estes quatro campos são lidos.
    return [
        _item(fonte, d.get("title"), (d.get("link") or "").split("?")[0],
              data_do_texto(d.get("pageDate") or ""), d.get("description"))
        for d in dados["pages"]
    ]  # fmt: skip


def ler_federal_register(fonte: Fonte, dados: Any) -> list[Item | None]:
    return [
        _item(fonte, d.get("title"), d.get("html_url"), _iso(d.get("publication_date")),
              d.get("abstract"))
        for d in dados.get("results") or []
    ]  # fmt: skip


def ler_openalex(fonte: Fonte, dados: Any) -> list[Item | None]:
    return [
        _item(fonte, d.get("title"), d.get("doi") or d.get("id"), _iso(d.get("publication_date")),
              ((d.get("primary_location") or {}).get("source") or {}).get("display_name"),
              d.get("language"))
        for d in dados["results"]
    ]  # fmt: skip


def ler_ipea(fonte: Fonte, dados: Any) -> list[Item | None]:
    itens = []
    for objeto in dados["_embedded"]["searchResult"]["_embedded"]["objects"]:
        d = objeto["_embedded"]["indexableObject"]
        campos = d.get("metadata") or {}

        def campo(nome: str, campos=campos) -> str | None:
            valores = campos.get(nome) or [{}]
            return valores[0].get("value")

        itens.append(
            _item(fonte, d.get("name"), f"https://repositorio.ipea.gov.br/handle/{d.get('handle')}",
                  _iso(campo("dc.date.issued")), campo("dc.description.abstract"))
        )  # fmt: skip
    return itens


def ler_banco_mundial(dados: Any) -> list[Ponto]:
    if len(dados) < 2:  # erro da API: [{"message": [...]}]
        raise ErroDeFonte("país ou indicador desconhecido")
    return [
        Ponto(ano=int(d["date"]), valor=d["value"], rotulo=d["indicator"]["value"])
        for d in dados[1] or [] if d.get("value") is not None and str(d.get("date")).isdigit()
    ]  # fmt: skip


def ler_comtrade(dados: Any, nomes: dict[int, str]) -> list[Ponto]:
    """Total por parceiro, sem repetir as aberturas por transporte e segundo parceiro."""
    maiores: dict[tuple[int, int], float] = {}
    for d in dados.get("data") or []:
        if d.get("primaryValue") is None:
            continue
        chave = (int(d["period"]), int(d["partnerCode"]))
        maiores[chave] = max(maiores.get(chave, 0.0), float(d["primaryValue"]))
    pontos = [
        Ponto(ano=ano, valor=valor, rotulo=nomes.get(codigo, str(codigo)))
        for (ano, codigo), valor in maiores.items()
    ]
    return sorted(pontos, key=lambda p: -p.valor)


DE_TEXTO: dict[str, Callable[[Fonte, bytes], list[Item | None]]] = {
    "feed": ler_feed,
    "pagina": ler_pagina,
}
DE_JSON: dict[str, Callable[[Fonte, Any], list[Item | None]]] = {
    "oms": ler_oms,
    "otan": ler_otan,
    "federal_register": ler_federal_register,
    "openalex": ler_openalex,
    "ipea": ler_ipea,
}
