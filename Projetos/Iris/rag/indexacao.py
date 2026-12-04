"""Indexa uma matéria: segmenta, gera os embeddings em lote e grava os trechos."""

from __future__ import annotations

from langchain_core.embeddings import Embeddings
from sqlalchemy.orm import Session

from database.models import DIMENSAO_DOS_VETORES, EtapaStatus, NewsArticle, NewsChunk
from rag.segmentacao import VERSAO, segmentar, texto_da_materia


class DimensaoIncompativel(ValueError):
    pass


def indexar(
    sessao: Session,
    artigo: NewsArticle,
    embeddings: Embeddings | None,
    *,
    modelo: str,
    dimensao: int,
) -> list[NewsChunk]:
    """Cria os trechos do artigo. Sem `embeddings` (sem chave), os trechos entram só na busca
    lexical e o artigo fica `skipped` na indexação vetorial; pode ser reindexado depois."""
    if embeddings is not None and dimensao != DIMENSAO_DOS_VETORES:
        raise DimensaoIncompativel(
            f"EMBEDDING_DIM={dimensao}, mas a coluna do banco tem {DIMENSAO_DOS_VETORES}."
        )
    texto = texto_da_materia(artigo.title, artigo.excerpt)
    trechos = segmentar(texto)
    vetores: list[list[float] | None] = [None] * len(trechos)
    if embeddings is not None and trechos:
        vetores = list(embeddings.embed_documents([t.texto for t in trechos]))
        if any(len(v) != dimensao for v in vetores):
            raise DimensaoIncompativel("O modelo devolveu vetores de outra dimensão.")

    linhas = [
        NewsChunk(
            article_id=artigo.id,
            ordinal=t.ordem,
            text=t.texto,
            start_char=t.inicio,
            end_char=t.fim,
            text_sha256=t.sha256,
            splitter_version=VERSAO,
            embedding=v,
            embedding_model=modelo if v is not None else None,
            embedding_dim=dimensao if v is not None else None,
        )
        for t, v in zip(trechos, vetores, strict=True)
    ]
    sessao.add_all(linhas)
    artigo.index_status = (
        EtapaStatus.CONCLUIDA.value if embeddings is not None else EtapaStatus.IGNORADA.value
    )
    sessao.flush()
    return linhas
