# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""A API diante de quem quer quebrar: nada de erro 500, corpo sem fim, gasto sem dono ou conta
que não se apaga."""

from __future__ import annotations

import os
import uuid
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text, update
from test_auth_db import CONTA, _app, _cliente, _csrf, limpo
from test_grafo_temporal_db import banco, fabrica

from database.models import Document, User

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]
ACERVO = {"origin": "https://x.example", "license": "dominio_publico"}


@pytest.fixture
def ana(make_settings, tmp_path, limpo):
    """Ana, com conta comum, numa API que exige login."""
    app = _app(make_settings, tmp_path, iris_exigir_login=True, optimizer_admin_token="t-admin")
    with TestClient(app, base_url="https://testserver", raise_server_exceptions=False) as c:
        c.post("/auth/criar-conta", json=CONTA)
        c.headers["X-Iris-CSRF"] = _csrf(c)
        yield c


def _enviar(c, titulo="Nota", **dados):
    corpo = f"Uma nota de teste sobre comércio exterior. {uuid.uuid4()}".encode()
    return c.post(
        "/documents/upload",
        files={"file": ("nota.txt", corpo, "text/plain")},
        data=ACERVO | {"title": titulo} | dados,
    )


GRANDE = "99999999999999999999"  # não cabe num bigint


@pytest.mark.parametrize(
    "caminho",
    [
        "/graph/entities?q=a%00b",
        "/news?veiculo=a%00b",
        f"/graph/entities/{GRANDE}",
        f"/news?deslocamento={GRANDE}",
        f"/documents?offset={GRANDE}",
        "/optimizer/monitor?ate=0001-01-01T00:00:00Z",
    ],
)
def test_valor_que_o_banco_nao_aceita_e_422(ana, caminho):
    r = ana.get(caminho)
    assert (r.status_code, r.json()["code"]) == (422, "invalid_value")


@pytest.mark.parametrize("campo", ["nome", "email", "senha"])
@pytest.mark.parametrize("ruim", ["\\u0000", "\\ud800"])
def test_caractere_impossivel_no_cadastro_nao_e_erro_do_servidor(ana, campo, ruim):
    dados = {"nome": "Bia", "email": "bia@exemplo.org", "senha": "uma senha longa"}
    dados[campo] = "x§" + dados[campo]
    corpo = str(dados).replace("'", '"').replace("§", ruim)
    r = ana.post("/auth/criar-conta", content=corpo, headers={"content-type": "application/json"})
    assert r.status_code in (200, 422), r.text  # nulo na senha vale: ela só vira hash


def test_caractere_nulo_no_envio_de_documento(ana):
    assert _enviar(ana, titulo="a\x00b").status_code == 422


@pytest.mark.parametrize("caminho", ["/auth/entrar", "/news/context", "/prospective/analyses"])
def test_corpo_grande_e_recusado_em_todas_as_rotas(ana, caminho):
    r = ana.post(caminho, json={"x": "a" * 1_100_000})
    assert (r.status_code, r.json()["code"]) == (413, "request_too_large")
    em_partes = ana.post(caminho, content=(b"x" * 65536 for _ in range(40)))  # sem Content-Length
    assert (em_partes.status_code, em_partes.json()["code"]) == (413, "request_too_large")


def test_so_o_administrador_manda_coletar(ana, monkeypatch):
    """A coleta chama o modelo de extração, que gasta fora do orçamento de quem pede."""
    from backend.api import routes_news
    from daily_intelligence.pipeline import Relatorio

    rodadas = []

    class ColetorFalso:
        def __init__(self, *a, **k): ...

        def executar(self):
            rodadas.append(1)
            return Relatorio()

    monkeypatch.setattr(routes_news, "Coletor", ColetorFalso)
    r = ana.post("/news/collect")
    assert (r.status_code, r.json()["code"]) == (403, "forbidden") and not rodadas
    assert ana.post("/news/collect", headers={"X-Iris-Admin": "t-admin"}).status_code == 200
    assert rodadas == [1]


def test_documento_parado_no_meio_nao_prende_a_conta(ana, fabrica):
    """O processo morreu durante a extração: o documento fica "processando" para sempre."""
    ident = uuid.UUID(_enviar(ana).json()["id"])

    def parar(ha: timedelta):
        with fabrica() as s, s.begin():
            s.execute(
                update(Document)
                .where(Document.id == ident)
                .values(status="processing", updated_at=datetime.now(UTC) - ha)
            )

    parar(timedelta(minutes=1))  # pode estar mesmo em processamento
    assert ana.delete(f"/documents/{ident}").status_code == 409
    parar(timedelta(hours=2))
    r = ana.post(
        "/auth/apagar-conta", json={"confirmar": "apagar minha conta", "apagar_documentos": True}
    )
    assert r.status_code == 200 and r.json()["documentos_apagados"] == 1
    with fabrica() as s:
        assert s.get(Document, ident) is None and s.scalars(select(User)).all() == []


def test_resposta_com_dado_da_pessoa_nao_fica_guardada_no_navegador(ana):
    assert ana.get("/auth/eu").headers["cache-control"] == "no-store"


def test_retorno_do_google_adulterado_volta_para_o_login(make_settings, tmp_path, limpo):
    app = _app(
        make_settings,
        tmp_path,
        google_client_id="id",
        google_client_secret="segredo",
        iris_session_secret="s" * 40,
    )
    with TestClient(app, base_url="https://testserver", raise_server_exceptions=False) as c:
        estranho = c.get(
            "/auth/google/retorno?code=a&state=b",
            headers={"Cookie": "iris_google=abc.\xe9".encode("latin-1")},
            follow_redirects=False,
        )
        assert estranho.headers.get("location") == "/entrar?erro=google"
        app.state.cliente_http_do_google = httpx.Client(
            transport=httpx.MockTransport(lambda _: httpx.Response(200, text="<html>fora do ar"))
        )
        inicio = c.get("/auth/google/inicio", follow_redirects=False)
        estado = httpx.URL(inicio.headers["location"]).params["state"]
        r = c.get(f"/auth/google/retorno?code=a&state={estado}", follow_redirects=False)
        assert r.headers.get("location") == "/entrar?erro=google"


def test_fluxo_de_noticias_aceita_data_sem_fuso(ana, fabrica):
    from backend.api.routes_news import momento_utc

    assert momento_utc(datetime(2026, 1, 1)) == datetime(2026, 1, 1, tzinfo=UTC)
