"""Trecho da matéria quando o feed só traz o título: baixa a página e extrai o texto principal com
o trafilatura (sem menus, anúncios e comentários). Guarda só `NEWS_EXCERPT_CHARS` caracteres.

Desligado por padrão (`NEWS_FETCH_ARTICLE_TEXT=false`). Ligado, respeita o robots.txt do
veículo (revisão jurídica, M1): robots.txt que proíbe o caminho, que responde 401/403 ou que não
pôde ser lido por falha de rede impede o download; sem robots.txt (404) é permitido.

O endereço vem de um feed, ou de um desvio do site: `recusar_endereco_interno` impede que ele leve o
servidor para dentro da própria rede, e uma página sem fim para em `MAXIMO_DA_PAGINA`.
"""

from __future__ import annotations

import ipaddress
import logging
import re
import socket
import threading
import time
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser

import httpx
import trafilatura

from daily_intelligence.texto import cortar

logger = logging.getLogger(__name__)

MINIMO_UTIL = 200

# Restos de layout que alguns veículos põem antes do texto (ex.: "- Published" na BBC).
_ABERTURA_DE_LAYOUT = re.compile(
    r"^(?:[-–•]\s*)?(?:published|updated|publicado|atualizado)\b[:\s-]*", re.I
)  # menos que isso o feed já basta (ou a página é só um aviso de cookies)


def trecho_da_pagina(conteudo_html: str, *, limite: int) -> str | None:
    texto = trafilatura.extract(
        conteudo_html, include_comments=False, include_tables=False, favor_precision=True
    )
    if not texto or len(texto.strip()) < MINIMO_UTIL:
        return None
    return cortar(_ABERTURA_DE_LAYOUT.sub("", " ".join(texto.split())), limite)


ROBO = "IrisNewsBot"  # o nome procurado no robots.txt
AGENTE = f"{ROBO}/0.1 (coleta de noticias para pesquisa academica)"  # cabeçalho HTTP: só ASCII
MAXIMO_DA_PAGINA = 3_000_000  # caracteres
_ROBOTS_VALIDADE_S = 6 * 3600
_robots: dict[str, tuple[float, RobotFileParser | None]] = {}
_trava = threading.Lock()


def recusar_endereco_interno(pedido: httpx.Request) -> None:
    """Gancho dos clientes HTTP da coleta, chamado também a cada desvio (redirect): recusa a própria
    máquina, a rede interna e os metadados da nuvem. Nome que não resolve aqui segue, e quem falha é
    a conexão."""
    try:
        achados = {x[4][0] for x in socket.getaddrinfo(pedido.url.host, None)}
    except (OSError, UnicodeError):
        return
    for achado in achados:
        ip = ipaddress.ip_address(achado.split("%")[0])
        if not (getattr(ip, "ipv4_mapped", None) or ip).is_global:
            raise httpx.ConnectError("endereço interno recusado", request=pedido)


def _texto(resposta: httpx.Response) -> str:
    partes, total = [], 0
    for parte in resposta.iter_text():
        total += len(parte)
        if total > MAXIMO_DA_PAGINA:
            raise httpx.ReadError("página grande demais")
        partes.append(parte)
    return "".join(partes)


def esquecer_robots(url: str | None = None) -> None:
    """Esquece as regras guardadas: de um site ou, sem `url`, de todos."""
    with _trava:
        if url is None:
            _robots.clear()
        else:
            partes = urlsplit(url)
            _robots.pop(f"{partes.scheme}://{partes.netloc}", None)


def regras_do_site(http: httpx.Client, url: str) -> RobotFileParser | None:
    """Regras do robots.txt do site (guardadas por 6 h). None: não dá para saber; não baixa."""
    partes = urlsplit(url)
    site = f"{partes.scheme}://{partes.netloc}"
    agora = time.monotonic()
    with _trava:
        guardado = _robots.get(site)
    if guardado and agora - guardado[0] < _ROBOTS_VALIDADE_S:
        return guardado[1]
    regras: RobotFileParser | None = RobotFileParser()
    try:
        with http.stream("GET", f"{site}/robots.txt") as resposta:
            if resposta.status_code in (401, 403):
                regras.disallow_all = True
            elif resposta.status_code >= 400:
                regras.allow_all = True
            else:
                regras.parse(_texto(resposta).splitlines())
    except httpx.HTTPError as erro:
        logger.info("robots.txt indisponível (%s): a matéria não é baixada", type(erro).__name__)
        regras = None
    with _trava:
        _robots[site] = (agora, regras)
    return regras


def pode_baixar(http: httpx.Client, url: str) -> bool:
    regras = regras_do_site(http, url)
    return regras is not None and regras.can_fetch(ROBO, url)


def baixar_trecho(http: httpx.Client, url: str, *, limite: int) -> str | None:
    if not pode_baixar(http, url):
        return None
    try:
        with http.stream("GET", url) as resposta:
            resposta.raise_for_status()
            if "html" not in resposta.headers.get("content-type", "html"):
                return None
            pagina = _texto(resposta)
    except httpx.HTTPError as erro:
        logger.info("Página da matéria indisponível (%s)", type(erro).__name__)
        return None
    return trecho_da_pagina(pagina, limite=limite) if pagina.strip() else None
