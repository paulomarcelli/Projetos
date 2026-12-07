"""Base documental única: fontes (PDF e notícia), trechos e vetores numa estrutura só.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-04

Upgrade (preserva os dados de notícias):
- cria `sources`, com o MESMO id da matéria ou do documento, e a preenche com todas as matérias e
  todos os documentos `completed` (PDF: só o ano é conhecido, `date_precision = 'ano'`);
- renomeia `news_chunks` → `source_chunks` (ids, textos e posições intactos; as FKs do grafo seguem
  a tabela), troca `article_id` por `source_id` (mesmo valor) e acrescenta nível, página, idioma,
  países, rastreio do sintético e tokens do BM25;
- os vetores de 512 dimensões (OpenAI) viram `legacy_embedding*`: preservados, fora da busca. O
  índice HNSW antigo sai (a busca nova usa `chunk_embeddings`, com vetores locais de 768);
- cria `chunk_embeddings` e `optimizer_cache`;
- um gatilho impede alterar texto, posição ou fonte de um trecho de nível `original`.

Downgrade: volta ao esquema 0003 com as notícias, os trechos e os vetores antigos. Perde o que só
existe no esquema novo: trechos de PDF, trechos sintéticos, vetores locais e o cache.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from pgvector.sqlalchemy import Vector
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ESTADOS = "'pending', 'done', 'failed', 'skipped'"

GATILHO = """
CREATE FUNCTION iris_trecho_original_imutavel() RETURNS trigger AS $$
BEGIN
    IF NEW.text IS DISTINCT FROM OLD.text
       OR NEW.start_char IS DISTINCT FROM OLD.start_char
       OR NEW.end_char IS DISTINCT FROM OLD.end_char
       OR NEW.text_sha256 IS DISTINCT FROM OLD.text_sha256
       OR NEW.source_id IS DISTINCT FROM OLD.source_id
       OR NEW.page_number IS DISTINCT FROM OLD.page_number
       OR NEW.level IS DISTINCT FROM OLD.level THEN
        RAISE EXCEPTION 'trecho original é imutável (id %)', OLD.id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_source_chunks_original_imutavel
    BEFORE UPDATE ON source_chunks
    FOR EACH ROW WHEN (OLD.level = 'original')
    EXECUTE FUNCTION iris_trecho_original_imutavel();
