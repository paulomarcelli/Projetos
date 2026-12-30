"""Busca nas fontes com educação: robots.txt, intervalo por site, tamanho máximo e memória curta.

Quem chama escolhe a fonte pelo `id` do catálogo; endereço livre não entra (evita que a API seja
usada para abrir outros sites ou a rede interna). Site que recusa fica recusado: sem disfarce de
navegador, sem outra rota.
"""

from __future__ import annotations

import json
import logging
import threading
import time
import unicodedata
from collections.abc import Iterable
from concurrent.futures import ThreadPoolExecutor, wait
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any
from urllib.parse import urlencode, urlsplit

import httpx

from daily_intelligence import extracao
from daily_intelligence.fontes.gdelt import ErroDeFonte
from daily_intelligence.urls import canonica
from fontes_oficiais import leitores
from fontes_oficiais.catalogo import FONTES, Fonte, Tipo
from fontes_oficiais.leitores import Item, Ponto

logger = logging.getLogger(__name__)

VALIDADE_S = 30 * 60
MAX_BYTES = 8 * 1024 * 1024
INTERVALO_S = 1.0
ESPERA_MAXIMA_S = 20.0
SIMULTANEAS = 8
PRAZO_S = 20.0  # quanto uma análise espera pelas fontes
MAX_GUARDADAS = 300
MAX_POR_FONTE = 10  # na busca conjunta: nenhuma fonte toma a lista inteira
_REFERENCIAS = "https://comtradeapi.un.org/files/v1/app/reference/"


class FonteDesconhecida(Exception):
    pass


@dataclass
class Resultado:
    itens: list[Item] = field(default_factory=list)
    falhas: dict[str, str] = field(default_factory=dict)  # fonte → motivo


def _simples(texto: str) -> str:
    sem_acento = unicodedata.normalize("NFKD", texto.casefold())
    return "".join(c for c in sem_acento if not unicodedata.combining(c))


