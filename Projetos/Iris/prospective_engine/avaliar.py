"""Avaliação do motor prospectivo com casos reais da base (prospective_engine/casos_avaliacao.json).

    python -m prospective_engine.avaliar --estimar                 # dossiê e custo de cada caso
    python -m prospective_engine.avaliar --teto-usd 1 --saida DIR  # gera e mede todos
    python -m prospective_engine.avaliar --caso sudao --saida DIR  # só um caso

Antes de chamar, soma o custo MÁXIMO de todos os casos (preço de pico, saída máxima): se passar do
teto, nada é chamado (código 2). Cada análise também tem o teto por análise do motor.
Em `--saida` ficam a análise de cada caso (`<id>.json`) e `avaliacao.json` com as métricas.

Métricas (por regra, sem outro modelo como juiz): estado e se bate com o esperado; afirmações por
tipo; citações (todas conferidas literalmente no código); fatos sem citação (tem de ser 0); textos
com probabilidade em número (tem de ser 0); por cenário, evidências a favor e contra, marcos e
sinais; a maior semelhança entre as narrativas (palavras em comum; perto de 1 = cenários
repetidos); o que a versão 4 acrescentou (acontecimentos com data, influências, posições, opções e o
veredito de cada uma, curinga) e o que as contas acharam (`calculo.py`: tensões em cada futuro e
conferências do método que não passaram); descartes da validação; tokens, custo e tempo.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from dataclasses import asdict, dataclass
from itertools import combinations
from pathlib import Path

from prospective_engine import calculo
from prospective_engine.esquema import AnaliseProspectiva, Delimitacao, textos_com_probabilidade
from prospective_engine.motor import TETO_PADRAO_USD, MotorProspectivo
from prospective_engine.validacao import ErroDeAnalise, cenarios_sem_sinal_proprio

CASOS = Path(__file__).with_name("casos_avaliacao.json")
TETO_DA_AVALIACAO_USD = 1.0
_PALAVRA = re.compile(r"\w{4,}")


@dataclass(frozen=True)
class Caso:
    id: str
    delimitacao: Delimitacao
    espera: str  # suficiente | fina | vazia


def carregar_casos(caminho: Path = CASOS) -> list[Caso]:
    dados = json.loads(Path(caminho).read_text("utf-8"))
    casos = []
    for c in dados["casos"]:
        if c["espera"] not in ("suficiente", "fina", "vazia"):
            raise ValueError(f"{c['id']}: espera inválida")
        d = Delimitacao(**{k: c[k] for k in ("pergunta", "horizonte", "regiao", "atores")})
        casos.append(Caso(c["id"], d, c["espera"]))
    return casos


def _afirmacoes(valor):
    if isinstance(valor, dict):
        if "tipo" in valor and "texto" in valor and "citacoes" in valor:
            yield valor
        for item in valor.values():
            yield from _afirmacoes(item)
    elif isinstance(valor, list):
        for item in valor:
            yield from _afirmacoes(item)


def _semelhanca(a: str, b: str) -> float:
    x, y = set(_PALAVRA.findall(a.casefold())), set(_PALAVRA.findall(b.casefold()))
    return len(x & y) / len(x | y) if x | y else 0.0


def medir_rival(analise: AnaliseProspectiva) -> dict | None:
    """O que a segunda leitura acrescentou. Discordar não é mérito por si: se ela discorda sempre,
    ou nunca, não informa; e o futuro que "faltou" precisa ser lido por uma pessoa."""
    x = analise.leitura_rival
    if x is None:
        return None
    pares = {f.parecido_com for f in x.futuros if f.parecido_com}
    return {
        "comparada": x.comparada,
        "outra_incerteza": x.comparada and x.incerteza_igual_a is None,
        "futuros": len(x.futuros),
        "futuros_que_faltavam": [
            f.nome for f in x.futuros if x.comparada and f.parecido_com is None
        ],
        "cenarios_sem_par": [
            c.papel for c in analise.cenarios if x.comparada and c.papel not in pares
        ],
    }


def medir(analise: AnaliseProspectiva, *, espera: str) -> dict:
    dados = analise.model_dump(mode="json")
    afirmacoes = list(_afirmacoes(dados))
    por_tipo = {t: 0 for t in ("fato", "inferencia", "hipotese")}
    for a in afirmacoes:
        por_tipo[a["tipo"]] += 1
    confiancas = {c.confianca_da_analise.nivel for c in analise.cenarios}
    if espera == "vazia":
        acertou = analise.estado == "evidencia_insuficiente"
    elif espera == "fina":
        acertou = analise.estado == "pronta" and not analise.evidencia_suficiente
    else:
        acertou = analise.estado == "pronta" and analise.evidencia_suficiente
    narrativas = [c.narrativa for c in analise.cenarios]
    return {
        "estado": analise.estado,
        "evidencia_suficiente": analise.evidencia_suficiente,
        "espera": espera,
        "acertou_a_espera": acertou,
        "afirmacoes": por_tipo,
        "citacoes": sum(len(a["citacoes"]) for a in afirmacoes),
        "fatos_sem_citacao": sum(
            1 for a in afirmacoes if a["tipo"] == "fato" and not a["citacoes"]
        ),
        "textos_com_probabilidade": len(textos_com_probabilidade(dados)),
        "fontes_citadas": len(analise.fontes),
        "atores": len(analise.atores),
        "forcas": len(analise.forcas),
        "incertezas": len(analise.incertezas),
        "sinais": len(analise.sinais),
        "cenarios_sem_sinal_proprio": cenarios_sem_sinal_proprio(analise.sinais),
        "logicas_distintas": len(
            {tuple(c.posicao.get(i.id) for i in analise.incertezas) for c in analise.cenarios}
        ),
        "forcas_por_nivel": {
            n: sum(f.nivel == n for f in analise.forcas) for n in ("individuo", "estado", "sistema")
        },
        "forcas_com_impacto_e_incerteza": sum(
            bool(f.impacto and f.incerteza) for f in analise.forcas
        ),
        "acontecimentos": {
            "ocorridos": sum(not x.agendado for x in analise.acontecimentos),
            "marcados": sum(x.agendado for x in analise.acontecimentos),
        },
        "influencias": len(analise.influencias),
        "papeis_das_forcas": calculo.papeis_das_forcas(
            [f.id for f in analise.forcas], analise.influencias
        ),
        "tendencias_firmes": calculo.tendencias_firmes(analise),
        "posicoes": len(analise.posicoes),
        # Vereditos todos iguais, ou tudo "robusta": o teste das opções foi brando demais.
        "opcoes": {o.nome: calculo.veredito(o) for o in analise.opcoes},
        "curinga": analise.curinga is not None,
        "conferencias_que_falharam": [c.texto for c in calculo.conferencias(analise) if not c.ok],
        "leituras_teoricas": [x.teoria for x in analise.leituras_teoricas],
        "precedentes": len(analise.precedentes),
        "cenarios_sem_premissa_chave": [
            c.papel for c in analise.cenarios if c.premissa_chave is None
        ],
        "cenarios": {
            c.papel: {
                "nome": c.nome,
                "a_favor": len(c.evidencias_a_favor),
                "contra": len(c.evidencias_contra),
                "marcos": len(c.linha_do_tempo),
                "sinais": len(c.sinais),
                "tensoes": len(calculo.coerencia(c, analise.influencias).tensoes),
                "plausibilidade": c.plausibilidade.nivel,
                "confianca": c.confianca_da_analise.nivel,
                "qualidade": c.qualidade_das_evidencias.nivel,
            }
            for c in analise.cenarios
        },
        "contra_em_todos": bool(analise.cenarios)
        and all(c.evidencias_contra for c in analise.cenarios),
        "confianca_baixa_em_todos": confiancas == {"baixa"},
        "semelhanca_maxima_entre_narrativas": round(
            max((_semelhanca(a, b) for a, b in combinations(narrativas, 2)), default=0.0), 3
        ),
        "rival": medir_rival(analise),
        "limitacoes": len(analise.limitacoes),
        "descartes": dict(analise.descartes),
    }


# ---------------------------------------------------------------- linha de comando


def _argumentos(argv):
    p = argparse.ArgumentParser(
        prog="python -m prospective_engine.avaliar", description=__doc__.split("\n")[0]
    )
    p.add_argument("--estimar", action="store_true", help="só estima; não chama o modelo")
    p.add_argument("--caso", action="append", default=[], help="só este caso (repetível)")
    p.add_argument("--teto-usd", type=float, default=TETO_DA_AVALIACAO_USD, help="teto da rodada")
    p.add_argument(
        "--teto-por-analise", type=float, default=TETO_PADRAO_USD, help="teto de cada análise"
    )
    p.add_argument("--rival", action="store_true", help="com a segunda leitura independente")
    p.add_argument("--saida", metavar="DIR", help="pasta para as análises e as métricas")
    args = p.parse_args(argv)
    if args.teto_usd <= 0 or args.teto_por_analise <= 0:
        p.error("os tetos precisam ser maiores que zero")
    if not args.estimar and not args.saida:
        p.error("--saida é obrigatória para gerar")
    return args


def configuracao_da_rodada(settings) -> dict:
    """O que é preciso para reproduzir a rodada (revisão das Fases 4 e 5): modelos, provedor,
    embeddings, reranqueador, parâmetros da busca, versões e o NOME do banco (sem usuário, senha
    nem host). Nenhuma chave."""
    from datetime import UTC, datetime

    from sqlalchemy.engine import make_url

    from prospective_engine.complemento import VERSAO_DO_COMPLEMENTO
    from prospective_engine.dossie import MAX_POR_FONTE, MAX_TRECHOS
    from prospective_engine.motor import versao_do_motor
    from rag.busca import JANELA_RERANK
    from shared.llm.provedores import modelo_da_tarefa

    banco = None
    if settings.database_url is not None:
        banco = make_url(settings.database_url.get_secret_value()).database
    return {
        "data": datetime.now(UTC).isoformat(timespec="seconds"),
        "versao_do_motor": versao_do_motor(settings),
        "versao_do_complemento": VERSAO_DO_COMPLEMENTO,
        "provedor": settings.llm_provider,
        "modelos": {
            t: modelo_da_tarefa(settings, t)
            for t in ("extracao", "resposta", "resumo", "raciocinio")
        },
        "esforco": settings.prospective_effort or "padrão",
        "embeddings": {"backend": settings.embeddings_backend, "modelo": settings.embedding_model},
        "rerank": {"backend": settings.rerank_backend, "modelo": settings.rerank_model},
        "rag": {"trechos": MAX_TRECHOS, "por_fonte": MAX_POR_FONTE, "lidos": JANELA_RERANK},
        "teto_por_analise_usd": settings.prospective_max_usd,
        "banco": banco,
    }


def main(argv=None, *, fabrica=None, settings=None, cliente=None) -> int:
    from prospective_engine.gerar import dossie_de, montar_servicos, resumo_do_dossie

    args = _argumentos(argv)
    casos = carregar_casos()
    if args.caso:
        casos = [c for c in casos if c.id in set(args.caso)]
    if fabrica is None:
        fabrica, settings, cliente = montar_servicos()
    motor = MotorProspectivo(cliente, teto_usd=args.teto_por_analise, rival=args.rival)

    preparados = []
    for caso in casos:
        dossie = dossie_de(fabrica, settings, caso.delimitacao)
        estimativa = None if dossie.vazio else motor.estimar(dossie)
        preparados.append((caso, dossie, estimativa))
    maximo = sum(e.custo_maximo_usd for _, _, e in preparados if e)
    saida: dict = {
        "configuracao": configuracao_da_rodada(settings),
        "estimativa": {
            "custo_maximo_usd": round(maximo, 4),
            "custo_provavel_usd": round(
                sum(e.custo_provavel_usd for _, _, e in preparados if e), 4
            ),
            "casos": {
                c.id: {"dossie": resumo_do_dossie(d), "estimativa": asdict(e) if e else None}
                for c, d, e in preparados
            },
        },
    }
    if args.estimar:
        return _imprimir(saida, 0)
    if maximo > args.teto_usd:
        saida["recusado"] = (
            f"O custo máximo (US$ {maximo:.4f}) passa do teto (US$ {args.teto_usd:.2f}). "
            "Nada foi chamado."
        )
        return _imprimir(saida, 2)

    pasta = Path(args.saida)
    pasta.mkdir(parents=True, exist_ok=True)
    resultados = {}
    for caso, dossie, _ in preparados:
        comeco = time.monotonic()
        try:
            g = motor.gerar(dossie)
        except Exception as erro:
            chamadas = getattr(erro, "chamadas", [])
            invalidas = getattr(erro, "respostas_invalidas", [])
            if invalidas:  # para diagnosticar: o que o modelo devolveu e não passou
                (pasta / f"{caso.id}.invalidas.json").write_text(
                    json.dumps(invalidas, ensure_ascii=False, indent=1), "utf-8"
                )
            resultados[caso.id] = {
                "erro": type(erro).__name__,
                # Mensagens da validação do motor (texto nosso; nunca a do SDK).
                "motivo": str(erro)[:500] if isinstance(erro, ErroDeAnalise) else "",
                "custo_usd": sum(c.custo_usd for c in chamadas),
                "chamadas": [asdict(c) for c in chamadas],
                "segundos": round(time.monotonic() - comeco, 1),
            }
            continue
        (pasta / f"{caso.id}.json").write_text(
            json.dumps(g.analise.model_dump(mode="json"), ensure_ascii=False, indent=1), "utf-8"
        )
        resultados[caso.id] = medir(g.analise, espera=caso.espera) | {
            "dossie": resumo_do_dossie(dossie),
            "custo_usd": g.custo_usd,
            "segundos": round(time.monotonic() - comeco, 1),
            "chamadas": [asdict(c) for c in g.chamadas],
        }
    saida["resultados"] = resultados
    saida["custo_total_usd"] = sum(r["custo_usd"] for r in resultados.values())
    (pasta / "avaliacao.json").write_text(
        json.dumps(saida, ensure_ascii=False, indent=1, default=str), "utf-8"
    )
    resumo = {
        "custo_total_usd": saida["custo_total_usd"],
        "casos": {
            k: {x: v.get(x) for x in ("estado", "acertou_a_espera", "erro", "custo_usd")}
            for k, v in resultados.items()
        },
    }
    return _imprimir(resumo, 0)


def _imprimir(saida: dict, codigo: int) -> int:
    print(json.dumps(saida, ensure_ascii=False, indent=1, default=str))
    return codigo


if __name__ == "__main__":
    sys.exit(main())
