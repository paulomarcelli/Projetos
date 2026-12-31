"""Avalia a busca da base única (BM25 + e5-base + RRF + rerank + adaptativa) no conjunto
tests/fixtures/recuperacao_pt_en_es.json, num banco de TESTE (é apagado).

    IRIS_TEST_DATABASE_URL=postgresql+psycopg://... uv run python scripts/avaliar_busca.py [--longo]

Cada trecho do conjunto vira uma notícia (fonte própria). Mede MRR, acerto@1 e recall@4 por
configuração e idioma, o k médio da recuperação adaptativa e o tempo por pergunta. Depois mede o
limiar do rerank: quantos trechos relevantes e quantos distratores passam, no conjunto e em
tests/fixtures/perguntas_prospectivas.json (perguntas sobre o futuro, como o dossiê as busca).
Não chama LLM.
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

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from sqlalchemy import create_engine, text  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

import rag.base as base  # noqa: E402
from database.models import NewsArticle  # noqa: E402
from prospective_engine.dossie import da_busca  # noqa: E402
from rag import busca  # noqa: E402
from rag.modelos_locais import EmbeddingsLocais, ReranqueadorLocal  # noqa: E402
from rag.pergunta import nucleo  # noqa: E402

DADOS = json.loads((RAIZ / "tests/fixtures/recuperacao_pt_en_es.json").read_text("utf-8"))
PROSPECTIVAS = json.loads((RAIZ / "tests/fixtures/perguntas_prospectivas.json").read_text("utf-8"))
sys.path.insert(0, str(RAIZ / "scripts"))
from avaliar_embeddings import CONTEXTO_GENERICO  # noqa: E402


def preparar(url: str):
    cfg = Config(str(RAIZ / "alembic.ini"))
    cfg.set_main_option("script_location", str(RAIZ / "database" / "migrations"))
    cfg.attributes["database_url"] = url
    command.upgrade(cfg, "head")
    eng = create_engine(url)
    with eng.begin() as conn:
        conn.execute(text("DELETE FROM documents; TRUNCATE news_articles, sources CASCADE"))
    return sessionmaker(bind=eng, expire_on_commit=False)


def corpo(t: dict, longo: bool) -> str:
    return (CONTEXTO_GENERICO[t["idioma"]] + t["texto"]) if longo else t["texto"]


def indexar(fabrica, trechos: list[dict], longo: bool, emb) -> dict[str, str]:
    """{id da fonte: id do trecho}"""
    por_fonte: dict[str, str] = {}
    with fabrica() as s:
        for t in trechos:
            a = NewsArticle(
                url=f"https://aval.example/{t['id']}",
                canonical_url=f"https://aval.example/{t['id']}",
                title=f"Nota {t['id']}",
                outlet="aval.example",
                origin="rss",
                excerpt=corpo(t, longo),
                language=t["idioma"],
            )
            s.add(a)
            s.flush()
            por_fonte[str(a.id)] = t["id"]
            base.indexar_fonte(s, base.registrar_noticia(s, a), emb, modelo=emb.nome, dimensao=768)
        s.commit()
    return por_fonte


def passam(rr, perguntas: list[dict], trechos: list[dict], longo: bool) -> dict:
    """Quantos relevantes e quantos distratores passam do limiar, com todos os pares pontuados."""
    relevantes, distratores = [], []
    for p in perguntas:
        consulta = " ".join([nucleo(p["texto"]), *p.get("atores", [])])
        certos = p.get("relevantes") or [p["relevante"]]
        notas = rr.pontuar(consulta, [corpo(t, longo) for t in trechos])
        for t, nota in zip(trechos, notas, strict=True):
            if t["id"] in certos:
                relevantes.append(nota >= busca.LIMIAR_RERANK)
            elif t["id"] not in p.get("aceitaveis", []):
                distratores.append(nota >= busca.LIMIAR_RERANK)
    return {
        "relevantes": f"{sum(relevantes)}/{len(relevantes)}",
        "distratores": f"{sum(distratores)}/{len(distratores)}",
    }


def prospectivas(sessao, emb, rr, por_fonte: dict[str, str]) -> dict:
    """As mesmas perguntas pela recuperação adaptativa, como o dossiê chama: o que a busca aprova e
    o que fica no dossiê, com os trechos que quase passaram."""
    achou, alheios, suficientes = [0, 0], [0, 0], 0
    for p in PROSPECTIVAS["perguntas"]:
        consulta = " ".join([nucleo(p["texto"]), *p["atores"]])
        k = busca.JANELA_RERANK
        rec = busca.recuperar(
            sessao, consulta, embeddings=emb, reranqueador=rr, k_inicial=k, k_maximo=k
        )
        aprovados = [r for r in rec.resultados if r.relevante]
        for i, trechos in enumerate((aprovados, da_busca(rec, p["atores"]))):
            ids = {por_fonte[str(r.fonte_id)] for r in trechos}
            achou[i] += len(ids & set(p["relevantes"]))
            alheios[i] += len(ids - set(p["relevantes"]) - set(p["aceitaveis"]))
        suficientes += rec.suficiente
    total = sum(len(p["relevantes"]) for p in PROSPECTIVAS["perguntas"])
    return {
        "relevantes": f"{achou[0]}/{total}",
        "alheios": alheios[0],
        "suficientes": f"{suficientes}/{len(PROSPECTIVAS['perguntas'])}",
        "no_dossie": {"relevantes": f"{achou[1]}/{total}", "alheios": alheios[1]},
    }


def main() -> None:
    url = os.environ.get("IRIS_TEST_DATABASE_URL")
    if not url:
        raise SystemExit("Defina IRIS_TEST_DATABASE_URL (banco de teste; ele é apagado).")
    longo = "--longo" in sys.argv
    emb = EmbeddingsLocais("intfloat/multilingual-e5-base", dimensao=768)
    rr = ReranqueadorLocal("cross-encoder/mmarco-mMiniLMv2-L12-H384-v1")
    t0 = time.perf_counter()
    fabrica = preparar(url)
    por_fonte = indexar(fabrica, DADOS["trechos"], longo, emb)
    print(f"indexação de {len(por_fonte)} trechos: {time.perf_counter() - t0:.1f} s")

    configs = {
        "lexical (BM25)": {"embeddings": None, "reranqueador": None},
        "hibrida (BM25+e5, RRF)": {"embeddings": emb, "reranqueador": None},
        "hibrida + rerank": {"embeddings": emb, "reranqueador": rr},
    }
    saida = {"longo": longo, "configs": {}}
    with fabrica() as s:
        busca.buscar(s, "aquecimento", embeddings=emb, reranqueador=rr, k=4)  # carrega modelos
        for nome, cfg in configs.items():
            linhas = []
            for p in DADOS["perguntas"]:
                t = time.perf_counter()
                r = busca.buscar(s, p["texto"], k=10, **cfg)
                ms = (time.perf_counter() - t) * 1000
                ordem = [por_fonte[str(x.fonte_id)] for x in r]
                pos = ordem.index(p["relevante"]) + 1 if p["relevante"] in ordem else None
                linhas.append((p["idioma"], pos, ms))
            saida["configs"][nome] = resumo(linhas)

        ks, achou, ms_ad = [], [], []
        for p in DADOS["perguntas"]:
            t = time.perf_counter()
            rec = busca.recuperar(
                s, p["texto"], embeddings=emb, reranqueador=rr, k_inicial=4, k_maximo=16
            )
            ms_ad.append((time.perf_counter() - t) * 1000)
            ks.append(rec.k_usado)
            achou.append(p["relevante"] in [por_fonte[str(x.fonte_id)] for x in rec.resultados])
        saida["adaptativa"] = {
            "k_medio": round(mean(ks), 2),
            "k_4": ks.count(4),
            "k_8": ks.count(8),
            "k_16": ks.count(16),
            "relevante_presente": f"{sum(achou)}/{len(achou)}",
            "ms_medio": round(mean(ms_ad)),
        }
    todos = DADOS["trechos"] + PROSPECTIVAS["trechos"]
    saida["limiar"] = {
        "conjunto": passam(rr, DADOS["perguntas"], DADOS["trechos"], longo),
        "prospectivas": passam(rr, PROSPECTIVAS["perguntas"], todos, longo),
    }
    por_fonte |= indexar(fabrica, PROSPECTIVAS["trechos"], longo, emb)
    with fabrica() as s:
        saida["prospectivas"] = prospectivas(s, emb, rr, por_fonte)
    print(json.dumps(saida, ensure_ascii=False, indent=2))


def resumo(linhas) -> dict:
    def m(sel):
        return {
            "mrr": round(mean(1 / p if p else 0 for _, p, _ in sel), 3),
            "acerto@1": round(mean(1 if p == 1 else 0 for _, p, _ in sel), 3),
            "recall@4": round(mean(1 if p and p <= 4 else 0 for _, p, _ in sel), 3),
        }

    saida = {"todas": m(linhas) | {"ms_medio": round(mean(x for *_, x in linhas))}}
    for idioma in ("pt", "en", "es"):
        saida[idioma] = m([x for x in linhas if x[0] == idioma])
    return saida


if __name__ == "__main__":
    main()