class Fontes:
    def __init__(self, http: httpx.Client | None = None, *, dormir=time.sleep) -> None:
        self.http = http or httpx.Client(
            timeout=15.0,
            follow_redirects=True,
            headers={"User-Agent": extracao.AGENTE},
            event_hooks={"request": [extracao.recusar_endereco_interno]},
        )
        self._dormir = dormir
        self._trava = threading.Lock()
        self._guardadas: dict[str, tuple[float, bytes]] = {}
        self._livre_em: dict[str, float] = {}

    # ---------- rede ----------
    def _esperar_a_vez(self, url: str, pedido: str | int | None) -> None:
        intervalo = max(INTERVALO_S, float(pedido or 0))
        site = urlsplit(url).netloc
        with self._trava:
            agora = time.monotonic()
            vez = max(agora, self._livre_em.get(site, 0.0))
            if vez - agora > ESPERA_MAXIMA_S:
                raise ErroDeFonte("fonte ocupada, tente daqui a pouco")
            self._livre_em[site] = vez + intervalo
        if vez > agora:
            self._dormir(vez - agora)

    def _baixar(self, url: str) -> bytes:
        with self._trava:
            guardada = self._guardadas.get(url)
        if guardada and time.monotonic() - guardada[0] < VALIDADE_S:
            return guardada[1]
        regras = extracao.regras_do_site(self.http, url)
        if regras is None:  # queda de rede: não baixa agora, mas tenta de novo no próximo pedido
            extracao.esquecer_robots(url)
            raise ErroDeFonte("site fora do ar no momento")
        if not regras.can_fetch(extracao.ROBO, url):
            raise ErroDeFonte("o site não permite leitura automática")
        self._esperar_a_vez(url, regras.crawl_delay(extracao.ROBO))
        corpo = bytearray()
        try:
            with self.http.stream("GET", url) as resposta:
                resposta.raise_for_status()
                for pedaco in resposta.iter_bytes():
                    corpo += pedaco
                    if len(corpo) > MAX_BYTES:
                        raise ErroDeFonte("resposta grande demais")
        except httpx.HTTPStatusError as erro:
            raise ErroDeFonte(f"o site respondeu {erro.response.status_code}") from erro
        except httpx.HTTPError as erro:
            raise ErroDeFonte(f"site indisponível ({type(erro).__name__})") from erro
        with self._trava:
            if len(self._guardadas) >= MAX_GUARDADAS:
                self._guardadas.pop(min(self._guardadas, key=lambda u: self._guardadas[u][0]))
            self._guardadas[url] = (time.monotonic(), bytes(corpo))
        return bytes(corpo)

    def _json(self, url: str) -> Any:
        try:
            return json.loads(self._baixar(url))
        except ValueError as erro:
            raise ErroDeFonte("resposta que não é JSON") from erro

    # ---------- publicações ----------
    def itens(self, fonte_id: str, *, q: str | None = None, limite: int = 20) -> list[Item]:
        fonte = _fonte(fonte_id)
        if fonte.tipo == "dados":
            raise ErroDeFonte("esta fonte traz séries: use /serie")
        q = " ".join((q or "").split())
        try:
            if fonte.leitor in leitores.DE_TEXTO:
                lidos = leitores.DE_TEXTO[fonte.leitor](fonte, self._baixar(fonte.url))
            else:
                url = f"{fonte.url}?{urlencode(_consulta(fonte, q))}"
                lidos = leitores.DE_JSON[fonte.leitor](fonte, self._json(url))
        except (KeyError, TypeError, AttributeError, IndexError) as erro:
            logger.warning("formato novo em %s (%s)", fonte.id, type(erro).__name__)
            raise ErroDeFonte("o site mudou de formato") from erro
        validos = [i for i in lidos if i is not None]
        if not validos and not q:
            raise ErroDeFonte("nenhuma publicação encontrada: o site pode ter mudado")
        if q and fonte.leitor not in _BUSCAM_NO_SITE:
            palavras = _simples(q).split()
            validos = [
                i for i in validos
                if all(p in _simples(f"{i.titulo} {i.resumo or ''}") for p in palavras)
            ]  # fmt: skip
        return _sem_repetir(validos)[:limite]

    def buscar(
        self, q: str, *, tipo: Tipo | None = None, fontes: list[str] | None = None, limite: int = 50
    ) -> Resultado:
        """Pergunta a várias fontes ao mesmo tempo. Fonte que falha aparece em `falhas`."""
        ids = [_fonte(f).id for f in fontes] if fontes else list(FONTES)
        ids = [i for i in ids if FONTES[i].tipo != "dados" and tipo in (None, FONTES[i].tipo)]
        resultado = Resultado()

        def uma(fonte_id: str) -> list[Item] | ErroDeFonte:
            try:
                return self.itens(fonte_id, q=q, limite=MAX_POR_FONTE)
            except ErroDeFonte as erro:
                return erro

        with ThreadPoolExecutor(SIMULTANEAS) as grupo:
            for fonte_id, achado in zip(ids, grupo.map(uma, ids), strict=True):
                if isinstance(achado, ErroDeFonte):
                    resultado.falhas[fonte_id] = str(achado)
                else:
                    resultado.itens += achado
        antigo = datetime.min.replace(tzinfo=UTC)
        resultado.itens.sort(key=lambda i: i.publicado_em or antigo, reverse=True)
        resultado.itens = _sem_repetir(resultado.itens)[:limite]
        return resultado

    def recentes(self, tipos: Iterable[Tipo], *, prazo_s: float = PRAZO_S) -> Resultado:
        """O que as fontes desses tipos publicaram por último, sem filtro de assunto. Quem demora
        mais que o prazo aparece em `falhas` e termina de baixar para a próxima busca."""
        tipos = set(tipos) - {"dados"}
        grupo = ThreadPoolExecutor(SIMULTANEAS)
        pedidos = {
            grupo.submit(self.itens, f.id, limite=MAX_POR_FONTE): f.id
            for f in FONTES.values()
            if f.tipo in tipos
        }
        prontos, _ = wait(pedidos, timeout=prazo_s)
        grupo.shutdown(wait=False, cancel_futures=True)
        resultado = Resultado()
        for pedido, fonte_id in pedidos.items():
            if pedido not in prontos:
                resultado.falhas[fonte_id] = "demorou demais"
                continue
            try:
                resultado.itens += pedido.result()
            except ErroDeFonte as erro:
                resultado.falhas[fonte_id] = str(erro)
        resultado.itens = _sem_repetir(resultado.itens)
        return resultado

    # ---------- dados ----------
    def serie(self, fonte_id: str, *, pais: str, indicador: str, de: int, ate: int) -> list[Ponto]:
        """`pais` é o código ISO de três letras. `indicador`: código do Banco Mundial (como
        NY.GDP.MKTP.CD) ou, no Comtrade, o produto do Sistema Harmonizado (2 a 6 dígitos, ou
        TOTAL); o Comtrade devolve as exportações do ano `ate`, por parceiro."""
        fonte = _fonte(fonte_id)
        pais = pais.upper()
        try:
            if fonte.leitor == "banco_mundial":
                url = f"{fonte.url}/country/{pais}/indicator/{indicador}?" + urlencode(
                    {"format": "json", "per_page": 500, "date": f"{de}:{ate}"}
                )
                return sorted(leitores.ler_banco_mundial(self._json(url)), key=lambda p: p.ano)
            if fonte.leitor == "comtrade":
                relatores = self._json(_REFERENCIAS + "Reporters.json")["results"]
                codigo = next(
                    (r["reporterCode"] for r in relatores
                     if r.get("reporterCodeIsoAlpha3") == pais and not r.get("entryExpiredDate")),
                    None,
                )  # fmt: skip
                if codigo is None:
                    raise ErroDeFonte("país desconhecido")
                parceiros = self._json(_REFERENCIAS + "partnerAreas.json")["results"]
                nomes = {int(p["PartnerCode"]): p["PartnerDesc"] for p in parceiros}
                url = f"{fonte.url}?" + urlencode(
                    {"reporterCode": codigo, "period": ate, "cmdCode": indicador, "flowCode": "X"}
                )
                return leitores.ler_comtrade(self._json(url), nomes)
        except (KeyError, TypeError, ValueError, AttributeError, IndexError) as erro:
            raise ErroDeFonte("o site mudou de formato") from erro
        raise ErroDeFonte("esta fonte traz publicações: use /itens")


