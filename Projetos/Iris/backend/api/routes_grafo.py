"""Consultas do grafo temporal (Fase 3): vizinhança num período, evolução de um par, sinais fracos
e relações entre países para o mapa. Só leitura, sem LLM (sem custo de API).

Datas sem fuso são lidas como UTC (como no /search). Período invertido → 422 `invalid_period`.
SEGURANÇA: como os outros endpoints, sem autenticação; não exponha a API sem limite de requisições.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Path, Query

from backend.api.routes_news import ERROS, SessaoDep
from database.models import GraphEntity
from graphrag import temporal
from ingestion.errors import ErroDocumento
from shared.esquemas import RelacaoEntrePaises

router = APIRouter(tags=["grafo temporal"])


def utc(momento: datetime | None) -> datetime | None:
    if momento is not None and momento.tzinfo is None:
        return momento.replace(tzinfo=UTC)
    return momento


Momento = datetime | None
# ids do banco são bigint: fora disso é entrada inválida (422), não erro 500 do driver
IdDaEntidade = Annotated[int, Path(ge=1, le=2**63 - 1)]
IdNaConsulta = Annotated[int, Query(ge=1, le=2**63 - 1)]


def periodo(desde: Momento, ate: Momento) -> tuple[Momento, Momento]:
    desde, ate = utc(desde), utc(ate)
    if desde and ate and desde > ate:
        raise ErroDocumento(
            422, "invalid_period", "O início do período ('desde') é depois do fim ('ate')."
        )
    return desde, ate


def entidade_nao_encontrada() -> ErroDocumento:
    return ErroDocumento(404, "not_found", "Entidade não encontrada no grafo.")


def _conferir_entidades(sessao, *ids: int) -> None:
    for ident in ids:
        if sessao.get(GraphEntity, ident) is None:
            raise entidade_nao_encontrada()


@router.get(
    "/graph/entities/{entidade_id}/neighborhood",
    response_model=list[temporal.Vizinho],
    responses=ERROS,
    summary="Vizinhança de uma entidade num período (afirmada ou vigente nele)",
)
def vizinhanca(
    sessao: SessaoDep,
    entidade_id: IdDaEntidade,
    desde: datetime | None = None,
    ate: datetime | None = None,
) -> list[temporal.Vizinho]:
    desde, ate = periodo(desde, ate)
    _conferir_entidades(sessao, entidade_id)
    return temporal.vizinhanca(sessao, entidade_id, desde=desde, ate=ate)


@router.get(
    "/graph/evolution",
    response_model=temporal.Evolucao,
    responses=ERROS,
    summary="Evolução da relação entre duas entidades: afirmações na ordem das datas e mudanças",
)
def evolucao(sessao: SessaoDep, a: IdNaConsulta, b: IdNaConsulta) -> temporal.Evolucao:
    _conferir_entidades(sessao, a, b)
    return temporal.evolucao(sessao, a, b)


@router.get(
    "/graph/signals",
    response_model=temporal.Sinais,
    responses=ERROS,
    summary="Sinais fracos: relações que aparecem pela primeira vez e mudanças no período",
)
def sinais(
    sessao: SessaoDep,
    desde: datetime,
    ate: datetime | None = None,
    limite: Annotated[int, Query(ge=1, le=500)] = 100,
) -> temporal.Sinais:
    desde, ate = periodo(desde, ate)
    return temporal.sinais(sessao, desde=desde, ate=ate, limite=limite)


@router.get(
    "/graph/countries",
    response_model=list[RelacaoEntrePaises],
    responses=ERROS,
    summary="Relações entre países (ISO alfa-3) para o mapa, com intensidade e confiança",
)
def relacoes_entre_paises(
    sessao: SessaoDep,
    desde: datetime | None = None,
    ate: datetime | None = None,
    limite: Annotated[
        int, Query(ge=1, le=20000, description="afirmações mais recentes agregadas")
    ] = temporal.LIMITE_DO_MAPA,
) -> list[RelacaoEntrePaises]:
    desde, ate = periodo(desde, ate)
    return temporal.relacoes_entre_paises(sessao, desde=desde, ate=ate, limite=limite)
