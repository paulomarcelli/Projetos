"""`BaseRetriever` da LangChain sobre a busca híbrida: permite usar o RAG da Iris em qualquer cadeia
(LCEL) ou agente da LangChain, devolvendo `Document`s com a procedência nos metadados."""

from __future__ import annotations

from typing import Any

from langchain_core.callbacks import CallbackManagerForRetrieverRun
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from langchain_core.retrievers import BaseRetriever
from sqlalchemy.orm import Session, sessionmaker

from rag.busca import Resultado, buscar


def para_documento(r: Resultado) -> Document:
    return Document(
        page_content=r.texto,
        metadata={
            "chunk_id": r.chunk_id,
            "article_id": str(r.article_id),
            "titulo": r.titulo,
            "veiculo": r.veiculo,
            "url": r.url,
            "publicada_em": r.publicada_em.isoformat() if r.publicada_em else None,
            "pontuacao_rrf": r.pontuacao,
            "buscas": r.origens,
        },
    )


class RecuperadorHibrido(BaseRetriever):
    fabrica_de_sessoes: Any  # sessionmaker[Session]; Any porque o pydantic não valida o tipo
    embeddings: Embeddings | None = None
    k: int = 8

    model_config = {"arbitrary_types_allowed": True}

    def _get_relevant_documents(
        self, query: str, *, run_manager: CallbackManagerForRetrieverRun
    ) -> list[Document]:
        fabrica: sessionmaker[Session] = self.fabrica_de_sessoes
        with fabrica() as sessao:
            return [
                para_documento(r)
                for r in buscar(sessao, query, embeddings=self.embeddings, k=self.k)
            ]
