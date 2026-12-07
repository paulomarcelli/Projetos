"""Login da Iris (Fase 6). Contrato:

    POST /auth/criar-conta        {nome, email, senha} → 200 {ok, confirmar_email}
    POST /auth/entrar             {email, senha}       → 200 {ok}; 401 invalid_credentials;
                                                         429 too_many_attempts
    POST /auth/sair               (com X-Iris-CSRF)    → 204
    GET  /auth/eu                                      → {usuario|null, csrf, login_exigido,
                                                          google, email_envio}
    GET  /auth/google/inicio                           → 302 para o Google (503 sem configuração)
    GET  /auth/google/retorno     ?code&state          → 302 para /app (ou /entrar?erro=google)
    POST /auth/recuperar-senha, /auth/redefinir-senha, /auth/confirmar-email
                                                       → 503 indisponivel (sem serviço de e-mail)

Não revelar quem tem conta:
- entrar com e-mail inexistente ou senha errada dá a mesma mensagem e o mesmo tempo, porque o
  Argon2 roda nos dois casos;
- criar conta com um e-mail que já existe devolve o mesmo corpo, só que sem abrir sessão. A
  diferença ainda se vê pelo cookie; ela só se fecha de vez com a confirmação por e-mail, que
  depende do serviço de envio. Até lá, o limite de tentativas por IP vale também para criar conta.
"""

from __future__ import annotations

import json
import logging
import time
from typing import Annotated, Literal

from fastapi import APIRouter, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, ConfigDict, StringConstraints
from sqlalchemy import select

from backend import titular
from backend.api.routes_news import ERROS
from backend.auth import (
    abrir_sessao,
    conferir_csrf,
    derrubar_sessoes,
    esquecer_tentativas,
    fechar_sessao,
    google,
    hash_da_senha,
    hash_do_email,
    ler_sessao,
    nome_do_cookie,
    normalizar_email,
    reservar_tentativa,
    senha_confere,
)
from database.models import User
from ingestion import errors
from ingestion.errors import ErroDocumento

router = APIRouter(prefix="/auth", tags=["login"])
logger = logging.getLogger(__name__)

Senha = Annotated[str, StringConstraints(min_length=8, max_length=128)]
# Conferência simples de e-mail (sem dependência nova): algo@algo.dominio, sem espaço.
Email = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$"),
]
INDISPONIVEL = "O envio de e-mail ainda não está configurado no servidor."


class _Modelo(BaseModel):
    model_config = ConfigDict(extra="forbid")


class PedidoDeEntrada(_Modelo):
    email: Email
    senha: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class PedidoDeConta(_Modelo):
    nome: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    email: Email
    senha: Senha


class Resultado(BaseModel):
    ok: bool = True
    confirmar_email: bool = False


class Conta(BaseModel):
    id: str
    nome: str
    email: str
    google: bool


class Eu(BaseModel):
    usuario: Conta | None
    csrf: str | None
    login_exigido: bool
    google: bool
    email_envio: bool


def _fabrica(request: Request):
    fabrica = request.app.state.session_factory
    if fabrica is None:
        raise errors.banco_nao_configurado()
    return fabrica


def _google_configurado(settings) -> bool:
    return bool(
        settings.google_client_id
        and settings.google_client_secret is not None
        and settings.iris_session_secret is not None
    )


def _retorno_do_google(request: Request) -> str:
    base = request.app.state.settings.iris_url_publica or str(request.base_url)
    return base.rstrip("/") + "/auth/google/retorno"


@router.post("/criar-conta", response_model=Resultado, responses=ERROS)
def criar_conta(request: Request, response: Response, corpo: PedidoDeConta) -> Resultado:
    fabrica = _fabrica(request)
    email = normalizar_email(corpo.email)
    time.sleep(reservar_tentativa(request, "criar:" + email))  # conta também para o limite por IP
    senha = hash_da_senha(corpo.senha)  # sempre: o tempo não diz se o e-mail existe
    with fabrica() as s:
        existe = s.scalar(select(User.id).where(User.email == email))
        if existe is None:
            usuario = User(email=email, name=corpo.nome, password_hash=senha)
            s.add(usuario)
            s.commit()
            s.refresh(usuario)
            s.expunge(usuario)
    if existe is None:
        abrir_sessao(request, response, usuario)
    return Resultado()


