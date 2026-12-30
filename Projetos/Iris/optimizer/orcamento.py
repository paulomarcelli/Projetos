"""Orçamento por usuário, em US$ por dia (UTC), com reserva antes de gastar (Fase 5).

Antes de uma ação paga (uma análise, uma resposta da conversa), quem chama reserva o custo MÁXIMO
dela. A reserva só passa se, somando o gasto do dia (eventos do Monitor no banco), as reservas
abertas e o valor pedido, cabem os dois limites:
- o do usuário (`OPTIMIZER_USER_DAILY_USD`);
- o global (`OPTIMIZER_DAILY_USD`).

A conferência roda sob uma trava consultiva do PostgreSQL: duas requisições simultâneas não
passam juntas do limite. Ao terminar, a reserva é liberada e o gasto real fica nos eventos. Uma
reserva aberta há mais de `PRAZO_DA_RESERVA` não conta (o processo morreu no meio); o prazo é maior
que o da geração (30 min), para uma geração lenta não gastar sem reserva. O gasto do dia inclui os
eventos que o banco recusou e ficaram pendentes na memória (`monitor_bd.PENDENTES`).

**IP (M2 da revisão):** além do limite por usuário, há um limite por IP
(`OPTIMIZER_IP_DAILY_USD`; vazio = o mesmo do usuário). Trocar o cabeçalho no mesmo IP não
multiplica o limite. Sem IP (CLI, testes), tudo cai no balde "local". Atrás de um proxy reverso,
rode o uvicorn com `--proxy-headers` e `--forwarded-allow-ips` para o IP ser o do cliente.

**Usuário:** vem do cabeçalho `X-Iris-Usuario`. NÃO é autenticação: só reparte o orçamento
enquanto a API roda em ambiente controlado. O limite global protege de quem troca o cabeçalho.
"""

from __future__ import annotations

import re
import uuid
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import func, select, text, update

from database.models import OptimizerEvent, OptimizerReservation
from optimizer.monitor_bd import gasto_pendente
from optimizer.token_guard import OrcamentoExcedido

PRAZO_DA_RESERVA = timedelta(minutes=45)
ANONIMO = "anonimo"
LOCAL = "local"
_USUARIO = re.compile(r"^[A-Za-z0-9_.-]{1,64}$")


def usuario_valido(bruto: str | None) -> str:
    if bruto is None or not bruto.strip():
        return ANONIMO
    if not _USUARIO.match(bruto.strip()):
        raise ValueError("X-Iris-Usuario: de 1 a 64 caracteres entre letras, números, _ . -")
    return bruto.strip()


def _sem_cota(qual: str, limite_usd: float) -> OrcamentoExcedido:
    """O texto vai para a tela: de quem é a cota, quanto é e quando recomeça (0h UTC)."""
    valor = f"{limite_usd:.2f}".replace(".", ",")
    return OrcamentoExcedido(
        f"{qual} (US$ {valor}) não chega para esta pergunta. Ela recomeça às 21h de Brasília."
    )


