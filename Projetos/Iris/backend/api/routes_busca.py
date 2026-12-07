"""Busca na base documental única (PDFs e notícias): BM25 + vetores + RRF + rerank, com filtros e
recuperação adaptativa.

SEGURANÇA: como os outros endpoints, este NÃO tem autenticação. Não chama LLM (sem custo de API),
mas roda os modelos locais de embeddings e rerank: não exponha a API sem limite de requisições.
"""

from __future__ import annotations

import uuid
from dataclasses import replace
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from backend.api.routes_news import ERROS, SessaoDep, SettingsDep
from daily_intelligence.servicos import embeddings_ou_nada
from graphrag import temporal
from ingestion.errors import ErroDocumento
from rag import busca
from rag.modelos_locais import reranqueador_ou_nada

router = APIRouter(tags=["busca"])


class TrechoDaBase(BaseModel):
    chunk_id: int
    fonte_id: uuid.UUID
    tipo: str
    texto: str
    titulo: str
    veiculo: str
    url: str | None
    publicada_em: datetime | None
    pagina: int | None
    idioma: str | None
    paises: list[str]
    inicio: int
    fim: int
    pontuacao: float
    buscas: list[str]
    nota_rerank: float | None


class RecuperacaoDaBase(BaseModel):
    modo: str
    k_usado: int
    expansoes: int
    evidencia_suficiente: bool
    fontes_distintas: int
    itens: list[TrechoDaBase]
    grafo: list[temporal.AfirmacaoComFonte] | None = Field(
        default=None,
        description=(
            "Com grafo=true: afirmações do grafo temporal dos trechos achados e das entidades "
            "citadas na busca, no mesmo período dos filtros."
        ),
    )


def filtro_invalido(mensagem: str) -> ErroDocumento:
    return ErroDocumento(422, "invalid_filter", mensagem)


def _item(r: busca.Resultado) -> TrechoDaBase:
    return TrechoDaBase(
        chunk_id=r.chunk_id,
        fonte_id=r.fonte_id,
        tipo=r.tipo,
        texto=r.texto,
        titulo=r.titulo,
        veiculo=r.veiculo,
        url=r.url,
        publicada_em=r.publicada_em,
        pagina=r.pagina,
        idioma=r.idioma,
        paises=r.paises,
        inicio=r.inicio,
        fim=r.fim,
        pontuacao=r.pontuacao,
        buscas=r.origens,
        nota_rerank=r.nota_rerank,
    )


@router.get(
    "/search",
    response_model=RecuperacaoDaBase,
    responses=ERROS,
    summary="Busca híbrida na base única (PDFs e notícias), com filtros",
)
def pesquisar_na_base(
    sessao: SessaoDep,
    settings: SettingsDep,
    q: Annotated[str, Query(min_length=2, max_length=300)],
    desde: datetime | None = None,
    ate: datetime | None = None,
    pais: Annotated[list[str], Query(max_length=20, description="ISO alfa-3")] = [],  # noqa: B006
    regiao: Annotated[list[str], Query(max_length=10)] = [],  # noqa: B006
    tema: Annotated[list[str], Query(max_length=10)] = [],  # noqa: B006
    idioma: Annotated[list[str], Query(max_length=10)] = [],  # noqa: B006
    tipo: Annotated[list[str], Query(max_length=2)] = [],  # noqa: B006
    credibilidade_minima: str | None = None,
    k_inicial: Annotated[int | None, Query(ge=1, le=50)] = None,
    k_maximo: Annotated[int | None, Query(ge=1, le=50)] = None,
    grafo: Annotated[bool, Query(description="junta evidências do grafo temporal")] = False,
) -> RecuperacaoDaBase:
    try:
        filtros = busca.Filtros(
            desde=desde,
            ate=ate,
            paises=pais,
            regioes=regiao,
            temas=tema,
            idiomas=idioma,
            tipos=tipo,
            credibilidade_minima=credibilidade_minima,
        )
        inicial = k_inicial or settings.rag_k_inicial
        rec = busca.recuperar(
            sessao,
            q,
            embeddings=embeddings_ou_nada(settings),
            reranqueador=reranqueador_ou_nada(settings),
            filtros=filtros,
            k_inicial=inicial,
            k_maximo=k_maximo or max(settings.rag_k_maximo, inicial),
            max_por_fonte=settings.rag_max_por_fonte,
        )
    except busca.FiltroInvalido as e:
        raise filtro_invalido(str(e)) from None
    evidencias = None
    if grafo:
        evidencias = temporal.evidencias_para_busca(
            sessao,
            q,
            [r.chunk_id for r in rec.resultados],
            desde=filtros.desde,
            ate=filtros.ate,
            # os mesmos filtros dos trechos (menos o período, que no grafo inclui a vigência)
            condicoes_da_fonte=replace(filtros, desde=None, ate=None).condicoes(),
        )
    return RecuperacaoDaBase(
        modo=rec.modo,
        k_usado=rec.k_usado,
        expansoes=rec.expansoes,
        evidencia_suficiente=rec.suficiente,
        fontes_distintas=rec.fontes_distintas,
        itens=[_item(r) for r in rec.resultados],
        grafo=evidencias,
    )
