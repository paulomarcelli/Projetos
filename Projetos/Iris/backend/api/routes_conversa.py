"""Conversa com a Iris (Fase 5) e o painel do Optimizer.

    POST /conversation/ask      uma pergunta da conversa → fluxo SSE de `EventoDaPergunta`
    GET  /optimizer/monitor     chamadas, cache, falhas, tokens e custo por grupo e período
    GET  /optimizer/budget      orçamento do dia (UTC) do usuário e o global

O usuário vem do cabeçalho `X-Iris-Usuario` (padrão "anonimo"). **Não é autenticação, só
separação:** reparte o orçamento diário (`OPTIMIZER_USER_DAILY_USD`) e separa o que cada um vê
(as análises e o Monitor de cada usuário). Quem troca o cabeçalho vira outro usuário; por isso há
também o limite por IP (`OPTIMIZER_IP_DAILY_USD`) e o global (`OPTIMIZER_DAILY_USD`). A visão
global (todas as análises, o Monitor de todos) exige o cabeçalho `X-Iris-Admin` igual a
`OPTIMIZER_ADMIN_TOKEN`; sem a variável, ela fica desligada. Não exponha a API sem autenticação de
verdade e limite de requisições no proxy.
"""

from __future__ import annotations

import hmac
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend.api.routes_news import ERROS, SessaoDep, SettingsDep
from ingestion import errors
from ingestion.errors import ErroDocumento
from optimizer.cache import CacheNoBanco
from optimizer.cache_semantico import CacheSemanticoEmMemoria
from optimizer.monitor import MonitorComposto, monitor_padrao
from optimizer.monitor_bd import MonitorNoBanco, agregar
from optimizer.orcamento import Orcamento, usuario_valido
from prospective_engine import conversa_servico
from prospective_engine.conversa import PedidoDeConversa, evento_sse
from shared.config import Settings
from shared.llm.provedores import ClienteLLM, criar_cliente

router = APIRouter(tags=["conversa e optimizer"])

# (settings, fábrica de sessões, monitor) → cliente. Trocada nos testes por um SDK falso.
FabricaDeCliente = Callable[[Settings, Any, Any], ClienteLLM]
_CACHE_SEMANTICO = CacheSemanticoEmMemoria()  # um por processo; some ao reiniciar


def _cliente_real(settings: Settings, fabrica, monitor) -> ClienteLLM:
    return criar_cliente(settings, cache=CacheNoBanco(fabrica), monitor=monitor)


def fabrica_de_cliente_dep() -> FabricaDeCliente:
    return _cliente_real


def cache_semantico_dep() -> CacheSemanticoEmMemoria:
    return _CACHE_SEMANTICO


def usuario_dep(
    x_iris_usuario: Annotated[str | None, Header(max_length=200)] = None,
) -> str:
    try:
        return usuario_valido(x_iris_usuario)
    except ValueError as erro:
        raise ErroDocumento(422, "invalid_user", str(erro)) from None


UsuarioDep = Annotated[str, Depends(usuario_dep)]


def admin_dep(
    request: Request,
    x_iris_admin: Annotated[str | None, Header(max_length=200)] = None,
) -> bool:
    """True só com `X-Iris-Admin` igual a `OPTIMIZER_ADMIN_TOKEN` (comparação em tempo constante).
    Sem a variável configurada, sempre False."""
    token = request.app.state.settings.optimizer_admin_token
    if token is None or not token.get_secret_value() or not x_iris_admin:
        return False
    return hmac.compare_digest(x_iris_admin.encode(), token.get_secret_value().encode())


AdminDep = Annotated[bool, Depends(admin_dep)]


def ip_de(request: Request) -> str:
    return request.client.host if request.client else "local"


def _fabrica(request: Request):
    fabrica = request.app.state.session_factory
    if fabrica is None:
        raise errors.banco_nao_configurado()
    return fabrica


def orcamento_de(settings: Settings, fabrica) -> Orcamento:
    return Orcamento(
        fabrica,
        limite_usuario_usd=settings.optimizer_user_daily_usd,
        limite_global_usd=settings.optimizer_daily_usd,
        limite_ip_usd=settings.optimizer_ip_daily_usd,
    )


def monitor_de(fabrica, usuario: str, origem: str, ip: str | None = None):
    """Memória + log do processo e o banco (o que o painel e o orçamento leem)."""
    return MonitorComposto(
        monitor_padrao(), MonitorNoBanco(fabrica, usuario=usuario, origem=origem, ip=ip)
    )