@router.post("/entrar", response_model=Resultado, responses=ERROS | {401: ERROS[422]})
def entrar(request: Request, response: Response, corpo: PedidoDeEntrada) -> Resultado:
    fabrica = _fabrica(request)
    email = normalizar_email(corpo.email)
    # A tentativa é gravada ANTES do Argon2 (S3 da rev6): chutes em paralelo não furam o limite.
    time.sleep(reservar_tentativa(request, email))
    with fabrica() as s:
        usuario = s.scalar(select(User).where(User.email == email))
        if usuario is not None:
            s.expunge(usuario)
    if not senha_confere(usuario.password_hash if usuario else None, corpo.senha):
        raise ErroDocumento(401, "invalid_credentials", "E-mail ou senha incorretos.")
    esquecer_tentativas(request, email)
    abrir_sessao(request, response, usuario)
    return Resultado()


@router.post("/sair", status_code=204, responses=ERROS)
def sair(request: Request) -> Response:
    atual = ler_sessao(request)
    if atual is not None:
        conferir_csrf(request, atual)
    resposta = Response(status_code=204)
    fechar_sessao(request, resposta)
    return resposta


@router.get("/eu", response_model=Eu, responses=ERROS)
def eu(request: Request) -> Eu:
    settings = request.app.state.settings
    atual = ler_sessao(request)
    conta = None
    if atual is not None:
        u = atual.usuario
        conta = Conta(id=str(u.id), nome=u.name, email=u.email, google=u.google_sub is not None)
    return Eu(
        usuario=conta,
        csrf=atual.sessao.csrf if atual else None,
        login_exigido=settings.iris_exigir_login,
        google=_google_configurado(settings),
        email_envio=settings.iris_email_envio != "desligado",
    )


# ------------------------------------------------------------------ direitos do titular (M3)


def _sessao_obrigatoria(request: Request):
    atual = ler_sessao(request)
    if atual is None:
        raise ErroDocumento(401, "login_required", "Entre na sua conta para continuar.")
    conferir_csrf(request, atual)
    return atual


@router.get("/meus-dados", responses=ERROS)
def meus_dados(request: Request) -> Response:
    """Tudo o que a Iris guarda da conta, em JSON para baixar (LGPD, art. 18, II e V)."""
    atual = _sessao_obrigatoria(request)
    dados = titular.exportar(_fabrica(request), atual.usuario.id)
    return Response(
        content=json.dumps(dados, ensure_ascii=False, indent=1),
        media_type="application/json",
        headers={
            "Content-Disposition": 'attachment; filename="iris-meus-dados.json"',
            "Cache-Control": "no-store",
        },
    )


class PedidoDeExclusao(BaseModel):
    model_config = ConfigDict(extra="forbid")

    confirmar: Literal["apagar minha conta"]
    apagar_documentos: bool = False


class ResultadoDaExclusao(BaseModel):
    ok: bool = True
    documentos_apagados: int
    documentos_mantidos: int


@router.post("/apagar-conta", response_model=ResultadoDaExclusao, responses=ERROS)
def apagar_conta(request: Request, corpo: PedidoDeExclusao) -> Response:
    """Apaga a conta e os dados pessoais (LGPD, art. 18, VI). Encerra a sessão."""
    atual = _sessao_obrigatoria(request)
    settings = request.app.state.settings
    feito = titular.apagar(
        _fabrica(request),
        request.app.state.armazenamento,
        atual.usuario.id,
        hash_do_email(atual.usuario.email, settings),
        documentos=corpo.apagar_documentos,
    )
    logger.info("Conta apagada a pedido do titular")
    resposta = Response(
        content=ResultadoDaExclusao(**feito).model_dump_json(), media_type="application/json"
    )
    fechar_sessao(request, resposta)
    return resposta


