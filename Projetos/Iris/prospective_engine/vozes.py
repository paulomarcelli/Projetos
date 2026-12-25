"""Quantas vozes independentes há entre os textos: a mesma matéria em cinco jornais é uma só.

A Iris mede a qualidade da evidência pelos veículos que sustentam uma afirmação. Contar só o nome
do veículo engana: uma nota de agência republicada por vários jornais pareceria consenso. Aqui dois
textos são a mesma voz quando:
- saíram do mesmo veículo (domínio normalizado) ou, sem veículo, da mesma fonte;
- creditam a mesma agência ("(Reuters) -", "com informações da AFP");
- são quase o mesmo texto: boa parte das sequências de quatro palavras se repete.

A comparação é a clássica de quase duplicatas (Broder, 1997: conjuntos de sequências de palavras).
Usa a contenção, e não a semelhança de Jaccard, porque os trechos cortam a matéria em pontos
diferentes: o que importa é quanto do MENOR está no maior. Com no máximo 40 itens por dossiê, os
conjuntos são comparados direto, sem amostragem (MinHash) nem índice.

Não reconhece tradução: a mesma matéria em outra língua conta como outra voz.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Callable, Iterable

TAMANHO = 4  # palavras por sequência
# Quanto do texto menor precisa estar no maior. No conjunto tests/fixtures/vozes_pt_en_es.json (35
# textos escritos para isso), a cópia mais retocada tem 0,51 e o par diferente mais parecido, 0,17.
LIMIAR = 0.4
MINIMO_EM_COMUM = 8  # abaixo disso pode ser só a mesma declaração citada pelos dois
# Só o título, ou uma citação do grafo: há pouco texto para errar, então a exigência sobe.
CURTO = 20
LIMIAR_CURTO = 0.6
MINIMO_CURTO = 4
_PALAVRA = re.compile(r"\w+")

# Agência que assina o texto, pelo nome que aparece no crédito → o domínio dela, para casar com o
# veículo quando a base também tem o original.
AGENCIAS = {
    "reuters": "reuters",
    "afp": "afp",
    "associated press": "apnews",
    "ap": "apnews",
    "efe": "efe",
    "lusa": "lusa",
    "ansa": "ansa",
    "dpa": "dpa",
    "xinhua": "xinhuanet",
    "tass": "tass",
    "bloomberg": "bloomberg",
    "agencia brasil": "ebc",
    "estadao conteudo": "estadao",
    "folhapress": "folha",
    "deutsche welle": "dw",
    "bbc news brasil": "bbc",
}
_NOMES = "|".join(sorted((re.escape(n) for n in AGENCIAS), key=len, reverse=True))
_CREDITOS = (
    # "BRASÍLIA (Reuters) - O governo..."
    re.compile(rf"^.{{0,80}}?\(\s*(?:com\s+)?({_NOMES})\s*\)\s*[-–—]"),
    # "Com informações da AFP", "com conteúdo da Agência Brasil"
    re.compile(
        rf"\bcom\s+(?:informac\w+|conteudo|dados|texto)\s+(?:d[aeo]s?\s+)?(?:agencias?\s+)?({_NOMES})\b"
    ),
    # "(Com Reuters)", "(com agência EFE)"
    re.compile(rf"\(\s*com\s+(?:a\s+)?(?:agencia\s+)?({_NOMES})\s*\)"),
)


def _simples(texto: str | None) -> str:
    plano = unicodedata.normalize("NFKD", (texto or "").casefold())
    return "".join(c for c in plano if not unicodedata.combining(c))


def agencia_creditada(texto: str | None) -> str | None:
    """O domínio da agência que assina o texto. "Disse à Reuters" não é crédito: ali a agência é
    citada, e a matéria é do veículo."""
    plano = _simples(texto)
    for padrao in _CREDITOS:
        if achou := padrao.search(plano):
            return AGENCIAS[achou.group(1)]
    return None


def sequencias(texto: str | None) -> frozenset[tuple[str, ...]]:
    palavras = _PALAVRA.findall(_simples(texto))
    return frozenset(zip(*(palavras[i:] for i in range(TAMANHO)), strict=False))


def quase_iguais(a: frozenset, b: frozenset) -> bool:
    if not a or not b:
        return False
    if a == b:  # citação curta repetida palavra por palavra
        return True
    menor, comum = min(len(a), len(b)), len(a & b)
    if menor < CURTO:
        return comum >= MINIMO_CURTO and comum / menor >= LIMIAR_CURTO
    return comum >= MINIMO_EM_COMUM and comum / menor >= LIMIAR


def agrupar[T](
    itens: Iterable[T],
    *,
    texto: Callable[[T], str],
    veiculo: Callable[[T], str],
    fonte: Callable[[T], object],
) -> list[list[T]]:
    """Os itens agrupados por voz, na ordem em que apareceram. A ligação passa adiante: se A copia
    B e B é do mesmo veículo que C, os três são uma voz."""
    lista = list(itens)
    pai = list(range(len(lista)))

    def raiz(i: int) -> int:
        while pai[i] != i:
            pai[i] = pai[pai[i]]
            i = pai[i]
        return i

    def unir(i: int, j: int) -> None:
        a, b = raiz(i), raiz(j)
        if a != b:
            pai[max(a, b)] = min(a, b)

    primeiro: dict[object, int] = {}
    conjuntos = []
    for i, item in enumerate(lista):
        corpo = texto(item)
        conjuntos.append(sequencias(corpo))
        chaves = [("fonte", fonte(item))] if fonte(item) is not None else []
        if nome := veiculo(item):
            chaves.append(("veiculo", nome))
        if agencia := agencia_creditada(corpo):
            chaves.append(("veiculo", agencia))
        for chave in chaves:
            unir(primeiro.setdefault(chave, i), i)
    for i in range(len(lista)):
        for j in range(i):
            if raiz(i) != raiz(j) and quase_iguais(conjuntos[i], conjuntos[j]):
                unir(i, j)
    grupos: dict[int, list[T]] = {}
    for i, item in enumerate(lista):
        grupos.setdefault(raiz(i), []).append(item)
    return list(grupos.values())
