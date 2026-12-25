"""De que relações a base passou a falar mais do que o normal: a parte de estatística, sem banco.

Um sinal fraco costuma aparecer primeiro como frequência: um par de atores que era raro nas notícias
começa a voltar. Contar só o número engana de três jeitos, e cada um tem resposta aqui:
- a base cresce: o mês pode ter mais de tudo. Por isso o par é comparado com o ritmo do conjunto;
- um fato rende vinte matérias num dia. Por isso a unidade é o DIA com notícia, e não a matéria;
- com milhares de pares, alguns sobem por acaso. Por isso há um teste para cada par (binomial exato,
  de um lado) e a lista passa pela correção de Benjamini e Hochberg, que limita a fração de alarmes
  falsos entre os apontados.

O resultado são contagens de dias, nunca uma probabilidade: dizer que "a base fala mais" não é dizer
que algo vai acontecer.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from math import exp, lgamma, log, log1p

DIAS_RECENTES = 30
DIAS_DE_COMPARACAO = 150
MINIMO_DE_DIAS = 3  # menos que isso é episódio, e não ritmo
MINIMO_DE_VEZES = 2.0  # o dobro do esperado, no mínimo: diferença pequena não é sinal
ALARMES_FALSOS = 0.05


@dataclass(frozen=True)
class Contagem:
    recentes: int
    antes: int


def cauda_binomial(k: int, n: int, p: float) -> float:
    """P(X ≥ k) com X binomial(n, p)."""
    if k <= 0 or p >= 1:
        return 1.0
    if p <= 0 or k > n:
        return 0.0
    base = lgamma(n + 1)
    termos = (
        exp(base - lgamma(i + 1) - lgamma(n - i + 1) + i * log(p) + (n - i) * log1p(-p))
        for i in range(k, n + 1)
    )
    return min(1.0, sum(termos))


def sem_alarme_falso(valores: Sequence[float], limite: float = ALARMES_FALSOS) -> set[int]:
    """Posições que ficam depois da correção de Benjamini e Hochberg."""
    ordem = sorted(range(len(valores)), key=valores.__getitem__)
    corte = 0
    for posicao, i in enumerate(ordem, start=1):
        if valores[i] <= limite * posicao / len(valores):
            corte = posicao
    return set(ordem[:corte])


def acelerados(pares: Sequence[Contagem], base: Contagem) -> list[int]:
    """Posições dos pares que subiram mais do que a base, do mais improvável para o menos.

    `base` é a soma de todos os pares: a fração dela que é recente diz quanto se esperaria de cada
    par se nada tivesse mudado."""
    total = base.recentes + base.antes
    if not total or not base.antes:  # base recém-criada: não há com o que comparar
        return []
    parte = base.recentes / total
    valores = [cauda_binomial(p.recentes, p.recentes + p.antes, parte) for p in pares]
    ficam = [
        i
        for i in sem_alarme_falso(valores)
        if pares[i].recentes >= MINIMO_DE_DIAS
        and pares[i].recentes >= MINIMO_DE_VEZES * parte * (pares[i].recentes + pares[i].antes)
    ]
    return sorted(ficam, key=lambda i: (valores[i], i))
