"""Uma análise prospectiva pela linha de comando, fora de qualquer requisição.

    python -m prospective_engine.gerar --pergunta "..." --inicio 2027 --fim 2030 \\
        --regiao europa --ator Alemanha --ator Rússia --estimar
    python -m prospective_engine.gerar ... --teto-usd 0.25 --saida analise.json [--gravar]

`--estimar` monta o dossiê e mostra tokens e custo (provável e máximo, preço de pico) sem chamar
o modelo. Sem ele, o motor gera com o teto por análise (o custo máximo de cada etapa precisa
caber). `--gravar` registra a análise na tabela `prospective_analyses` (consultável pela API).
A saída padrão é um resumo em JSON (números e estado); a análise inteira vai para `--saida`.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from dataclasses import asdict

from prospective_engine.dossie import Dossie, montar
from prospective_engine.esquema import Delimitacao
from prospective_engine.motor import TETO_PADRAO_USD, MotorProspectivo


def argumentos_da_delimitacao(p: argparse.ArgumentParser) -> None:
    p.add_argument("--pergunta", required=True)
    p.add_argument("--inicio", type=int, required=True, help="primeiro ano do horizonte")
    p.add_argument("--fim", type=int, required=True, help="último ano do horizonte")
    p.add_argument("--regiao", action="append", default=[], help="id de região (repetível)")
    p.add_argument("--ator", action="append", default=[], help="ator (repetível)")


def _argumentos(argv: list[str] | None) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        prog="python -m prospective_engine.gerar", description=__doc__.split("\n")[0]
    )
    argumentos_da_delimitacao(p)
    p.add_argument("--estimar", action="store_true", help="só estima; não chama o modelo")
    p.add_argument("--teto-usd", type=float, default=TETO_PADRAO_USD, help="teto da análise")
    p.add_argument("--rival", action="store_true", help="com a segunda leitura independente")
    p.add_argument("--saida", metavar="ARQUIVO", help="grava a AnaliseProspectiva em JSON")
    p.add_argument("--gravar", action="store_true", help="registra em prospective_analyses")
    args = p.parse_args(argv)
    if args.teto_usd <= 0:
        p.error("--teto-usd precisa ser maior que zero")
    try:
        args.delimitacao = Delimitacao(
            pergunta=args.pergunta,
            horizonte={"inicio": args.inicio, "fim": args.fim},
            regiao=args.regiao,
            atores=args.ator,
        )
    except ValueError as erro:
        p.error(f"delimitação inválida: {erro}")
    return args


def montar_servicos():
    """Fábrica de sessões, configuração e ClienteLLM (cache no banco) a partir do ambiente."""
    from database.session import build_engine, build_session_factory
    from optimizer.cache import CacheNoBanco
    from optimizer.monitor_bd import MonitorComBanco
    from shared.config import get_settings
    from shared.llm.provedores import ClienteLLM, criar_provedor, guarda_padrao

    settings = get_settings()
    engine = build_engine(settings)
    if engine is None:
        raise SystemExit("DATABASE_URL não está configurada.")
    if not settings.llm_configured:
        raise SystemExit("Sem chave do provedor de IA.")
    fabrica = build_session_factory(engine)
    cliente = ClienteLLM(
        criar_provedor(settings),
        settings=settings,
        cache=CacheNoBanco(fabrica),
        guarda=guarda_padrao(settings),
        monitor=MonitorComBanco(fabrica, usuario="sistema", origem="cli:gerar"),  # B6
    )
    return fabrica, settings, cliente


def dossie_de(fabrica, settings, delimitacao: Delimitacao) -> Dossie:
    from daily_intelligence.servicos import embeddings_ou_nada
    from rag.modelos_locais import reranqueador_ou_nada

    with fabrica() as sessao:
        return montar(
            sessao,
            delimitacao,
            embeddings=embeddings_ou_nada(settings),
            reranqueador=reranqueador_ou_nada(settings),
        )


def resumo_do_dossie(d: Dossie) -> dict:
    return {
        "trechos": len(d.trechos),
        "relevantes": d.relevantes,
        "relacoes": len(d.relacoes),
        "sinais": len(d.sinais),
        "fontes": len(d.fontes()),
        "evidencia_suficiente": d.evidencia_suficiente,
        "vazio": d.vazio,
    }


def main(argv: list[str] | None = None, *, fabrica=None, settings=None, cliente=None) -> int:
    args = _argumentos(argv)
    if fabrica is None:
        fabrica, settings, cliente = montar_servicos()
    dossie = dossie_de(fabrica, settings, args.delimitacao)
    motor = MotorProspectivo(cliente, teto_usd=args.teto_usd, rival=args.rival)
    saida: dict = {"dossie": resumo_do_dossie(dossie)}
    if not dossie.vazio:
        saida["estimativa"] = asdict(motor.estimar(dossie))
    if args.estimar:
        return _imprimir(saida, 0)

    ident = None
    if args.gravar:
        from prospective_engine import armazenamento

        with fabrica() as sessao:
            ident = armazenamento.criar(sessao, args.delimitacao)
            sessao.commit()
    comeco = time.monotonic()
    try:
        geracao = motor.gerar(dossie, id=ident)
    except Exception as erro:
        chamadas = getattr(erro, "chamadas", [])
        saida["erro"] = type(erro).__name__
        saida["custo_usd"] = sum(c.custo_usd for c in chamadas)
        saida["chamadas"] = [asdict(c) for c in chamadas]
        if ident is not None:
            from prospective_engine import armazenamento, servico

            armazenamento.falhar(
                fabrica,
                ident,
                servico._codigo(erro),
                chamadas=chamadas,
                custo_usd=saida["custo_usd"],
            )
        return _imprimir(saida, 1)
    if ident is not None:
        from prospective_engine import armazenamento

        armazenamento.concluir(fabrica, ident, geracao)
    a = geracao.analise
    saida |= {
        "id": str(a.id),
        "estado": a.estado,
        "segundos": round(time.monotonic() - comeco, 1),
        "custo_usd": geracao.custo_usd,
        "chamadas": [asdict(c) for c in geracao.chamadas],
        "descartes": a.descartes,
    }
    if args.saida:
        with open(args.saida, "w", encoding="utf-8") as f:
            json.dump(a.model_dump(mode="json"), f, ensure_ascii=False, indent=1)
    return _imprimir(saida, 0)


def _imprimir(saida: dict, codigo: int) -> int:
    print(json.dumps(saida, ensure_ascii=False, indent=1, default=str))
    return codigo


if __name__ == "__main__":
    sys.exit(main())
