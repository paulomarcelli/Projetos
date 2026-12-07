"""Acervo (Fase 7): documentos de vários formatos, com dono, licença, origem e quarentena.

Revision ID: 0011
Revises: 0010
Create Date: 2026-12-07

Os alunos enviam o acervo pela mesma rota de upload (e a equipe pela linha de comando). Cada
documento passa a ter:
- `owner`: quem enviou (`u-<id>` da sessão); só o dono ou um administrador apaga;
- `item_type`: o tipo do item do acervo (discurso, tratado, artigo...);
- `origin`: link ou referência de onde veio (obrigatório nos envios novos);
- `license`: domínio público, documento oficial, licença aberta (com `license_name`) ou
  "não sei"; e `review_status`: "não sei" fica em `quarentena` (fora da busca) até um
  administrador aprovar (`reviewed_by`, `reviewed_at`);
- `event_date` e `publication_date`: datas parciais (AAAA, AAAA-MM ou AAAA-MM-DD).

Upgrade: só acrescenta colunas e restrições (os documentos antigos ficam `aprovado`, sem dono nem
licença). Downgrade: remove as colunas.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TIPOS = (
    "'historia', 'artigo', 'livro', 'discurso', 'depoimento', 'transcricao', "
    "'documento_oficial', 'tratado', 'relatorio', 'arquivo_de_jornal', 'outro'"
)
LICENCAS = "'dominio_publico', 'documento_oficial', 'licenca_aberta', 'nao_sei'"
DATA = "~ '^[0-9]{4}(-[0-9]{2}(-[0-9]{2})?)?$'"
COLUNAS = (
    sa.Column("owner", sa.String(64), nullable=True),
    sa.Column("item_type", sa.String(30), nullable=True),
    sa.Column("origin", sa.Text(), nullable=True),
    sa.Column("license", sa.String(20), nullable=True),
    sa.Column("license_name", sa.String(60), nullable=True),
    sa.Column("review_status", sa.String(12), nullable=False, server_default="aprovado"),
    sa.Column("reviewed_by", sa.String(64), nullable=True),
    sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
    sa.Column("event_date", sa.String(10), nullable=True),
    sa.Column("publication_date", sa.String(10), nullable=True),
)
RESTRICOES = {
    "tipo_do_item": f"item_type IS NULL OR item_type IN ({TIPOS})",
    "licenca_valida": f"license IS NULL OR license IN ({LICENCAS})",
    "licenca_aberta_nomeada": (
        "license IS DISTINCT FROM 'licenca_aberta' OR license_name IS NOT NULL"
    ),
    "revisao_valida": "review_status IN ('aprovado', 'quarentena')",
    # "não sei" só sai da quarentena com alguém responsável pela aprovação
    "nao_sei_revisado": (
        "license IS DISTINCT FROM 'nao_sei' OR review_status = 'quarentena' "
        "OR reviewed_by IS NOT NULL"
    ),
    "datas_parciais": (
        f"(event_date IS NULL OR event_date {DATA}) AND "
        f"(publication_date IS NULL OR publication_date {DATA})"
    ),
}


def upgrade() -> None:
    for coluna in COLUNAS:
        op.add_column("documents", coluna)
    op.create_index(op.f("ix_documents_owner"), "documents", ["owner"])
    op.create_index(op.f("ix_documents_review_status"), "documents", ["review_status"])
    for nome, condicao in RESTRICOES.items():
        op.create_check_constraint(op.f(f"ck_documents_{nome}"), "documents", condicao)


def downgrade() -> None:
    for nome in RESTRICOES:
        op.drop_constraint(op.f(f"ck_documents_{nome}"), "documents", type_="check")
    op.drop_index(op.f("ix_documents_review_status"), table_name="documents")
    op.drop_index(op.f("ix_documents_owner"), table_name="documents")
    for coluna in reversed(COLUNAS):
        op.drop_column("documents", coluna.name)