"""


def upgrade() -> None:
    op.create_table(
        "sources",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_sources")),
        sa.Column("kind", sa.String(10), nullable=False),
        sa.Column(
            "document_id",
            sa.Uuid(),
            sa.ForeignKey(
                "documents.id", ondelete="CASCADE", name=op.f("fk_sources_document_id_documents")
            ),
            nullable=True,
        ),
        sa.Column(
            "news_article_id",
            sa.Uuid(),
            sa.ForeignKey(
                "news_articles.id",
                ondelete="CASCADE",
                name=op.f("fk_sources_news_article_id_news_articles"),
            ),
            nullable=True,
        ),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("url", sa.Text(), nullable=True),
        sa.Column("publisher", sa.Text(), nullable=True),
        sa.Column("authors", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("date_precision", sa.String(5), nullable=True),
        sa.Column("language", sa.String(35), nullable=True),
        sa.Column("countries", postgresql.ARRAY(sa.String(3)), nullable=False),
        sa.Column("regions", postgresql.ARRAY(sa.String(20)), nullable=False),
        sa.Column("themes", postgresql.ARRAY(sa.String(30)), nullable=False),
        sa.Column("credibility", sa.String(15), nullable=False),
        sa.Column("content_sha256", sa.String(64), nullable=True),
        sa.Column("pipeline_version", sa.String(40), nullable=True),
        sa.Column("index_status", sa.String(10), nullable=False),
        sa.Column("index_error", sa.String(50), nullable=True),
        sa.Column("indexed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.UniqueConstraint("document_id", name=op.f("uq_sources_document_id")),
        sa.UniqueConstraint("news_article_id", name=op.f("uq_sources_news_article_id")),
        sa.CheckConstraint("kind IN ('pdf', 'noticia')", name=op.f("ck_sources_tipo_valido")),
        sa.CheckConstraint(
            "credibility IN ('alta', 'media', 'baixa', 'nao_avaliada')",
            name=op.f("ck_sources_credibilidade_valida"),
        ),
        sa.CheckConstraint(
            f"index_status IN ({ESTADOS})", name=op.f("ck_sources_indexacao_valida")
        ),
        sa.CheckConstraint(
            "(kind = 'pdf' AND document_id = id AND news_article_id IS NULL) OR "
            "(kind = 'noticia' AND news_article_id = id AND document_id IS NULL)",
            name=op.f("ck_sources_origem_coerente"),
        ),
        sa.CheckConstraint(
            "date_precision IS NULL OR date_precision IN ('dia', 'ano')",
            name=op.f("ck_sources_precisao_valida"),
        ),
    )
    op.create_index(op.f("ix_sources_kind"), "sources", ["kind"])
    op.create_index(op.f("ix_sources_published_at"), "sources", ["published_at"])
    op.create_index(op.f("ix_sources_language"), "sources", ["language"])
    for coluna in ("countries", "regions", "themes"):
        op.create_index(f"ix_sources_{coluna}", "sources", [coluna], postgresql_using="gin")

    # Fontes a partir dos dados existentes (ids preservados).
    op.execute(
        """
        INSERT INTO sources (id, kind, news_article_id, title, url, publisher, authors,
                             published_at, date_precision, language, countries, regions, themes,
                             credibility, index_status, created_at, updated_at)
        SELECT id, 'noticia', id, title, url, outlet, '[]'::jsonb,
               published_at, CASE WHEN published_at IS NULL THEN NULL ELSE 'dia' END, language,
               '{}', '{}', '{}', 'nao_avaliada', 'pending', collected_at, now()
        FROM news_articles
        """
    )
    op.execute(
        """
        INSERT INTO sources (id, kind, document_id, title, url, publisher, authors,
                             published_at, date_precision, language, countries, regions, themes,
                             credibility, index_status, created_at, updated_at)
        SELECT id, 'pdf', id, COALESCE(title, original_filename), source_url,
               COALESCE(journal, publisher, institution), COALESCE(authors, '[]'::jsonb),
               CASE WHEN publication_year IS NULL THEN NULL
                    ELSE make_timestamptz(publication_year, 1, 1, 0, 0, 0, 'UTC') END,
               CASE WHEN publication_year IS NULL THEN NULL ELSE 'ano' END,
               language, '{}', '{}', '{}', 'nao_avaliada', 'pending', created_at, now()
        FROM documents WHERE status = 'completed'
        """
    )

    # news_chunks → source_chunks (ids preservados; as FKs do grafo acompanham a tabela).
    op.drop_index("ix_news_chunks_embedding_hnsw", table_name="news_chunks")
    op.rename_table("news_chunks", "source_chunks")
    op.execute("ALTER SEQUENCE news_chunks_id_seq RENAME TO source_chunks_id_seq")
    op.execute("ALTER INDEX pk_news_chunks RENAME TO pk_source_chunks")
    op.execute("ALTER INDEX ix_news_chunks_tsv RENAME TO ix_source_chunks_tsv")
    op.execute(
        "ALTER TABLE source_chunks RENAME CONSTRAINT ck_news_chunks_posicao_valida "
        "TO ck_source_chunks_posicao_valida"
    )
    for tabela in ("graph_mentions", "graph_relations"):
        op.execute(
            f"ALTER TABLE {tabela} RENAME CONSTRAINT fk_{tabela}_chunk_id_news_chunks "
            f"TO fk_{tabela}_chunk_id_source_chunks"
        )
    op.alter_column("source_chunks", "embedding", new_column_name="legacy_embedding")
    op.alter_column("source_chunks", "embedding_model", new_column_name="legacy_embedding_model")
    op.alter_column("source_chunks", "embedding_dim", new_column_name="legacy_embedding_dim")

    op.add_column("source_chunks", sa.Column("source_id", sa.Uuid(), nullable=True))
    op.execute("UPDATE source_chunks SET source_id = article_id")
    op.alter_column("source_chunks", "source_id", nullable=False)
    op.create_foreign_key(
        op.f("fk_source_chunks_source_id_sources"),
        "source_chunks",
        "sources",
        ["source_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index(op.f("ix_source_chunks_source_id"), "source_chunks", ["source_id"])
    op.drop_constraint("uq_news_chunks_artigo_ordem", "source_chunks", type_="unique")
    op.drop_index("ix_news_chunks_article_id", table_name="source_chunks")
    op.drop_column("source_chunks", "article_id")  # leva a FK junto

    op.add_column(
        "source_chunks",
        sa.Column("level", sa.String(10), server_default="original", nullable=False),
    )
    op.alter_column("source_chunks", "level", server_default=None)
    op.add_column("source_chunks", sa.Column("page_number", sa.Integer(), nullable=True))
    op.add_column("source_chunks", sa.Column("language", sa.String(35), nullable=True))
    op.add_column(
        "source_chunks",
        sa.Column(
            "countries", postgresql.ARRAY(sa.String(3)), server_default="{}", nullable=False
        ),
    )
    op.alter_column("source_chunks", "countries", server_default=None)
    op.add_column(
        "source_chunks",
        sa.Column("derived_from", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )
    op.add_column("source_chunks", sa.Column("generator", sa.String(100), nullable=True))
    op.add_column("source_chunks", sa.Column("bm25_tokens", postgresql.ARRAY(sa.Text()), nullable=True))
    op.add_column("source_chunks", sa.Column("tokenizer_version", sa.String(20), nullable=True))
    op.create_unique_constraint(
        op.f("uq_source_chunks_fonte_ordem"), "source_chunks", ["source_id", "level", "ordinal"]
    )
    op.create_check_constraint(
        op.f("ck_source_chunks_nivel_valido"), "source_chunks", "level IN ('original', 'sintetico')"
    )
    op.create_check_constraint(
        op.f("ck_source_chunks_pagina_positiva"),
        "source_chunks",
        "page_number IS NULL OR page_number >= 1",
    )
    op.create_check_constraint(
        op.f("ck_source_chunks_sintetico_rastreavel"),
        "source_chunks",
        "level <> 'sintetico' OR (derived_from IS NOT NULL AND generator IS NOT NULL)",
    )
    op.execute(GATILHO)

    op.create_table(
        "chunk_embeddings",
        sa.Column(
            "chunk_id",
            sa.BigInteger(),
            sa.ForeignKey(
                "source_chunks.id",
                ondelete="CASCADE",
                name=op.f("fk_chunk_embeddings_chunk_id_source_chunks"),
            ),
            nullable=False,
        ),
        sa.Column("model", sa.String(100), nullable=False),
        sa.PrimaryKeyConstraint("chunk_id", "model", name=op.f("pk_chunk_embeddings")),
        sa.Column("dim", sa.Integer(), nullable=False),
        sa.Column("embedding", Vector(768), nullable=False),
        sa.Column("text_sha256", sa.String(64), nullable=False),
        sa.Column("pipeline_version", sa.String(40), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index(
        op.f("ix_chunk_embeddings_text_sha256"), "chunk_embeddings", ["text_sha256"]
    )
    op.execute(
        "CREATE INDEX ix_chunk_embeddings_hnsw ON chunk_embeddings "
        "USING hnsw (embedding vector_cosine_ops)"
    )

    op.create_table(
        "optimizer_cache",
        sa.Column("digest", sa.String(64), nullable=False),
        sa.PrimaryKeyConstraint("digest", name=op.f("pk_optimizer_cache")),
        sa.Column("task", sa.String(40), nullable=False),
        sa.Column("model", sa.String(100), nullable=False),
        sa.Column("pipeline_version", sa.String(40), nullable=False),
        sa.Column("content_sha256", sa.String(64), nullable=False),
        sa.Column("value", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("hits", sa.Integer(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )


def downgrade() -> None:
    op.drop_table("optimizer_cache")
    op.drop_table("chunk_embeddings")
    op.execute("DROP TRIGGER tg_source_chunks_original_imutavel ON source_chunks")
    op.execute("DROP FUNCTION iris_trecho_original_imutavel()")

    # Só os trechos originais de notícias existem no esquema 0003. As menções e relações do grafo
    # que apontam para trechos de PDF caem em cascata.
    op.execute(
        "DELETE FROM source_chunks WHERE level <> 'original' "
        "OR source_id IN (SELECT id FROM sources WHERE kind <> 'noticia')"
    )
    for nome in ("sintetico_rastreavel", "pagina_positiva", "nivel_valido"):
        op.drop_constraint(op.f(f"ck_source_chunks_{nome}"), "source_chunks", type_="check")
    op.drop_constraint(op.f("uq_source_chunks_fonte_ordem"), "source_chunks", type_="unique")
    for coluna in (
        "tokenizer_version",
        "bm25_tokens",
        "generator",
        "derived_from",
        "countries",
        "language",
        "page_number",
        "level",
    ):
        op.drop_column("source_chunks", coluna)

    op.add_column("source_chunks", sa.Column("article_id", sa.Uuid(), nullable=True))
    op.execute("UPDATE source_chunks SET article_id = source_id")
    op.alter_column("source_chunks", "article_id", nullable=False)
    op.create_foreign_key(
        "fk_news_chunks_article_id_news_articles",
        "source_chunks",
        "news_articles",
        ["article_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index("ix_news_chunks_article_id", "source_chunks", ["article_id"])
    op.create_unique_constraint(
        "uq_news_chunks_artigo_ordem", "source_chunks", ["article_id", "ordinal"]
    )
    op.drop_index("ix_source_chunks_source_id", table_name="source_chunks")
    op.drop_column("source_chunks", "source_id")  # leva a FK para sources

    op.alter_column("source_chunks", "legacy_embedding", new_column_name="embedding")
    op.alter_column("source_chunks", "legacy_embedding_model", new_column_name="embedding_model")
    op.alter_column("source_chunks", "legacy_embedding_dim", new_column_name="embedding_dim")
    for tabela in ("graph_mentions", "graph_relations"):
        op.execute(
            f"ALTER TABLE {tabela} RENAME CONSTRAINT fk_{tabela}_chunk_id_source_chunks "
            f"TO fk_{tabela}_chunk_id_news_chunks"
        )
    op.execute(
        "ALTER TABLE source_chunks RENAME CONSTRAINT ck_source_chunks_posicao_valida "
        "TO ck_news_chunks_posicao_valida"
    )
    op.execute("ALTER INDEX ix_source_chunks_tsv RENAME TO ix_news_chunks_tsv")
    op.execute("ALTER INDEX pk_source_chunks RENAME TO pk_news_chunks")
    op.execute("ALTER SEQUENCE source_chunks_id_seq RENAME TO news_chunks_id_seq")
    op.rename_table("source_chunks", "news_chunks")
    op.execute(
        "CREATE INDEX ix_news_chunks_embedding_hnsw ON news_chunks "
        "USING hnsw (embedding vector_cosine_ops)"
    )
    op.drop_table("sources")
