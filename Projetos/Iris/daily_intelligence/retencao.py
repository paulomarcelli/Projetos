"""Retenção em camadas: o banco de notícias não cresce para sempre.

- **Quente** (até `NEWS_EMBEDDING_RETENTION_DAYS`, padrão 30 dias): trecho, vetor e grafo.
- **Morna** (até `NEWS_RETENTION_DAYS`, padrão 180 dias): o vetor é apagado (é o que mais ocupa)
  e o índice HNSW encolhe; a matéria segue na busca lexical e no grafo.
- **Fria** (depois disso): a matéria sai do banco. Trechos, menções e relações caem em cascata;
  entidades que ficaram sem menção nem relação são apagadas e as contagens refeitas.

A idade conta a partir de `collected_at` (quando a Iris guardou), que existe sempre; `published_at`
pode faltar ou vir errado do feed. Tudo numa transação: quem chama faz o commit.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, exists, func, select, text, update
from sqlalchemy.orm import Session

from database.models import GraphEntity, GraphMention, GraphRelation, NewsArticle, NewsChunk
from shared.config import Settings

TABELAS = (
    "news_articles",
    "news_chunks",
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

    antigas = select(NewsArticle.id).where(NewsArticle.collected_at < corte_vetor)
    vetores = sessao.execute(
        update(NewsChunk)
        .where(NewsChunk.article_id.in_(antigas), NewsChunk.embedding.is_not(None))
        .values(embedding=None, embedding_model=None, embedding_dim=None)
        .execution_options(synchronize_session=False)
    ).rowcount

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
    com_vetor = sessao.scalar(
        select(func.count()).select_from(NewsChunk).where(NewsChunk.embedding.is_not(None))
    )
    mais_antiga = sessao.scalar(select(func.min(NewsArticle.collected_at)))
    return {
        "tabelas": tabelas,
        "bytes_total": sum(t["bytes"] for t in tabelas.values()),
        "trechos_com_vetor": com_vetor or 0,
        "materia_mais_antiga": mais_antiga,
    }
