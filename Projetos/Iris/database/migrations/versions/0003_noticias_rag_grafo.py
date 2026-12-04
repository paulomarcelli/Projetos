"""Notícias em tempo real, trechos com embeddings (RAG) e grafo de conhecimento (GraphRAG).

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-04

Migração incremental: só CRIA tabelas e índices novos; não toca em `documents`.
- `news_chunks.embedding` é `vector(512)` (text-embedding-3-small reduzido por Matryoshka: um
  terço do espaço de 1536). Outra dimensão exige uma migração nova e reindexar.
- Índice HNSW (cosseno) para a busca vetorial e GIN no `tsv` gerado para a busca lexical.

Atenção: o downgrade APAGA as tabelas de notícias e do grafo com todo o conteúdo.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from pgvector.sqlalchemy import Vector
from sqlalchemy.dialects import postgresql

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ESTADOS = "'pending', 'done', 'failed', 'skipped'"


def upgrade() -> None:
    op.create_table(
        "news_articles",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_news_articles")),
        sa.Column("url", sa.Text(), nullable=False),
        sa.Column("canonical_url", sa.Text(), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("outlet", sa.String(255), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "collected_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("language", sa.String(35), nullable=True),
        sa.Column("source_country", sa.String(100), nullable=True),
        sa.Column("origin", sa.String(10), nullable=False),
        sa.Column("feed", sa.Text(), nullable=True),
        sa.Column("excerpt", sa.Text(), nullable=True),
        sa.Column("excerpt_source", sa.String(20), nullable=True),
        sa.Column("index_status", sa.String(10), nullable=False),
        sa.Column("graph_status", sa.String(10), nullable=False),
        sa.Column("error_code", sa.String(50), nullable=True),
        sa.UniqueConstraint("canonical_url", name=op.f("uq_news_articles_canonical_url")),
        sa.CheckConstraint(
            "origin IN ('gdelt', 'rss')", name=op.f("ck_news_articles_origem_valida")
        ),
        sa.CheckConstraint(
            f"index_status IN ({ESTADOS})", name=op.f("ck_news_articles_indexacao_valida")
        ),
        sa.CheckConstraint(
            f"graph_status IN ({ESTADOS})", name=op.f("ck_news_articles_grafo_valido")
        ),
    )
    op.create_index(op.f("ix_news_articles_outlet"), "news_articles", ["outlet"])
    op.create_index(op.f("ix_news_articles_published_at"), "news_articles", ["published_at"])
    op.create_index(op.f("ix_news_articles_collected_at"), "news_articles", ["collected_at"])

    op.create_table(
        "news_chunks",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_news_chunks")),
        sa.Column(
            "article_id",
            sa.Uuid(),
            sa.ForeignKey("news_articles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("ordinal", sa.Integer(), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("start_char", sa.Integer(), nullable=False),
        sa.Column("end_char", sa.Integer(), nullable=False),
        sa.Column("text_sha256", sa.String(64), nullable=False),
        sa.Column("splitter_version", sa.String(20), nullable=False),
        sa.Column("embedding", Vector(512), nullable=True),
        sa.Column("embedding_model", sa.String(100), nullable=True),
        sa.Column("embedding_dim", sa.Integer(), nullable=True),
        sa.Column(
            "tsv",
            postgresql.TSVECTOR(),
            sa.Computed("to_tsvector('simple', text)", persisted=True),
            nullable=True,
        ),
        sa.UniqueConstraint("article_id", "ordinal", name=op.f("uq_news_chunks_artigo_ordem")),
        sa.CheckConstraint(
            "start_char >= 0 AND end_char > start_char", name=op.f("ck_news_chunks_posicao_valida")
        ),
    )
    op.create_index(op.f("ix_news_chunks_article_id"), "news_chunks", ["article_id"])
    op.create_index(op.f("ix_news_chunks_tsv"), "news_chunks", ["tsv"], postgresql_using="gin")
    op.execute(
        "CREATE INDEX ix_news_chunks_embedding_hnsw ON news_chunks "
        "USING hnsw (embedding vector_cosine_ops)"
    )

    op.create_table(
        "graph_entities",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_graph_entities")),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("normalized_name", sa.Text(), nullable=False),
        sa.Column("kind", sa.String(30), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("aliases", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("mention_count", sa.Integer(), nullable=False),
        sa.Column(
            "first_seen_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "last_seen_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint("normalized_name", "kind", name=op.f("uq_graph_entities_nome_tipo")),
    )
    op.create_index(
        op.f("ix_graph_entities_normalized_name"), "graph_entities", ["normalized_name"]
    )

    op.create_table(
        "graph_mentions",
        sa.Column(
            "entity_id",
            sa.BigInteger(),
            sa.ForeignKey("graph_entities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "chunk_id",
            sa.BigInteger(),
            sa.ForeignKey("news_chunks.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("entity_id", "chunk_id", name=op.f("pk_graph_mentions")),
    )
    op.create_index(op.f("ix_graph_mentions_chunk_id"), "graph_mentions", ["chunk_id"])

    op.create_table(
        "graph_relations",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_graph_relations")),
        sa.Column(
            "source_id",
            sa.BigInteger(),
            sa.ForeignKey("graph_entities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "target_id",
            sa.BigInteger(),
            sa.ForeignKey("graph_entities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("kind", sa.String(40), nullable=False),
        sa.Column("evidence", sa.Text(), nullable=False),
        sa.Column(
            "chunk_id",
            sa.BigInteger(),
            sa.ForeignKey("news_chunks.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "article_id",
            sa.Uuid(),
            sa.ForeignKey("news_articles.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("extractor", sa.String(100), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint(
            "source_id", "target_id", "kind", "chunk_id", name=op.f("uq_graph_relations_por_trecho")
        ),
    )
    op.create_index(op.f("ix_graph_relations_source_id"), "graph_relations", ["source_id"])
    op.create_index(op.f("ix_graph_relations_target_id"), "graph_relations", ["target_id"])
    op.create_index(op.f("ix_graph_relations_article_id"), "graph_relations", ["article_id"])

    op.create_table(
        "graph_communities",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_graph_communities")),
        sa.Column("signature", sa.String(64), nullable=False),
        sa.Column("member_ids", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("title", sa.Text(), nullable=True),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("summarizer", sa.String(100), nullable=True),
        sa.Column(
            "generated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint("signature", name=op.f("uq_graph_communities_signature")),
    )


def downgrade() -> None:
    op.drop_table("graph_communities")
    op.drop_table("graph_relations")
    op.drop_table("graph_mentions")
    op.drop_table("graph_entities")
    op.drop_table("news_chunks")
    op.drop_table("news_articles")