_BUSCAM_NO_SITE = {"otan", "federal_register", "openalex", "ipea"}


def _consulta(fonte: Fonte, q: str) -> dict[str, str]:
    if fonte.leitor == "oms":
        return {"$top": "50", "$orderby": "PublicationDateAndTime desc"}
    if fonte.leitor == "otan":
        return {"searchText": q, "searchType": "wcm", "sortBy": "dateDesc", "pageSize": "25",
                "page": "1"}  # fmt: skip
    if fonte.leitor == "federal_register":
        return {"per_page": "50", "order": "newest", "conditions[term]": q or "foreign policy"}
    if fonte.leitor == "openalex":
        hoje = datetime.now(UTC).date().isoformat()  # há registros com data futura
        return {"search": q or "international relations", "per-page": "50",
                "filter": f"to_publication_date:{hoje}"}  # fmt: skip
    return {"query": q or "relações internacionais", "dsoType": "item", "size": "50"}


def _fonte(fonte_id: str) -> Fonte:
    if fonte_id not in FONTES:
        raise FonteDesconhecida(fonte_id)
    return FONTES[fonte_id]


def _sem_repetir(itens: list[Item]) -> list[Item]:
    vistos: set[str] = set()
    unicos = []
    for item in itens:
        chave = canonica(item.url)
        if chave not in vistos:
            vistos.add(chave)
            unicos.append(item)
    return unicos
