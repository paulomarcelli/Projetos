"""Login da Iris (Fase 6): senha (Argon2id), sessão em cookie e quem é o usuário de um pedido.

**Sessão.** O cookie leva um token aleatório de 256 bits; o banco guarda só o SHA-256 dele
(`user_sessions`). Cookie httpOnly, Secure, SameSite=Lax, com prefixo `__Host-` quando seguro.
Cada login cria uma sessão nova e apaga a do cookie anterior (rotação).

**CSRF.** Toda sessão tem um token CSRF, entregue num segundo cookie legível pelo JavaScript
(`iris_csrf`) e em `GET /auth/eu`. Pedidos que mudam estado com sessão precisam do cabeçalho
`X-Iris-CSRF` igual ao da sessão. Além disso, `ConferenciaDeOrigem` recusa pedidos de outra
origem (cabeçalhos `Origin` e `Sec-Fetch-Site`).

**Usuário do pedido** (`identidade`):
1. com sessão válida, `u-<id da conta>`; o cabeçalho X-Iris-Usuario é ignorado;
2. sem sessão, com `IRIS_EXIGIR_LOGIN`, 401;
3. sem sessão, o cabeçalho X-Iris-Usuario só vale com `IRIS_ACEITAR_CABECALHO_USUARIO`
   (testes e desenvolvimento); senão, `anonimo@<ip>`.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Request, Response
from sqlalchemy import delete, func, select

from database.models import AuthAttempt, User, UserSession
from ingestion.errors import ErroDocumento
from optimizer.orcamento import ANONIMO, usuario_valido

JANELA_DE_TENTATIVAS = timedelta(minutes=15)
CABECALHO_CSRF = "x-iris-csrf"
_HASHER = PasswordHasher()  # Argon2id com os parâmetros recomendados pela biblioteca (RFC 9106)
# Hash de uma senha qualquer: e-mail inexistente também paga o custo do Argon2 (mesmo tempo).
_HASH_FALSO = _HASHER.hash(secrets.token_urlsafe(16))


# ------------------------------------------------------------------ senha


def hash_da_senha(senha: str) -> str:
    return _HASHER.hash(senha)


def senha_confere(hash_guardado: str | None, senha: str) -> bool:
    try:
        return _HASHER.verify(hash_guardado or _HASH_FALSO, senha) and hash_guardado is not None
    except (VerificationError, InvalidHashError):
        return False


def sha256(texto: str) -> str:
    return hashlib.sha256(texto.encode()).hexdigest()


def normalizar_email(email: str) -> str:
    return email.strip().casefold()


# ------------------------------------------------------------------ cookies


def nome_do_cookie(settings, base: str) -> str:
    """`__Host-` exige Secure, Path=/ e nenhum Domain: o cookie não vem de subdomínio."""
    return f"__Host-{base}" if settings.iris_cookie_seguro else base


def _ip(request: Request) -> str:
    return request.client.host if request.client else "local"


@dataclass
class SessaoAtual:
    usuario: User
    sessao: UserSession


def ler_sessao(request: Request) -> SessaoAtual | None:
    """A sessão do cookie, se existir e não tiver vencido (sem gravar nada)."""
    settings = request.app.state.settings
    token = request.cookies.get(nome_do_cookie(settings, "iris_sessao"))
    fabrica = request.app.state.session_factory
    if not token or fabrica is None:
        return None
    with fabrica() as s:
        sessao = s.get(UserSession, sha256(token))
        if sessao is None or sessao.expires_at <= datetime.now(UTC):
            return None
        usuario = s.get(User, sessao.user_id)
        if usuario is None:
            return None
        s.expunge_all()
    return SessaoAtual(usuario, sessao)


def abrir_sessao(request: Request, resposta: Response, usuario: User) -> str:
    """Nova sessão para `usuario` (apaga a do cookie anterior: rotação). Devolve o CSRF."""
    settings = request.app.state.settings
    fabrica = request.app.state.session_factory
    token, csrf = secrets.token_urlsafe(32), secrets.token_urlsafe(24)
    agora = datetime.now(UTC)
    validade = timedelta(days=settings.iris_sessao_dias)
    anterior = request.cookies.get(nome_do_cookie(settings, "iris_sessao"))
    with fabrica() as s, s.begin():
        if anterior:
            s.execute(delete(UserSession).where(UserSession.token_sha256 == sha256(anterior)))
        s.execute(delete(UserSession).where(UserSession.expires_at <= agora))  # limpeza
        s.add(
            UserSession(
                token_sha256=sha256(token),
                user_id=usuario.id,
                csrf=csrf,
                created_at=agora,
                expires_at=agora + validade,
                ip=_ip(request)[:64],
            )
        )
    seguro = settings.iris_cookie_seguro
    idade = int(validade.total_seconds())
    resposta.set_cookie(
        nome_do_cookie(settings, "iris_sessao"),
        token,
        max_age=idade,
        path="/",
        secure=seguro,
        httponly=True,
        samesite="lax",
    )
    resposta.set_cookie(
        nome_do_cookie(settings, "iris_csrf"),
        csrf,
        max_age=idade,
        path="/",
        secure=seguro,
        httponly=False,
        samesite="lax",
    )
    return csrf


def fechar_sessao(request: Request, resposta: Response) -> None:
    settings = request.app.state.settings
    token = request.cookies.get(nome_do_cookie(settings, "iris_sessao"))
    fabrica = request.app.state.session_factory
    if token and fabrica is not None:
        with fabrica() as s, s.begin():
            s.execute(delete(UserSession).where(UserSession.token_sha256 == sha256(token)))
    for base in ("iris_sessao", "iris_csrf"):
        resposta.delete_cookie(
            nome_do_cookie(settings, base),
            path="/",
            secure=settings.iris_cookie_seguro,
            httponly=base == "iris_sessao",
            samesite="lax",
        )


def conferir_csrf(request: Request, sessao: SessaoAtual) -> None:
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return
    enviado = request.headers.get(CABECALHO_CSRF, "")
    if not enviado or not hmac.compare_digest(enviado.encode(), sessao.sessao.csrf.encode()):
        raise ErroDocumento(403, "csrf_invalido", "Pedido recusado: recarregue a página.")


# ------------------------------------------------------------------ usuário do pedido


def identidade(request: Request) -> str:
    """Quem faz o pedido (ver o topo do módulo). Levanta ErroDocumento 401, 403 ou 422."""
    settings = request.app.state.settings
    atual = ler_sessao(request)
    if atual is not None:
        conferir_csrf(request, atual)
        return atual.usuario.dono
    if settings.iris_exigir_login:
        raise ErroDocumento(401, "login_required", "Entre na sua conta para continuar.")
    bruto = request.headers.get("x-iris-usuario")
    if settings.iris_aceitar_cabecalho_usuario and bruto and bruto.strip():
        try:
            return usuario_valido(bruto)
        except ValueError as erro:
            raise ErroDocumento(422, "invalid_user", str(erro)) from None
    return f"{ANONIMO}@{_ip(request)}"[:64]


# ------------------------------------------------------------------ limite de tentativas


def conferir_tentativas(request: Request, email: str) -> None:
    settings = request.app.state.settings
    fabrica = request.app.state.session_factory
    desde = datetime.now(UTC) - JANELA_DE_TENTATIVAS
    with fabrica() as s:
        por_ip = s.scalar(
            select(func.count())
            .select_from(AuthAttempt)
            .where(AuthAttempt.ip == _ip(request)[:64], AuthAttempt.at >= desde)
        )
        por_email = s.scalar(
            select(func.count())
            .select_from(AuthAttempt)
            .where(AuthAttempt.email_sha256 == sha256(email), AuthAttempt.at >= desde)
        )
    if por_ip >= settings.auth_tentativas_por_ip or por_email >= settings.auth_tentativas_por_email:
        raise ErroDocumento(
            429, "too_many_attempts", "Muitas tentativas. Espere alguns minutos e tente de novo."
        )


def registrar_tentativa(request: Request, email: str) -> None:
    fabrica = request.app.state.session_factory
    with fabrica() as s, s.begin():
        s.add(
            AuthAttempt(
                id=uuid.uuid4(),
                ip=_ip(request)[:64],
                email_sha256=sha256(email),
                at=datetime.now(UTC),
            )
        )
