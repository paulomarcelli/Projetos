"""Lê um arquivo do acervo e devolve o texto em partes: [(página ou None, texto normalizado)].

Formatos: PDF (por página), HTML (texto principal, sem menus nem scripts), TXT e MD (cabeçalho e
rodapé do Project Gutenberg removidos), SRT e VTT (transcrições, sem números nem tempos) e EPUB
(capítulos na ordem da espinha, só com a biblioteca padrão). Texto longo vira partes de até
~20 mil caracteres, cortadas em parágrafos. Texto de arquivo é dado, nunca instrução.
"""

from __future__ import annotations

import posixpath
import re
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

import trafilatura

from ingestion.extraction import abrir, extrair_paginas
from ingestion.normalization import limpar_bruto, normalizar

TAMANHO_DA_PARTE = 20_000
FORMATOS = {
    ".pdf": "pdf",
    ".html": "html",
    ".htm": "html",
    ".txt": "txt",
    ".md": "md",
    ".srt": "srt",
    ".vtt": "vtt",
    ".epub": "epub",
}

Partes = list[tuple[int | None, str]]


class FormatoNaoSuportado(ValueError):
    pass


class ArquivoGrandeDemais(ValueError):
    """EPUB que descompacta além do limite (bomba de zip) ou com espinha enorme."""


# Limites do EPUB: um zip pequeno pode descompactar em gigabytes. O tamanho declarado no zip
# pode mentir, então a leitura também é cortada no limite.
EPUB_MAX_ITEM = 10 * 1024 * 1024  # bytes descompactados de um arquivo do zip
EPUB_MAX_TOTAL = 40 * 1024 * 1024  # bytes descompactados somando todos os capítulos
EPUB_MAX_ESPINHA = 2_000  # itens na espinha (capítulos), sem contar repetições


def formato_de(caminho: Path) -> str:
    formato = FORMATOS.get(caminho.suffix.lower())
    if formato is None:
        raise FormatoNaoSuportado(f"formato {caminho.suffix or '(sem extensão)'} não suportado")
    return formato


def ler(caminho: Path, formato: str | None = None) -> Partes:
    """`formato` explícito para arquivo sem extensão (o armazenamento guarda pelo ID)."""
    formato = formato or formato_de(caminho)
    if formato not in FORMATOS.values():
        raise FormatoNaoSuportado(f"formato {formato} não suportado")
    if formato == "pdf":
        with caminho.open("rb") as f:
            return [(p.numero, p.texto) for p in extrair_paginas(abrir(f)) if p.tem_texto]
    if formato == "epub":
        return _epub(caminho)
    bruto = caminho.read_bytes().decode("utf-8", errors="replace")
    if formato == "html":
        texto = _html_principal(bruto)
    elif formato in ("srt", "vtt"):
        texto = _transcricao(bruto)
    else:
        texto = _sem_gutenberg(bruto)
    return [(None, t) for t in _em_partes(_normal(texto))]


def _normal(texto: str) -> str:
    return normalizar(limpar_bruto(texto))


def _em_partes(texto: str) -> list[str]:
    if not texto:
        return []
    partes, atual = [], ""
    for paragrafo in texto.split("\n\n"):
        if atual and len(atual) + 2 + len(paragrafo) > TAMANHO_DA_PARTE:
            partes.append(atual)
            atual = ""
        while len(paragrafo) > TAMANHO_DA_PARTE:  # parágrafo gigante: corta no tamanho
            partes.append(paragrafo[:TAMANHO_DA_PARTE])
            paragrafo = paragrafo[TAMANHO_DA_PARTE:]
        atual = f"{atual}\n\n{paragrafo}" if atual else paragrafo
    if atual:
        partes.append(atual)
    return partes


INICIO_GUTENBERG = re.compile(r"^\*{3} ?START OF (THE|THIS) PROJECT GUTENBERG.*$", re.M | re.I)
_FIM_GUTENBERG = re.compile(r"^\*{3} ?END OF (THE|THIS) PROJECT GUTENBERG.*$", re.M | re.I)


def _sem_gutenberg(texto: str) -> str:
    inicio = INICIO_GUTENBERG.search(texto)
    if inicio:
        texto = texto[inicio.end() :]
    fim = _FIM_GUTENBERG.search(texto)
    if fim:
        texto = texto[: fim.start()]
    return texto


