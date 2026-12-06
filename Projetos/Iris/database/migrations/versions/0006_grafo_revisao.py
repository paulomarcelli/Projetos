"""Grafo temporal, revisão da Fase 3: unicidade pela evidência e índice dos sinais.

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-06

Upgrade:
- `graph_relations.evidence_sha256` (sha256 da evidência literal);
- a unicidade passa de (origem, destino, predicado, fonte, hash do TRECHO) para (origem, destino,
  predicado, fonte, hash da EVIDÊNCIA). Duas afirmações do mesmo par no mesmo trecho com citações
  diferentes ("quer cooperar" e "coopera desde 2020") ficam as duas; e a mesma afirmação achada
  num trecho novo depois de uma reindexação é a mesma linha (volta a apontar para o trecho atual
  em vez de ficar órfã e duplicar). Linhas que já colidem pela chave nova: fica a de menor id;
- índice (origem, destino, tipo do mapa, data) para os sinais fracos e a evolução de um par.

Downgrade: volta à unicidade pelo hash do trecho. Duas afirmações do mesmo par e trecho com
evidências diferentes não cabem nela: fica a de menor id.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

R = "graph_relations"


def _deduplicar(*colunas: str) -> None:
    iguais = " AND ".join(f"g.{c} IS NOT DISTINCT FROM h.{c}" for c in colunas)
    op.execute(
        f"DELETE FROM {R} g USING {R} h WHERE {iguais} "
        "AND g.doc_source_id IS NOT NULL AND g.id > h.id"
    )
    # As FKs do grafo são DEFERRABLE: confere agora, senão o ALTER TABLE seguinte recusa
    # ("pending trigger events").
    op.execute("SET CONSTRAINTS ALL IMMEDIATE")


def upgrade() -> None:
    op.add_column(R, sa.Column("evidence_sha256", sa.String(64), nullable=True))
    op.execute(
        f"UPDATE {R} SET evidence_sha256 = encode(sha256(convert_to(evidence, 'UTF8')), 'hex')"
    )
    op.alter_column(R, "evidence_sha256", nullable=False)
    _deduplicar("source_id", "target_id", "kind", "doc_source_id", "evidence_sha256")
    op.drop_constraint("uq_graph_relations_por_texto", R, type_="unique")
    op.create_unique_constraint(
        "uq_graph_relations_por_evidencia",
        R,
        ["source_id", "target_id", "kind", "doc_source_id", "evidence_sha256"],
    )
    op.create_index(
        "ix_graph_relations_par_tipo_data", R, ["source_id", "target_id", "map_type", "doc_date"]
    )


def downgrade() -> None:
    op.drop_index("ix_graph_relations_par_tipo_data", table_name=R)
    op.drop_constraint("uq_graph_relations_por_evidencia", R, type_="unique")
    _deduplicar("source_id", "target_id", "kind", "doc_source_id", "chunk_sha256")
    op.create_unique_constraint(
        "uq_graph_relations_por_texto",
        R,
        ["source_id", "target_id", "kind", "doc_source_id", "chunk_sha256"],
    )
    op.drop_column(R, "evidence_sha256")
