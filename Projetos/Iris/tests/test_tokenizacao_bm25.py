"""Tokenização com spaCy (pt, en, es), temas e BM25 conferido contra o rank_bm25."""

from __future__ import annotations

import math

import pytest
from rank_bm25 import BM25Okapi

from rag.bm25 import IndiceBM25
from rag.temas import TEMAS, detectar_temas
from rag.tokenizacao import adivinhar_idioma, tokenizar, tokenizar_documentos, tokens_da_pergunta


def test_lemas_sem_acento_e_sem_stopwords_pt():
    tokens = tokenizar("As sanções foram impostas aos países europeus.", "pt")
    assert "sancao" in tokens and "pais" in tokens
    assert "as" not in tokens and "aos" not in tokens and "." not in tokens


def test_singular_e_plural_casam_pt_es():
    assert set(tokenizar("sanção", "pt")) & set(tokenizar("sanções", "pt"))
    assert set(tokenizar("acuerdo", "es")) & set(tokenizar("acuerdos", "es"))


def test_ingles():
    tokens = tokenizar("The ships were attacked in the Red Sea", "en")
    assert "ship" in tokens and "attack" in tokens and "the" not in tokens


def test_idioma_desconhecido_adivinha():
    assert adivinhar_idioma("Os navios foram atacados no mar e as rotas mudaram") == "pt"
    assert adivinhar_idioma("Los barcos fueron atacados en el mar y las rutas cambiaron") == "es"
    assert adivinhar_idioma("The ships were attacked at sea and the routes changed") == "en"
    assert tokenizar("Las sanciones contra el país", None)


def test_lote_igual_ao_individual():
    pares = [("Brasil e China", "pt"), ("Trade talks resumed", "en"), ("", "es")]
    assert tokenizar_documentos(pares) == [tokenizar(t, i) for t, i in pares]


def test_pergunta_junta_os_tres_idiomas():
    tokens = tokens_da_pergunta("sanções")
    assert "sancao" in tokens
    assert len(tokens) == len(set(tokens))


def test_temas():
    assert "seguranca" in detectar_temas("A OTAN reforçou as tropas e os mísseis na fronteira")
    assert "economia" in detectar_temas("Tariffs and exports fell as trade slowed")
    assert "energia" in detectar_temas("La OPEP recortó la producción de petróleo")
    assert detectar_temas("receita de bolo de cenoura") == []
    assert "seguranca" not in detectar_temas("A warning about Warsaw weather")
    assert "seguranca" in detectar_temas("Two wars and a coup")
    assert set(detectar_temas("diplomacia e embaixada")) <= set(TEMAS)


# ---------------------------------------------------------------- BM25

CORPUS = {
    10: ["sancao", "russia", "petroleo", "sancao"],
    20: ["acordo", "mercosul", "uniao", "europeia"],
    30: ["sancao", "ira", "nuclear"],
    40: ["petroleo", "opep", "corte", "producao", "petroleo", "preco"],
    50: ["clima", "cop", "acordo"],
}


class BM25Lucene(BM25Okapi):
    """rank_bm25 com o IDF do Lucene, log(1 + (N - df + 0,5) / (df + 0,5)): sempre positivo."""

    def _calc_idf(self, nd):
        for termo, df in nd.items():
            self.idf[termo] = math.log(1 + (self.corpus_size - df + 0.5) / (df + 0.5))


def test_bm25_igual_ao_rank_bm25_com_idf_do_lucene():
    ids = list(CORPUS)
    referencia = BM25Lucene([CORPUS[i] for i in ids])
    indice = IndiceBM25.construir(CORPUS.items())
    for pergunta in (["sancao"], ["petroleo", "sancao"], ["acordo", "clima"], ["inexistente"]):
        esperado = dict(zip(ids, referencia.get_scores(pergunta), strict=True))
        obtido = dict(indice.pontuar(pergunta))
        for i in ids:
            assert obtido.get(i, 0.0) == pytest.approx(esperado[i], abs=1e-9)


def test_bm25_buscar_ordena_e_filtra():
    indice = IndiceBM25.construir(CORPUS.items())
    assert [i for i, _ in indice.buscar(["petroleo"], k=5)] == [40, 10]
    assert [i for i, _ in indice.buscar(["sancao"], k=5, permitidos={30, 40})] == [30]
    assert indice.buscar(["inexistente"], k=5) == []
    assert indice.buscar([], k=5) == []


@pytest.mark.parametrize("n", [1, 2])
def test_bm25_acha_em_base_pequena(n):
    """Com o IDF do Okapi, base de 1 ou 2 trechos dá nota <= 0 a tudo e nada é achado."""
    base = {1: ["acordo", "mercosul", "uniao"], 2: ["sancao", "russia", "acordo"]}
    indice = IndiceBM25.construir(list(base.items())[:n])
    assert [i for i, _ in indice.buscar(["mercosul"], k=3)] == [1]
    assert {i for i, _ in indice.buscar(["acordo"], k=3)} == set(list(base)[:n])


def test_bm25_vazio():
    assert IndiceBM25.construir([]).buscar(["x"], k=3) == []