_TEMPO = re.compile(r"^\s*(\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}\s*-->")
_ETIQUETA = re.compile(r"<[^>]+>")


def _transcricao(texto: str) -> str:
    linhas, pular_bloco = [], False
    for linha in texto.replace("\r\n", "\n").split("\n"):
        limpa = linha.strip()
        if not limpa:
            pular_bloco = False
            continue
        if pular_bloco or limpa == "WEBVTT" or limpa.startswith(("NOTE", "STYLE", "REGION")):
            pular_bloco = limpa != "WEBVTT"
            continue
        if limpa.isdigit() or _TEMPO.match(limpa):
            continue
        linhas.append(_ETIQUETA.sub("", limpa))
    return "\n".join(linhas)


class _SoTexto(HTMLParser):
    """HTML → texto, sem script/style/nav; blocos viram quebras de linha."""

    _IGNORAR = {"script", "style", "nav", "header", "footer", "noscript", "head"}
    _BLOCO = {"p", "div", "br", "li", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "section"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.partes: list[str] = []
        self._fundo = 0

    def handle_starttag(self, tag, attrs):
        if tag in self._IGNORAR:
            self._fundo += 1
        elif tag in self._BLOCO:
            self.partes.append("\n")

    def handle_endtag(self, tag):
        if tag in self._IGNORAR and self._fundo:
            self._fundo -= 1
        elif tag in self._BLOCO:
            self.partes.append("\n")

    def handle_data(self, dados):
        if not self._fundo:
            self.partes.append(dados)

    def texto(self) -> str:
        bruto = "".join(self.partes)
        return "\n".join(" ".join(linha.split()) for linha in bruto.split("\n") if linha.strip())


def _html_simples(html: str) -> str:
    leitor = _SoTexto()
    leitor.feed(html)
    leitor.close()
    return leitor.texto()


def _html_principal(html: str) -> str:
    """O texto principal (trafilatura); se ele não achar nada útil, o HTML inteiro sem marcação."""
    texto = trafilatura.extract(html, include_comments=False, include_tables=True)
    return texto if texto and len(texto) >= 200 else _html_simples(html)


def _ler_limitado(z: zipfile.ZipFile, nome: str, limite: int) -> bytes:
    if z.getinfo(nome).file_size > limite:
        raise ArquivoGrandeDemais("arquivo do EPUB grande demais")
    with z.open(nome) as f:
        dados = f.read(limite + 1)
    if len(dados) > limite:
        raise ArquivoGrandeDemais("arquivo do EPUB grande demais")
    return dados


def opf_do_epub(z: zipfile.ZipFile) -> tuple[ElementTree.Element, str]:
    """O OPF (dados e ordem dos capítulos) e a pasta dele dentro do zip."""
    container = ElementTree.fromstring(_ler_limitado(z, "META-INF/container.xml", 1024 * 1024))
    raiz = next(e for e in container.iter() if e.tag.endswith("rootfile"))
    caminho = raiz.attrib["full-path"]
    opf = ElementTree.fromstring(_ler_limitado(z, caminho, 5 * 1024 * 1024))
    return opf, posixpath.dirname(caminho)


def _epub(caminho: Path) -> Partes:
    with zipfile.ZipFile(caminho) as z:
        opf, base = opf_do_epub(z)
        itens = {
            e.attrib["id"]: e.attrib["href"]
            for e in opf.iter()
            if e.tag.endswith("item") and "href" in e.attrib
        }
        # Um capítulo repetido na espinha entra uma vez só.
        ordem = list(
            dict.fromkeys(e.attrib["idref"] for e in opf.iter() if e.tag.endswith("itemref"))
        )
        if len(ordem) > EPUB_MAX_ESPINHA:
            raise ArquivoGrandeDemais("EPUB com capítulos demais")
        partes: Partes = []
        lidos: set[str] = set()
        restante = EPUB_MAX_TOTAL
        for ident in ordem:
            href = itens.get(ident)
            if href is None:
                continue
            nome = posixpath.normpath(posixpath.join(base, href))
            if nome in lidos:  # dois ids apontando para o mesmo arquivo
                continue
            lidos.add(nome)
            dados = _ler_limitado(z, nome, min(EPUB_MAX_ITEM, restante))
            restante -= len(dados)
            texto = _normal(_html_simples(dados.decode("utf-8", errors="replace")))
            partes.extend((None, t) for t in _em_partes(texto))
        return partes
