"""Coletor contínuo: uma rodada a cada `NEWS_POLL_MINUTES` (APScheduler) e, depois de cada
rodada, as comunidades do grafo são recalculadas. Uma vez por dia, a retenção em camadas
(retencao.py) apaga vetores e matérias antigas.

    uv run python -m daily_intelligence.worker            # contínuo
    uv run python -m daily_intelligence.worker --uma-vez  # uma rodada e sai
    uv run python -m daily_intelligence.worker --limpar   # só a retenção, e sai

Roda separado da API (outro processo), para a coleta não disputar recursos com as requisições.
Duas instâncias ao mesmo tempo não duplicam matérias (restrição única da URL canônica).
"""

from __future__ import annotations

import argparse
import logging
from datetime import UTC, datetime

from apscheduler.schedulers.blocking import BlockingScheduler

from daily_intelligence import retencao
from daily_intelligence.pipeline import Coletor
from daily_intelligence.servicos import embeddings_ou_nada, extrator_ou_nada
from database.session import build_engine, build_session_factory
from graphrag import comunidades
from shared.config import get_settings
from shared.llm.langchain import criar_chat
from shared.llm.provedores import modelo_da_tarefa

logger = logging.getLogger("daily_intelligence.worker")


def _recalcular_comunidades(coletor: Coletor) -> None:
    resumir = None
    if coletor.settings.llm_configured:
        resumir = comunidades.resumidor(criar_chat(coletor.settings, tarefa="resumo"))
    with coletor.fabrica() as sessao:
        resultado = comunidades.atualizar(
            sessao, resumir, nome_do_resumidor=modelo_da_tarefa(coletor.settings, "resumo")
        )
        sessao.commit()
    logger.info("Comunidades: %s", resultado)


def rodada(coletor: Coletor) -> None:
    relatorio = coletor.executar()
    if relatorio.relacoes_novas:
        _recalcular_comunidades(coletor)


def limpeza(coletor: Coletor) -> None:
    with coletor.fabrica() as sessao:
        resultado = retencao.aplicar(sessao, coletor.settings)
        sessao.commit()
    logger.info("Retenção: %s", resultado)
    if resultado.mudou_o_grafo:
        _recalcular_comunidades(coletor)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Coletor de notícias da Iris")
    parser.add_argument("--uma-vez", action="store_true", help="faz uma rodada e sai")
    parser.add_argument("--limpar", action="store_true", help="aplica só a retenção e sai")
    args = parser.parse_args(argv)

    settings = get_settings()
    logging.basicConfig(
        level=settings.log_level, format="%(asctime)s %(levelname)s %(name)s: %(message)s"
    )
    engine = build_engine(settings)
    if engine is None:
        raise SystemExit("DATABASE_URL não está configurada.")
    if not settings.llm_configured:
        logger.warning("Sem chave do provedor de IA: o grafo e os resumos ficam de fora.")
    fabrica = build_session_factory(engine)
    coletor = Coletor(
        settings,
        fabrica,
        embeddings=embeddings_ou_nada(settings),
        extrator=extrator_ou_nada(settings, fabrica),
    )
    if args.limpar:
        limpeza(coletor)
        return
    if args.uma_vez:
        rodada(coletor)
        return

    agenda = BlockingScheduler(timezone=UTC)
    agenda.add_job(
        rodada,
        "interval",
        args=[coletor],
        minutes=settings.news_poll_minutes,
        next_run_time=datetime.now(UTC),
        max_instances=1,  # uma rodada lenta não empilha outra
        coalesce=True,
        id="coleta-de-noticias",
    )
    agenda.add_job(
        limpeza,
        "interval",
        args=[coletor],
        hours=24,
        next_run_time=datetime.now(UTC),
        max_instances=1,
        coalesce=True,
        id="retencao-de-noticias",
    )
    logger.info("Coletor iniciado: a cada %s min.", settings.news_poll_minutes)
    try:
        agenda.start()
    except (KeyboardInterrupt, SystemExit):
        logger.info("Coletor encerrado.")


if __name__ == "__main__":
    main()
