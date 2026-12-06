"""Grafo temporal sobre a base única (Fase 3 da inteligência).

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-05

Upgrade (nenhuma relação apagada):
- `graph_relations` passa a valer para PDF e notícia: `doc_source_id` (fonte da base única) e um
  retrato da fonte (tipo, título, URL, veículo, data e precisão); hash do trecho;
- as FKs para o trecho, a fonte e a matéria viram `ON DELETE SET NULL` (conferidas no commit): a
  retenção de notícias e a reindexação deixam de apagar o grafo já pago;
- colunas temporais: tipo do mapa, tipo de afirmação, asserção (fato, anúncio, intenção,
  especulação), vigência com início e fim (e precisão), intensidade e confiança, em palavras;
- unicidade por (origem, destino, predicado, fonte, hash do trecho), no lugar do id do
  trecho (a mesma nota de agência em duas fontes são duas afirmações);
- `graph_entities.iso3` (países em ISO 3166-1 alfa-3, para o mapa);
- o gatilho dos trechos passa a recusar qualquer troca de nível (um sintético não vira original);
- `graph_extractions` (o que já foi extraído: trecho, hash, versão do extrator) e
  `graph_relation_changes` (mudanças detectadas no tempo, dado derivado).

As relações que já existiam recebem o retrato da fonte e `claim_type = afirmacao_de_fonte` (têm
citação literal); a asserção e a vigência ficam vazias, porque o extrator antigo não as leu.

Downgrade: volta ao esquema 0004. As relações sem trecho ou sem matéria (de PDF, ou que
sobreviveram à retenção) não cabem nele e saem; as outras voltam como eram.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TIPOS_DO_MAPA = "'cooperacao', 'competicao', 'conflito', 'dependencia', 'influencia', 'fluxo'"
ORDINAL = "'baixa', 'moderada', 'alta'"
MUDANCAS = (
    "'inversao', 'novo_tipo', 'encerramento', 'retomada', 'concretizacao', "
    "'intensificacao', 'atenuacao'"
)
# Tipos das relações do extrator antigo que têm equivalente no mapa (os outros ficam sem tipo).
TIPO_DO_LEGADO = {
    "coopera_com": "cooperacao",
    "negocia_com": "cooperacao",
    "apoia": "cooperacao",
    "critica": "competicao",
    "em_conflito_com": "conflito",
    "ataca": "conflito",
    "sanciona": "conflito",
}


# Revisão da Sabrina (I-5): o gatilho da 0004 só olhava `OLD.level = 'original'`, então um sintético
# podia virar original. Agora o nível nunca muda (nos dois sentidos) e o original segue imutável.
GATILHO_NOVO = """
CREATE OR REPLACE FUNCTION iris_trecho_original_imutavel() RETURNS trigger AS $$
BEGIN
    IF NEW.level IS DISTINCT FROM OLD.level THEN
        RAISE EXCEPTION 'o nível de um trecho não muda (id %)', OLD.id
            USING ERRCODE = 'check_violation';
    END IF;
    IF OLD.level = 'original' AND (
       NEW.text IS DISTINCT FROM OLD.text
       OR NEW.start_char IS DISTINCT FROM OLD.start_char
       OR NEW.end_char IS DISTINCT FROM OLD.end_char
       OR NEW.text_sha256 IS DISTINCT FROM OLD.text_sha256
       OR NEW.source_id IS DISTINCT FROM OLD.source_id
       OR NEW.page_number IS DISTINCT FROM OLD.page_number) THEN
        RAISE EXCEPTION 'trecho original é imutável (id %)', OLD.id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER tg_source_chunks_original_imutavel ON source_chunks;
CREATE TRIGGER tg_source_chunks_original_imutavel
    BEFORE UPDATE ON source_chunks
    FOR EACH ROW EXECUTE FUNCTION iris_trecho_original_imutavel();
"""

GATILHO_DA_0004 = """
CREATE OR REPLACE FUNCTION iris_trecho_original_imutavel() RETURNS trigger AS $$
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

DROP TRIGGER tg_source_chunks_original_imutavel ON source_chunks;
CREATE TRIGGER tg_source_chunks_original_imutavel
    BEFORE UPDATE ON source_chunks
    FOR EACH ROW WHEN (OLD.level = 'original')
    EXECUTE FUNCTION iris_trecho_original_imutavel();
