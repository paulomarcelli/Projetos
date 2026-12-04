"""Monitor: um evento por chamada de modelo, com números e nunca com texto (nem pedido, nem
resposta, nem chave). Serve para medir custo, tempo e acerto de cache."""

from __future__ import annotations

import logging
import threading
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from typing import Protocol

logger = logging.getLogger("iris.monitor")


@dataclass
class EventoDeChamada:
    provedor: str
    modelo: str
    tarefa: str
    tokens_entrada: int = 0
    tokens_saida: int = 0
    tokens_cache_acerto: int = 0
    tokens_cache_falha: int = 0
    tokens_raciocinio: int = 0
    duracao_ms: float = 0.0
    custo_usd: float | None = None
    de_cache: bool = False  # resposta veio do cache da Iris (sem chamada ao provedor)
    sucesso: bool = True
    erro: str | None = None  # só o tipo do erro
    momento: datetime = field(default_factory=lambda: datetime.now(UTC))

    def __post_init__(self) -> None:
        if self.erro is not None:
            self.erro = self.erro[:80]


class Monitor(Protocol):
    def registrar(self, evento: EventoDeChamada) -> None: ...


class MonitorEmMemoria:
    def __init__(self, maximo: int = 10_000) -> None:
        self.eventos: list[EventoDeChamada] = []
        self._maximo = maximo
        self._trava = threading.Lock()

    def registrar(self, evento: EventoDeChamada) -> None:
        with self._trava:
            self.eventos.append(evento)
            del self.eventos[: -self._maximo]

    def resumo(self) -> dict:
        with self._trava:
            ev = list(self.eventos)
        return {
            "chamadas": len(ev),
            "do_cache": sum(e.de_cache for e in ev),
            "falhas": sum(not e.sucesso for e in ev),
            "tokens_entrada": sum(e.tokens_entrada for e in ev),
            "tokens_saida": sum(e.tokens_saida for e in ev),
            "tokens_cache_acerto": sum(e.tokens_cache_acerto for e in ev),
            "custo_usd": sum(e.custo_usd or 0.0 for e in ev),
            "duracao_ms": sum(e.duracao_ms for e in ev),
        }


class MonitorDeLog:
    def registrar(self, evento: EventoDeChamada) -> None:
        dados = asdict(evento)
        dados["momento"] = evento.momento.isoformat()
        logger.info("chamada_llm %s", dados)


class MonitorComposto:
    def __init__(self, *monitores: Monitor) -> None:
        self.monitores = monitores

    def registrar(self, evento: EventoDeChamada) -> None:
        for m in self.monitores:
            try:
                m.registrar(evento)
            except Exception:  # monitorar nunca derruba a chamada
                logger.warning("Um monitor falhou ao registrar o evento.")


_PADRAO: MonitorEmMemoria | None = None
_TRAVA = threading.Lock()


def monitor_padrao() -> MonitorEmMemoria:
    """Monitor do processo (memória + log), usado quando ninguém injeta outro."""
    global _PADRAO
    with _TRAVA:
        if _PADRAO is None:
            _PADRAO = _MonitorPadrao()
        return _PADRAO


class _MonitorPadrao(MonitorEmMemoria):
    def registrar(self, evento: EventoDeChamada) -> None:
        super().registrar(evento)
        MonitorDeLog().registrar(evento)
