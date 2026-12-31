"""Avalia a busca em documentos de verdade: recall@k e MRR, sem gravar nada e sem LLM (US$ 0).

    IRIS_AVAL_URL=postgresql+psycopg://... uv run python scripts/avaliar_acervo.py

Dois conjuntos, sobre documentos já importados com embeddings (python -m acervo.importar):
- tests/fixtures/avaliacao_acervo.json: 30 perguntas sobre 7 textos históricos (Avalon/Yale e
  Project Gutenberg). Serviu para escolher as mudanças de 30/12/2026.
- tests/fixtures/avaliacao_atual.json: 34 perguntas sobre temas atuais, em 7 páginas da Wikipédia,
  e 8 sem resposta na base. Serve só para conferir: não calibre por ele.
E um de perguntas abertas, sobre os mesmos documentos, medido no dossiê inteiro:
- tests/fixtures/avaliacao_aberta.json: 30 perguntas sobre o futuro e 16 sem resposta na base, com
  os atores que a interface sugere. Um grupo ajustou a busca; o outro só confere.

Importe os 14 juntos: com uma base de um idioma só, a dificuldade some. Compara as etapas (palavras;
com significado; com rerank) e mede a recuperação adaptativa, a que a análise usa.
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
from pathlib import Path
from statistics import mean

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))

CONJUNTOS = {
    "historicos": RAIZ / "tests/fixtures/avaliacao_acervo.json",
    "atuais": RAIZ / "tests/fixtures/avaliacao_atual.json",
}
ABERTAS = RAIZ / "tests/fixtures/avaliacao_aberta.json"
KS = (1, 4, 8, 10)


def acerta(pergunta: dict, titulo: str, ordinal: int, texto: str = "") -> bool:
    """O trecho é um dos esperados: pelo ordinal ou pela marca (expressão que só ele contém)."""
    if not titulo.startswith(pergunta["doc"]):
        return False
    if marca := pergunta.get("marca"):
        referencia = re.match(r"\s*- [↑\d]", texto)  # a lista de fontes repete os nomes
        return not referencia and bool(re.search(marca, " ".join(texto.split()), re.IGNORECASE))
    return ordinal in pergunta["ordinais"]


def posicao(pergunta: dict, achados: list[tuple]) -> int | None:
    """Posição (1..n) do primeiro trecho esperado entre os achados (título, ordinal[, texto])."""
    for i, achado in enumerate(achados, start=1):
        if acerta(pergunta, *achado):
            return i
    return None


def medir(posicoes: list[int | None]) -> dict:
    m = {f"recall@{k}": round(mean(1 if p and p <= k else 0 for p in posicoes), 3) for k in KS}
    m["mrr"] = round(mean(1 / p if p else 0 for p in posicoes), 3)
    return m


def abertas(sessao, grupo: dict, titulos: set[str], **modelos) -> dict:
    """A análise só sai com dois trechos: em quantas perguntas o dossiê os tem, e de onde."""
    from prospective_engine.dossie import montar
    from prospective_engine.esquema import Delimitacao
    from prospective_engine.motor import MINIMO_DE_ITENS_CITAVEIS as MINIMO

    def trechos(p: dict) -> list[str]:
        horizonte = {"inicio": 2027, "fim": 2035}
        d = Delimitacao(pergunta=p["texto"], horizonte=horizonte, atores=p["atores"])
        return [t.titulo for t in montar(sessao, d, **modelos).trechos]

    com = [p for p in grupo["perguntas"] if any(t.startswith(p["doc"]) for t in titulos)]
    certos, de_outro = [], 0
    for p in com:
        achados = trechos(p)
        certos.append(sum(t.startswith(p["doc"]) for t in achados))
        de_outro += len(achados) - certos[-1]
    sem = [len(trechos(p)) for p in grupo["sem_resposta"]]
    return {
        "com_dois_trechos_do_documento_certo": f"{sum(n >= MINIMO for n in certos)}/{len(com)}",
        "trechos_de_outro_documento": de_outro,
        "sem_resposta_que_viraria_analise": f"{sum(n >= MINIMO for n in sem)}/{len(sem)}",
    }


def main() -> None:
    from sqlalchemy import create_engine, select
    from sqlalchemy.orm import sessionmaker

    from database.models import Source, SourceChunk
    from prospective_engine.dossie import MAX_TRECHOS
    from rag import busca
    from rag.modelos_locais import EmbeddingsLocais, ReranqueadorLocal

    url = os.environ.get("IRIS_AVAL_URL")
    if not url:
        raise SystemExit("Defina IRIS_AVAL_URL (banco com os documentos importados; só é lido).")
    emb = EmbeddingsLocais("intfloat/multilingual-e5-base", dimensao=768)
    rr = ReranqueadorLocal("cross-encoder/mmarco-mMiniLMv2-L12-H384-v1")
    configs = {
        "so palavras (BM25)": {"embeddings": None, "reranqueador": None},
        "palavras e significado": {"embeddings": emb, "reranqueador": None},
        "com rerank": {"embeddings": emb, "reranqueador": rr},
    }
    with sessionmaker(bind=create_engine(url))() as s:
        consulta = select(SourceChunk.id, Source.title, SourceChunk.ordinal, SourceChunk.text)
        juncao = consulta.join(Source, Source.id == SourceChunk.source_id)
        onde = {cid: tuple(resto) for cid, *resto in s.execute(juncao)}
        titulos = {titulo for titulo, *_ in onde.values()}
        busca.buscar(s, "aquecimento", embeddings=emb, reranqueador=rr, k=4)  # carrega modelos

        def pela_analise(texto: str):
            # como em prospective_engine.dossie.montar
            k = busca.JANELA_RERANK
            r = busca.recuperar(s, texto, embeddings=emb, reranqueador=rr, k_inicial=k, k_maximo=k)
            r.resultados = r.resultados[:MAX_TRECHOS]
            return r

        saida: dict = {"trechos_na_base": len(onde)}
        for conjunto, arquivo in CONJUNTOS.items():
            dados = json.loads(arquivo.read_text("utf-8"))
            perguntas = [
                p for p in dados["perguntas"] if any(t.startswith(p["doc"]) for t in titulos)
            ]
            if not perguntas:
                saida[conjunto] = "documentos não importados"
                continue
            r: dict = {"perguntas": len(perguntas)}
            for nome, cfg in configs.items():
                pos, ms = [], []
                for p in perguntas:
                    t = time.perf_counter()
                    achados = busca.buscar(s, p["texto"], k=10, **cfg)
                    ms.append((time.perf_counter() - t) * 1000)
                    pos.append(posicao(p, [onde[x.chunk_id] for x in achados]))
                r[nome] = medir(pos) | {"ms_medio": round(mean(ms))}
            r["fora_dos_4_primeiros"] = [
                p["id"] for p, q in zip(perguntas, pos, strict=True) if not q or q > 4
            ]
            achou = passou = de_outro = 0
            for p in perguntas:
                itens = pela_analise(p["texto"]).resultados
                achou += posicao(p, [onde[x.chunk_id] for x in itens]) is not None
                boas = [onde[x.chunk_id] for x in itens if x.relevante]
                passou += posicao(p, boas) is not None
                de_outro += sum(not titulo.startswith(p["doc"]) for titulo, *_ in boas)
            r["na_analise"] = {
                "trecho_certo_presente": f"{achou}/{len(perguntas)}",
                "trecho_certo_vira_evidencia": f"{passou}/{len(perguntas)}",
                "evidencias_de_outro_documento": de_outro,
            }
            if sem := dados.get("sem_resposta"):
                r["sem_resposta"] = {
                    "perguntas": len(sem),
                    "evidencias_falsas": sum(
                        x.relevante for q in sem for x in pela_analise(q).resultados
                    ),
                }
            saida[conjunto] = r
        dados = json.loads(ABERTAS.read_text("utf-8"))
        for grupo in ("ajuste", "confere"):
            medida = abertas(s, dados[grupo], titulos, embeddings=emb, reranqueador=rr)
            saida[f"abertas_{grupo}"] = medida
    print(json.dumps(saida, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