"""


def _trocar_fk(coluna: str, tabela: str, acao: str) -> None:
    """Troca a ação da FK. As SET NULL são conferidas no commit (DEFERRABLE INITIALLY DEFERRED):
    apagar uma matéria chega à mesma relação por três caminhos (matéria, fonte, trecho) e, com a
    conferência imediata, o primeiro SET NULL reconferia o trecho já apagado (a ordem dos gatilhos
    decidia se a retenção falhava)."""
    nome = f"fk_graph_relations_{coluna}_{tabela}"
    adiada = {"deferrable": True, "initially": "DEFERRED"} if acao == "SET NULL" else {}
    op.drop_constraint(op.f(nome), "graph_relations", type_="foreignkey")
    op.create_foreign_key(
        op.f(nome), "graph_relations", tabela, [coluna], ["id"], ondelete=acao, **adiada
    )


def upgrade() -> None:
    op.execute(GATILHO_NOVO)
    r = "graph_relations"
    novas = [
        sa.Column("doc_source_id", sa.Uuid(), nullable=True),
        sa.Column("chunk_sha256", sa.String(64), nullable=True),
        sa.Column("map_type", sa.String(20), nullable=True),
        sa.Column("claim_type", sa.String(25), nullable=True),
        sa.Column("assertion", sa.String(12), nullable=True),
        sa.Column("validity", sa.String(14), nullable=True),
        sa.Column("valid_from", sa.Date(), nullable=True),
        sa.Column("valid_from_precision", sa.String(5), nullable=True),
        sa.Column("valid_until", sa.Date(), nullable=True),
        sa.Column("valid_until_precision", sa.String(5), nullable=True),
        sa.Column("intensity", sa.String(10), nullable=True),
        sa.Column("confidence", sa.String(10), nullable=True),
        sa.Column("doc_kind", sa.String(10), nullable=True),
        sa.Column("doc_title", sa.Text(), nullable=True),
        sa.Column("doc_url", sa.Text(), nullable=True),
        sa.Column("doc_publisher", sa.Text(), nullable=True),
        sa.Column("doc_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("doc_date_precision", sa.String(5), nullable=True),
    ]
    for coluna in novas:
        op.add_column(r, coluna)

    # Retrato das relações que já existiam (todas de notícia, com trecho e matéria).
    op.execute(
        """
        UPDATE graph_relations g SET
            doc_source_id = s.id, chunk_sha256 = c.text_sha256, claim_type = 'afirmacao_de_fonte',
            doc_kind = s.kind, doc_title = s.title, doc_url = s.url, doc_publisher = s.publisher,
            doc_date = s.published_at, doc_date_precision = s.date_precision
        FROM source_chunks c JOIN sources s ON s.id = c.source_id
        WHERE c.id = g.chunk_id
        """
    )
    for antigo, tipo in TIPO_DO_LEGADO.items():
        op.execute(
            sa.text("UPDATE graph_relations SET map_type = :t WHERE kind = :k").bindparams(
                t=tipo, k=antigo
            )
        )
    op.alter_column(r, "chunk_sha256", nullable=False)

    op.alter_column(r, "chunk_id", nullable=True)
    op.alter_column(r, "article_id", nullable=True)
    _trocar_fk("chunk_id", "source_chunks", "SET NULL")
    _trocar_fk("article_id", "news_articles", "SET NULL")
    op.create_foreign_key(
        op.f("fk_graph_relations_doc_source_id_sources"),
        r,
        "sources",
        ["doc_source_id"],
        ["id"],
        ondelete="SET NULL",
        deferrable=True,
        initially="DEFERRED",
    )
    op.drop_constraint("uq_graph_relations_por_trecho", r, type_="unique")
    # Na 0004 a mesma relação podia vir de dois trechos com o mesmo texto na mesma fonte (um por
    # trecho). Pela chave nova elas são a mesma afirmação: fica a de menor id (revisão da
    # Sabrina, Fase 3: a subida quebrava com UniqueViolation).
    op.execute(
        """
        DELETE FROM graph_relations g USING graph_relations h
        WHERE g.source_id = h.source_id AND g.target_id = h.target_id AND g.kind = h.kind
          AND g.doc_source_id IS NOT DISTINCT FROM h.doc_source_id
          AND g.chunk_sha256 IS NOT DISTINCT FROM h.chunk_sha256
          AND g.doc_source_id IS NOT NULL AND g.id > h.id
        """
    )
    op.execute("SET CONSTRAINTS ALL IMMEDIATE")  # FKs adiadas: confere antes do próximo ALTER
    op.create_unique_constraint(
        "uq_graph_relations_por_texto",
        r,
        ["source_id", "target_id", "kind", "doc_source_id", "chunk_sha256"],
    )
    checks = {
        "tipo_do_mapa": f"map_type IS NULL OR map_type IN ({TIPOS_DO_MAPA})",
        "assercao_valida": "assertion IS NULL OR assertion IN "
        "('fato', 'anuncio', 'intencao', 'especulacao')",
        "vigencia_valida": "validity IS NULL OR validity IN "
        "('em_vigor', 'encerrada', 'prevista', 'indeterminada')",
        "intensidade_valida": f"intensity IS NULL OR intensity IN ({ORDINAL})",
        "confianca_valida": f"confidence IS NULL OR confidence IN ({ORDINAL})",
        "precisoes_validas": "coalesce(valid_from_precision, 'dia') IN ('dia', 'mes', 'ano') "
        "AND coalesce(valid_until_precision, 'dia') IN ('dia', 'mes', 'ano') "
        "AND coalesce(doc_date_precision, 'dia') IN ('dia', 'ano')",
        "vigencia_ordenada": "valid_until IS NULL OR valid_from IS NULL "
        "OR valid_until >= valid_from",
    }
    for nome, condicao in checks.items():
        op.create_check_constraint(nome, r, condicao)
    op.create_index(op.f("ix_graph_relations_doc_source_id"), r, ["doc_source_id"])
    op.create_index(op.f("ix_graph_relations_doc_date"), r, ["doc_date"])
    op.create_index(op.f("ix_graph_relations_map_type"), r, ["map_type"])

    op.add_column("graph_entities", sa.Column("iso3", sa.String(3), nullable=True))
    op.create_index(op.f("ix_graph_entities_iso3"), "graph_entities", ["iso3"])

    op.create_table(
        "graph_extractions",
        sa.Column(
            "chunk_id",
            sa.BigInteger(),
            sa.ForeignKey("source_chunks.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("extractor", sa.String(100), primary_key=True),
        sa.Column("text_sha256", sa.String(64), nullable=False),
        sa.Column("status", sa.String(10), nullable=False),
        sa.Column("relations", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("discarded", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column("error_code", sa.String(50), nullable=True),
        sa.Column(
            "extracted_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.CheckConstraint("status IN ('done', 'failed')", name="status_valido"),
    )
    op.create_table(
        "graph_relation_changes",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column(
            "entity_a",
            sa.BigInteger(),
            sa.ForeignKey("graph_entities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "entity_b",
            sa.BigInteger(),
            sa.ForeignKey("graph_entities.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("map_type", sa.String(20), nullable=False),
        sa.Column(
            "before_id",
            sa.BigInteger(),
            sa.ForeignKey("graph_relations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "after_id",
            sa.BigInteger(),
            sa.ForeignKey("graph_relations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("doc_date", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "detected_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.CheckConstraint(f"kind IN ({MUDANCAS})", name="tipo_valido"),
        sa.CheckConstraint("entity_a < entity_b", name="par_ordenado"),
        sa.UniqueConstraint("before_id", "after_id", "kind", name="uq_graph_relation_changes_par"),
    )
    op.create_index(
        op.f("ix_graph_relation_changes_par"), "graph_relation_changes", ["entity_a", "entity_b"]
    )
    op.create_index(
        op.f("ix_graph_relation_changes_doc_date"), "graph_relation_changes", ["doc_date"]
    )


def downgrade() -> None:
    op.execute(GATILHO_DA_0004)
    r = "graph_relations"
    op.drop_table("graph_relation_changes")
    op.drop_table("graph_extractions")
    op.drop_index(op.f("ix_graph_entities_iso3"), table_name="graph_entities")
    op.drop_column("graph_entities", "iso3")

    # Sem trecho ou sem matéria, a relação não cabe no esquema 0004.
    op.execute("DELETE FROM graph_relations WHERE chunk_id IS NULL OR article_id IS NULL")
    for nome in ("ix_graph_relations_map_type", "ix_graph_relations_doc_date"):
        op.drop_index(op.f(nome), table_name=r)
    op.drop_index(op.f("ix_graph_relations_doc_source_id"), table_name=r)
    for nome in (
        "tipo_do_mapa",
        "assercao_valida",
        "vigencia_valida",
        "intensidade_valida",
        "confianca_valida",
        "precisoes_validas",
        "vigencia_ordenada",
    ):
        op.drop_constraint(op.f(f"ck_graph_relations_{nome}"), r, type_="check")
    op.drop_constraint("uq_graph_relations_por_texto", r, type_="unique")
    op.create_unique_constraint(
        "uq_graph_relations_por_trecho", r, ["source_id", "target_id", "kind", "chunk_id"]
    )
    op.drop_constraint(op.f("fk_graph_relations_doc_source_id_sources"), r, type_="foreignkey")
    _trocar_fk("chunk_id", "source_chunks", "CASCADE")
    _trocar_fk("article_id", "news_articles", "CASCADE")
    op.alter_column(r, "chunk_id", nullable=False)
    op.alter_column(r, "article_id", nullable=False)
    for coluna in (
        "doc_source_id",
        "chunk_sha256",
        "map_type",
        "claim_type",
        "assertion",
        "validity",
        "valid_from",
        "valid_from_precision",
        "valid_until",
        "valid_until_precision",
        "intensity",
        "confidence",
        "doc_kind",
        "doc_title",
        "doc_url",
        "doc_publisher",
        "doc_date",
        "doc_date_precision",
    ):
        op.drop_column(r, coluna)
