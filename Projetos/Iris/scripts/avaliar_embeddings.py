"""Compara modelos de embedding (e um rerank) no conjunto tests/fixtures/recuperacao_pt_en_es.json.

Mede, para cada modelo: acerto no 1º lugar (R@1), no top 3 (R@3), MRR, separado por idioma da
pergunta e para perguntas em idioma diferente do trecho (cruzadas); tempo de carga e de codificação.
Baixa os modelos do Hugging Face na primeira vez (não roda nos testes automáticos).

    uv run python scripts/avaliar_embeddings.py [modelo ...] [--rerank MODELO]
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parents[1]
DADOS = json.loads((RAIZ / "tests/fixtures/recuperacao_pt_en_es.json").read_text("utf-8"))

# --longo: põe o fato depois de ~150 palavras de contexto genérico (igual em todos os trechos), como
# num trecho de PDF de ~900 caracteres em que o fato não está no começo. Mede o corte por tamanho.
CONTEXTO_GENERICO = {
    "pt": "Este relatório reúne a cobertura internacional da semana, com análises de "
    "especialistas, "
    "dados de organismos multilaterais e declarações oficiais de governos de diferentes regiões. "
    "Os temas acompanhados incluem comércio, segurança, energia, migração e meio ambiente, além de "
    "mudanças nas alianças regionais e nas instituições de governança global. ",
    "en": "This report gathers the week's international coverage, with expert analysis, data from "
    "multilateral bodies and official statements from governments in different regions. The topics "
    "followed include trade, security, energy, migration and the environment, as well as shifts in "
    "regional alliances and in global governance institutions. ",
    "es": "Este informe reúne la cobertura internacional de la semana, con análisis de expertos, "
    "datos de organismos multilaterales y declaraciones oficiales de gobiernos de distintas "
    "regiones. Los "
    "temas seguidos incluyen comercio, seguridad, energía, migración y medio ambiente, además de "
    "cambios en las alianzas regionales y en las instituciones de gobernanza global. ",
}

PREFIXOS = {  # modelos E5 precisam dos prefixos com que foram treinados
    "intfloat/multilingual-e5-small": ("query: ", "passage: "),
    "intfloat/multilingual-e5-base": ("query: ", "passage: "),
}


def metricas(ordens: list[list[str]]) -> dict[str, float]:
    r1 = r3 = mrr = 0.0
    for pergunta, ordem in zip(DADOS["perguntas"], ordens, strict=True):
        pos = ordem.index(pergunta["relevante"]) + 1
        r1 += pos == 1
        r3 += pos <= 3
        mrr += 1 / pos
    n = len(ordens)
    return {"R@1": r1 / n, "R@3": r3 / n, "MRR": mrr / n}


def resumo(ordens: list[list[str]]) -> dict[str, dict[str, float]]:
    idioma_do = {t["id"]: t["idioma"] for t in DADOS["trechos"]}
    grupos: dict[str, list[int]] = {"todas": list(range(len(ordens)))}
    for i, p in enumerate(DADOS["perguntas"]):
        grupos.setdefault(p["idioma"], []).append(i)
        if idioma_do[p["relevante"]] != p["idioma"]:
            grupos.setdefault("cruzadas", []).append(i)
    saida = {}
    for nome, idx in grupos.items():
        global_ = DADOS["perguntas"]
        DADOS["perguntas"] = [global_[i] for i in idx]
        saida[f"{nome} ({len(idx)})"] = metricas([ordens[i] for i in idx])
        DADOS["perguntas"] = global_
    return saida


def avaliar(nome: str, rerank: str | None) -> dict:
    from sentence_transformers import CrossEncoder, SentenceTransformer

    q_pre, p_pre = PREFIXOS.get(nome, ("", ""))
    t0 = time.perf_counter()
    modelo = SentenceTransformer(nome, device="cpu")
    carga = time.perf_counter() - t0
    ids = [t["id"] for t in DADOS["trechos"]]
    textos = [p_pre + t["texto"] for t in DADOS["trechos"]]
    perguntas = [q_pre + p["texto"] for p in DADOS["perguntas"]]
    t0 = time.perf_counter()
    vt = modelo.encode(textos, normalize_embeddings=True, batch_size=32)
    vp = modelo.encode(perguntas, normalize_embeddings=True, batch_size=32)
    codificacao = time.perf_counter() - t0
    sim = vp @ vt.T
    ordens = [[ids[j] for j in np.argsort(-linha)] for linha in sim]
    saida = {
        "modelo": nome,
        "dimensao": modelo.get_sentence_embedding_dimension(),
        "parametros_milhoes": round(sum(p.numel() for p in modelo.parameters()) / 1e6),
        "carga_s": round(carga, 2),
        "ms_por_texto": round(1000 * codificacao / (len(textos) + len(perguntas)), 1),
        "metricas": resumo(ordens),
    }
    if rerank:
        ce = CrossEncoder(rerank, device="cpu")
        t0 = time.perf_counter()
        reordens = []
        for p, ordem in zip(DADOS["perguntas"], ordens, strict=True):
            topo = ordem[:10]
            texto_de = {t["id"]: t["texto"] for t in DADOS["trechos"]}
            notas = ce.predict([(p["texto"], texto_de[i]) for i in topo])
            reordens.append([topo[j] for j in np.argsort(-notas)] + ordem[10:])
        saida["rerank"] = {
            "modelo": rerank,
            "parametros_milhoes": round(sum(p.numel() for p in ce.model.parameters()) / 1e6),
            "ms_por_pergunta_top10": round(1000 * (time.perf_counter() - t0) / len(reordens), 1),
            "metricas": resumo(reordens),
        }
    return saida


if __name__ == "__main__":
    args = sys.argv[1:]
    if "--longo" in args:
        args.remove("--longo")
        for t in DADOS["trechos"]:
            t["texto"] = CONTEXTO_GENERICO[t["idioma"]] * 2 + t["texto"]
    rerank = None
    if "--rerank" in args:
        i = args.index("--rerank")
        rerank = args[i + 1]
        del args[i : i + 2]
    for nome in args or ["intfloat/multilingual-e5-small"]:
        print(json.dumps(avaliar(nome, rerank), ensure_ascii=False, indent=1))
