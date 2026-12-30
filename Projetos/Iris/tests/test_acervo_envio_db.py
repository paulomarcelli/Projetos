"""Acervo pela rota de upload (Fase 7): formatos, licença, quarentena, dono e acesso ao texto.

Banco real (IRIS_TEST_DATABASE_URL). Os usuários são distinguidos pelo cabeçalho X-Iris-Usuario
(ligado nos testes) e o administrador pelo X-Iris-Admin.
"""

from __future__ import annotations

import os
import uuid
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from pdfs import gerar_pdf
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from backend.main import create_app
from database.models import Document, Source

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
RAIZ = Path(__file__).resolve().parents[1]
ADMIN = "token-de-admin-do-teste"

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]

ANA = {"X-Iris-Usuario": "ana"}
BIA = {"X-Iris-Usuario": "bia"}
ADM = {"X-Iris-Admin": ADMIN}
LICENCA_OK = {
    "origin": "https://avalon.law.yale.edu/20th_century/wilson14.asp",
    "license": "dominio_publico",
}
TEXTO = (
    "Os Quatorze Pontos de Wilson, de 1918, propuseram a Liga das Nações. A França e o Reino "
    "Unido negociaram com os Estados Unidos o fim da guerra contra a Alemanha.\n\n"
    "O discurso pedia diplomacia aberta, liberdade dos mares e redução de armamentos."
)
HTML = (
    f"<html><head><title>x</title><script>alert(1)</script></head><body><nav>menu</nav>"
    f"<article><h1>Discurso</h1><p>{TEXTO}</p></article></body></html>"
)


@pytest.fixture
def banco():
    cfg = Config(str(RAIZ / "alembic.ini"))
    cfg.set_main_option("script_location", str(RAIZ / "database" / "migrations"))
    cfg.attributes["database_url"] = URL
    command.upgrade(cfg, "head")
    eng = create_engine(URL)
    limpar = "DELETE FROM documents; TRUNCATE sources CASCADE"
    with eng.begin() as conn:
        conn.execute(text(limpar))
    yield eng
    with eng.begin() as conn:
        conn.execute(text(limpar))
    eng.dispose()


@pytest.fixture
def cliente(make_settings, banco, tmp_path):
    settings = make_settings(
        database_url=URL, storage_dir=tmp_path / "arq", optimizer_admin_token=ADMIN
    )
    with TestClient(create_app(settings), raise_server_exceptions=False) as c:
        yield c


@pytest.fixture
def fabrica(banco):
    return sessionmaker(bind=banco, expire_on_commit=False)


def enviar(c, nome, dados, tipo, headers=ANA, **campos):
    dados_form = {**LICENCA_OK, **campos}
    dados_form = {k: v for k, v in dados_form.items() if v is not None}
    return c.post(
        "/documents/upload", files={"file": (nome, dados, tipo)}, data=dados_form, headers=headers
    )


# ------------------------------------------------------------------ formatos


@pytest.mark.parametrize(
    ("nome", "dados", "tipo", "mime", "titulo"),
    [
        ("discurso.txt", TEXTO.encode(), "text/plain", "text/plain", None),
        (
            "discurso.md",
            ("# Discurso de Wilson\n\n" + TEXTO).encode(),
            "text/markdown",
            "text/markdown",
            ("Discurso de Wilson", "md"),
        ),
        ("discurso.html", HTML.encode(), "text/html", "text/html", ("Discurso", "html")),
        # navegadores mandam tipos variados para legendas: o formato vem da extensão
        (
            "fala.srt",
            f"1\n00:00:01,000 --> 00:00:04,000\n{TEXTO}\n".encode(),
            "application/octet-stream",
            "application/x-subrip",
            None,
        ),
    ],
)
def test_envio_de_outros_formatos_vira_documento_com_paginas(
    cliente, fabrica, nome, dados, tipo, mime, titulo
):
    r = enviar(cliente, nome, dados, tipo, item_type="discurso", event_date="1918-01-08")
    assert r.status_code == 201, r.text
    corpo = r.json()
    assert corpo["status"] == "completed" and corpo["mime_type"] == mime
    assert corpo["license"] == "dominio_publico" and corpo["review_status"] == "aprovado"
    assert corpo["event_date"] == "1918-01-08" and corpo["item_type"] == "discurso"
    with fabrica() as s:
        doc = s.get(Document, uuid.UUID(corpo["id"]))
        assert doc.owner == "ana"
        texto = "\n".join(p.text for p in doc.pages)
        assert "Liga das Nações" in texto
        assert "alert(1)" not in texto and "00:00:01" not in texto
        # o título escrito no arquivo é o que a análise cita; sem ele, o nome do arquivo
        assert (doc.title, doc.metadata_sources.get("title")) == (titulo or (None, None))
        assert s.get(Source, doc.id).title == (doc.title or nome)


def test_titulo_informado_no_envio_vale_mais_que_o_do_arquivo(cliente):
    corpo = enviar(
        cliente, "a.md", f"# Do arquivo\n\n{TEXTO}".encode(), "text/markdown", title="Do envio"
    ).json()
    assert corpo["title"] == "Do envio" and corpo["metadata_sources"]["title"] == "user"


def test_texto_binario_com_extensao_txt_e_recusado(cliente):
    r = enviar(cliente, "x.txt", b"MZ\x90\x00\x00\x00binario", "text/plain")
    assert r.status_code == 415 and r.json()["code"] == "invalid_signature"


def test_epub_sem_zip_e_recusado(cliente):
    r = enviar(cliente, "livro.epub", b"nao e zip", "application/epub+zip")
    assert r.status_code == 415 and r.json()["code"] == "invalid_signature"


