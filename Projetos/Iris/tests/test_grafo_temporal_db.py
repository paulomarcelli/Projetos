"""Grafo temporal com PostgreSQL de verdade (LLM falso): migração 0005, PDF e notícia no grafo,
extração incremental, relações que sobrevivem à retenção, mudanças no tempo e consultas."""

from __future__ import annotations

import hashlib
import os
import uuid

import pytest
from alembic import command
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from test_base_db import cfg_alembic

URL = os.environ.get("IRIS_TEST_DATABASE_URL")

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not URL, reason="defina IRIS_TEST_DATABASE_URL para rodar os testes com banco"
    ),
]

LIMPAR = (
    "DELETE FROM documents; TRUNCATE news_articles, sources, optimizer_cache, graph_entities, "
    "graph_communities CASCADE"
)


@pytest.fixture
def banco():
    command.upgrade(cfg_alembic(), "head")
    eng = create_engine(URL)
    with eng.begin() as conn:
        conn.execute(text(LIMPAR))
    yield eng
    with eng.begin() as conn:
        conn.execute(text(LIMPAR))
    eng.dispose()


@pytest.fixture
def fabrica(banco):
    return sessionmaker(bind=banco, expire_on_commit=False)


TEXTO = "Brasil e China\n\nO Brasil e a China assinaram um acordo de cooperação."


def _noticia_com_relacao_antiga(conn) -> tuple[uuid.UUID, int]:
    """Notícia, trecho e uma relação no formato da Fase 2 (esquema 0004)."""
    artigo = uuid.uuid4()
    conn.execute(
        text(
            "INSERT INTO news_articles (id, url, canonical_url, title, outlet, origin, excerpt, "
            "published_at, index_status, graph_status) VALUES (:i, 'https://x.example/a', "
            "'https://x.example/a', 'Brasil e China', 'x.example', 'rss', 'Acordo.', "
            "'2026-11-20T10:00:00Z', 'done', 'done')"
        ),
        {"i": artigo},
    )
    conn.execute(
        text(
            "INSERT INTO sources (id, kind, news_article_id, title, url, publisher, authors, "
            "published_at, date_precision, countries, regions, themes, credibility, "
            "index_status) VALUES (:i, 'noticia', :i, 'Brasil e China', 'https://x.example/a', "
            "'x.example', '[]', '2026-11-20T10:00:00Z', 'dia', '{}', '{}', '{}', "
            "'nao_avaliada', 'done')"
        ),
        {"i": artigo},
    )
    chunk = conn.execute(
        text(
            "INSERT INTO source_chunks (source_id, level, ordinal, text, start_char, end_char, "
            "text_sha256, splitter_version, countries) VALUES (:i, 'original', 0, :t, 0, :f, :h, "
            "'rcts-1', '{}') RETURNING id"
        ),
        {"i": artigo, "t": TEXTO, "f": len(TEXTO), "h": hashlib.sha256(TEXTO.encode()).hexdigest()},
    ).scalar_one()
    for nome in ("Brasil", "China"):
        conn.execute(
            text(
                "INSERT INTO graph_entities (name, normalized_name, kind, aliases, mention_count) "
                "VALUES (:n, lower(:n), 'pais', '[]', 1)"
            ),
            {"n": nome},
        )
    conn.execute(
        text(
            "INSERT INTO graph_relations (source_id, target_id, kind, evidence, chunk_id, "
            "article_id, extractor) SELECT a.id, b.id, 'coopera_com', 'assinaram um acordo', :c, "
            ":i, 'antigo/grafo-1' FROM graph_entities a, graph_entities b "
            "WHERE a.name='Brasil' AND b.name='China'"
        ),
        {"c": chunk, "i": artigo},
    )
    return artigo, chunk


def test_migracao_0005_preenche_o_retrato_e_volta(banco):
    cfg = cfg_alembic()
    command.downgrade(cfg, "0004")
    try:
        with banco.begin() as conn:
            artigo, chunk = _noticia_com_relacao_antiga(conn)
        command.upgrade(cfg, "0005")
        with banco.connect() as conn:
            linha = conn.execute(
                text(
                    "SELECT doc_source_id, chunk_sha256, map_type, claim_type, doc_kind, "
                    "doc_title, doc_url, doc_publisher, doc_date_precision, assertion "
                    "FROM graph_relations"
                )
            ).one()
        assert linha.doc_source_id == artigo
        assert linha.chunk_sha256 == hashlib.sha256(TEXTO.encode()).hexdigest()
        assert (linha.map_type, linha.claim_type) == ("cooperacao", "afirmacao_de_fonte")
        assert (linha.doc_kind, linha.doc_title, linha.doc_publisher) == (
            "noticia",
            "Brasil e China",
            "x.example",
        )
        assert linha.doc_date_precision == "dia" and linha.assertion is None  # não inventa

        # A matéria sai (retenção): a relação fica, com o retrato da fonte.
        with banco.begin() as conn:
            conn.execute(text("DELETE FROM news_articles WHERE id = :i"), {"i": artigo})
            sobra = conn.execute(
                text("SELECT chunk_id, doc_source_id, article_id, doc_title FROM graph_relations")
            ).one()
        assert tuple(sobra) == (None, None, None, "Brasil e China")

        # Volta para 0004: a relação sem trecho não cabe no esquema antigo e sai; o resto fica.
        command.downgrade(cfg, "0004")
        with banco.connect() as conn:
            assert conn.execute(text("SELECT count(*) FROM graph_relations")).scalar_one() == 0
            assert conn.execute(text("SELECT count(*) FROM graph_entities")).scalar_one() == 2
    finally:
        command.upgrade(cfg, "head")


def test_migracao_0005_ida_e_volta_com_relacao_intacta(banco):
    cfg = cfg_alembic()
    command.downgrade(cfg, "0004")
    try:
        with banco.begin() as conn:
            artigo, chunk = _noticia_com_relacao_antiga(conn)
        command.upgrade(cfg, "0005")
        command.downgrade(cfg, "0004")
        with banco.connect() as conn:
            volta = conn.execute(
                text("SELECT chunk_id, article_id, kind, evidence FROM graph_relations")
            ).one()
        assert tuple(volta) == (chunk, artigo, "coopera_com", "assinaram um acordo")
    finally:
        command.upgrade(cfg, "head")
