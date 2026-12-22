"""Rotas do motor prospectivo (Fase 4).

    POST /prospective/analyses          registra o pedido e gera em segundo plano → 202
    GET  /prospective/analyses/{id}     estado e resultado (?formato=prospectiva|frontend)
    GET  /prospective/analyses          lista as mais recentes (sem o resultado)
    DELETE /prospective/analyses/{id}   apaga uma análise da própria conta

SEGURANÇA: sem autenticação, como as demais. O POST gasta crédito do provedor de IA: há um teto
por análise (`PROSPECTIVE_MAX_USD`), um limite de análises ao mesmo tempo
(`PROSPECTIVE_MAX_SIMULTANEOUS`) e, desde a Fase 5, o orçamento diário por usuário (cabeçalho
`X-Iris-Usuario`) e global; mesmo assim, não exponha a API sem autenticação e limite de
requisições.
"""

from __future__ import annotations

import uuid
from collections.abc import Callable
from datetime import datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request
from pydantic import BaseModel

from backend.api.routes_conversa import AdminDep, UsuarioDep, ip_de, monitor_de, orcamento_de
from backend.api.routes_news import (
    ERROS,
    SessaoDep,
    SettingsDep,
    buscador_dep,
    llm_nao_configurado,
)
from database.models import ProspectiveAnalysis
from ingestion import errors
from ingestion.errors import ErroDocumento
from optimizer.cache import CacheNoBanco
from optimizer.orcamento import ANONIMO
from optimizer.token_guard import OrcamentoExcedido
from prospective_engine import armazenamento, servico
from prospective_engine.esquema import AnaliseProspectiva, Delimitacao
from prospective_engine.frontend import para_resultado
from shared.config import Settings
from shared.llm.provedores import ClienteLLM, criar_cliente

router = APIRouter(tags=["prospectiva"])
ERROS_POST: dict[int | str, dict] = ERROS | {429: ERROS[422]}

# (settings, fábrica de sessões, monitor) → cliente.
FabricaDeCliente = Callable[[Settings, Any, Any], ClienteLLM]


def _cliente_real(settings: Settings, fabrica, monitor) -> ClienteLLM:
    """ClienteLLM com o cache no banco: o que já foi pago não é pago de novo."""
    return criar_cliente(settings, cache=CacheNoBanco(fabrica), monitor=monitor)


def fabrica_de_cliente_dep() -> FabricaDeCliente:
    """Troca-se nos testes (`app.dependency_overrides`) por um cliente com SDK falso."""
    return _cliente_real


class Erro(BaseModel):
    codigo: str
    mensagem: str


class Analise(BaseModel):
    id: uuid.UUID
    pergunta: str
    estado: Literal["gerando", "pronta", "evidencia_insuficiente", "falhou"]
    criada_em: datetime
    concluida_em: datetime | None
    versao_do_motor: str
    modelos: dict[str, str]
    custo_usd: float
    chamadas: list[dict[str, Any]]
    erro: Erro | None
    delimitacao: dict[str, Any]
    formato: Literal["prospectiva", "frontend"]
    # AnaliseProspectiva (formato=prospectiva) ou ResultadoDeInvestigacao (formato=frontend);
    # null enquanto gera ou se falhou.
    analise: dict[str, Any] | None


class ResumoDaAnalise(BaseModel):
    id: uuid.UUID
    pergunta: str
    estado: str
    criada_em: datetime
    concluida_em: datetime | None
    custo_usd: float
    # Ano-limite do horizonte pedido; null nas linhas antigas sem ele.
    horizonte_fim: int | None


def _erro(linha: ProspectiveAnalysis) -> Erro | None:
    if linha.status != "falhou":
        return None
    codigo = linha.error_code if linha.error_code in armazenamento.ERROS else "erro_interno"
    return Erro(codigo=codigo, mensagem=armazenamento.ERROS[codigo])


def _resposta(linha: ProspectiveAnalysis, formato: str) -> Analise:
    analise = None
    if linha.analysis and linha.status in ("pronta", "evidencia_insuficiente"):
        analise = linha.analysis
        if formato == "frontend":
            analise = para_resultado(AnaliseProspectiva.model_validate(linha.analysis))
    return Analise(
        id=linha.id,
        pergunta=linha.question,
        estado=linha.status,
        criada_em=linha.created_at,
        concluida_em=linha.finished_at,
        versao_do_motor=linha.engine_version,
        modelos=linha.models or {},
        custo_usd=round(linha.cost_usd or 0.0, 6),
        chamadas=linha.calls or [],
        erro=_erro(linha),
        delimitacao=linha.scope,
        formato=formato,
        analise=analise,
    )


