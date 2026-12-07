"""Prazo de guarda dos dados pessoais técnicos (revisão jurídica M2; LGPD arts. 6º, III, 15 e 16).

Depois de `IRIS_RETENCAO_IP_DIAS` (padrão 90):
- tentativas de login que falharam (IP e HMAC do e-mail) são apagadas;
- o IP sai dos eventos do Monitor, das reservas de orçamento e das sessões (fica vazio). O
  registro de custo continua, sem o IP;
- sessões vencidas são apagadas.

Roda na subida da API e a cada 24 h (thread da própria API), ou pela linha de comando:

    uv run python -m backend.retencao [--dias 90]

Se a Iris virar pessoa jurídica com fins econômicos, o Marco Civil (art. 15) pode exigir guardar
os registros de acesso por 6 meses: ajuste o prazo com o advogado.
"""

from __future__ import annotations

import argparse
import json
import logging
import threading
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, update

from database.models import AuthAttempt, OptimizerEvent, OptimizerReservation, UserSession

logger = logging.getLogger(__name__)
INTERVALO_S = 24 * 3600


def aplicar(fabrica, *, dias: int, agora: datetime | None = None) -> dict[str, int]:
    agora = agora or datetime.now(UTC)
    limite = agora - timedelta(days=dias)
    with fabrica() as s, s.begin():
        tentativas = s.execute(delete(AuthAttempt).where(AuthAttempt.at < limite)).rowcount
        eventos = s.execute(
            update(OptimizerEvent)
            .where(OptimizerEvent.at < limite, OptimizerEvent.ip != "")
            .values(ip="")
        ).rowcount
        reservas = s.execute(
            update(OptimizerReservation)
            .where(OptimizerReservation.created_at < limite, OptimizerReservation.ip != "")
            .values(ip="")
        ).rowcount
        s.execute(delete(UserSession).where(UserSession.expires_at < agora))
        sessoes = s.execute(
            update(UserSession)
            .where(UserSession.created_at < limite, UserSession.ip != "")
            .values(ip="")
        ).rowcount
    feito = {"tentativas": tentativas, "eventos": eventos, "reservas": reservas, "sessoes": sessoes}
    if any(feito.values()):
        logger.info("Retenção (%d dias): %s", dias, feito)
    return feito


def iniciar(fabrica, dias: int) -> threading.Event:
    """Roda agora e a cada 24 h numa thread; devolve o evento que a para."""
    parar = threading.Event()

    def laco() -> None:
        while not parar.is_set():
            try:
                aplicar(fabrica, dias=dias)
            except Exception as erro:  # banco fora do ar: tenta de novo no próximo ciclo
                logger.warning("Retenção falhou (%s)", type(erro).__name__)
            parar.wait(INTERVALO_S)

    threading.Thread(target=laco, name="retencao", daemon=True).start()
    return parar


def main(argv: list[str] | None = None) -> int:
    from database.session import build_engine, build_session_factory
    from shared.config import get_settings

    settings = get_settings()
    p = argparse.ArgumentParser(prog="python -m backend.retencao", description=__doc__)
    p.add_argument("--dias", type=int, default=settings.iris_retencao_ip_dias)
    args = p.parse_args(argv)
    engine = build_engine(settings)
    if engine is None:
        raise SystemExit("DATABASE_URL não está configurada.")
    print(json.dumps(aplicar(build_session_factory(engine), dias=args.dias)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
