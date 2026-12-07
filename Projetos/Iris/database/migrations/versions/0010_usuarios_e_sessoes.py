"""Login (Fase 6): usuários, sessões e tentativas de entrar.

Revision ID: 0010
Revises: 0009
Create Date: 2026-12-07

Upgrade: cria `users`, `user_sessions` e `auth_attempts` (tabelas novas; nada existente muda).
Downgrade: remove as três tabelas (as contas e sessões se perdem; exporte antes se precisar).
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0010"
down_revision: str | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("email", sa.String(254), nullable=False),
        sa.Column("name", sa.String(120), nullable=False, server_default=""),
        sa.Column("password_hash", sa.String(200), nullable=True),
        sa.Column("google_sub", sa.String(64), nullable=True),
        sa.Column("email_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("email", name=op.f("uq_users_email")),
        sa.UniqueConstraint("google_sub", name=op.f("uq_users_google_sub")),
    )
    op.create_table(
        "user_sessions",
        sa.Column("token_sha256", sa.String(64), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("csrf", sa.String(64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ip", sa.String(64), nullable=False, server_default=""),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_user_sessions_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("token_sha256", name=op.f("pk_user_sessions")),
    )
    op.create_index("ix_user_sessions_usuario", "user_sessions", ["user_id"])
    op.create_table(
        "auth_attempts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("ip", sa.String(64), nullable=False),
        sa.Column("email_sha256", sa.String(64), nullable=False),
        sa.Column("at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_auth_attempts")),
    )
    op.create_index("ix_auth_attempts_ip", "auth_attempts", ["ip", "at"])
    op.create_index("ix_auth_attempts_email", "auth_attempts", ["email_sha256", "at"])


def downgrade() -> None:
    op.drop_index("ix_auth_attempts_email", table_name="auth_attempts")
    op.drop_index("ix_auth_attempts_ip", table_name="auth_attempts")
    op.drop_table("auth_attempts")
    op.drop_index("ix_user_sessions_usuario", table_name="user_sessions")
    op.drop_table("user_sessions")
    op.drop_table("users")
