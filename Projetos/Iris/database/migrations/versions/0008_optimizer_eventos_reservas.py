"""Optimizer completo (Fase 5): eventos do Monitor e reservas do orçamento por usuário.

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-06

Upgrade: cria `optimizer_events` e `optimizer_reservations` (tabelas novas; nada existente muda).
Downgrade: remove as duas tabelas (o histórico de custo se perde; exporte antes se precisar dele).
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: str | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

E = "optimizer_events"
R = "optimizer_reservations"


def upgrade() -> None:
    op.create_table(
        E,
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("provider", sa.String(40), nullable=False),
        sa.Column("model", sa.String(80), nullable=False),
        sa.Column("task", sa.String(40), nullable=False),
        sa.Column("input_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("output_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("cache_hit_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("cache_miss_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("reasoning_tokens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("duration_ms", sa.Float(), nullable=False, server_default="0"),
        sa.Column("cost_usd", sa.Float(), nullable=True),
        sa.Column("from_cache", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("success", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("error", sa.String(80), nullable=True),
        sa.Column("user_id", sa.String(64), nullable=False, server_default="anonimo"),
        sa.Column("origin", sa.String(60), nullable=False, server_default=""),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_optimizer_events")),
    )
    op.create_index("ix_optimizer_events_momento", E, ["at"])
    op.create_index("ix_optimizer_events_usuario_momento", E, ["user_id", "at"])
    op.create_table(
        R,
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.String(64), nullable=False),
        sa.Column("origin", sa.String(60), nullable=False, server_default=""),
        sa.Column("amount_usd", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("released_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "amount_usd >= 0", name=op.f("ck_optimizer_reservations_valor_nao_negativo")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_optimizer_reservations")),
    )
    op.create_index("ix_optimizer_reservations_abertas", R, ["user_id", "created_at"])


def downgrade() -> None:
    op.drop_index("ix_optimizer_reservations_abertas", table_name=R)
    op.drop_table(R)
    op.drop_index("ix_optimizer_events_usuario_momento", table_name=E)
    op.drop_index("ix_optimizer_events_momento", table_name=E)
    op.drop_table(E)
