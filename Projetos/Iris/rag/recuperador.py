"""`BaseRetriever` da LangChain sobre a busca híbrida da base única: permite usar o RAG da Iris em
qualquer cadeia (LCEL) ou agente da LangChain, devolvendo `Document`s com a procedência nos
metadados."""

from __future__ import annotations

from typing import Any

from langchain_core.callbacks import CallbackManagerForRetrieverRun
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from langchain_core.retrievers import BaseRetriever
from sqlalchemy.orm import Session, sessionmaker

from rag.busca import Filtros, Resultado, recuperar


def para_documento(r: Resultado) -> Document:
    return Document(
        page_content=r.texto,
        metadata={
            "chunk_id": r.chunk_id,
            "fonte_id": str(r.fonte_id),
            "article_id": str(r.fonte_id),  # compatibilidade (antes só havia notícias)
            "tipo": r.tipo,
            "titulo": r.titulo,
            "veiculo": r.veiculo,
            "url": r.url,
            "publicada_em": r.publicada_em.isoformat() if r.publicada_em else None,
            "pagina": r.pagina,
            "idioma": r.idioma,
            "paises": r.paises,
            "inicio": r.inicio,
            "fim": r.fim,
            "pontuacao_rrf": r.pontuacao,
            "nota_rerank": r.nota_rerank,
            "buscas": r.origens,
        },
    )


class RecuperadorHibrido(BaseRetriever):
    """Recuperação adaptativa da base única (PDFs e notícias), com filtros e rerank opcionais."""

    fabrica_de_sessoes: Any  # sessionmaker[Session]; Any porque o pydantic não valida o tipo
    embeddings: Embeddings | None = None
    reranqueador: Any = None
    filtros: Filtros | None = None
    k: int = 8  # máximo de trechos
    k_inicial: int = 4
    max_por_fonte: int | None = 2

    model_config = {"arbitrary_types_allowed": True}

    def _get_relevant_documents(
        self, query: str, *, run_manager: CallbackManagerForRetrieverRun
    ) -> list[Document]:
        fabrica: sessionmaker[Session] = self.fabrica_de_sessoes
        with fabrica() as sessao:
            rec = recuperar(
                sessao,
                query,
                embeddings=self.embeddings,
                reranqueador=self.reranqueador,
                filtros=self.filtros,
                k_inicial=min(self.k_inicial, self.k),
                k_maximo=self.k,
                max_por_fonte=self.max_por_fonte,
            )
            return [para_documento(r) for r in rec.resultados]
