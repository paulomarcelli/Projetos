"""Conversa com a Iris (Fase 5) e o painel do Optimizer.

    POST /conversation/ask      uma pergunta da conversa → fluxo SSE de `EventoDaPergunta`
    GET  /optimizer/monitor     chamadas, cache, falhas, tokens e custo por grupo e período
    GET  /optimizer/budget      orçamento do dia (UTC) do usuário e o global

Quem pede é a conta da sessão; sem sessão, o IP (ou 401, com `IRIS_EXIGIR_LOGIN`). O gasto tem três
limites diários: por pessoa (`OPTIMIZER_USER_DAILY_USD`), por IP (`OPTIMIZER_IP_DAILY_USD`: várias
contas no mesmo IP não multiplicam o limite) e global (`OPTIMIZER_DAILY_USD`). Ver tudo de todos
exige o cabeçalho `X-Iris-Admin` igual a `OPTIMIZER_ADMIN_TOKEN`; sem a variável, não há
administrador. O cabeçalho `X-Iris-Usuario` só vale em desenvolvimento
(`IRIS_ACEITAR_CABECALHO_USUARIO`).
"""

from __future__ import annotations

import asyncio
import contextlib
import hmac
import logging
import threading
from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ValidationError

from backend import auth
from backend.api.routes_news import ERROS, SessaoDep, SettingsDep, buscador_dep
from ingestion import errors
from ingestion.errors import ErroDocumento
from optimizer.cache import CacheNoBanco
from optimizer.cache_semantico import CacheSemanticoEmMemoria
from optimizer.monitor import MonitorComposto, monitor_padrao
from optimizer.monitor_bd import MonitorNoBanco, agregar
from optimizer.orcamento import Orcamento
from prospective_engine import conversa_servico
from prospective_engine.conversa import PedidoDeConversa, evento_sse
from shared.config import Settings
from shared.llm.provedores import ClienteLLM, criar_cliente

router = APIRouter(tags=["conversa e optimizer"])
logger = logging.getLogger(__name__)

# (settings, fábrica de sessões, monitor) → cliente. Trocada nos testes por um SDK falso.
FabricaDeCliente = Callable[[Settings, Any, Any], ClienteLLM]
_CACHE_SEMANTICO = CacheSemanticoEmMemoria()  # um por processo; some ao reiniciar


def _cliente_real(settings: Settings, fabrica, monitor) -> ClienteLLM:
    return criar_cliente(settings, cache=CacheNoBanco(fabrica), monitor=monitor)


def fabrica_de_cliente_dep() -> FabricaDeCliente:
    return _cliente_real


def cache_semantico_dep() -> CacheSemanticoEmMemoria:
    return _CACHE_SEMANTICO


def identidade(request: Request) -> str:
    """Quem faz o pedido: a sessão de login; sem ela, `anonimo@<ip>` (ou 401 com
    IRIS_EXIGIR_LOGIN). Ver `backend/auth`. Levanta ErroDocumento."""
    return auth.identidade(request)


def usuario_dep(
    request: Request,
    x_iris_usuario: Annotated[str | None, Header(max_length=200)] = None,  # documenta o cabeçalho
) -> str:
    return identidade(request)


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


MAXIMO_DO_CORPO = 1_000_000  # bytes; 50 anteriores de 2 mil caracteres cabem com folga
_CABECALHOS_SSE = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
# A etapa dos cenários passa minutos sem evento nenhum (4 min 33 s na análise real de 30/12/2026).
# O comentário SSE diz que o servidor segue vivo: a tela desiste após 3 minutos sem receber nada, e
# muitos proxies fecham a conexão calada em 30 a 60 segundos.
SINAL_DE_VIDA_S = 15
_FIM = object()


class Vagas:
    """M3: quantas perguntas da conversa estão em curso, no processo e por usuário. Acima do
    limite, "ocupado" na hora: nada espera numa fila nem prende thread."""

    def __init__(self) -> None:
        self._trava = threading.Lock()
        self._total = 0
        self._por_usuario: dict[str, int] = {}

    def ocupar(self, usuario: str, *, total: int, por_usuario: int) -> bool:
        with self._trava:
            if self._total >= total or self._por_usuario.get(usuario, 0) >= por_usuario:
                return False
            self._total += 1
            self._por_usuario[usuario] = self._por_usuario.get(usuario, 0) + 1
            return True

    def liberar(self, usuario: str) -> None:
        with self._trava:
            self._total -= 1
            restante = self._por_usuario.get(usuario, 1) - 1
            if restante:
                self._por_usuario[usuario] = restante
            else:
                self._por_usuario.pop(usuario, None)


def _vagas(request: Request) -> Vagas:
    estado = request.app.state
    if getattr(estado, "vagas_da_conversa", None) is None:
        estado.vagas_da_conversa = Vagas()
    return estado.vagas_da_conversa


def _erro_sse(status: int, mensagem: str) -> StreamingResponse:
    """M4: erro antes do fluxo também é SSE (o frontend só lê as linhas `data: `)."""
    evento = evento_sse({"tipo": "resposta", "resposta": {"tipo": "erro", "mensagem": mensagem}})
    return StreamingResponse(
        iter([evento]), status_code=status, media_type="text/event-stream", headers=_CABECALHOS_SSE
    )


class CorpoGrandeDemais(Exception):
    pass


