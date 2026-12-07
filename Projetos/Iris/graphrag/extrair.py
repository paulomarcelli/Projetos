"""Extração do grafo temporal pela linha de comando, fora de qualquer requisição.

    python -m graphrag.extrair --estimar           # tokens e custo do que falta, sem chamar
    python -m graphrag.extrair --amostra 5         # extrai só 5 trechos (confere custo e acerto)
    python -m graphrag.extrair --teto-usd 2        # a base inteira, com teto em dólares

Antes de rodar a base inteira, a estimativa provável (entrada contada pelo TokenGuard, saída
provável por trecho, preço de pico, sem cache) é comparada com o teto: se passar, nada é chamado
(código de saída 2). Durante a rodada o teto vale de novo, pelo custo real do Monitor.
A saída é JSON com números (estimativa, rodada, resumo do Monitor); nunca texto de fonte nem chave.
`--eventos arquivo.json` guarda os eventos do Monitor (só números) para o relatório.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from dataclasses import asdict

from graphrag import mudancas, temporal_bd
from optimizer.monitor import MonitorEmMemoria

TETO_PADRAO_USD = 2.0


def _argumentos(argv: list[str] | None) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        prog="python -m graphrag.extrair", description=__doc__.split("\n")[0]
    )
    p.add_argument("--estimar", action="store_true", help="só estima tokens e custo; não chama")
    p.add_argument("--amostra", type=int, metavar="N", help="extrai só N trechos")
    p.add_argument("--limite", type=int, metavar="N", help="no máximo N trechos nesta rodada")
    p.add_argument(
        "--teto-usd",
        type=float,
        default=TETO_PADRAO_USD,
        help=f"teto de custo da rodada em US$ (padrão {TETO_PADRAO_USD})",
    )
    p.add_argument(
        "--sem-conferir-estimativa",
        action="store_true",
        help="roda mesmo se a estimativa provável passar do teto (o teto real continua valendo)",
    )
    p.add_argument(
        "--so-com-atores",
        action="store_true",
        help="só os trechos que citam dois atores ou mais (países ou organizações): o filtro de "
        "custo da Fase 7 (acervo.grafo.vale_extrair)",
    )
    p.add_argument("--eventos", metavar="ARQUIVO", help="grava os eventos do Monitor em JSON")
    args = p.parse_args(argv)
    for nome in ("amostra", "limite"):
        valor = getattr(args, nome)
        if valor is not None and valor < 1:
            p.error(f"--{nome} precisa ser 1 ou mais")
    if args.teto_usd <= 0:
        p.error("--teto-usd precisa ser maior que zero")
    return args


def _montar():
    from daily_intelligence.servicos import extrator_ou_nada
    from database.session import build_engine, build_session_factory
    from shared.config import get_settings

    settings = get_settings()
    engine = build_engine(settings)
    if engine is None:
        raise SystemExit("DATABASE_URL não está configurada.")
    fabrica = build_session_factory(engine)
    extrator = extrator_ou_nada(settings, fabrica)
    if extrator is None:
        raise SystemExit("Sem chave do provedor de IA ou com GRAPH_EXTRACTION_ENABLED=false.")
    return fabrica, extrator, extrator.cliente.monitor


def main(argv: list[str] | None = None, *, fabrica=None, extrator=None, monitor=None) -> int:
    args = _argumentos(argv)
    if fabrica is None:
        fabrica, extrator, monitor = _montar()
    monitor = monitor if monitor is not None else MonitorEmMemoria()
    limite = args.amostra or args.limite

    estimativa = temporal_bd.estimar(
        fabrica, extrator, limite=limite, so_com_atores=args.so_com_atores
    )
    saida: dict = {
        "extrator": extrator.nome,
        "so_com_atores": args.so_com_atores,
        "estimativa": asdict(estimativa),
    }
    if args.estimar:
        return _imprimir(saida, 0)
    if (
        not args.amostra
        and not args.sem_conferir_estimativa
        and estimativa.custo_provavel_usd > args.teto_usd
    ):
        saida["recusado"] = (
            f"A estimativa provável (US$ {estimativa.custo_provavel_usd:.4f}) passa do teto "
            f"(US$ {args.teto_usd:.2f}). Nada foi chamado."
        )
        return _imprimir(saida, 2)

    inicio_do_monitor = len(monitor.eventos)
    contagem: dict[str, int] = {"mudancas": 0}

    def recalcular(sessao, pares):
        contagem["mudancas"] = mudancas.recalcular(sessao, pares)

    comeco = time.monotonic()
    relatorio = temporal_bd.extrair_pendentes(
        fabrica,
        extrator,
        limite=limite,
        teto_usd=args.teto_usd,
        monitor=monitor,
        depois=recalcular,
        so_com_atores=args.so_com_atores,
    )
    segundos = time.monotonic() - comeco
    eventos = monitor.eventos[inicio_do_monitor:]
    parcial = MonitorEmMemoria()
    for e in eventos:
        parcial.registrar(e)

    saida["rodada"] = {
        "trechos": relatorio.trechos,
        "relacoes_novas": relatorio.relacoes_novas,
        "relacoes_completadas": relatorio.relacoes_completadas,
        "falhas": relatorio.falhas,
        "do_cache": relatorio.do_cache,
        "descartes": dict(relatorio.descartes),
        "parou_por": relatorio.parou_por,
        "pares": len(relatorio.pares),
        "segundos": round(segundos, 2),
    }
    saida["monitor"] = parcial.resumo()
    saida["mudancas"] = contagem["mudancas"]
    if args.eventos:
        with open(args.eventos, "w", encoding="utf-8") as f:
            json.dump(
                [asdict(e) | {"momento": e.momento.isoformat()} for e in eventos],
                f,
                ensure_ascii=False,
                indent=1,
            )
    return _imprimir(saida, 0)


def _imprimir(saida: dict, codigo: int) -> int:
    print(json.dumps(saida, ensure_ascii=False, indent=1, default=str))
    return codigo


if __name__ == "__main__":
    sys.exit(main())
