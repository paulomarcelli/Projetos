"""Embeddings e rerank locais (sentence-transformers em CPU), carregados uma vez por processo.

A API os carrega em segundo plano ao subir (`aquecer`, `RAG_AQUECER`); os comandos, no primeiro uso.

Escolha medida com scripts/avaliar_embeddings.py (38 perguntas pt/en/es, 36 trechos com distratores
difíceis; ver docs/BACKEND.md):
- embeddings `intfloat/multilingual-e5-base` (MIT, 278 M parâmetros, 768 dimensões, até 512
  tokens): com trechos longos, MRR 0,88 sozinho e 0,99 com o rerank; ~39 ms por trecho na CPU.
  Precisa dos prefixos "query: " e "passage: " com que foi treinado.
- rerank `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1` (Apache-2.0, 118 M parâmetros), treinado no
  mMARCO (MS MARCO traduzido, inclui pt e es); ~20 ms por par na CPU.

`EmbeddingsLocais` cumpre a interface `Embeddings` da LangChain, então o resto do código (e o
`RecuperadorHibrido`) não muda.
"""

from __future__ import annotations

import logging
import threading
from typing import Any

from langchain_core.embeddings import Embeddings

from shared.config import Settings

logger = logging.getLogger(__name__)

PREFIXOS = {  # (pergunta, trecho)
    "intfloat/multilingual-e5-small": ("query: ", "passage: "),
    "intfloat/multilingual-e5-base": ("query: ", "passage: "),
    "intfloat/multilingual-e5-large": ("query: ", "passage: "),
}


def _carregar_st(nome: str):  # isolado para os testes trocarem
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(nome, device="cpu")


def _carregar_ce(nome: str):
    from sentence_transformers import CrossEncoder

    return CrossEncoder(nome, device="cpu")


class EmbeddingsLocais(Embeddings):
    def __init__(
        self, nome: str, *, dimensao: int, lote: int = 16, modelo: Any | None = None
    ) -> None:
        self.nome = nome
        self.dimensao = dimensao
        self.lote = lote
        self._modelo = modelo
        self._trava = threading.Lock()
        self._prefixo_pergunta, self._prefixo_trecho = PREFIXOS.get(nome, ("", ""))

    def _st(self):
        with self._trava:
            if self._modelo is None:
                logger.info("Carregando o modelo de embeddings %s", self.nome)
                self._modelo = _carregar_st(self.nome)
            if self._modelo.get_sentence_embedding_dimension() != self.dimensao:
                raise ValueError(
                    f"o modelo {self.nome} gera vetores de outra dimensão "
                    f"({self._modelo.get_sentence_embedding_dimension()} ≠ {self.dimensao})"
                )
            return self._modelo

    def _codificar(self, textos: list[str]) -> list[list[float]]:
        if not textos:
            return []
        vetores = self._st().encode(
            textos, normalize_embeddings=True, batch_size=self.lote, show_progress_bar=False
        )
        return [list(map(float, v)) for v in vetores]

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return self._codificar([self._prefixo_trecho + t for t in texts])

    def embed_query(self, text: str) -> list[float]:
        return self._codificar([self._prefixo_pergunta + text])[0]


class ReranqueadorLocal:
    def __init__(self, nome: str, *, modelo: Any | None = None, lote: int = 16) -> None:
        self.nome = nome
        self.lote = lote
        self._modelo = modelo
        self._trava = threading.Lock()

    def _ce(self):
        with self._trava:
            if self._modelo is None:
                logger.info("Carregando o reranqueador %s", self.nome)
                self._modelo = _carregar_ce(self.nome)
            return self._modelo

    def pontuar(self, pergunta: str, textos: list[str]) -> list[float]:
        """Nota de relevância de cada texto para a pergunta (maior = mais relevante)."""
        if not textos:
            return []
        notas = self._ce().predict(
            [(pergunta, t) for t in textos], batch_size=self.lote, show_progress_bar=False
        )
        return [float(n) for n in notas]


_EMBEDDINGS: dict[tuple, EmbeddingsLocais] = {}
_RERANKS: dict[str, ReranqueadorLocal] = {}
_TRAVA = threading.Lock()


def embeddings_locais_ou_nada(settings: Settings) -> EmbeddingsLocais | None:
    """Uma instância por modelo no processo (o modelo ocupa ~1 GB de memória)."""
    if settings.embeddings_backend == "desligado":
        return None
    chave = (settings.embedding_model, settings.embedding_dim, settings.embedding_batch_size)
    with _TRAVA:
        if chave not in _EMBEDDINGS:
            _EMBEDDINGS[chave] = EmbeddingsLocais(
                settings.embedding_model,
                dimensao=settings.embedding_dim,
                lote=settings.embedding_batch_size,
            )
        return _EMBEDDINGS[chave]


def reranqueador_ou_nada(settings: Settings) -> ReranqueadorLocal | None:
    if settings.rerank_backend == "desligado":
        return None
    with _TRAVA:
        if settings.rerank_model not in _RERANKS:
            _RERANKS[settings.rerank_model] = ReranqueadorLocal(settings.rerank_model)
        return _RERANKS[settings.rerank_model]


def aquecer(settings: Settings) -> threading.Thread | None:
    """Carrega os modelos numa thread. Sem isto, a primeira análise depois de ligar o servidor
    espera o carregamento (de 10 s a quase 1 min). Falha vai para o log; o pedido tenta de novo."""
    embeddings, rerank = embeddings_locais_ou_nada(settings), reranqueador_ou_nada(settings)
    if embeddings is None and rerank is None:
        return None

    def carregar() -> None:
        for carrega in (embeddings and embeddings._st, rerank and rerank._ce):
            try:
                if carrega:
                    carrega()
            except Exception as erro:
                logger.warning("Não deu para carregar um modelo de busca (%s)", type(erro).__name__)

    thread = threading.Thread(target=carregar, name="aquecer-modelos", daemon=True)
    thread.start()
    return thread
