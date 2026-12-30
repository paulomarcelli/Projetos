"""Indexa a base única pela linha de comando: registra os PDFs concluídos que ainda não são fonte e
indexa as fontes pendentes, as que falharam e as de outra versão do pipeline (rode uma vez depois de
uma atualização que mude a leitura de países, temas ou idioma). Incremental: o que não mudou não é
refeito, e os vetores do mesmo texto são aproveitados.

    uv run python -m rag.indexar            # até 1000 fontes
    uv run python -m rag.indexar --limite 50

Roda os embeddings locais (CPU). Não chama LLM e não gasta créditos de API.
"""

from __future__ import annotations

import argparse
import logging
import sys

from database.session import build_engine, build_session_factory
from rag.base import indexar_pendentes
from rag.modelos_locais import embeddings_locais_ou_nada
from shared.config import get_settings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m rag.indexar", description=__doc__)
    parser.add_argument("--limite", type=int, default=1000, help="máximo de fontes nesta rodada")
    args = parser.parse_args(argv)
    if args.limite < 1:
        parser.error("--limite deve ser pelo menos 1")
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

    settings = get_settings()
    engine = build_engine(settings)
    if engine is None:
        print("DATABASE_URL não está configurada.", file=sys.stderr)
        return 2
    embeddings = embeddings_locais_ou_nada(settings)
    if embeddings is None:
        print("Embeddings desligados: os trechos entram só na busca por palavras (BM25).")
    contagem = indexar_pendentes(
        build_session_factory(engine),
        embeddings,
        modelo=settings.embedding_model,
        dimensao=settings.embedding_dim,
        limite=args.limite,
    )
    print(" ".join(f"{k}={v}" for k, v in contagem.items()))
    return 1 if contagem["falhas"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
