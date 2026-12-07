"""BM25 com índice invertido, em memória.

Fórmula do Okapi BM25 (k1 = 1,5; b = 0,75, os padrões do `rank_bm25`) com o IDF do Lucene,
log(1 + (N - df + 0,5) / (df + 0,5)), que é sempre positivo. O IDF clássico do Okapi zera ou fica
negativo quando o termo está em metade ou mais dos trechos: numa base com 1 ou 2 trechos (o primeiro
PDF enviado), nada seria achado. Os testes conferem as notas contra o `rank_bm25` com esse IDF.

O índice invertido só pontua os trechos que têm algum termo da pergunta, e um filtro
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
        for termo, df in frequencia.items():
            indice.idf[termo] = math.log(1 + (n - df + 0.5) / (df + 0.5))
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
