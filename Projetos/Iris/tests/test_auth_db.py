# ruff: noqa: F401, F811  (fixtures do pytest importadas de outro módulo de teste)
"""Login (Fase 6) com PostgreSQL de verdade: contas, sessão em cookie, CSRF, limite de tentativas,
dono real nas rotas e o fluxo do Google com um cliente HTTP falso (nenhuma chamada ao Google)."""

from __future__ import annotations

import base64
import json
import os
import time
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from test_grafo_temporal_db import banco, fabrica

from backend.auth import google
from backend.main import create_app
from database.models import User, UserSession

URL = os.environ.get("IRIS_TEST_DATABASE_URL")
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="defina IRIS_TEST_DATABASE_URL"),
]
CONTA = {"nome": "Ana", "email": "Ana@Exemplo.org", "senha": "uma senha longa"}
CLIENT_ID = "id-de-teste.apps.googleusercontent.com"


@pytest.fixture
def limpo(banco):
    sql = "TRUNCATE users, user_sessions, auth_attempts, optimizer_events, optimizer_reservations"
    with banco.begin() as conn:
        conn.execute(text(sql))
    yield banco
    with banco.begin() as conn:
        conn.execute(text(sql))


def _app(make_settings, tmp_path, **config):
    config.setdefault("iris_aceitar_cabecalho_usuario", False)  # como em produção
    return create_app(make_settings(database_url=URL, storage_dir=tmp_path / "pdfs", **config))


def _cliente(app, **k):
    return TestClient(app, base_url="https://testserver", **k)  # cookies Secure só em https


def _csrf(c) -> str:
    return c.get("/auth/eu").json()["csrf"]


def test_criar_conta_abre_sessao_com_cookie_seguro(make_settings, tmp_path, limpo, fabrica):
    with _cliente(_app(make_settings, tmp_path)) as c:
        r = c.post("/auth/criar-conta", json=CONTA)
        assert r.status_code == 200 and r.json() == {"ok": True, "confirmar_email": False}
        cookies = r.headers.get_list("set-cookie")
        sessao = next(x for x in cookies if x.startswith("__Host-iris_sessao="))
        assert all(p in sessao for p in ("HttpOnly", "Secure", "SameSite=lax", "Path=/"))
        csrf = next(x for x in cookies if x.startswith("__Host-iris_csrf="))
        assert "HttpOnly" not in csrf and "Secure" in csrf
        eu = c.get("/auth/eu").json()
        assert eu["usuario"]["email"] == "ana@exemplo.org" and eu["usuario"]["nome"] == "Ana"
        assert eu["csrf"] and eu["google"] is False and eu["email_envio"] is False
    with fabrica() as s:
        u = s.scalars(select(User)).one()
        assert u.password_hash.startswith("$argon2id$") and "uma senha" not in u.password_hash
        sessao_bd = s.scalars(select(UserSession)).one()
        token = c.cookies.get("__Host-iris_sessao")
        assert token not in sessao_bd.token_sha256  # o banco guarda só o hash


def test_mensagens_nao_revelam_se_o_email_existe(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path)) as c:
        c.post("/auth/criar-conta", json=CONTA)
    with _cliente(_app(make_settings, tmp_path)) as c:
        de_novo = c.post("/auth/criar-conta", json=CONTA | {"senha": "outra senha longa"})
        assert de_novo.status_code == 200 and de_novo.json() == {
            "ok": True,
            "confirmar_email": False,
        }
        assert c.get("/auth/eu").json()["usuario"] is None  # não entrou na conta de outra pessoa
        errada = c.post("/auth/entrar", json={"email": CONTA["email"], "senha": "errada!!"})
        inexistente = c.post("/auth/entrar", json={"email": "nao@existe.org", "senha": "errada!!"})
    assert errada.status_code == inexistente.status_code == 401
    assert errada.json() == inexistente.json()
    assert errada.json()["detail"] == "E-mail ou senha incorretos."


def test_entrar_gira_a_sessao_e_sair_exige_csrf(make_settings, tmp_path, limpo, fabrica):
    app = _app(make_settings, tmp_path)
    with _cliente(app) as c:
        c.post("/auth/criar-conta", json=CONTA)
        antigo = c.cookies.get("__Host-iris_sessao")
        r = c.post("/auth/entrar", json={"email": "ana@exemplo.org", "senha": CONTA["senha"]})
        assert r.status_code == 200
        novo = c.cookies.get("__Host-iris_sessao")
        assert novo and novo != antigo
        with fabrica() as s:
            assert len(s.scalars(select(UserSession)).all()) == 1  # a antiga foi apagada
        assert c.post("/auth/sair").status_code == 403
        assert c.post("/auth/sair", headers={"X-Iris-CSRF": "errado"}).status_code == 403
        assert c.post("/auth/sair", headers={"X-Iris-CSRF": _csrf(c)}).status_code == 204
        assert c.get("/auth/eu").json()["usuario"] is None
    with fabrica() as s:
        assert s.scalars(select(UserSession)).all() == []


