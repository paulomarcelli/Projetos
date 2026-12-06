"""Eventos do Monitor no banco (tabela `optimizer_events`, migração 0008) e o agregado da rota
`GET /optimizer/monitor`.

Cada linha é um `EventoDeChamada` (só números e rótulos: nunca pedido, resposta ou chave) mais
quem pediu (`usuario`, do cabeçalho `X-Iris-Usuario`) e de onde (`origem`: rota ou CLI). Falha do
banco não derruba a chamada de modelo: vira um aviso no log, como no `CacheNoBanco`.
"""

from __future__ import annotations

import logging
from datetime import datetime

from sqlalchemy import Date, Integer, case, cast, func, select
from sqlalchemy.orm import Session

from database.models import OptimizerEvent
from optimizer.monitor import EventoDeChamada

logger = logging.getLogger(__name__)

AGRUPAMENTOS = {
    "tarefa": OptimizerEvent.task,
    "modelo": OptimizerEvent.model,
    "usuario": OptimizerEvent.user_id,
    "origem": OptimizerEvent.origin,
    "dia": cast(func.timezone("UTC", OptimizerEvent.at), Date),
}


class MonitorNoBanco:
    def __init__(self, fabrica_de_sessoes, *, usuario: str = "anonimo", origem: str = "") -> None:
        self._fabrica = fabrica_de_sessoes
        self.usuario = usuario
        self.origem = origem

    def registrar(self, evento: EventoDeChamada) -> None:
        try:
            with self._fabrica() as sessao:
                sessao.add(
                    OptimizerEvent(
                        at=evento.momento,
                        provider=evento.provedor,
                        model=evento.modelo,
                        task=evento.tarefa,
                        input_tokens=evento.tokens_entrada,
                        output_tokens=evento.tokens_saida,
                        cache_hit_tokens=evento.tokens_cache_acerto,
                        cache_miss_tokens=evento.tokens_cache_falha,
                        reasoning_tokens=evento.tokens_raciocinio,
                        duration_ms=evento.duracao_ms,
                        cost_usd=evento.custo_usd,
                        from_cache=evento.de_cache,
                        success=evento.sucesso,
                        error=evento.erro,
                        user_id=self.usuario,
                        origin=self.origem[:60],
                    )
                )
                sessao.commit()
        except Exception as erro:  # monitorar nunca derruba a chamada
            logger.warning("Monitor no banco indisponível (%s)", type(erro).__name__)


def agregar(
    sessao: Session,
    *,
    por: str = "tarefa",
    desde: datetime | None = None,
    ate: datetime | None = None,
    usuario: str | None = None,
) -> list[dict]:
    """Chamadas, cache, falhas, tokens, custo e duração por grupo, no período [desde, ate)."""
    if por not in AGRUPAMENTOS:
        raise ValueError(f"agrupamento desconhecido: {por}")
    grupo = AGRUPAMENTOS[por].label("grupo")
    e = OptimizerEvent
    consulta = select(
        grupo,
        func.count().label("chamadas"),
        func.sum(cast(e.from_cache, Integer)).label("do_cache"),
        func.sum(case((e.success.is_(False), 1), else_=0)).label("falhas"),
        func.sum(e.input_tokens).label("tokens_entrada"),
        func.sum(e.output_tokens).label("tokens_saida"),
        func.sum(e.cache_hit_tokens).label("tokens_cache_acerto"),
        func.sum(e.reasoning_tokens).label("tokens_raciocinio"),
        func.coalesce(func.sum(e.cost_usd), 0.0).label("custo_usd"),
        func.avg(e.duration_ms).label("duracao_media_ms"),
    ).group_by(grupo)
    if desde is not None:
        consulta = consulta.where(e.at >= desde)
    if ate is not None:
        consulta = consulta.where(e.at < ate)
    if usuario is not None:
        consulta = consulta.where(e.user_id == usuario)
    saida = []
    for linha in sessao.execute(consulta.order_by(grupo)):
        d = dict(linha._mapping)
        d["grupo"] = str(d["grupo"])
        d["custo_usd"] = round(float(d["custo_usd"] or 0.0), 6)
        d["duracao_media_ms"] = round(float(d["duracao_media_ms"] or 0.0), 1)
        for k in (
            "do_cache",
            "falhas",
            "tokens_entrada",
            "tokens_saida",
            "tokens_cache_acerto",
            "tokens_raciocinio",
        ):
            d[k] = int(d[k] or 0)
        saida.append(d)
    return saida
