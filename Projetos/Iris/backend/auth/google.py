"""Login com o Google: OpenID Connect, fluxo authorization code com PKCE (S256), state e nonce.

1. `inicio`: gera state, nonce e code_verifier; guarda os três num cookie httpOnly assinado com
   HMAC (`IRIS_SESSION_SECRET`), de 10 minutos, só no caminho /auth/google; redireciona ao Google.
2. `retorno`: confere a assinatura do cookie e o state (tempo constante), troca o code pelo token
   no endpoint de token do Google (com o code_verifier e o client secret) e confere o ID token.

**Por que sem biblioteca do Google:** o ID token chega direto do endpoint de token do Google, numa
conexão TLS feita pelo próprio servidor. O OpenID Connect Core 1.0, §3.1.3.7, item 6, permite
nesse caso usar a validação TLS no lugar da assinatura. As demais conferências são feitas aqui:
`iss`, `aud` (o client id), `exp`, `nonce` e `email_verified`. Assim, `google-auth` não é
necessário (e nem a `requests`, que ela pede para buscar as chaves).
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
from urllib.parse import urlencode

import httpx

AUTORIZACAO = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN = "https://oauth2.googleapis.com/token"
EMISSORES = {"accounts.google.com", "https://accounts.google.com"}
CAMINHO = "/auth/google"
VALIDADE_S = 600


class ErroDoGoogle(Exception):
    """Qualquer falha do fluxo; a mensagem é só para o log (sem token nem code)."""


def _b64(dados: bytes) -> str:
    return base64.urlsafe_b64encode(dados).rstrip(b"=").decode()


def _de_b64(texto: str) -> bytes:
    return base64.urlsafe_b64decode(texto + "=" * (-len(texto) % 4))


def _assinar(segredo: str, dados: dict) -> str:
    corpo = _b64(json.dumps(dados, separators=(",", ":")).encode())
    assinatura = _b64(hmac.new(segredo.encode(), corpo.encode(), hashlib.sha256).digest())
    return f"{corpo}.{assinatura}"


def _abrir(segredo: str, valor: str) -> dict:
    try:
        corpo, assinatura = valor.split(".", 1)
    except ValueError:
        raise ErroDoGoogle("cookie do fluxo malformado") from None
    esperada = _b64(hmac.new(segredo.encode(), corpo.encode(), hashlib.sha256).digest())
    if not hmac.compare_digest(esperada, assinatura):
        raise ErroDoGoogle("assinatura do cookie do fluxo não confere")
    dados = json.loads(_de_b64(corpo))
    if dados.get("ate", 0) < time.time():
        raise ErroDoGoogle("fluxo vencido")
    return dados


def iniciar(*, client_id: str, segredo: str, retorno: str) -> tuple[str, str]:
    """(endereço do Google para redirecionar, valor do cookie do fluxo)."""
    state, nonce, verificador = (secrets.token_urlsafe(32) for _ in range(3))
    desafio = _b64(hashlib.sha256(verificador.encode()).digest())
    parametros = {
        "client_id": client_id,
        "redirect_uri": retorno,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "nonce": nonce,
        "code_challenge": desafio,
        "code_challenge_method": "S256",
        "prompt": "select_account",
    }
    cookie = _assinar(
        segredo, {"state": state, "nonce": nonce, "v": verificador, "ate": time.time() + VALIDADE_S}
    )
    return f"{AUTORIZACAO}?{urlencode(parametros)}", cookie


def concluir(
    *,
    client_id: str,
    client_secret: str,
    segredo: str,
    retorno: str,
    cookie: str | None,
    state: str | None,
    code: str | None,
    cliente_http: httpx.Client | None = None,
) -> dict:
    """Confere o fluxo e devolve as afirmações do ID token (`sub`, `email`, `name`)."""
    if not cookie or not state or not code:
        raise ErroDoGoogle("faltou cookie, state ou code")
    fluxo = _abrir(segredo, cookie)
    if not hmac.compare_digest(fluxo["state"].encode(), state.encode()):
        raise ErroDoGoogle("state não confere")
    http = cliente_http or httpx.Client(timeout=10)
    try:
        r = http.post(
            TOKEN,
            data={
                "code": code,
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": retorno,
                "grant_type": "authorization_code",
                "code_verifier": fluxo["v"],
            },
        )
    except httpx.HTTPError as erro:
        raise ErroDoGoogle(f"endpoint de token fora ({type(erro).__name__})") from None
    finally:
        if cliente_http is None:
            http.close()
    if r.status_code != 200:
        raise ErroDoGoogle(f"endpoint de token respondeu {r.status_code}")
    id_token = r.json().get("id_token", "")
    try:
        afirmacoes = json.loads(_de_b64(id_token.split(".")[1]))
    except (IndexError, ValueError):
        raise ErroDoGoogle("ID token malformado") from None
    if afirmacoes.get("iss") not in EMISSORES:
        raise ErroDoGoogle("emissor inesperado")
    aud = afirmacoes.get("aud")
    if aud != client_id and not (isinstance(aud, list) and client_id in aud):
        raise ErroDoGoogle("audiência inesperada")
    if float(afirmacoes.get("exp", 0)) < time.time():
        raise ErroDoGoogle("ID token vencido")
    if not hmac.compare_digest(str(afirmacoes.get("nonce", "")).encode(), fluxo["nonce"].encode()):
        raise ErroDoGoogle("nonce não confere")
    if afirmacoes.get("email_verified") is not True or not afirmacoes.get("email"):
        raise ErroDoGoogle("e-mail não verificado pelo Google")
    if not afirmacoes.get("sub"):
        raise ErroDoGoogle("sem sub")
    return afirmacoes