@router.post(
    "/conversation/ask",
    response_class=StreamingResponse,
    responses={422: ERROS[422], 503: ERROS[503]},
    summary="Uma pergunta da conversa (Server-Sent Events; gasta crédito do provedor de IA)",
)
def perguntar(
    request: Request,
    settings: SettingsDep,
    usuario: UsuarioDep,
    corpo: PedidoDeConversa,
    fabrica_de_cliente: Annotated[FabricaDeCliente, Depends(fabrica_de_cliente_dep)],
    cache_semantico: Annotated[CacheSemanticoEmMemoria, Depends(cache_semantico_dep)],
) -> StreamingResponse:
    """Cada evento é uma linha `data: {json}`: `{tipo:"etapa", etapa}` e, por último,
    `{tipo:"resposta", resposta}` (análise, complemento, indisponível ou erro)."""
    fabrica = _fabrica(request)
    origem = "conversa"
    s = conversa_servico.Servicos(
        fabrica=fabrica,
        settings=settings,
        criar_cliente=lambda: fabrica_de_cliente(
            settings, fabrica, monitor_de(fabrica, usuario, origem, ip_de(request))
        ),
        orcamento=orcamento_de(settings, fabrica),
        usuario=usuario,
        cache_semantico=cache_semantico,
        ip=ip_de(request),
    )
    eventos = (evento_sse(e) for e in conversa_servico.perguntar(corpo, s))
    return StreamingResponse(
        eventos,
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


class LinhaDoMonitor(BaseModel):
    grupo: str
    chamadas: int
    do_cache: int
    falhas: int
    tokens_entrada: int
    tokens_saida: int
    tokens_cache_acerto: int
    tokens_raciocinio: int
    custo_usd: float
    duracao_media_ms: float


class PainelDoMonitor(BaseModel):
    por: str
    desde: datetime
    ate: datetime
    usuario: str | None
    grupos: list[LinhaDoMonitor]
    total_custo_usd: float
    total_chamadas: int


@router.get("/optimizer/monitor", response_model=PainelDoMonitor, responses=ERROS)
def monitor(
    sessao: SessaoDep,
    quem: UsuarioDep,
    admin: AdminDep,
    por: Literal["tarefa", "modelo", "usuario", "origem", "dia"] = "tarefa",
    desde: datetime | None = None,
    ate: datetime | None = None,
    usuario: Annotated[str | None, Query(pattern=r"^[A-Za-z0-9_.-]{1,64}$")] = None,
) -> PainelDoMonitor:
    """Período [desde, ate), em UTC; o padrão são as últimas 24 horas. Só números e rótulos.

    Sem `X-Iris-Admin` válido, mostra só o gasto de quem pede (`X-Iris-Usuario`); pedir o de outro
    usuário dá 403. Com ele, `usuario` filtra e a ausência mostra todos."""
    if not admin:
        if usuario not in (None, quem):
            raise ErroDocumento(403, "admin_required", "Só a visão de admin mostra outro usuário.")
        usuario = quem
    ate = ate or datetime.now(UTC)
    desde = desde or ate - timedelta(days=1)
    if desde.tzinfo is None or ate.tzinfo is None:
        raise ErroDocumento(422, "invalid_period", "Informe desde e ate com fuso (ex.: Z).")
    if desde >= ate or ate - desde > timedelta(days=366):
        raise ErroDocumento(
            422, "invalid_period", "O período precisa ter desde < ate e no máximo 366 dias."
        )
    grupos = agregar(sessao, por=por, desde=desde, ate=ate, usuario=usuario)
    return PainelDoMonitor(
        por=por,
        desde=desde,
        ate=ate,
        usuario=usuario,
        grupos=grupos,
        total_custo_usd=round(sum(g["custo_usd"] for g in grupos), 6),
        total_chamadas=sum(g["chamadas"] for g in grupos),
    )


class SituacaoDoOrcamento(BaseModel):
    usuario: str
    dia: str
    limite_usuario_usd: float
    limite_global_usd: float
    gasto_usd: float
    reservado_usd: float
    gasto_global_usd: float
    reservado_global_usd: float
    disponivel_usd: float


@router.get("/optimizer/budget", response_model=SituacaoDoOrcamento, responses=ERROS)
def orcamento(request: Request, settings: SettingsDep, usuario: UsuarioDep) -> SituacaoDoOrcamento:
    """Quanto o usuário (cabeçalho `X-Iris-Usuario`) ainda pode gastar hoje (dia UTC)."""
    situacao = orcamento_de(settings, _fabrica(request)).situacao(usuario)
    return SituacaoDoOrcamento(
        **{k: v for k, v in situacao.items() if k in SituacaoDoOrcamento.model_fields}
    )
