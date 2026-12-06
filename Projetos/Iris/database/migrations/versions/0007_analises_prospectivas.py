"""Análises prospectivas (Fase 4): o pedido, o estado da geração e o resultado conferido.

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-06

Upgrade: cria `prospective_analyses` (tabela nova; nada existente muda).
Downgrade: remove a tabela (as análises geradas se perdem; exporte antes se precisar delas).
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

T = "prospective_analyses"


def upgrade() -> None:
    op.create_table(
        T,
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("question", sa.Text(), nullable=False),
        sa.Column("scope", postgresql.JSONB(), nullable=False),
        sa.Column("status", sa.String(32), nullable=False, server_default="gerando"),
        sa.Column("analysis", postgresql.JSONB(), nullable=True),
        sa.Column("engine_version", sa.String(40), nullable=False),
        sa.Column("models", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column("calls", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("cost_usd", sa.Float(), nullable=False, server_default="0"),
        sa.Column("error_code", sa.String(40), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('gerando', 'pronta', 'evidencia_insuficiente', 'falhou')",
            name=op.f("ck_prospective_analyses_estado_valido"),
        ),
        sa.CheckConstraint(
            "cost_usd >= 0", name=op.f("ck_prospective_analyses_custo_nao_negativo")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_prospective_analyses")),
    )
    op.create_index("ix_prospective_analyses_criada", T, ["created_at"])
    op.create_index("ix_prospective_analyses_estado", T, ["status"])


def downgrade() -> None:
    op.drop_index("ix_prospective_analyses_estado", table_name=T)
    op.drop_index("ix_prospective_analyses_criada", table_name=T)
    op.drop_table(T)