class Orcamento:
    def __init__(
        self,
        fabrica_de_sessoes,
        *,
        limite_usuario_usd: float,
        limite_global_usd: float,
        limite_ip_usd: float | None = None,
        agora: Callable[[], datetime] | None = None,
    ) -> None:
        self._fabrica = fabrica_de_sessoes
        self.limite_usuario = limite_usuario_usd
        self.limite_global = limite_global_usd
        self.limite_ip = limite_ip_usd if limite_ip_usd is not None else limite_usuario_usd
        self._agora = agora or (lambda: datetime.now(UTC))

    def _somas(self, sessao, usuario: str, agora: datetime, ip: str = LOCAL) -> dict:
        inicio_do_dia = agora.astimezone(UTC).replace(hour=0, minute=0, second=0, microsecond=0)
        e, r = OptimizerEvent, OptimizerReservation
        gasto = func.coalesce(func.sum(e.cost_usd), 0.0)
        periodo = (e.at >= inicio_do_dia, e.at <= agora)
        reservado = func.coalesce(func.sum(r.amount_usd), 0.0)
        abertas = (r.released_at.is_(None), r.created_at >= agora - PRAZO_DA_RESERVA)

        def pendente(**filtro) -> float:
            return gasto_pendente(desde=inicio_do_dia, **filtro)

        return {
            "gasto_usd": float(sessao.scalar(select(gasto).where(*periodo, e.user_id == usuario)))
            + pendente(usuario=usuario),
            "gasto_global_usd": float(sessao.scalar(select(gasto).where(*periodo))) + pendente(),
            "gasto_ip_usd": float(sessao.scalar(select(gasto).where(*periodo, e.ip == ip)))
            + pendente(ip=ip),
            "reservado_usd": float(
                sessao.scalar(select(reservado).where(*abertas, r.user_id == usuario))
            ),
            "reservado_global_usd": float(sessao.scalar(select(reservado).where(*abertas))),
            "reservado_ip_usd": float(sessao.scalar(select(reservado).where(*abertas, r.ip == ip))),
            "dia": inicio_do_dia.date().isoformat(),
        }

    def situacao(self, usuario: str, ip: str | None = None) -> dict:
        """O gasto e o disponível de hoje: o menor entre o que resta à pessoa, à rede e à Iris."""
        agora = self._agora()
        with self._fabrica() as sessao:
            s = self._somas(sessao, usuario, agora, (ip or LOCAL)[:64])
        livre_usuario = self.limite_usuario - s["gasto_usd"] - s["reservado_usd"]
        livre_global = self.limite_global - s["gasto_global_usd"] - s["reservado_global_usd"]
        livre_ip = self.limite_ip - s["gasto_ip_usd"] - s["reservado_ip_usd"]
        valores = {k: round(v, 6) for k, v in s.items() if isinstance(v, float)}
        return (
            s
            | valores
            | {
                "usuario": usuario,
                "limite_usuario_usd": self.limite_usuario,
                "limite_global_usd": self.limite_global,
                "disponivel_usd": round(max(0.0, min(livre_usuario, livre_ip, livre_global)), 6),
            }
        )

    def reservar(
        self, usuario: str, valor_usd: float, *, origem: str, ip: str | None = None
    ) -> uuid.UUID:
        return self.reservar_e(usuario, valor_usd, origem=origem, ip=ip)[0]

    def reservar_e(
        self,
        usuario: str,
        valor_usd: float,
        *,
        origem: str,
        ip: str | None = None,
        junto: Callable[[Any], Any] | None = None,
    ) -> tuple[uuid.UUID, Any]:
        """Reserva e, na MESMA transação e sob a mesma trava, roda `junto(sessao)` (por exemplo,
        conferir o limite de análises simultâneas e criar a linha). Se `junto` levantar, nada é
        gravado: nem a reserva, nem o que `junto` fez."""
        agora = self._agora()
        ip = (ip or LOCAL)[:64]
        with self._fabrica() as sessao, sessao.begin():
            sessao.execute(text("SELECT pg_advisory_xact_lock(hashtextextended('orcamento', 0))"))
            s = self._somas(sessao, usuario, agora, ip)
            if s["gasto_usd"] + s["reservado_usd"] + valor_usd > self.limite_usuario:
                raise _sem_cota("A sua cota de IA para hoje", self.limite_usuario)
            if s["gasto_ip_usd"] + s["reservado_ip_usd"] + valor_usd > self.limite_ip:
                raise _sem_cota("A cota de IA da sua rede para hoje", self.limite_ip)
            if s["gasto_global_usd"] + s["reservado_global_usd"] + valor_usd > self.limite_global:
                raise _sem_cota("A cota de IA da Iris para hoje", self.limite_global)
            reserva = OptimizerReservation(
                id=uuid.uuid4(),
                user_id=usuario,
                origin=origem[:60],
                amount_usd=valor_usd,
                created_at=agora,
                ip=ip,
            )
            resultado = junto(sessao) if junto is not None else None
            sessao.add(reserva)
            return reserva.id, resultado

    def liberar(self, reserva: uuid.UUID) -> None:
        with self._fabrica() as sessao, sessao.begin():
            sessao.execute(
                update(OptimizerReservation)
                .where(OptimizerReservation.id == reserva)
                .values(released_at=self._agora())
            )
