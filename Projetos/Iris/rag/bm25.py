"""BM25 (Okapi) com índice invertido, em memória.

As fórmulas são as do `rank_bm25.BM25Okapi` (k1 = 1,5; b = 0,75; IDF negativo trocado por
epsilon × IDF médio, epsilon = 0,25), e os testes conferem que as notas são iguais. A diferença é o
índice invertido: só os trechos que têm algum termo da pergunta são pontuados, e um filtro
(`permitidos`) limita a conta aos trechos que passaram pelos filtros de período, país etc.

O corpus inteiro entra no IDF (e no tamanho médio), mesmo quando a busca é filtrada: a raridade de
um termo é medida na base toda.
"""

from __future__ import annotations

import heapq
import math
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass, field

K1 = 1.5
B = 0.75
EPSILON = 0.25


@dataclass
class IndiceBM25:
    tamanhos: dict[int, int] = field(default_factory=dict)
    postings: dict[str, list[tuple[int, int]]] = field(default_factory=dict)  # termo → [(id, tf)]
    idf: dict[str, float] = field(default_factory=dict)
    media: float = 0.0

    @classmethod
    def construir(cls, documentos: Iterable[tuple[int, list[str]]]) -> IndiceBM25:
        indice = cls()
        frequencia: Counter[str] = Counter()
        for ident, tokens in documentos:
            indice.tamanhos[ident] = len(tokens)
            for termo, tf in Counter(tokens).items():
                indice.postings.setdefault(termo, []).append((ident, tf))
                frequencia[termo] += 1
        n = len(indice.tamanhos)
        if n == 0:
            return indice
        indice.media = sum(indice.tamanhos.values()) / n
        soma, negativos = 0.0, []
        for termo, df in frequencia.items():
            valor = math.log(n - df + 0.5) - math.log(df + 0.5)
            indice.idf[termo] = valor
            soma += valor
            if valor < 0:
                negativos.append(termo)
        eps = EPSILON * soma / len(indice.idf)
        for termo in negativos:
            indice.idf[termo] = eps
        return indice

    def __len__(self) -> int:
        return len(self.tamanhos)

    def pontuar(self, consulta: list[str], permitidos: set[int] | None = None) -> dict[int, float]:
        notas: dict[int, float] = {}
        if not self.tamanhos:
            return notas
        for termo in consulta:  # termo repetido na pergunta conta de novo, como no rank_bm25
            idf = self.idf.get(termo)
            if idf is None:
                continue
            for ident, tf in self.postings[termo]:
                if permitidos is not None and ident not in permitidos:
                    continue
                norma = tf + K1 * (1 - B + B * self.tamanhos[ident] / self.media)
                notas[ident] = notas.get(ident, 0.0) + idf * tf * (K1 + 1) / norma
        return notas

    def buscar(
        self, consulta: list[str], *, k: int, permitidos: set[int] | None = None
    ) -> list[tuple[int, float]]:
        notas = self.pontuar(consulta, permitidos)
        melhores = heapq.nlargest(k, notas.items(), key=lambda par: (par[1], -par[0]))
        return [(i, n) for i, n in melhores if n > 0]
