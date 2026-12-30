"""Deduplicação em dois níveis.

1. URL canônica (exata): resolvida pela restrição única do banco.
2. Quase duplicatas (a mesma nota de agência republicada por vários veículos, título parecido):
   MinHash + LSH sobre trigramas de palavras do título. Só o título: o resumo varia conforme a
   fonte (feed ou página), e comparar textos de origens diferentes deixaria duplicatas passarem.
   Similaridade de Jaccard estimada >= `limiar`: a segunda é descartada.

A busca de uma análise, que lê muitos jornais e fica com cinco notícias, usa ainda `mesma_historia`:
o mesmo fato contado com outras palavras ocupa um lugar só.
"""

from __future__ import annotations

import re
import unicodedata

from datasketch import MinHash, MinHashLSH

_PALAVRA = re.compile(r"\w+", re.UNICODE)


def _normalizar(texto: str) -> list[str]:
    sem_acento = unicodedata.normalize("NFKD", texto.casefold())
    sem_acento = "".join(c for c in sem_acento if not unicodedata.combining(c))
    return _PALAVRA.findall(sem_acento)


def assinatura(texto: str, *, permutacoes: int = 128) -> MinHash:
    palavras = _normalizar(texto)
    trigramas = {" ".join(palavras[i : i + 3]) for i in range(max(1, len(palavras) - 2))}
    m = MinHash(num_perm=permutacoes, seed=7)
    for t in trigramas:
        m.update(t.encode("utf-8"))
    return m


def texto_de_comparacao(titulo: str, resumo: str | None = None) -> str:
    """Só o título (o `resumo` é aceito e ignorado, para as chamadas ficarem explícitas)."""
    return titulo


def _tracos(titulo: str) -> set[str]:
    """O começo das palavras com conteúdo e os números: "mortos" e "mortes" são o mesmo traço."""
    palavras = _normalizar(titulo)
    return {p[:4] for p in palavras if len(p) > 3 or p.isdigit()}


def mesma_historia(a: str, b: str) -> bool:
    """Dois títulos da mesma língua sobre o mesmo fato, escritos por jornais diferentes: o mais
    curto está quase todo no outro."""
    x, y = _tracos(a), _tracos(b)
    menor = min(len(x), len(y))
    return menor >= 4 and len(x & y) / menor >= 0.75


class Deduplicador:
    def __init__(self, *, limiar: float = 0.8, permutacoes: int = 128) -> None:
        self._lsh = MinHashLSH(threshold=limiar, num_perm=permutacoes)
        self._permutacoes = permutacoes
        self._chaves: set[str] = set()

    def conhecer(self, chave: str, texto: str) -> None:
        """Registra uma notícia já guardada (ex.: as das últimas 48 h, ao iniciar)."""
        if chave in self._chaves:
            return
        self._lsh.insert(chave, assinatura(texto, permutacoes=self._permutacoes))
        self._chaves.add(chave)

    def duplicata_de(self, chave: str, texto: str) -> str | None:
        """Devolve a chave da notícia parecida já vista, ou None (e passa a conhecer esta)."""
        if chave in self._chaves:
            return chave
        m = assinatura(texto, permutacoes=self._permutacoes)
        parecidas = self._lsh.query(m)
        if parecidas:
            return sorted(parecidas)[0]
        self._lsh.insert(chave, m)
        self._chaves.add(chave)
        return None