@router.post(
    "/prospective/analyses",
    status_code=202,
    response_model=Analise,
    responses=ERROS_POST,
    summary="Gera uma análise prospectiva (em segundo plano; gasta crédito do provedor de IA)",
)
def gerar(
    request: Request,
    sessao: SessaoDep,
    settings: SettingsDep,
    corpo: Delimitacao,
    tarefas: BackgroundTasks,
    usuario: UsuarioDep,
    fabrica_de_cliente: Annotated[FabricaDeCliente, Depends(fabrica_de_cliente_dep)],
) -> Analise:
    if not settings.llm_configured:
        raise llm_nao_configurado()
    fabrica = request.app.state.session_factory
    if fabrica is None:
        raise errors.banco_nao_configurado()
    orcamento = orcamento_de(settings, fabrica)
    maximo = settings.prospective_max_simultaneous
    try:
        reserva, ident = orcamento.reservar_e(
            usuario,
            settings.prospective_max_usd,
            origem="analise",
            ip=ip_de(request),
            junto=lambda s: armazenamento.registrar_se_houver_vaga(s, corpo, maximo, usuario),
        )
    except OrcamentoExcedido as erro:
        raise ErroDocumento(429, "budget_exceeded", str(erro)) from None
    except armazenamento.AnalisesDemais:
        raise ErroDocumento(
            429,
            "too_many_analyses",
            "Já há análises sendo geradas. Espere uma terminar e tente de novo.",
        ) from None
    try:
        cliente = fabrica_de_cliente(
            settings, fabrica, monitor_de(fabrica, usuario, "analise", ip_de(request))
        )
    except Exception:
        orcamento.liberar(reserva)
        raise

    buscar = buscador_dep(request).buscar if settings.news_analysis_max else None

    def gerar_e_liberar() -> None:
        try:
            servico.executar(fabrica, settings, ident, cliente, buscar_noticias=buscar)
        finally:
            orcamento.liberar(reserva)

    tarefas.add_task(gerar_e_liberar)
    return _resposta(armazenamento.obter(sessao, ident), "prospectiva")


@router.get("/prospective/analyses/{ident}", response_model=Analise, responses=ERROS)
def consultar(
    sessao: SessaoDep,
    ident: uuid.UUID,
    usuario: UsuarioDep,
    admin: AdminDep,
    formato: Literal["prospectiva", "frontend"] = "prospectiva",
) -> Analise:
    """Só a do próprio usuário (`X-Iris-Usuario`); a de outro dá 404, como se não existisse."""
    linha = armazenamento.obter(sessao, ident)
    if linha is None or (linha.owner != usuario and not admin):
        raise ErroDocumento(404, "analysis_not_found", "Análise não encontrada.")
    return _resposta(linha, formato)


@router.get("/prospective/analyses", response_model=list[ResumoDaAnalise], responses=ERROS)
def listar(
    sessao: SessaoDep,
    usuario: UsuarioDep,
    admin: AdminDep,
    limite: Annotated[int, Query(ge=1, le=100)] = 20,
    deslocamento: Annotated[int, Query(ge=0, le=100_000)] = 0,
) -> list[ResumoDaAnalise]:
    return [
        ResumoDaAnalise(
            id=x.id,
            pergunta=x.question,
            estado=x.status,
            criada_em=x.created_at,
            concluida_em=x.finished_at,
            custo_usd=round(x.cost_usd or 0.0, 6),
            horizonte_fim=((x.scope or {}).get("horizonte") or {}).get("fim"),
        )
        for x in armazenamento.listar(
            sessao, limite=limite, deslocamento=deslocamento, dono=None if admin else usuario
        )
    ]


@router.delete(
    "/prospective/analyses/{ident}",
    status_code=204,
    responses=ERROS | {401: ERROS[422], 409: ERROS[422]},
    summary="Apaga uma análise da própria conta (não tem volta)",
)
def excluir(sessao: SessaoDep, ident: uuid.UUID, usuario: UsuarioDep) -> None:
    """Pede uma conta: sem sessão, quem está no mesmo IP divide o dono (`anonimo@<ip>`), e um
    apagaria a análise do outro. A de outra pessoa dá 404, como se não existisse."""
    if usuario.startswith(f"{ANONIMO}@") or usuario == ANONIMO:
        raise ErroDocumento(401, "login_required", "Entre na sua conta para apagar uma análise.")
    if armazenamento.excluir(sessao, ident, usuario):
        sessao.commit()
        return
    linha = armazenamento.obter(sessao, ident)
    if linha is None or linha.owner != usuario:
        raise ErroDocumento(404, "analysis_not_found", "Análise não encontrada.")
    raise ErroDocumento(
        409, "analysis_in_progress", "A análise ainda está sendo gerada. Espere ela terminar."
    )
