"""Título, autoria e outros dados que um EPUB, HTML, MD ou TXT traz escritos dentro dele.

O PDF tem o seu leitor (`ingestion.metadata.ler_embutidos`); aqui ficam os outros formatos.
Devolve {campo: (valor, origem)}, com a origem igual ao formato. O que o arquivo não diz fica de
fora. O TXT não tem campo de título: a primeira linha só vale quando tem cara de título, e a origem
dela é `heuristic`.
"""

from __future__ import annotations

import logging
import re
import zipfile
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

from acervo.formatos import INICIO_GUTENBERG, formato_de, opf_do_epub
from ingestion.metadata import (
    ano_util,
    autores_uteis,
    normalizar_doi,
    normalizar_idioma,
    texto_util,
    titulo_util,
)

logger = logging.getLogger(__name__)

Embutidos = dict[str, tuple[Any, str]]
CABECA = 300_000  # bytes: os dados ficam no começo do arquivo


def embutidos(caminho: Path, formato: str | None = None) -> Embutidos:
    """`formato` explícito para arquivo sem extensão (o armazenamento guarda pelo ID)."""
    formato = formato or formato_de(caminho)
    try:
        if formato == "epub":
            return _do_epub(caminho)
        with caminho.open("rb") as f:
            texto = f.read(CABECA).decode("utf-8-sig", errors="replace").replace("\r\n", "\n")
        if formato == "html":
            return _do_html(texto)
        if formato == "md":
            return _do_md(texto)
        if formato == "txt":
            return _do_txt(texto)
    except Exception as erro:  # dado malformado não derruba o processamento
        logger.info("Dados do %s ignorados (%s)", formato, type(erro).__name__)
    return {}


def _so_os_achados(origem: str, **campos: Any) -> Embutidos:
    return {c: (v, origem) for c, v in campos.items() if v not in (None, "", [])}


# ------------------------------------------------------------------ EPUB

_DC = "{http://purl.org/dc/elements/1.1/}"


def _do_epub(caminho: Path) -> Embutidos:
    with zipfile.ZipFile(caminho) as z:
        opf, _ = opf_do_epub(z)

    def valores(nome: str) -> list[str]:
        return [e.text for e in opf.iter(_DC + nome) if e.text]

    def primeiro(nome: str) -> str | None:
        return next(iter(valores(nome)), None)

    # `dc:date` fica de fora: costuma ser a data do arquivo digital, e não a da obra
    return _so_os_achados(
        "epub",
        title=titulo_util(primeiro("title")),
        authors=autores_uteis(valores("creator")),
        language=normalizar_idioma(primeiro("language")),
        publisher=texto_util(primeiro("publisher")),
        doi=next(filter(None, map(normalizar_doi, valores("identifier"))), None),
    )


# ------------------------------------------------------------------ HTML


class _Cabeca(HTMLParser):
    """O idioma, o <title>, o primeiro <h1> e as <meta> de uma página."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.idioma: str | None = None
        self.metas: dict[str, list[str]] = defaultdict(list)
        self.textos: dict[str, str] = {}
        self._dentro: str | None = None

    def handle_starttag(self, tag, attrs):
        dados = {k: v or "" for k, v in attrs}
        if tag == "html":
            self.idioma = dados.get("lang")
        elif tag == "meta" and dados.get("content"):
            nome = dados.get("name") or dados.get("property") or ""
            self.metas[nome.lower()].append(dados["content"])
        elif tag in ("title", "h1") and tag not in self.textos:
            self._dentro = tag
            self.textos[tag] = ""

    def handle_endtag(self, tag):
        if tag == self._dentro:
            self._dentro = None

    def handle_data(self, dados):
        if self._dentro:
            self.textos[self._dentro] += dados

    def meta(self, *nomes: str) -> list[str]:
        """Os valores do primeiro nome que a página traz."""
        return next((self.metas[n] for n in nomes if n in self.metas), [])


def _do_html(html: str) -> Embutidos:
    p = _Cabeca()
    p.feed(html)
    p.close()
    titulos = [
        *p.meta("citation_title", "og:title", "dc.title"),
        p.textos.get("title"),
        p.textos.get("h1"),
    ]
    autores = p.meta("citation_author", "author", "article:author", "dc.creator")
    data = p.meta("citation_publication_date", "citation_date", "article:published_time", "dc.date")
    return _so_os_achados(
        "html",
        title=next(filter(None, map(titulo_util, titulos)), None),
        # "article:author" muitas vezes é o endereço de um perfil
        authors=autores_uteis(a for x in autores for a in x.split(";") if "://" not in a),
        publication_year=next(filter(None, map(ano_util, data)), None),
        journal=next(filter(None, map(texto_util, p.meta("citation_journal_title"))), None),
        publisher=next(
            filter(None, map(texto_util, p.meta("citation_publisher", "dc.publisher"))), None
        ),
        doi=next(filter(None, map(normalizar_doi, p.meta("citation_doi", "dc.identifier"))), None),
        language=normalizar_idioma(p.idioma),
    )


# ------------------------------------------------------------------ Markdown e texto

_FRENTE = re.compile(r"\A---\n(.*?)\n---\n", re.S)
_CAMPO = re.compile(r"^([A-Za-z]+):[ \t]*(.+?)[ \t]*$", re.M)
_TITULO_MD = re.compile(r"\A\s*#[ \t]+(.+?)[ \t#]*(?:\n|\Z)")


def _campos(texto: str) -> dict[str, str]:
    return {k.lower(): v.strip("\"'") for k, v in _CAMPO.findall(texto)}


def _do_md(texto: str) -> Embutidos:
    frente = _FRENTE.match(texto)
    campos = _campos(frente.group(1)) if frente else {}
    titulo = _TITULO_MD.match(texto[frente.end() :] if frente else texto)
    return _so_os_achados(
        "md",
        title=titulo_util(campos.get("title")) or titulo_util(titulo.group(1) if titulo else None),
        authors=autores_uteis(campos.get("author", "").split(";")),
        language=normalizar_idioma(campos.get("lang") or campos.get("language")),
    )


def _do_txt(texto: str) -> Embutidos:
    gutenberg = INICIO_GUTENBERG.search(texto)
    if gutenberg:
        campos = _campos(texto[: gutenberg.start()])
        return _so_os_achados(
            "txt",
            title=titulo_util(campos.get("title")),
            authors=autores_uteis(campos.get("author", "").split(";")),
        )
    primeira, _, resto = texto.strip().partition("\n")
    # cara de título: linha curta, sem ponto no fim, com uma linha em branco e texto depois
    sozinha = resto.startswith("\n") and bool(resto.strip())
    if not sozinha or len(primeira) > 150 or primeira.rstrip().endswith((".", ",", ";", ":", "!")):
        return {}
    return _so_os_achados("heuristic", title=titulo_util(primeira))
