"""Eventos do Monitor no banco (tabela `optimizer_events`, migração 0008) e o agregado da rota
`GET /optimizer/monitor`.

Cada linha é um `EventoDeChamada` (só números e rótulos: nunca pedido, resposta ou chave) mais
quem pediu (`usuario`, do cabeçalho `X-Iris-Usuario`), o IP (`ip`; "local" na CLI) e de onde
(`origem`: rota ou CLI). Falha do banco não derruba a chamada de modelo: o evento fica em
`PENDENTES` (memória do processo), o `Orcamento` o conta como gasto, e a próxima gravação bem
sucedida tenta de novo (B5 da revisão: o gasto não escapa do orçamento). Se o processo morrer, os
pendentes se perdem; o aviso no log fica.
"""

from __future__ import annotations

import logging
import threading
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import Date, Integer, case, cast, func, select
from sqlalchemy.orm import Session

from database.models import OptimizerEvent
from optimizer.monitor import EventoDeChamada, MonitorEmMemoria

logger = logging.getLogger(__name__)

AGRUPAMENTOS = {
    "tarefa": OptimizerEvent.task,
    "modelo": OptimizerEvent.model,
    "usuario": OptimizerEvent.user_id,
    "origem": OptimizerEvent.origin,
    "dia": cast(func.timezone("UTC", OptimizerEvent.at), Date),
}


MAXIMO_DE_PENDENTES = 10_000


@dataclass(frozen=True)
class Pendente:
    evento: EventoDeChamada
    usuario: str
    origem: str
    ip: str


PENDENTES: list[Pendente] = []
_TRAVA = threading.Lock()


def gasto_pendente(*, usuario: str | None = None, ip: str | None = None, desde=None) -> float:
    """Custo dos eventos ainda não gravados (filtra por usuário, IP e momento ≥ `desde`)."""
    with _TRAVA:
        return sum(
            p.evento.custo_usd or 0.0
            for p in PENDENTES
            if (usuario is None or p.usuario == usuario)
            and (ip is None or p.ip == ip)
            and (desde is None or p.evento.momento >= desde)
        )


def _linha(p: Pendente) -> OptimizerEvent:
    evento = p.evento
    return OptimizerEvent(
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
        user_id=p.usuario,
        origin=p.origem[:60],
        ip=p.ip,
    )


class MonitorNoBanco:
    def __init__(
        self,
        fabrica_de_sessoes,
        *,
        usuario: str = "anonimo",
        origem: str = "",
        ip: str | None = None,
    ) -> None:
        self._fabrica = fabrica_de_sessoes
        self.usuario = usuario
        self.origem = origem
        self.ip = ip or "local"

    def registrar(self, evento: EventoDeChamada) -> None:
        novo = Pendente(evento, self.usuario, self.origem, self.ip)
        with _TRAVA:
            lote = [*PENDENTES, novo]
            PENDENTES.clear()
        try:
            with self._fabrica() as sessao:
                sessao.add_all([_linha(p) for p in lote])
                sessao.commit()
        except Exception as erro:  # monitorar nunca derruba a chamada
            with _TRAVA:
                PENDENTES[:0] = lote[-MAXIMO_DE_PENDENTES:]
                del PENDENTES[MAXIMO_DE_PENDENTES:]
            logger.warning(
                "Monitor no banco indisponível (%s); %d evento(s) pendente(s)",
                type(erro).__name__,
                len(PENDENTES),
            )


class MonitorComBanco(MonitorEmMemoria):
    """Guarda na memória (para o relatório de uma CLI) e grava no banco (para o orçamento do dia).
    Usado onde não há reserva: o coletor e a CLI do grafo e a CLI `gerar` (B6 da revisão)."""

    def __init__(self, fabrica_de_sessoes, *, usuario: str = "sistema", origem: str = "") -> None:
        super().__init__()
        self.banco = MonitorNoBanco(fabrica_de_sessoes, usuario=usuario, origem=origem)
        self.origem = origem

    def registrar(self, evento: EventoDeChamada) -> None:
        super().registrar(evento)
        self.banco.registrar(evento)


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