def test_limite_de_tentativas_por_email_e_por_ip(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path, auth_tentativas_por_ip=8)) as c:
        c.post("/auth/criar-conta", json=CONTA)
        for _ in range(5):
            assert (
                c.post("/auth/entrar", json={"email": CONTA["email"], "senha": "x"}).status_code
                == 401
            )
        certa = c.post("/auth/entrar", json={"email": CONTA["email"], "senha": CONTA["senha"]})
        assert certa.status_code == 429 and certa.json()["code"] == "too_many_attempts"
        # por IP: outros e-mails, mesmo IP (1 criar-conta + 5 falhas + 2 = 8)
        for i in range(2):
            c.post("/auth/entrar", json={"email": f"x{i}@exemplo.org", "senha": "x"})
        r = c.post("/auth/entrar", json={"email": "novo@exemplo.org", "senha": "x"})
        assert r.status_code == 429


def test_sessao_substitui_o_cabecalho_e_csrf_vale_nas_rotas(make_settings, tmp_path, limpo):
    app = _app(make_settings, tmp_path, iris_aceitar_cabecalho_usuario=True)
    with _cliente(app) as c:
        assert (
            c.get("/optimizer/budget", headers={"X-Iris-Usuario": "ana"}).json()["usuario"] == "ana"
        )
        c.post("/auth/criar-conta", json=CONTA)
        dono = c.get("/optimizer/budget", headers={"X-Iris-Usuario": "bia"}).json()["usuario"]
        assert dono.startswith("u-") and len(dono) == 34  # R2: o cabeçalho trocado não vale
        r = c.post("/conversation/ask", json={"pergunta": "Qual o futuro?"})
        assert r.status_code == 403 and r.headers["content-type"].startswith("text/event-stream")


def test_sem_login_cabecalho_ignorado_e_anonimo_por_ip(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path)) as c:
        r = c.get("/optimizer/budget", headers={"X-Iris-Usuario": "ana"})
        assert r.json()["usuario"] == "anonimo@testclient"


def test_exigir_login(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path, iris_exigir_login=True)) as c:
        r = c.get("/optimizer/budget")
        assert r.status_code == 401 and r.json()["code"] == "login_required"
        r = c.post("/conversation/ask", json={"pergunta": "Qual o futuro?"})
        assert r.status_code == 401 and r.headers["content-type"].startswith("text/event-stream")
        # o login vem antes da conferência do provedor de LLM (sem chave aqui)
        r = c.post("/news/ask", json={"pergunta": "Qual o futuro?"})
        assert r.status_code == 401 and r.json()["code"] == "login_required"
        assert c.get("/auth/eu").json()["login_exigido"] is True
        c.post("/auth/criar-conta", json=CONTA)
        assert c.get("/optimizer/budget").status_code == 200


def test_exigir_login_vale_para_documentos_busca_grafo_e_noticias(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path, iris_exigir_login=True)) as c:
        for caminho in ("/documents", "/search?q=brasil", "/graph/countries", "/news"):
            r = c.get(caminho)
            assert r.status_code == 401 and r.json()["code"] == "login_required", caminho
        assert c.get("/health").status_code == 200  # o Render confere sem login
        c.post("/auth/criar-conta", json=CONTA)
        assert c.get("/documents").status_code == 200
        # com sessão, mudar estado sem o CSRF é recusado
        r = c.post("/documents/upload", files={"file": ("a.pdf", b"%PDF-1.4", "application/pdf")})
        assert r.status_code == 403 and r.json()["code"] == "csrf_invalido"


def test_pedido_de_outra_origem_e_recusado(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path)) as c:
        r = c.post("/auth/entrar", json=CONTA, headers={"Origin": "https://malvado.example"})
        assert r.status_code == 403 and r.json()["code"] == "cross_origin"
        r = c.post("/auth/criar-conta", json=CONTA, headers={"Sec-Fetch-Site": "cross-site"})
        assert r.status_code == 403
        r = c.post("/auth/criar-conta", json=CONTA, headers={"Origin": "https://testserver"})
        assert r.status_code == 200


def test_recuperacao_de_senha_indisponivel_sem_envio_de_email(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path)) as c:
        for rota in ("recuperar-senha", "redefinir-senha", "confirmar-email"):
            r = c.post(f"/auth/{rota}", json={"email": "a@b.org"})
            assert r.status_code == 503 and r.json()["code"] == "indisponivel"


def test_validacao_de_entrada(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path)) as c:
        assert c.post("/auth/criar-conta", json=CONTA | {"senha": "curta"}).status_code == 422
        assert c.post("/auth/criar-conta", json=CONTA | {"email": "sem-arroba"}).status_code == 422
        assert c.post("/auth/entrar", json={"email": "a@b.org"}).status_code == 422


# ------------------------------------------------------------------ Google


def _id_token(**afirmacoes) -> str:
    corpo = base64.urlsafe_b64encode(json.dumps(afirmacoes).encode()).rstrip(b"=").decode()
    return f"eyJhbGciOiJSUzI1NiJ9.{corpo}.assinatura"