async def ler_corpo(request: Request) -> bytes:
    """O corpo, recusado pelo Content-Length ou lido em partes até passar de `MAXIMO_DO_CORPO`
    (reteste da Sabrina, R1): um corpo gigante nunca fica inteiro na memória."""
    declarado = request.headers.get("content-length")
    if declarado and declarado.isdigit() and int(declarado) > MAXIMO_DO_CORPO:
        raise CorpoGrandeDemais
    partes, total = [], 0
    async for parte in request.stream():
        total += len(parte)
        if total > MAXIMO_DO_CORPO:
            raise CorpoGrandeDemais
        partes.append(parte)
    return b"".join(partes)


def _mensagem_de_validacao(erro: ValidationError) -> str:
    """Texto fixo: nunca ecoa o que veio no corpo."""
    if any(e["loc"][:1] == ("pergunta",) for e in erro.errors()):
        return "A pergunta precisa ter entre 3 e 500 caracteres."
    return "Pedido inválido. Confira a pergunta e o contexto e tente de novo."


async def _fluxo_em_thread(gerar: Callable[[], Iterator[dict]], ao_terminar: Callable[[], None]):
    """M3: o gerador síncrono roda numa thread própria (fora do pool do AnyIO) e entrega os
    eventos ao laço por uma `asyncio.Queue`. Se a pessoa fechar a página, a thread termina o que
    começou (a análise fica gravada) e libera a vaga. Sem evento por `SINAL_DE_VIDA_S`, vai um
    comentário (`: ok`), que a tela ignora."""
    laco = asyncio.get_running_loop()
    fila: asyncio.Queue = asyncio.Queue()

    def entregar(item) -> None:
        # se o laço já fechou, ninguém mais lê; o trabalho segue até o fim
        with contextlib.suppress(RuntimeError):
            laco.call_soon_threadsafe(fila.put_nowait, item)

    def trabalhar() -> None:
        try:
            for evento in gerar():
                entregar(evento)
        except Exception as erro:  # perguntar() não levanta; isto é só a última rede
            logger.exception("Fluxo da conversa falhou (%s)", type(erro).__name__)
        finally:
            ao_terminar()
            entregar(_FIM)

    threading.Thread(target=trabalhar, name="conversa-sse", daemon=True).start()
    while True:
        try:
            item = await asyncio.wait_for(fila.get(), SINAL_DE_VIDA_S)
        except TimeoutError:
            yield ": ok\n\n"
            continue
        if item is _FIM:
            return
        yield evento_sse(item)


@router.post(
    "/conversation/ask",
    response_class=StreamingResponse,
    responses={422: ERROS[422], 429: ERROS[422], 503: ERROS[503]},
    summary="Uma pergunta da conversa (Server-Sent Events; gasta crédito do provedor de IA)",
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {"application/json": {"schema": PedidoDeConversa.model_json_schema()}},
        }
    },
)
async def perguntar(
    request: Request,
    fabrica_de_cliente: Annotated[FabricaDeCliente, Depends(fabrica_de_cliente_dep)],
    cache_semantico: Annotated[CacheSemanticoEmMemoria, Depends(cache_semantico_dep)],
) -> StreamingResponse:
    """Cada evento é uma linha `data: {json}`: `{tipo:"etapa", etapa}` e, por último,
    `{tipo:"resposta", resposta}` (análise, complemento, indisponível ou erro). Erros antes do
    fluxo (pedido inválido 422, ocupado 429, banco fora 503) também vêm como um evento SSE."""
    settings: Settings = request.app.state.settings
    try:
        usuario = await run_in_threadpool(identidade, request)
    except ErroDocumento as erro:
        return _erro_sse(erro.status, erro.mensagem)  # texto fixo nosso, sem o valor recebido
    try:
        bruto = await ler_corpo(request)
    except CorpoGrandeDemais:
        return _erro_sse(413, "Pedido grande demais.")
    try:
        corpo = PedidoDeConversa.model_validate_json(bruto)
    except ValidationError as erro:
        return _erro_sse(422, _mensagem_de_validacao(erro))
    fabrica = request.app.state.session_factory
    if fabrica is None:
        return _erro_sse(503, "O banco de dados não está configurado no servidor.")
    vagas = _vagas(request)
    if not vagas.ocupar(
        usuario,
        total=settings.conversation_max_streams,
        por_usuario=settings.conversation_max_streams_per_user,
    ):
        return _erro_sse(429, conversa_servico.MENSAGENS["ocupado"])
    ip = ip_de(request)
    origem = "conversa"
    s = conversa_servico.Servicos(
        fabrica=fabrica,
        settings=settings,
        criar_cliente=lambda: fabrica_de_cliente(
            settings, fabrica, monitor_de(fabrica, usuario, origem, ip)
        ),
        orcamento=orcamento_de(settings, fabrica),
        usuario=usuario,
        cache_semantico=cache_semantico,
        ip=ip,
        buscar_noticias=buscador_dep(request).buscar if settings.news_analysis_max else None,
    )
    return StreamingResponse(
        _fluxo_em_thread(
            lambda: conversa_servico.perguntar(corpo, s), lambda: vagas.liberar(usuario)
        ),
        media_type="text/event-stream",
        headers=_CABECALHOS_SSE,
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
    situacao = orcamento_de(settings, _fabrica(request)).situacao(usuario, ip_de(request))
    return SituacaoDoOrcamento(
        **{k: v for k, v in situacao.items() if k in SituacaoDoOrcamento.model_fields}
    )
