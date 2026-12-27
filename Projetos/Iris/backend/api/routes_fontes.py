"""As fontes de RI numa API só (`fontes_oficiais`). Sem LLM e sem banco: não gasta crédito.

GET /fontes                              o catálogo
GET /fontes/busca?q=sanctions            várias fontes de uma vez
GET /fontes/{id}/itens?q=&limite=        as publicações de uma fonte
GET /fontes/{id}/serie?pais=BRA&...      dados por ano (Banco Mundial e Comtrade)
"""

from __future__ import annotations

from functools import lru_cache
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from daily_intelligence.fontes.gdelt import ErroDeFonte
from fontes_oficiais.catalogo import FONTES, Tipo
from fontes_oficiais.leitores import Item, Ponto
from fontes_oficiais.servico import FonteDesconhecida, Fontes
from ingestion.errors import ErroDocumento
from ingestion.schemas import ErroResposta

router = APIRouter(
    prefix="/fontes",
    tags=["fontes"],
    responses={c: {"model": ErroResposta} for c in (404, 502)},
)


@lru_cache(maxsize=1)
def fontes_dep() -> Fontes:
    return Fontes()


FontesDep = Annotated[Fontes, Depends(fontes_dep)]
Busca = Annotated[str | None, Query(max_length=120, description="Palavras, na língua da fonte.")]


class FonteResumo(BaseModel):
    id: str
    nome: str
    tipo: Tipo
    origem: str
    idioma: str


class ItensDeVarias(BaseModel):
    itens: list[Item]
    falhas: dict[str, str]


def _desconhecida(fonte_id: str) -> ErroDocumento:
    return ErroDocumento(404, "source_not_found", f"Fonte desconhecida: {fonte_id[:60]}.")


def _indisponivel(erro: ErroDeFonte) -> ErroDocumento:
    return ErroDocumento(502, "source_unavailable", f"Fonte indisponível: {erro}.")


@router.get("", summary="O catálogo das fontes")
def listar(tipo: Tipo | None = None) -> list[FonteResumo]:
    return [
        FonteResumo(id=f.id, nome=f.nome, tipo=f.tipo, origem=f.origem, idioma=f.idioma)
        for f in FONTES.values()
        if tipo in (None, f.tipo)
    ]


@router.get("/busca", summary="Busca em várias fontes ao mesmo tempo")
def buscar(
    servico: FontesDep,
    q: Annotated[str, Query(min_length=2, max_length=120)],
    tipo: Tipo | None = None,
    fonte: Annotated[list[str] | None, Query(max_length=50)] = None,
    limite: Annotated[int, Query(ge=1, le=100)] = 50,
) -> ItensDeVarias:
    try:
        achado = servico.buscar(q, tipo=tipo, fontes=fonte, limite=limite)
    except FonteDesconhecida as erro:
        raise _desconhecida(str(erro)) from erro
    return ItensDeVarias(itens=achado.itens, falhas=achado.falhas)


@router.get("/{fonte_id}/itens", summary="As publicações de uma fonte")
def itens(
    servico: FontesDep,
    fonte_id: str,
    q: Busca = None,
    limite: Annotated[int, Query(ge=1, le=100)] = 20,
) -> list[Item]:
    try:
        return servico.itens(fonte_id, q=q, limite=limite)
    except FonteDesconhecida as erro:
        raise _desconhecida(fonte_id) from erro
    except ErroDeFonte as erro:
        raise _indisponivel(erro) from erro


@router.get("/{fonte_id}/serie", summary="Uma série de dados por ano")
def serie(
    servico: FontesDep,
    fonte_id: str,
    pais: Annotated[str, Query(pattern=r"^[A-Za-z]{3}$", description="ISO de três letras")],
    indicador: Annotated[str, Query(pattern=r"^[A-Za-z0-9.]{2,40}$")],
    de: Annotated[int, Query(ge=1960, le=2100)] = 1990,
    ate: Annotated[int, Query(ge=1960, le=2100)] = 2024,
) -> list[Ponto]:
    try:
        return servico.serie(fonte_id, pais=pais, indicador=indicador, de=de, ate=ate)
    except FonteDesconhecida as erro:
        raise _desconhecida(fonte_id) from erro
    except ErroDeFonte as erro:
        raise _indisponivel(erro) from erro
