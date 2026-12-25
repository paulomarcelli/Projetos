"""BM25 com índice invertido, em memória.

Fórmula do Okapi BM25 (k1 = 1,5; b = 0,75, os padrões do `rank_bm25`) com o IDF do Lucene,
log(1 + (N - df + 0,5) / (df + 0,5)), que é sempre positivo. O IDF clássico do Okapi zera ou fica
negativo quando o termo está em metade ou mais dos trechos: numa base com 1 ou 2 trechos (o primeiro
PDF enviado), nada seria achado. Os testes conferem as notas contra o `rank_bm25` com esse IDF.

O índice invertido só pontua os trechos que têm algum termo da pergunta, e um filtro
(`permitidos`) limita o resultado aos trechos que passaram pelos filtros de período, país etc.

O corpus inteiro entra no IDF (e no tamanho médio), mesmo quando a busca é filtrada: a raridade de
um termo é medida na base toda.

Os pesos são calculados uma vez, na montagem, e ficam em vetores do numpy: a consulta é uma soma de
fatias. Medido com 30 mil trechos sorteados: de 65 ms para menos de 1 ms por consulta, e um décimo
da memória.
"""

from __future__ import annotations

from array import array
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass, field

import numpy as np

K1 = 1.5
B = 0.75


def _vazio(tipo: str):
    return field(default_factory=lambda: np.zeros(0, dtype=tipo))


@dataclass
class IndiceBM25:
    ids: np.ndarray = _vazio("int64")  # posição do trecho no índice → id no banco
    vocabulario: dict[str, int] = field(default_factory=dict)  # termo → número do termo
    # Os trechos do termo t estão em posicoes[inicio[t] : inicio[t + 1]], com o peso ao lado.
    inicio: np.ndarray = _vazio("int64")
    posicoes: np.ndarray = _vazio("int64")
    pesos: np.ndarray = _vazio("float64")

    @classmethod
    def construir(cls, documentos: Iterable[tuple[int, list[str]]]) -> IndiceBM25:
        ids, tamanhos = array("q"), array("q")
        termos, posicoes, vezes = array("q"), array("q"), array("q")
        vocabulario: dict[str, int] = {}
        for posicao, (ident, tokens) in enumerate(documentos):
            ids.append(ident)
            tamanhos.append(len(tokens))
            for termo, tf in Counter(tokens).items():
                termos.append(vocabulario.setdefault(termo, len(vocabulario)))
                posicoes.append(posicao)
                vezes.append(tf)
        if not vocabulario:
            return cls(ids=np.array(ids, dtype="int64"))
        n, tamanho = len(ids), np.array(tamanhos, dtype="float64")
        t, p = np.array(termos, dtype="int64"), np.array(posicoes, dtype="int64")
        tf = np.array(vezes, dtype="float64")
        df = np.bincount(t, minlength=len(vocabulario))
        idf = np.log(1 + (n - df + 0.5) / (df + 0.5))
        norma = tf + K1 * (1 - B + B * tamanho[p] / tamanho.mean())
        ordem = np.argsort(t, kind="stable")
        return cls(
            ids=np.array(ids, dtype="int64"),
            vocabulario=vocabulario,
            inicio=np.concatenate(([0], np.cumsum(df))),
            posicoes=p[ordem],
            pesos=(idf[t] * tf * (K1 + 1) / norma)[ordem],
        )

    def __len__(self) -> int:
        return len(self.ids)

    def _notas(self, consulta: list[str], permitidos: set[int] | None) -> np.ndarray:
        notas = np.zeros(len(self.ids))
        for termo in consulta:  # termo repetido na pergunta conta de novo, como no rank_bm25
            t = self.vocabulario.get(termo)
            if t is not None:
                fatia = slice(self.inicio[t], self.inicio[t + 1])
                notas[self.posicoes[fatia]] += self.pesos[fatia]  # o trecho só aparece uma vez aqui
        if permitidos is not None:
            notas[~np.isin(self.ids, np.fromiter(permitidos, "int64", len(permitidos)))] = 0
        return notas

    def pontuar(self, consulta: list[str], permitidos: set[int] | None = None) -> dict[int, float]:
        """{id: nota} dos trechos com algum termo da consulta."""
        notas = self._notas(consulta, permitidos)
        achados = np.flatnonzero(notas)
        return dict(zip(self.ids[achados].tolist(), notas[achados].tolist(), strict=True))

    def buscar(
        self, consulta: list[str], *, k: int, permitidos: set[int] | None = None
    ) -> list[tuple[int, float]]:
        """Os k melhores, da maior nota para a menor; no empate, o menor id primeiro."""
        notas = self._notas(consulta, permitidos)
        achados = np.flatnonzero(notas)
        if len(achados) > k > 0:
            corte = np.partition(notas[achados], -k)[-k]
            achados = achados[notas[achados] >= corte]
        ordem = achados[np.lexsort((self.ids[achados], -notas[achados]))][:k]
        return list(zip(self.ids[ordem].tolist(), notas[ordem].tolist(), strict=True))
