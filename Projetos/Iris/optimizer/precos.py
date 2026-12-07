"""Preços por milhão de tokens (USD), copiados da documentação oficial.

DeepSeek, consultado em 04/12/2026: https://api-docs.deepseek.com/quick_start/pricing
- `deepseek-flash` (DeepSeek-V4.1-Flash) e `deepseek-v4-pro` (DeepSeek-V4-Pro).
- Fora do pico custa metade. Pico: 01:00–04:00 e 06:00–10:00 UTC, de segunda a sexta (a página
  também exclui feriados chineses, que esta tabela não conhece: no feriado a estimativa sai maior).
- "acerto" = tokens de entrada servidos pelo cache de contexto da DeepSeek (automático, por
  prefixo).

Sem tabela para um modelo, `custo_estimado` devolve `None`: a Iris não inventa preço. Para o
orçamento e os tetos, `custo_para_orcamento` falha FECHADO: o modelo sem preço é contado pelo preço
mais alto da tabela, no pico (assim um nome novo de modelo não desliga o orçamento). Preços mudam:
confira a página antes de decidir com base neles.
"""

from __future__ import annotations

from datetime import UTC, datetime

CONSULTADO_EM = "2026-12-04"
FONTE = "https://api-docs.deepseek.com/quick_start/pricing"

# (acerto de cache, falha de cache, saída) no horário de PICO; fora do pico, metade.
_PICO = {
    ("deepseek", "deepseek-flash"): (0.006, 0.3, 1.2),
    ("deepseek", "deepseek-v4-pro"): (0.044, 1.32, 3.96),
}
_JANELAS_DE_PICO = ((1, 4), (6, 10))  # horas UTC, [início, fim)


def em_horario_de_pico(momento: datetime) -> bool:
    utc = momento.astimezone(UTC)
    if utc.weekday() >= 5:
        return False
    return any(inicio <= utc.hour < fim for inicio, fim in _JANELAS_DE_PICO)


def custo_estimado(
    provedor: str,
    modelo: str,
    tokens_cache_acerto: int,
    tokens_cache_falha: int,
    tokens_saida: int,
    *,
    momento: datetime | None = None,
) -> float | None:
    precos = _PICO.get((provedor, modelo))
    if precos is None:
        return None
    fator = 1.0 if em_horario_de_pico(momento or datetime.now(UTC)) else 0.5
    acerto, falha, saida = (p * fator for p in precos)
    return (
        tokens_cache_acerto * acerto + tokens_cache_falha * falha + tokens_saida * saida
    ) / 1_000_000


def custo_para_orcamento(
    provedor: str,
    modelo: str,
    tokens_cache_acerto: int,
    tokens_cache_falha: int,
    tokens_saida: int,
    *,
    momento: datetime | None = None,
) -> float:
    """O custo que conta no orçamento: o estimado ou, sem preço, o pior caso da tabela."""
    custo = custo_estimado(
        provedor, modelo, tokens_cache_acerto, tokens_cache_falha, tokens_saida, momento=momento
    )
    if custo is not None:
        return custo
    acerto, falha, saida = (max(p[i] for p in _PICO.values()) for i in range(3))
    return (
        tokens_cache_acerto * acerto + tokens_cache_falha * falha + tokens_saida * saida
    ) / 1_000_000


def tem_preco(provedor: str, modelo: str) -> bool:
    return (provedor, modelo) in _PICO
