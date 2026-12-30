"""Uma rodada de coleta: fontes → relevância → deduplicação → banco → RAG → GraphRAG.

Cada etapa falha sozinha: um feed fora do ar não impede os outros; uma matéria que falha na
extração do grafo fica `failed` e não derruba a rodada. Sem chave de LLM, as matérias entram e
ficam pesquisáveis pela busca lexical (indexação vetorial e grafo ficam `skipped`).

Contra o inchaço, nesta ordem e antes de gastar banco, rede ou LLM: limite por feed, filtro de
relevância para RI (relevancia.py), deduplicação e um teto de matérias novas por rodada.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

import httpx
from langchain_core.embeddings import Embeddings
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, sessionmaker

from daily_intelligence import extracao
from daily_intelligence.deduplicacao import Deduplicador, texto_de_comparacao
from daily_intelligence.extracao import AGENTE
from daily_intelligence.fontes import gdelt, rss
from daily_intelligence.fontes.gdelt import ErroDeFonte
from daily_intelligence.modelos import NoticiaColetada
from daily_intelligence.relevancia import avaliar
from daily_intelligence.texto import cortar
from daily_intelligence.urls import canonica
from database.models import EtapaStatus, NewsArticle
from graphrag import mudancas, temporal_bd
from graphrag.extracao_temporal import ExtratorTemporal
from rag.base import indexar_fonte, registrar_noticia
from shared.config import Settings

logger = logging.getLogger(__name__)

JANELA_DE_DEDUPLICACAO = timedelta(hours=48)


@dataclass
class Relatorio:
    vistas: int = 0
    novas: int = 0
    duplicadas_url: int = 0
    duplicadas_texto: int = 0
    fora_de_tema: int = 0
    acima_do_teto: int = 0
    indexadas: int = 0
    relacoes_novas: int = 0
    falhas_de_fonte: list[str] = field(default_factory=list)
    falhas_de_grafo: int = 0


def cliente_http(settings: Settings) -> httpx.Client:
    return httpx.Client(
        timeout=settings.news_http_timeout_seconds,
        follow_redirects=True,
        headers={"User-Agent": AGENTE},
        event_hooks={"request": [extracao.recusar_endereco_interno]},
    )


def coletar_fontes(
    http: httpx.Client, settings: Settings, relatorio: Relatorio
) -> list[NoticiaColetada]:
    noticias: list[NoticiaColetada] = []
    if settings.gdelt_enabled:
        try:
            noticias += gdelt.coletar(
                http,
                base_url=settings.gdelt_base_url,
                consulta=settings.gdelt_query,
                janela_minutos=settings.news_poll_minutes * 2,  # sobreposição: nada escapa
                max_registros=settings.gdelt_max_records,
            )
        except ErroDeFonte as erro:
            relatorio.falhas_de_fonte.append(f"gdelt: {erro}")
    for feed in settings.rss_feeds:
        try:
            noticias += rss.coletar(http, feed)[: settings.news_max_per_feed]
        except ErroDeFonte as erro:
            relatorio.falhas_de_fonte.append(f"{rss.veiculo_do_feed(feed)}: {erro}")
    relatorio.vistas = len(noticias)
    return noticias


class Coletor:
    def __init__(
        self,
        settings: Settings,
        fabrica_de_sessoes: sessionmaker[Session],
        *,
        embeddings: Embeddings | None,
        extrator: ExtratorTemporal | None,
        http: httpx.Client | None = None,
    ) -> None:
        self.settings = settings
        self.fabrica = fabrica_de_sessoes
        self.embeddings = embeddings
        self.extrator = extrator
        self.http = http or cliente_http(settings)
        self.dedup = Deduplicador()
        self._carregar_recentes()

    def _carregar_recentes(self) -> None:
        limite = datetime.now(UTC) - JANELA_DE_DEDUPLICACAO
        with self.fabrica() as sessao:
            for url, titulo, trecho in sessao.execute(
                select(NewsArticle.canonical_url, NewsArticle.title, NewsArticle.excerpt).where(
                    NewsArticle.collected_at >= limite
                )
            ):
                self.dedup.conhecer(url, texto_de_comparacao(titulo, trecho))

    def executar(self) -> Relatorio:
        relatorio = Relatorio()
        for noticia in coletar_fontes(self.http, self.settings, relatorio):
            if relatorio.novas >= self.settings.news_max_new_per_round:
                relatorio.acima_do_teto += 1  # fica para a próxima rodada (janela sobreposta)
                continue
            self._processar(noticia, relatorio)
        logger.info("Coleta: %s", relatorio)
        return relatorio

    def _trecho(self, noticia: NoticiaColetada) -> tuple[str | None, str | None]:
        limite = self.settings.news_excerpt_chars
        resumo = noticia.resumo or ""
        if len(resumo) >= extracao.MINIMO_UTIL or not self.settings.news_fetch_article_text:
            return (cortar(resumo, limite), "feed") if resumo else (None, None)
        da_pagina = extracao.baixar_trecho(self.http, noticia.url, limite=limite)
        if da_pagina:
            return da_pagina, "trafilatura"
        return (cortar(resumo, limite), "feed") if resumo else (None, None)

    def _processar(self, noticia: NoticiaColetada, relatorio: Relatorio) -> None:
        minimo = self.settings.news_relevance_min
        if minimo and not avaliar(noticia.titulo, noticia.resumo).passa(minimo):
            relatorio.fora_de_tema += 1
            return
        url = canonica(noticia.url)
        parecida = self.dedup.duplicata_de(url, texto_de_comparacao(noticia.titulo, noticia.resumo))
        if parecida == url:
            relatorio.duplicadas_url += 1
            return
        if parecida is not None:
            relatorio.duplicadas_texto += 1
            return
        trecho, origem_trecho = self._trecho(noticia)
        with self.fabrica() as sessao:
            ident = sessao.execute(
                insert(NewsArticle)
                .values(
                    url=noticia.url,
                    canonical_url=url,
                    title=noticia.titulo,
                    outlet=noticia.veiculo,
                    published_at=noticia.publicada_em,
                    language=noticia.idioma,
                    source_country=noticia.pais_da_fonte,
                    origin=noticia.origem,
                    feed=noticia.feed,
                    excerpt=trecho,
                    excerpt_source=origem_trecho,
                    index_status=EtapaStatus.PENDENTE.value,
                    graph_status=EtapaStatus.PENDENTE.value,
                )
                .on_conflict_do_nothing(index_elements=["canonical_url"])
                .returning(NewsArticle.id)
            ).scalar()
            sessao.commit()  # a matéria fica guardada mesmo se a indexação falhar
            if ident is None:  # outro coletor gravou a mesma URL antes
                relatorio.duplicadas_url += 1
                return
            relatorio.novas += 1
            artigo = sessao.get(NewsArticle, ident)
            try:
                fonte = registrar_noticia(sessao, artigo)
                trechos = indexar_fonte(
                    sessao,
                    fonte,
                    self.embeddings,
                    modelo=self.settings.embedding_model,
                    dimensao=self.settings.embedding_dim,
                ).trechos
                artigo.index_status = fonte.index_status
                sessao.commit()
            except Exception as erro:  # API de embeddings fora do ar, cota, dimensão errada…
                sessao.rollback()
                logger.warning("Indexação falhou (%s)", type(erro).__name__)
                artigo = sessao.get(NewsArticle, ident)
                artigo.index_status = EtapaStatus.FALHOU.value
                artigo.graph_status = EtapaStatus.IGNORADA.value
                artigo.error_code = "indexing_failed"
                sessao.commit()
                return
            relatorio.indexadas += 1
            self._grafo(sessao, artigo, trechos, relatorio)

    def _grafo(self, sessao: Session, artigo: NewsArticle, trechos, relatorio: Relatorio) -> None:
        """Grafo temporal só da matéria recém-indexada (graphrag/temporal_bd.py), com as mudanças
        no tempo recalculadas para os pares tocados. Cada trecho é uma transação; a falha de um
        trecho marca a matéria como `failed` e ela volta na próxima extração incremental."""
        if self.extrator is None or not self.settings.graph_extraction_enabled:
            artigo.graph_status = EtapaStatus.IGNORADA.value
            sessao.commit()
            return
        fonte_id = artigo.id  # a fonte de uma notícia tem o id da matéria (rag/base.py)
        sessao.commit()
        try:
            feito = temporal_bd.extrair_pendentes(
                self.fabrica, self.extrator, fonte_id=fonte_id, depois=mudancas.recalcular
            )
        except Exception as erro:  # banco fora do ar no meio da etapa; a rodada continua
            logger.warning("Extração do grafo falhou (%s)", type(erro).__name__)
            relatorio.falhas_de_grafo += 1
            return
        relatorio.relacoes_novas += feito.relacoes_novas
        relatorio.falhas_de_grafo += feito.falhas
        if feito.falhas:
            with self.fabrica() as outra:
                artigo = outra.get(NewsArticle, fonte_id)
                if artigo is not None:
                    artigo.error_code = "graph_extraction_failed"
                    outra.commit()
