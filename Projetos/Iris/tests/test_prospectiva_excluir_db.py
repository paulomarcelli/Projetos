# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Apagar uma análise da própria conta (DELETE /prospective/analyses/{id})."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select, text
from test_auth_db import CONTA, URL, _app, _cliente, _csrf, limpo
from test_grafo_temporal_db import banco, fabrica

from database.models import ProspectiveAnalysis, User

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]

ROTA = "/prospective/analyses"


def _analise(fabrica, dono: str, status: str = "pronta", **campos) -> uuid.UUID:
    with fabrica() as s:
        linha = ProspectiveAnalysis(
            id=uuid.uuid4(),
            question="E o Mercosul?",
            scope={"horizonte": {"inicio": 2027, "fim": 2031}},
            engine_version="t",
            owner=dono,
            status=status,
            **campos,
        )
        s.add(linha)
        s.commit()
        return linha.id


def _entrar(c, fabrica) -> tuple[str, dict[str, str]]:
    assert c.post("/auth/criar-conta", json=CONTA).status_code == 200
    with fabrica() as s:
        return s.scalar(select(User)).dono, {"X-Iris-CSRF": _csrf(c)}


def _esvaziar(banco):
    with banco.begin() as conn:
        conn.execute(text("TRUNCATE prospective_analyses"))


def test_apaga_so_a_propria_e_ela_sai_da_lista(make_settings, tmp_path, limpo, fabrica):
    _esvaziar(limpo)
    with _cliente(_app(make_settings, tmp_path)) as c:
        dono, csrf = _entrar(c, fabrica)
        minha, de_outro = _analise(fabrica, dono), _analise(fabrica, "u-outra-pessoa")
        lista = c.get(ROTA).json()
        assert [(x["id"], x["horizonte_fim"]) for x in lista] == [(str(minha), 2031)]
        assert c.delete(f"{ROTA}/{minha}").status_code == 403  # sem o token CSRF
        assert c.delete(f"{ROTA}/{de_outro}", headers=csrf).status_code == 404
        assert c.delete(f"{ROTA}/{minha}", headers=csrf).status_code == 204
        assert c.get(ROTA).json() == []
        assert c.delete(f"{ROTA}/{minha}", headers=csrf).status_code == 404
    with fabrica() as s:
        assert s.scalars(select(ProspectiveAnalysis.id)).all() == [de_outro]


def test_gerando_nao_se_apaga_ate_vencer(make_settings, tmp_path, limpo, fabrica):
    _esvaziar(limpo)
    with _cliente(_app(make_settings, tmp_path)) as c:
        dono, csrf = _entrar(c, fabrica)
        viva = _analise(fabrica, dono, "gerando")
        vencida = _analise(
            fabrica, dono, "gerando", created_at=datetime.now(UTC) - timedelta(hours=1)
        )
        r = c.delete(f"{ROTA}/{viva}", headers=csrf)
        assert (r.status_code, r.json()["code"]) == (409, "analysis_in_progress")
        assert c.delete(f"{ROTA}/{vencida}", headers=csrf).status_code == 204


def test_sem_conta_nao_apaga(make_settings, tmp_path, limpo, fabrica):
    _esvaziar(limpo)
    ident = _analise(fabrica, "anonimo@testclient")
    with _cliente(_app(make_settings, tmp_path)) as c:
        r = c.delete(f"{ROTA}/{ident}")
    assert (r.status_code, r.json()["code"]) == (401, "login_required")
