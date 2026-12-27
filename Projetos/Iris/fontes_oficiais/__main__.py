"""Confere as fontes ao vivo: `python -m fontes_oficiais` (ou só algumas: `... otan russia`).

Sai com código 1 se alguma falhar. É assim que se descobre que um site mudou de formato.
"""

from __future__ import annotations

import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

from daily_intelligence.fontes.gdelt import ErroDeFonte
from fontes_oficiais.catalogo import FONTES
from fontes_oficiais.servico import Fontes

PARADO = timedelta(days=120)


def conferir(servico: Fontes, fonte_id: str) -> tuple[bool, str]:
    try:
        if FONTES[fonte_id].tipo == "dados":
            indicador = "TOTAL" if fonte_id == "comtrade" else "NY.GDP.MKTP.CD"
            pontos = servico.serie(fonte_id, pais="BRA", indicador=indicador, de=2015, ate=2023)
            return bool(pontos), f"{len(pontos)} valores; {pontos[0] if pontos else 'vazio'}"
        itens = servico.itens(fonte_id, limite=100)
        datas = [i.publicado_em for i in itens if i.publicado_em]
        ultima = max(datas).date().isoformat() if datas else "sem data"
        parado = FONTES[fonte_id].tipo in ("oficial", "imprensa", "analise") and (
            not datas or datetime.now(UTC) - max(datas) > PARADO
        )
        if parado:
            ultima += " (PARADO: confira o site)"
        return True, f"{len(itens)} itens, {len(datas)} com data, {ultima} | {itens[0].titulo[:70]}"
    except ErroDeFonte as erro:
        return False, str(erro)


def main(ids: list[str]) -> int:
    estranhas = [i for i in ids if i not in FONTES]
    if estranhas:
        print("Fontes desconhecidas:", ", ".join(estranhas))
        return 2
    ids = ids or list(FONTES)
    servico = Fontes()
    with ThreadPoolExecutor(12) as grupo:
        saidas = list(grupo.map(lambda i: conferir(servico, i), ids))
    for fonte_id, (certo, texto) in zip(ids, saidas, strict=True):
        print(f"{'ok   ' if certo else 'FALHA'} {fonte_id:18} {texto}")
    print(f"{sum(c for c, _ in saidas)} de {len(ids)} fontes responderam")
    return 0 if all(c for c, _ in saidas) else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
