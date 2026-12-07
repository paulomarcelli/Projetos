"""Acervo (Fase 7): itens de relações internacionais com licença e origem, e a fonte do tipo acervo.

Revision ID: 0011
Revises: 0010
Create Date: 2026-12-07

Upgrade (só acrescenta ou alarga):
- cria `acervo_items` (metadados, licença, origem, hash do conteúdo para dedup, estado da
  importação) e `acervo_parts` (o texto extraído, em partes: página do PDF, capítulo do EPUB...);
- `sources` ganha `acervo_item_id` e as restrições `tipo_valido`, `origem_coerente` e
  `precisao_valida` passam a aceitar o tipo `acervo` e a precisão `mes`.
Downgrade: remove o acervo (as fontes do acervo saem junto) e volta as restrições.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TIPOS = (
    "'historia', 'artigo', 'livro', 'discurso', 'depoimento', 'transcricao', "
    "'documento_oficial', 'tratado', 'relatorio', 'arquivo_de_jornal', 'outro'"
)
LICENCAS = "'dominio_publico', 'documento_oficial', 'cc0', 'cc-by', 'cc-by-sa', 'ogl'"
DATA = "~ '^[0-9]{4}(-[0-9]{2}(-[0-9]{2})?)?$'"


def upgrade() -> None:
    op.create_table(
        "acervo_items",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("content_sha256", sa.String(64), nullable=False),
        sa.Column("arquivo", sa.Text(), nullable=False),
        sa.Column("formato", sa.String(10), nullable=False),
        sa.Column("tipo", sa.String(30), nullable=False),
        sa.Column("titulo", sa.Text(), nullable=False),
        sa.Column("autores", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("veiculo", sa.Text(), nullable=True),
        sa.Column("data_fato", sa.String(10), nullable=True),
        sa.Column("data_publicacao", sa.String(10), nullable=True),
        sa.Column("idioma", sa.String(35), nullable=True),
        sa.Column("origem", sa.Text(), nullable=False),
        sa.Column("licenca", sa.String(20), nullable=False),
        sa.Column("licenca_detalhe", sa.Text(), nullable=False),
        sa.Column("caracteres", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("status", sa.String(12), nullable=False, server_default="pendente"),
        sa.Column("erro", sa.Text(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_acervo_items")),
        sa.UniqueConstraint("content_sha256", name=op.f("uq_acervo_items_content_sha256")),
        sa.CheckConstraint(f"tipo IN ({TIPOS})", name=op.f("ck_acervo_items_tipo_valido")),
        sa.CheckConstraint(
            f"licenca IN ({LICENCAS})", name=op.f("ck_acervo_items_licenca_aberta")
        ),
        sa.CheckConstraint("origem ~ '^https?://'", name=op.f("ck_acervo_items_origem_link")),
        sa.CheckConstraint(
            "status IN ('pendente', 'concluido', 'erro')", name=op.f("ck_acervo_items_status")
        ),
        sa.CheckConstraint(
            f"(data_fato IS NULL OR data_fato {DATA}) AND "
            f"(data_publicacao IS NULL OR data_publicacao {DATA})",
            name=op.f("ck_acervo_items_datas"),
        ),
    )
    op.create_table(
        "acervo_parts",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("item_id", sa.Uuid(), nullable=False),
        sa.Column("ordinal", sa.Integer(), nullable=False),
        sa.Column("page_number", sa.Integer(), nullable=True),
        sa.Column("text", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_acervo_parts")),
        sa.ForeignKeyConstraint(
            ["item_id"],
            ["acervo_items.id"],
            name=op.f("fk_acervo_parts_item_id_acervo_items"),
            ondelete="CASCADE",
        ),
        sa.UniqueConstraint("item_id", "ordinal", name=op.f("uq_acervo_parts_item_id")),
    )
    op.add_column("sources", sa.Column("acervo_item_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        op.f("fk_sources_acervo_item_id_acervo_items"),
        "sources",
        "acervo_items",
        ["acervo_item_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_unique_constraint(op.f("uq_sources_acervo_item_id"), "sources", ["acervo_item_id"])
    _restricoes(acervo=True)


def downgrade() -> None:
    op.execute("DELETE FROM sources WHERE kind = 'acervo'")
    op.execute("UPDATE sources SET date_precision = 'ano' WHERE date_precision = 'mes'")
    _restricoes(acervo=False)
    op.drop_constraint(op.f("uq_sources_acervo_item_id"), "sources", type_="unique")
    op.drop_constraint(
        op.f("fk_sources_acervo_item_id_acervo_items"), "sources", type_="foreignkey"
    )
    op.drop_column("sources", "acervo_item_id")
    op.drop_table("acervo_parts")
    op.drop_table("acervo_items")


def _restricoes(*, acervo: bool) -> None:
    for nome in ("tipo_valido", "origem_coerente", "precisao_valida"):
        op.drop_constraint(op.f(f"ck_sources_{nome}"), "sources", type_="check")
    tipos = "'pdf', 'noticia', 'acervo'" if acervo else "'pdf', 'noticia'"
    op.create_check_constraint(op.f("ck_sources_tipo_valido"), "sources", f"kind IN ({tipos})")
    pdf = "(kind = 'pdf' AND document_id = id AND news_article_id IS NULL"
    noticia = "(kind = 'noticia' AND news_article_id = id AND document_id IS NULL"
    if acervo:
        coerente = (
            f"{pdf} AND acervo_item_id IS NULL) OR {noticia} AND acervo_item_id IS NULL) OR "
            "(kind = 'acervo' AND acervo_item_id = id AND document_id IS NULL "
            "AND news_article_id IS NULL)"
        )
    else:
        coerente = f"{pdf}) OR {noticia})"
    op.create_check_constraint(op.f("ck_sources_origem_coerente"), "sources", coerente)
    precisoes = "'dia', 'mes', 'ano'" if acervo else "'dia', 'ano'"
    op.create_check_constraint(
        op.f("ck_sources_precisao_valida"),
        "sources",
        f"date_precision IS NULL OR date_precision IN ({precisoes})",
    )
