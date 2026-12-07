"""Avalia a busca no acervo (Fase 7, passo 5): recall@k e MRR no conjunto
tests/fixtures/avaliacao_acervo.json, sobre a amostra de domínio público já importada.

    IRIS_AVAL_URL=postgresql+psycopg://... uv run python scripts/avaliar_acervo.py

Só LÊ o banco (não apaga nem grava nada): ele precisa ter os 7 documentos do manifesto
data/acervo-inicial/acervo.jsonl importados com embeddings (python -m acervo.importar).
Compara "antes" (só BM25, a busca sem modelos) com "depois" (BM25 + e5 + RRF + rerank) e mede a
recuperação adaptativa. Não chama LLM: custo US$ 0.
"""

from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path
from statistics import mean

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))

DADOS = RAIZ / "tests/fixtures/avaliacao_acervo.json"
KS = (1, 4, 8, 10)


def posicao(pergunta: dict, achados: list[tuple[str, int]]) -> int | None:
    """Posição (1..n) do primeiro trecho esperado entre os achados (título, ordinal)."""
    esperados = set(pergunta["ordinais"])
    for i, (titulo, ordinal) in enumerate(achados, start=1):
        if titulo.startswith(pergunta["doc"]) and ordinal in esperados:
            return i
    return None


def medir(posicoes: list[int | None]) -> dict:
    m = {f"recall@{k}": round(mean(1 if p and p <= k else 0 for p in posicoes), 3) for k in KS}
    m["mrr"] = round(mean(1 / p if p else 0 for p in posicoes), 3)
    return m


def main() -> None:
    from sqlalchemy import create_engine, select
    from sqlalchemy.orm import sessionmaker

    from database.models import Source, SourceChunk
    from rag import busca
    from rag.modelos_locais import EmbeddingsLocais, ReranqueadorLocal

    url = os.environ.get("IRIS_AVAL_URL")
    if not url:
        raise SystemExit("Defina IRIS_AVAL_URL (banco com a amostra do acervo; só é lido).")
    perguntas = json.loads(DADOS.read_text("utf-8"))["perguntas"]
    emb = EmbeddingsLocais("intfloat/multilingual-e5-base", dimensao=768)
    rr = ReranqueadorLocal("cross-encoder/mmarco-mMiniLMv2-L12-H384-v1")
    fabrica = sessionmaker(bind=create_engine(url))
    configs = {
        "antes: lexical (BM25)": {"embeddings": None, "reranqueador": None},
        "hibrida (BM25+e5, RRF)": {"embeddings": emb, "reranqueador": None},
        "depois: hibrida + rerank": {"embeddings": emb, "reranqueador": rr},
    }
    saida: dict = {"perguntas": len(perguntas), "configs": {}, "erros_depois": []}
    with fabrica() as s:
        linhas = s.execute(
            select(SourceChunk.id, Source.title, SourceChunk.ordinal).join(
                Source, Source.id == SourceChunk.source_id
            )
        ).all()
        onde = {cid: (titulo, ordinal) for cid, titulo, ordinal in linhas}
        saida["trechos_na_base"] = len(onde)
        busca.buscar(s, "aquecimento", embeddings=emb, reranqueador=rr, k=4)  # carrega modelos
        for nome, cfg in configs.items():
            pos, ms = [], []
            for p in perguntas:
                t = time.perf_counter()
                r = busca.buscar(s, p["texto"], k=10, **cfg)
                ms.append((time.perf_counter() - t) * 1000)
                pos.append(posicao(p, [onde[x.chunk_id] for x in r]))
                if nome.startswith("depois") and (pos[-1] is None or pos[-1] > 4):
                    saida["erros_depois"].append({"id": p["id"], "posicao": pos[-1]})
            saida["configs"][nome] = medir(pos) | {"ms_medio": round(mean(ms))}

        pos, ks = [], []
        for p in perguntas:
            rec = busca.recuperar(s, p["texto"], embeddings=emb, reranqueador=rr)
            ks.append(rec.k_usado)
            pos.append(posicao(p, [onde[x.chunk_id] for x in rec.resultados]))
        saida["adaptativa (k 4→16, máx. 2 por fonte)"] = {
            "esperado_presente": f"{sum(p is not None for p in pos)}/{len(pos)}",
            "k_medio": round(mean(ks), 2),
        }
    print(json.dumps(saida, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
