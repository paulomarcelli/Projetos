"""Retenção em camadas: o banco de notícias não cresce para sempre.

- **Quente** (até `NEWS_EMBEDDING_RETENTION_DAYS`, padrão 30 dias): trecho, vetor e grafo.
- **Morna** (até `NEWS_RETENTION_DAYS`, padrão 180 dias): o vetor é apagado (é o que mais ocupa)
  e o índice HNSW encolhe; a matéria segue na busca lexical e no grafo.
- **Fria** (depois disso): a matéria sai do banco. Trechos e menções caem em cascata; as
  relações do grafo FICAM (Fase 3: o grafo pago não some), com `chunk_id`, `article_id` e
  `doc_source_id` nulos e o retrato da fonte (título, veículo, URL, data) guardado nelas.
  Entidades que ficaram sem menção nem relação são apagadas e as contagens refeitas.

A idade conta a partir de `collected_at` (quando a Iris guardou), que existe sempre; `published_at`
pode faltar ou vir errado do feed. Tudo numa transação: quem chama faz o commit.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, exists, func, select, text, update
from sqlalchemy.orm import Session

from database.models import (
    ChunkEmbedding,
    GraphEntity,
    GraphMention,
    GraphRelation,
    NewsArticle,
    SourceChunk,
)
from shared.config import Settings

TABELAS = (
    "news_articles",
    "sources",
    "source_chunks",
    "chunk_embeddings",
    "graph_entities",
    "graph_mentions",
    "graph_relations",
    "graph_communities",
)


@dataclass(frozen=True)
class ResultadoDaRetencao:
    vetores_apagados: int
    materias_apagadas: int
    entidades_orfas: int

    @property
    def mudou_o_grafo(self) -> bool:
        return bool(self.materias_apagadas or self.entidades_orfas)


def aplicar(
    sessao: Session, settings: Settings, agora: datetime | None = None
) -> ResultadoDaRetencao:
    agora = agora or datetime.now(UTC)
    corte_vetor = agora - timedelta(days=settings.news_embedding_retention_days)
    corte_materia = agora - timedelta(days=settings.news_retention_days)

    # A fonte de uma notícia tem o mesmo id da matéria (base única, migração 0004).
    antigas = select(NewsArticle.id).where(NewsArticle.collected_at < corte_vetor)
    trechos_antigos = select(SourceChunk.id).where(SourceChunk.source_id.in_(antigas))
    vetores = sessao.execute(
        delete(ChunkEmbedding)
        .where(ChunkEmbedding.chunk_id.in_(trechos_antigos))
        .execution_options(synchronize_session=False)
    ).rowcount
    sessao.execute(  # vetores antigos (OpenAI, 512) preservados pela migração: mesma regra
        update(SourceChunk)
        .where(SourceChunk.source_id.in_(antigas), SourceChunk.legacy_embedding.is_not(None))
        .values(legacy_embedding=None, legacy_embedding_model=None, legacy_embedding_dim=None)
        .execution_options(synchronize_session=False)
    )

    materias = sessao.execute(
        delete(NewsArticle)
        .where(NewsArticle.collected_at < corte_materia)
        .execution_options(synchronize_session=False)
    ).rowcount

    orfas = 0
    if materias:
        orfas = sessao.execute(
            delete(GraphEntity)
            .where(
                ~exists().where(GraphMention.entity_id == GraphEntity.id),
                ~exists().where(GraphRelation.source_id == GraphEntity.id),
                ~exists().where(GraphRelation.target_id == GraphEntity.id),
            )
            .execution_options(synchronize_session=False)
        ).rowcount
        contagem = (
            select(func.count())
            .where(GraphMention.entity_id == GraphEntity.id)
            .correlate(GraphEntity)
            .scalar_subquery()
        )
        sessao.execute(
            update(GraphEntity)
            .values(mention_count=contagem)
            .execution_options(synchronize_session=False)
        )
    sessao.flush()
    return ResultadoDaRetencao(
        vetores_apagados=vetores or 0, materias_apagadas=materias or 0, entidades_orfas=orfas or 0
    )


def estatisticas(sessao: Session) -> dict:
    """Quantidades e espaço em disco (tabela + índices + TOAST) de cada tabela de notícias."""
    tabelas = {}
    for nome in TABELAS:
        linhas, bytes_ = sessao.execute(
            text(f"SELECT count(*), pg_total_relation_size('{nome}') FROM {nome}")  # nomes fixos
        ).one()
        tabelas[nome] = {"linhas": linhas, "bytes": bytes_}
    com_vetor = sessao.scalar(select(func.count(func.distinct(ChunkEmbedding.chunk_id))))
    mais_antiga = sessao.scalar(select(func.min(NewsArticle.collected_at)))
    return {
        "tabelas": tabelas,
        "bytes_total": sum(t["bytes"] for t in tabelas.values()),
        "trechos_com_vetor": com_vetor or 0,
        "materia_mais_antiga": mais_antiga,
    }
