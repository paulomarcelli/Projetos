# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Revisão jurídica M3 (LGPD, art. 18): exportar os próprios dados e apagar a conta."""

from __future__ import annotations

import os
import uuid
from datetime import UTC, datetime

import pytest
from sqlalchemy import select, text
from test_auth_db import CONTA, _app, _cliente, _csrf, limpo
from test_grafo_temporal_db import banco, fabrica

from database.models import Document, OptimizerEvent, ProspectiveAnalysis, User

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not os.environ.get("IRIS_TEST_DATABASE_URL"), reason="defina IRIS_TEST_DATABASE_URL"
    ),
]

TEXTO = "O Brasil e a Argentina assinaram o tratado de 1991 com o Paraguai e o Uruguai."
LICENCA = {"origin": "https://exemplo.org/t", "license": "dominio_publico"}
CONFIRMAR = {"confirmar": "apagar minha conta"}


def _preparar(c, fabrica) -> str:
    """Cria a conta (com sessão), um documento, uma análise e um evento do Monitor dela."""
    assert c.post("/auth/criar-conta", json=CONTA).status_code == 200
    csrf = _csrf(c)
    r = c.post(
        "/documents/upload",
        files={"file": ("tratado.txt", TEXTO.encode(), "text/plain")},
        data=LICENCA,
        headers={"X-Iris-CSRF": csrf},
    )
    assert r.status_code == 201, r.text
    with fabrica() as s:
        dono = s.scalar(select(User)).dono
        s.add(
            ProspectiveAnalysis(
                question="E o Mercosul?", scope={}, engine_version="t", owner=dono, status="pronta"
            )
        )
        s.add(
            OptimizerEvent(
                at=datetime.now(UTC),
                provider="deepseek",
                model="deepseek-flash",
                task="extracao",
                user_id=dono,
                ip="10.0.0.9",
                cost_usd=0.001,
            )
        )
        s.commit()
    return csrf


def _limpar_documentos(banco):
    with banco.begin() as conn:
        conn.execute(text("DELETE FROM documents; TRUNCATE prospective_analyses, sources CASCADE"))


def test_exporta_os_dados_da_conta(make_settings, tmp_path, limpo, fabrica):
    _limpar_documentos(limpo)
    with _cliente(_app(make_settings, tmp_path)) as c:
        csrf = _preparar(c, fabrica)
        r = c.get("/auth/meus-dados")
    assert r.status_code == 200
    assert "attachment" in r.headers["content-disposition"]
    dados = r.json()
    assert dados["conta"]["email"] == CONTA["email"].lower()
    assert [d["original_filename"] for d in dados["documentos"]] == ["tratado.txt"]
    assert [a["question"] for a in dados["analises"]] == ["E o Mercosul?"]
    assert dados["eventos"][0]["ip"] == "10.0.0.9" and dados["sessoes"]
    assert "conversas" in dados  # não são guardadas no servidor: a exportação diz isso
    for proibido in ("password_hash", "token_sha256", "csrf", "argon2", csrf):
        assert proibido not in r.text
    _limpar_documentos(limpo)


def test_sem_sessao_nao_exporta_nem_apaga(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path)) as c:
        assert c.get("/auth/meus-dados").status_code == 401
        assert c.post("/auth/apagar-conta", json=CONFIRMAR).status_code == 401


def test_apagar_conta_tira_os_dados_pessoais(make_settings, tmp_path, limpo, fabrica):
    _limpar_documentos(limpo)
    with _cliente(_app(make_settings, tmp_path)) as c:
        csrf = _preparar(c, fabrica)
        cab = {"X-Iris-CSRF": csrf}
        assert (
            c.post("/auth/apagar-conta", json={"confirmar": "sim"}, headers=cab).status_code == 422
        )
        assert c.post("/auth/apagar-conta", json=CONFIRMAR).status_code == 403  # sem CSRF
        r = c.post("/auth/apagar-conta", json=CONFIRMAR, headers=cab)
        assert r.status_code == 200, r.text
        assert r.json() == {"ok": True, "documentos_apagados": 0, "documentos_mantidos": 1}
        assert c.get("/auth/eu").json()["usuario"] is None  # sessão encerrada
    with fabrica() as s:
        assert s.scalar(select(User)) is None
        assert s.scalars(select(ProspectiveAnalysis)).all() == []
        (doc,) = s.scalars(select(Document)).all()
        assert doc.owner is None  # o documento do acervo fica, sem dono
        (ev,) = s.scalars(select(OptimizerEvent)).all()
        assert (ev.user_id, ev.ip) == ("excluido", "")  # o custo fica, sem a pessoa
    _limpar_documentos(limpo)


def test_apagar_conta_pode_levar_os_documentos(make_settings, tmp_path, limpo, fabrica):
    _limpar_documentos(limpo)
    with _cliente(_app(make_settings, tmp_path)) as c:
        csrf = _preparar(c, fabrica)
        r = c.post(
            "/auth/apagar-conta",
            json={**CONFIRMAR, "apagar_documentos": True},
            headers={"X-Iris-CSRF": csrf},
        )
        assert r.json()["documentos_apagados"] == 1
    with fabrica() as s:
        assert s.scalars(select(Document)).all() == []