# ------------------------------------------------------------------ licença e origem


@pytest.mark.parametrize(
    ("campos", "faltando"),
    [
        ({"origin": None}, "origin"),
        ({"license": None}, "license"),
        ({"license": "copyright"}, "license"),
        ({"license": "licenca_aberta"}, "license_name"),
        ({"event_date": "8 de janeiro"}, "event_date"),
        ({"item_type": "filme"}, "item_type"),
    ],
)
def test_envio_sem_origem_ou_licenca_valida_e_recusado(cliente, campos, faltando):
    r = enviar(cliente, "a.txt", TEXTO.encode(), "text/plain", **campos)
    assert r.status_code == 422, r.text
    assert r.json()["code"] == "invalid_metadata" and faltando in r.json()["detail"]


def test_origem_pode_ser_referencia_e_licenca_aberta_leva_o_nome(cliente):
    r = enviar(
        cliente,
        "a.txt",
        TEXTO.encode(),
        "text/plain",
        origin="Arquivo Nacional, fundo X, caixa 3",
        license="licenca_aberta",
        license_name="CC BY 4.0",
    )
    assert r.status_code == 201, r.text
    assert r.json()["license_name"] == "CC BY 4.0" and r.json()["review_status"] == "aprovado"


# ------------------------------------------------------------------ quarentena


def test_nao_sei_fica_em_quarentena_fora_da_busca_ate_o_admin_aprovar(cliente, fabrica):
    r = enviar(cliente, "a.txt", TEXTO.encode(), "text/plain", license="nao_sei")
    assert r.status_code == 201 and r.json()["review_status"] == "quarentena"
    doc_id = r.json()["id"]
    with fabrica() as s:
        assert s.get(Source, uuid.UUID(doc_id)) is None  # fora da busca

    # outra pessoa não vê; a dona vê
    assert cliente.get(f"/documents/{doc_id}", headers=BIA).status_code == 404
    assert doc_id not in [d["id"] for d in cliente.get("/documents", headers=BIA).json()["items"]]
    assert doc_id in [d["id"] for d in cliente.get("/documents", headers=ANA).json()["items"]]

    # só o admin aprova
    assert cliente.post(f"/documents/{doc_id}/aprovar", headers=ANA).status_code == 403
    r = cliente.post(f"/documents/{doc_id}/aprovar", headers=ADM)
    assert r.status_code == 200, r.text
    assert r.json()["review_status"] == "aprovado" and r.json()["reviewed_by"] == "admin"
    with fabrica() as s:
        assert s.get(Source, uuid.UUID(doc_id)) is not None  # agora entra na busca
    assert cliente.get(f"/documents/{doc_id}", headers=BIA).status_code == 200


def test_admin_lista_a_quarentena(cliente):
    enviar(cliente, "a.txt", TEXTO.encode(), "text/plain", license="nao_sei")
    enviar(cliente, "b.txt", b"outro texto qualquer", "text/plain")
    r = cliente.get("/documents?review=quarentena", headers=ADM)
    assert r.status_code == 200 and r.json()["total"] == 1
    assert cliente.get("/documents?review=quarentena", headers=BIA).json()["total"] == 0


# ------------------------------------------------------------------ dono


def test_so_a_dona_ou_o_admin_apagam(cliente):
    a = enviar(cliente, "a.txt", TEXTO.encode(), "text/plain").json()["id"]
    b = enviar(cliente, "b.txt", b"segundo texto", "text/plain").json()["id"]
    r = cliente.delete(f"/documents/{a}", headers=BIA)
    assert r.status_code == 403 and r.json()["code"] == "forbidden"
    assert cliente.delete(f"/documents/{a}", headers=ANA).status_code == 204
    assert cliente.delete(f"/documents/{b}", headers=ADM).status_code == 204


def test_texto_inteiro_so_para_a_dona_ou_o_admin(cliente):
    doc = enviar(cliente, "a.txt", TEXTO.encode(), "text/plain").json()["id"]
    assert cliente.get(f"/documents/{doc}/pages", headers=BIA).status_code == 403
    assert cliente.get(f"/documents/{doc}/pages", headers=ANA).status_code == 200
    assert cliente.get(f"/documents/{doc}/pages", headers=ADM).status_code == 200
    # o detalhe (metadados) continua aberto para quem entra
    assert cliente.get(f"/documents/{doc}", headers=BIA).status_code == 200


def test_documento_antigo_sem_dono_so_o_admin_apaga(cliente, fabrica):
    doc = enviar(cliente, "a.txt", TEXTO.encode(), "text/plain").json()["id"]
    with fabrica() as s:
        s.execute(text("UPDATE documents SET owner = NULL"))
        s.commit()
    assert cliente.delete(f"/documents/{doc}", headers=ANA).status_code == 403
    assert cliente.delete(f"/documents/{doc}", headers=ADM).status_code == 204


def test_duplicata_em_quarentena_de_outra_pessoa_nao_vaza(cliente):
    enviar(cliente, "a.txt", TEXTO.encode(), "text/plain", license="nao_sei")
    r = enviar(cliente, "copia.txt", TEXTO.encode(), "text/plain", headers=BIA)
    assert r.status_code == 409 and r.json()["code"] == "duplicate_under_review"


def test_pdf_continua_funcionando(cliente):
    r = enviar(
        cliente, "a.pdf", gerar_pdf([["Brasil e Argentina no Mercosul."]]), "application/pdf"
    )
    assert r.status_code == 201 and r.json()["mime_type"] == "application/pdf"