def _google_app(make_settings, tmp_path, respostas):
    app = _app(
        make_settings,
        tmp_path,
        google_client_id=CLIENT_ID,
        google_client_secret="segredo-de-teste",
        iris_session_secret="s" * 48,
        iris_url_publica="https://iris.example",
    )
    pedidos = []

    def token(pedido: httpx.Request) -> httpx.Response:
        pedidos.append(dict(parse_qs(pedido.content.decode())))
        return respostas(pedidos[-1])

    app.state.cliente_http_do_google = httpx.Client(transport=httpx.MockTransport(token))
    return app, pedidos


def _iniciar(c):
    r = c.get("/auth/google/inicio", follow_redirects=False)
    assert r.status_code == 302
    destino = urlsplit(r.headers["location"])
    q = {k: v[0] for k, v in parse_qs(destino.query).items()}
    return destino, q


def test_google_sem_configuracao_fica_indisponivel(make_settings, tmp_path, limpo):
    with _cliente(_app(make_settings, tmp_path)) as c:
        assert c.get("/auth/google/inicio", follow_redirects=False).status_code == 503
        r = c.get("/auth/google/retorno?code=x&state=y", follow_redirects=False)
        assert r.headers["location"] == "/entrar?erro=google"


def test_google_pkce_state_e_nonce(make_settings, tmp_path, limpo, fabrica):
    nonce = {}

    def responder(pedido):
        return httpx.Response(
            200,
            json={
                "id_token": _id_token(
                    iss="https://accounts.google.com",
                    aud=CLIENT_ID,
                    exp=time.time() + 300,
                    nonce=nonce["v"],
                    sub="1234567890",
                    email="Ana@Exemplo.org",
                    email_verified=True,
                    name="Ana Google",
                )
            },
        )

    app, pedidos = _google_app(make_settings, tmp_path, responder)
    with _cliente(app) as c:
        # conta com senha criada antes por alguém que não provou ser dono do e-mail
        c.post("/auth/criar-conta", json=CONTA)
        c.post("/auth/sair", headers={"X-Iris-CSRF": _csrf(c)})
        destino, q = _iniciar(c)
        assert destino.netloc == "accounts.google.com"
        assert q["code_challenge_method"] == "S256" and q["client_id"] == CLIENT_ID
        assert q["redirect_uri"] == "https://iris.example/auth/google/retorno"
        nonce["v"] = q["nonce"]
        ruim = c.get(f"/auth/google/retorno?code=abc&state={q['state']}x", follow_redirects=False)
        assert ruim.headers["location"] == "/entrar?erro=google" and pedidos == []
        _, q = _iniciar(c)  # a falha apaga o cookie do fluxo: começa de novo
        nonce["v"] = q["nonce"]
        r = c.get(f"/auth/google/retorno?code=abc&state={q['state']}", follow_redirects=False)
        assert r.status_code == 302 and r.headers["location"] == "/app"
        assert pedidos[0]["code_verifier"] and pedidos[0]["grant_type"] == ["authorization_code"]
        eu = c.get("/auth/eu").json()["usuario"]
        assert eu["google"] is True and eu["email"] == "ana@exemplo.org"
        # a senha de quem não provou ser dono do e-mail deixou de valer
        r = c.post("/auth/entrar", json={"email": CONTA["email"], "senha": CONTA["senha"]})
        assert r.status_code == 401
    with fabrica() as s:
        u = s.scalars(select(User)).one()
        assert (u.google_sub, u.email_verified, u.password_hash) == ("1234567890", True, None)


@pytest.mark.parametrize(
    "estrago",
    [
        {"aud": "outro-cliente"},
        {"iss": "https://malvado.example"},
        {"exp": 1},
        {"nonce": "outro"},
        {"email_verified": False},
    ],
)
def test_google_recusa_id_token_invalido(make_settings, tmp_path, limpo, estrago):
    nonce = {}

    def responder(_):
        base = dict(
            iss="accounts.google.com",
            aud=CLIENT_ID,
            exp=time.time() + 300,
            nonce=nonce["v"],
            sub="1",
            email="a@b.org",
            email_verified=True,
        )
        return httpx.Response(200, json={"id_token": _id_token(**base | estrago)})

    app, _ = _google_app(make_settings, tmp_path, responder)
    with _cliente(app) as c:
        _, q = _iniciar(c)
        nonce["v"] = q["nonce"]
        r = c.get(f"/auth/google/retorno?code=abc&state={q['state']}", follow_redirects=False)
        assert r.headers["location"] == "/entrar?erro=google"
        assert c.get("/auth/eu").json()["usuario"] is None


def test_cookie_do_fluxo_adulterado_e_recusado():
    _, cookie = google.iniciar(client_id="c", segredo="s" * 32, retorno="https://x/r")
    corpo, assinatura = cookie.split(".")
    with pytest.raises(google.ErroDoGoogle):
        google.concluir(
            client_id="c",
            client_secret="z",
            segredo="s" * 32,
            retorno="https://x/r",
            cookie=corpo + "x." + assinatura,
            state="qualquer",
            code="c",
        )
