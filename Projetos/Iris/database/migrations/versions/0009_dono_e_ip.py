"""Revisão das Fases 4 e 5: dono da análise (B3) e IP no orçamento (M2).

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-06

Upgrade: só acrescenta colunas, com valor padrão (nada existente é apagado):
- `prospective_analyses.owner` (quem criou; as antigas ficam com "anonimo");
- `optimizer_events.ip` e `optimizer_reservations.ip` (os antigos ficam com "local").
Downgrade: remove as três colunas (o dono e o IP se perdem; o resto fica).
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0009"
down_revision: str | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "prospective_analyses",
        sa.Column("owner", sa.String(64), nullable=False, server_default="anonimo"),
    )
    op.create_index(
        "ix_prospective_analyses_dono", "prospective_analyses", ["owner", "created_at"]
    )
    for tabela in ("optimizer_events", "optimizer_reservations"):
        op.add_column(tabela, sa.Column("ip", sa.String(64), nullable=False, server_default="local"))
    op.create_index("ix_optimizer_events_ip_momento", "optimizer_events", ["ip", "at"])
    op.create_index("ix_optimizer_reservations_ip", "optimizer_reservations", ["ip", "created_at"])


def downgrade() -> None:
    op.drop_index("ix_optimizer_reservations_ip", table_name="optimizer_reservations")
    op.drop_index("ix_optimizer_events_ip_momento", table_name="optimizer_events")
    for tabela in ("optimizer_reservations", "optimizer_events"):
        op.drop_column(tabela, "ip")
    op.drop_index("ix_prospective_analyses_dono", table_name="prospective_analyses")
    op.drop_column("prospective_analyses", "owner")
