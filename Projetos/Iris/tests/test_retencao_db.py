# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Revisão jurídica M2: prazo para IPs e e-mail das tentativas guardado com HMAC."""

from __future__ import annotations

import hashlib
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select, text
from test_auth_db import CONTA, URL, _app, _cliente, limpo
from test_grafo_temporal_db import banco, fabrica

from backend import retencao
from backend.auth import hash_do_email
from database.models import AuthAttempt, OptimizerEvent, OptimizerReservation

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]

AGORA = datetime(2026, 12, 7, 12, tzinfo=UTC)


def test_retencao_apaga_tentativas_e_tira_o_ip_dos_registros_antigos(limpo, fabrica):
    velho, novo = AGORA - timedelta(days=91), AGORA - timedelta(days=5)
    with fabrica() as s:
        for quando in (velho, novo):
            s.add(AuthAttempt(id=uuid.uuid4(), ip="10.0.0.1", email_sha256="x" * 64, at=quando))
            s.add(
                OptimizerEvent(
                    at=quando,
                    provider="deepseek",
                    model="deepseek-flash",
                    task="extracao",
                    user_id="u-1",
                    ip="10.0.0.1",
                )
            )
            s.add(
                OptimizerReservation(
                    id=uuid.uuid4(),
                    user_id="u-1",
                    ip="10.0.0.1",
                    created_at=quando,
                    amount_usd=0.01,
                )
            )
        s.commit()

    feito = retencao.aplicar(fabrica, dias=90, agora=AGORA)
    assert feito == {"tentativas": 1, "eventos": 1, "reservas": 1, "sessoes": 0}
    with fabrica() as s:
        assert [a.at for a in s.scalars(select(AuthAttempt))] == [novo]
        ips = {(e.at, e.ip) for e in s.scalars(select(OptimizerEvent))}
        assert ips == {(velho, ""), (novo, "10.0.0.1")}  # o evento (custo) fica; o IP sai
        ips = {(r.created_at, r.ip) for r in s.scalars(select(OptimizerReservation))}
        assert ips == {(velho, ""), (novo, "10.0.0.1")}
    # rodar de novo não muda nada
    assert retencao.aplicar(fabrica, dias=90, agora=AGORA) == dict.fromkeys(feito, 0)


def test_email_das_tentativas_e_hmac_com_segredo_nao_sha256(
    make_settings, tmp_path, limpo, fabrica
):
    app = _app(make_settings, tmp_path, iris_hash_secret="segredo-do-teste-" * 3)
    with _cliente(app) as c:
        c.post("/auth/entrar", json={"email": CONTA["email"], "senha": "errada errada"})
    with fabrica() as s:
        (tentativa,) = s.scalars(select(AuthAttempt)).all()
    email = CONTA["email"].strip().lower()
    assert tentativa.email_sha256 != hashlib.sha256(email.encode()).hexdigest()
    assert tentativa.email_sha256 == hash_do_email(email, app.state.settings)
    outro = make_settings(iris_hash_secret="outro-segredo-" * 3)
    assert hash_do_email(email, outro) != tentativa.email_sha256
