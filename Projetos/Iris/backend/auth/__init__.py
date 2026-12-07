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


_CHAVE_DO_PROCESSO = secrets.token_bytes(32)


def hash_do_email(email: str, settings) -> str:
    """HMAC-SHA256 do e-mail com chave secreta (revisão jurídica M2): sem a chave, não dá para
    descobrir o e-mail por dicionário. Mesmo tamanho do SHA-256 (64 hex), na mesma coluna."""
    segredo = settings.iris_hash_secret or settings.iris_session_secret
    chave = segredo.get_secret_value().encode() if segredo is not None else _CHAVE_DO_PROCESSO
    return hmac.new(chave, email.encode(), hashlib.sha256).hexdigest()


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


def _chave_da_trava(texto: str) -> int:
    """Chave de pg_advisory_xact_lock (bigint com sinal) a partir de um texto."""
    return int.from_bytes(hashlib.sha256(texto.encode()).digest()[:8], "big", signed=True)


def atraso_de_tentativas(total_do_email: int, *, por_email: int, teto: float) -> float:
    """Espera antes de conferir a senha: cresce (0,25 s, 0,5 s, 1 s...) quando o e-mail, somando
    todos os IPs, passou de `por_email` tentativas; nunca passa de `teto`."""
    excesso = total_do_email - por_email
    if excesso <= 0 or teto <= 0:
        return 0.0
    return min(teto, 0.25 * 2 ** min(excesso - 1, 16))


def reservar_tentativa(request: Request, email: str) -> float:
    """Confere os limites e GRAVA a tentativa antes da senha ser conferida (S3 da rev6).

    Contagem e gravação ficam numa transação com travas consultivas do IP e do e-mail (sempre
    nessa ordem): pedidos em paralelo esperam a vez e não passam todos pela contagem. Limites
    (janela de 15 min): por IP; por e-mail vindo deste IP (quem erra de outro IP não tranca o
    dono, M2); e por e-mail somando todos os IPs (teto maior). Levanta 429 acima de algum deles;
    senão devolve o atraso, em segundos, que o chamador deve esperar.
    """
    settings = request.app.state.settings
    fabrica = request.app.state.session_factory
    ip, email_sha = _ip(request)[:64], hash_do_email(email, settings)
    desde = datetime.now(UTC) - JANELA_DE_TENTATIVAS

    def contar(*filtros) -> int:
        consulta = select(func.count()).select_from(AuthAttempt).where(AuthAttempt.at >= desde)
        return s.scalar(consulta.where(*filtros))

    with fabrica() as s, s.begin():
        s.execute(select(func.pg_advisory_xact_lock(_chave_da_trava("ip:" + ip))))
        s.execute(select(func.pg_advisory_xact_lock(_chave_da_trava("email:" + email_sha))))
        por_ip = contar(AuthAttempt.ip == ip)
        do_par = contar(AuthAttempt.ip == ip, AuthAttempt.email_sha256 == email_sha)
        do_email = contar(AuthAttempt.email_sha256 == email_sha)
        if (
            por_ip >= settings.auth_tentativas_por_ip
            or do_par >= settings.auth_tentativas_por_email
            or do_email >= settings.auth_tentativas_por_email_global
        ):
            raise ErroDocumento(
                429,
                "too_many_attempts",
                "Muitas tentativas. Espere alguns minutos e tente de novo.",
            )
        s.add(AuthAttempt(id=uuid.uuid4(), ip=ip, email_sha256=email_sha, at=datetime.now(UTC)))
    return atraso_de_tentativas(
        do_email + 1, por_email=settings.auth_tentativas_por_email, teto=settings.auth_atraso_max_s
    )


def esquecer_tentativas(request: Request, email: str) -> None:
    """Depois do login certo, as falhas daquele e-mail deixam de contar."""
    with request.app.state.session_factory() as s, s.begin():
        chave = hash_do_email(email, request.app.state.settings)
        s.execute(delete(AuthAttempt).where(AuthAttempt.email_sha256 == chave))


def derrubar_sessoes(s, user_id) -> None:
    """Apaga TODAS as sessões de uma conta (dentro da transação `s`); usado quando a conta muda
    de dono comprovado (S1 da rev6: pré-sequestro)."""
    s.execute(delete(UserSession).where(UserSession.user_id == user_id))