@router.get("/google/inicio", responses=ERROS)
def google_inicio(request: Request) -> Response:
    settings = request.app.state.settings
    if not _google_configurado(settings):
        raise ErroDocumento(503, "indisponivel", "O login com o Google não está configurado.")
    destino, cookie = google.iniciar(
        client_id=settings.google_client_id,
        segredo=settings.iris_session_secret.get_secret_value(),
        retorno=_retorno_do_google(request),
    )
    resposta = RedirectResponse(destino, status_code=302)
    resposta.set_cookie(
        "iris_google",
        cookie,
        max_age=google.VALIDADE_S,
        path=google.CAMINHO,
        secure=settings.iris_cookie_seguro,
        httponly=True,
        samesite="lax",  # o retorno do Google é uma navegação de topo: Lax envia o cookie
    )
    return resposta


@router.get("/google/retorno", responses=ERROS)
def google_retorno(request: Request, code: str | None = None, state: str | None = None) -> Response:
    settings = request.app.state.settings
    falha = RedirectResponse("/entrar?erro=google", status_code=302)
    falha.delete_cookie("iris_google", path=google.CAMINHO)
    if not _google_configurado(settings):
        return falha
    try:
        dados = google.concluir(
            client_id=settings.google_client_id,
            client_secret=settings.google_client_secret.get_secret_value(),
            segredo=settings.iris_session_secret.get_secret_value(),
            retorno=_retorno_do_google(request),
            cookie=request.cookies.get("iris_google"),
            state=state,
            code=code,
            # os testes põem aqui um cliente falso (nenhuma chamada real ao Google)
            cliente_http=getattr(request.app.state, "cliente_http_do_google", None),
        )
    except google.ErroDoGoogle as erro:
        logger.warning("Login com o Google recusado: %s", erro)
        return falha
    email = normalizar_email(dados["email"])
    with _fabrica(request)() as s:
        usuario = s.scalar(select(User).where(User.google_sub == dados["sub"]))
        if usuario is None:
            usuario = s.scalar(select(User).where(User.email == email))
            if usuario is None:
                usuario = User(email=email, name=str(dados.get("name") or "")[:120])
                s.add(usuario)
            elif usuario.google_sub is not None:
                # B1 da rev6: a conta já é de outra identidade Google com este e-mail (endereço
                # reciclado). Não troca de dono.
                logger.warning("Login com o Google recusado: e-mail ligado a outro sub")
                return falha
            else:
                if not usuario.email_verified:
                    # Pré-sequestro: quem criou a conta com senha não provou ser dono do e-mail;
                    # o Google provou. A senha de quem não provou deixa de valer.
                    usuario.password_hash = None
                # S1 da rev6: a conta passa a ter dono comprovado; nenhuma sessão aberta antes
                # (talvez pelo atacante) continua valendo.
                derrubar_sessoes(s, usuario.id)
            usuario.google_sub = dados["sub"]
        usuario.email_verified = True
        s.commit()
        s.refresh(usuario)
        s.expunge(usuario)
    resposta = RedirectResponse("/app", status_code=302)
    resposta.delete_cookie("iris_google", path=google.CAMINHO)
    abrir_sessao(request, resposta, usuario)
    return resposta


def _indisponivel() -> None:
    raise ErroDocumento(503, "indisponivel", INDISPONIVEL)


@router.post("/recuperar-senha", status_code=503, responses=ERROS)
def recuperar_senha() -> None:
    """A resposta, quando houver envio, será a mesma exista ou não a conta."""
    _indisponivel()


@router.post("/redefinir-senha", status_code=503, responses=ERROS)
def redefinir_senha() -> None:
    _indisponivel()


@router.post("/confirmar-email", status_code=503, responses=ERROS)
def confirmar_email() -> None:
    _indisponivel()


__all__ = ["router", "nome_do_cookie"]
