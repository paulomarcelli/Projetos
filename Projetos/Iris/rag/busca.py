"""Busca híbrida: vetorial (pgvector, cosseno) + lexical (tsvector), fundidas por RRF.

Reciprocal Rank Fusion (Cormack et al., 2009): pontuação = soma de 1 / (k + posição) em cada lista.
Não depende de as duas pontuações estarem na mesma escala, por isso combina bem cosseno e ts_rank.
"""

from __future__ import annotations

import re
import uuid
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import datetime

from langchain_core.embeddings import Embeddings
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.models import NewsArticle, NewsChunk

K_RRF = 60


@dataclass
class Resultado:
    chunk_id: int
    article_id: uuid.UUID
    texto: str
    titulo: str
    veiculo: str
    url: str
    publicada_em: datetime | None
    pontuacao: float = 0.0
    origens: list[str] = field(default_factory=list)  # "vetorial", "lexical"


def fundir_rrf(
    listas: dict[str, Sequence[int]], *, k: int = K_RRF
) -> list[tuple[int, float, list[str]]]:
    """Recebe {nome_da_busca: [ids em ordem]} e devolve [(id, pontuação, buscas)] em ordem."""
    pontos: dict[int, float] = {}
    vindas: dict[int, list[str]] = {}
    for nome, ids in listas.items():
        for posicao, ident in enumerate(ids, start=1):
            pontos[ident] = pontos.get(ident, 0.0) + 1.0 / (k + posicao)
            vindas.setdefault(ident, []).append(nome)
    ordem = sorted(pontos, key=lambda i: (-pontos[i], i))
    return [(i, pontos[i], vindas[i]) for i in ordem]


_TERMO = re.compile(r"\w+", re.UNICODE)


def termos(pergunta: str) -> list[str]:
    """Palavras da pergunta, só letras e números (seguras para `to_tsquery`), sem repetição."""
    vistos: list[str] = []
    for p in _TERMO.findall(pergunta.casefold()):
        if len(p) > 2 and p not in vistos:
            vistos.append(p)
    return vistos[:12]


def _filtros(consulta, desde: datetime | None, veiculos: Sequence[str] | None):
    if desde is not None:
        consulta = consulta.where(
            func.coalesce(NewsArticle.published_at, NewsArticle.collected_at) >= desde
        )
    if veiculos:
        consulta = consulta.where(NewsArticle.outlet.in_(list(veiculos)))
    return consulta


def buscar(
    sessao: Session,
    pergunta: str,
    *,
    embeddings: Embeddings | None,
    k: int = 8,
    candidatos: int = 30,
    desde: datetime | None = None,
    veiculos: Sequence[str] | None = None,
) -> list[Resultado]:
    base = select(NewsChunk.id).join(NewsArticle, NewsArticle.id == NewsChunk.article_id)
    listas: dict[str, list[int]] = {}

    def lexical(consulta_ts) -> list[int]:
        comando = _filtros(
            base.where(NewsChunk.tsv.op("@@")(consulta_ts))
            .order_by(func.ts_rank_cd(NewsChunk.tsv, consulta_ts).desc(), NewsChunk.id)
            .limit(candidatos),
            desde,
            veiculos,
        )
        return list(sessao.scalars(comando))

    # Primeiro todos os termos (E); se vier pouco, completa com qualquer termo (OU), depois.
    achados = lexical(func.websearch_to_tsquery("simple", pergunta))
    palavras = termos(pergunta)
    if len(achados) < k and len(palavras) > 1:
        ou = lexical(func.to_tsquery("simple", " | ".join(palavras)))
        achados += [i for i in ou if i not in set(achados)]
    listas["lexical"] = achados[:candidatos]

    if embeddings is not None:
        vetor = embeddings.embed_query(pergunta)
        vetorial = _filtros(
            base.where(NewsChunk.embedding.is_not(None))
            .order_by(NewsChunk.embedding.cosine_distance(vetor), NewsChunk.id)
            .limit(candidatos),
            desde,
            veiculos,
        )
        listas["vetorial"] = list(sessao.scalars(vetorial))

    fundidos = fundir_rrf(listas)[:k]
    if not fundidos:
        return []
    ids = [i for i, _, _ in fundidos]
    linhas = sessao.execute(
        select(NewsChunk, NewsArticle)
        .join(NewsArticle, NewsArticle.id == NewsChunk.article_id)
        .where(NewsChunk.id.in_(ids))
    ).all()
    por_id = {c.id: (c, a) for c, a in linhas}
    resultados = []
    for ident, pontos, origens in fundidos:
        chunk, artigo = por_id[ident]
        resultados.append(
            Resultado(
                chunk_id=chunk.id,
                article_id=artigo.id,
                texto=chunk.text,
                titulo=artigo.title,
                veiculo=artigo.outlet,
                url=artigo.url,
                publicada_em=artigo.published_at,
                pontuacao=pontos,
                origens=origens,
            )
        )
    return resultados
