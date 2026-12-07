"""Importação em lote do acervo pela linha de comando (Fase 7), com banco real.

Usa o mesmo caminho do upload (Document): dedup por SHA-256, retomada, quarentena e "a confirmar".
Sem LLM e sem embeddings (só BM25): US$ 0.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import sessionmaker

from acervo.importar import importar
from database.models import Document, Source
from ingestion.storage import Armazenamento

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
RAIZ = Path(__file__).resolve().parents[1]

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]

OK = {"origin": "https://exemplo.org/x", "license": "dominio_publico", "item_type": "discurso"}


@pytest.fixture
def fabrica():
    cfg = Config(str(RAIZ / "alembic.ini"))
    cfg.set_main_option("script_location", str(RAIZ / "database" / "migrations"))
    cfg.attributes["database_url"] = URL
    command.upgrade(cfg, "head")
    eng = create_engine(URL)
    limpar = "DELETE FROM documents; TRUNCATE sources CASCADE"
    with eng.begin() as conn:
        conn.execute(text(limpar))
    yield sessionmaker(bind=eng, expire_on_commit=False)
    with eng.begin() as conn:
        conn.execute(text(limpar))
    eng.dispose()


@pytest.fixture
def lote(tmp_path):
    pasta = tmp_path / "lote"
    pasta.mkdir()
    (pasta / "a.txt").write_text("O Brasil e a Argentina assinaram o tratado.\n\nFim.", "utf-8")
    (pasta / "b.html").write_text(
        "<html><body><article><p>A França e a Alemanha na Liga das Nações, em 1925, "
        "discutiram o Pacto de Locarno com o Reino Unido.</p></article></body></html>",
        "utf-8",
    )
    (pasta / "c.txt").write_text("Texto de licença incerta sobre a ONU e os Estados Unidos.")
    (pasta / "copia.txt").write_text("O Brasil e a Argentina assinaram o tratado.\n\nFim.", "utf-8")
    linhas = [
        {"arquivo": "a.txt", "title": "A", **OK},
        {"arquivo": "b.html", "title": "B", **OK},
        {"arquivo": "c.txt", "title": "C", **OK, "license": "nao_sei"},
        {"arquivo": "copia.txt", "title": "Cópia", **OK},  # mesmo conteúdo de a.txt
        {"arquivo": "sem-licenca.txt", "title": "D", "origin": "https://x.org"},
        {"arquivo": "../fora.txt", "title": "E", **OK},
        {"arquivo": "sumiu.txt", "title": "F", **OK},
    ]
    m = pasta / "acervo.jsonl"
    m.write_text("\n".join(json.dumps(x) for x in linhas), "utf-8")
    return m


def rodar(lote, fabrica, tmp_path, make_settings):
    saidas: list[str] = []
    settings = make_settings(database_url=URL, storage_dir=tmp_path / "arq")
    rel = importar(
        lote, fabrica, Armazenamento(settings.storage_dir), settings, None, saida=saidas.append
    )
    return rel, saidas


def test_importa_deduplica_e_retoma(lote, fabrica, tmp_path, make_settings):
    rel, saidas = rodar(lote, fabrica, tmp_path, make_settings)
    assert (rel.novos, rel.pulados, rel.falhas, rel.quarentena) == (3, 1, 2, 1)
    assert [r.arquivo for r in rel.a_confirmar] == ["sem-licenca.txt"]
    assert any(s.startswith("[1/6] ok a.txt") for s in saidas)
    with fabrica() as s:
        docs = {d.original_filename: d for d in s.scalars(select(Document))}
        assert set(docs) == {"a.txt", "b.html", "c.txt"}
        assert docs["a.txt"].owner == "admin:cli" and docs["b.html"].mime_type == "text/html"
        assert docs["c.txt"].review_status == "quarentena"
        assert s.get(Source, docs["c.txt"].id) is None  # quarentena fora da busca
        assert s.get(Source, docs["a.txt"].id).index_status in ("completed", "skipped")

    # Simula um processo morto no meio: a.txt sem a fonte indexada. Rodar de novo retoma só ele.
    with fabrica() as s:
        s.execute(text("DELETE FROM sources WHERE id = :i"), {"i": docs["a.txt"].id})
        s.commit()
    rel, _ = rodar(lote, fabrica, tmp_path, make_settings)
    assert (rel.novos, rel.retomados, rel.pulados) == (0, 1, 3)
    with fabrica() as s:
        assert s.get(Source, docs["a.txt"].id) is not None
