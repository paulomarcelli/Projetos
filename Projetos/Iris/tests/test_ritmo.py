"""A estatística dos sinais do grafo (graphrag/ritmo.py), sem banco."""

from __future__ import annotations

import random
from math import comb

import pytest

from graphrag.ritmo import Contagem, acelerados, cauda_binomial, sem_alarme_falso

# Um mês contra cinco: sem mudança nenhuma, um sexto dos dias é recente.
BASE = Contagem(1000, 5000)


@pytest.mark.parametrize(
    ("k", "n", "p"), [(3, 10, 0.2), (7, 9, 1 / 6), (1, 150, 0.01), (5, 5, 0.5)]
)
def test_cauda_igual_a_soma_exata(k, n, p):
    exata = sum(comb(n, i) * p**i * (1 - p) ** (n - i) for i in range(k, n + 1))
    assert cauda_binomial(k, n, p) == pytest.approx(exata, rel=1e-9)


def test_cauda_nas_bordas():
    assert cauda_binomial(0, 10, 0.3) == 1 and cauda_binomial(3, 10, 1.0) == 1
    assert cauda_binomial(1, 10, 0.0) == 0 and cauda_binomial(11, 10, 0.3) == 0


def test_correcao_conferida_a_mao():
    """Exemplo de cinco testes: os limites são 0,01, 0,02, 0,03, 0,04 e 0,05."""
    assert sem_alarme_falso([0.001, 0.2, 0.029, 0.021, 0.9]) == {0, 2, 3}
    assert sem_alarme_falso([0.02, 0.2, 0.9]) == set()
    assert sem_alarme_falso([]) == set()


def test_par_que_disparou_e_par_que_segue_igual():
    pares = [
        Contagem(9, 3),  # doze dias, nove no último mês: o esperado seriam dois
        Contagem(5, 25),  # o ritmo da base
        Contagem(2, 0),  # poucos dias para falar em ritmo
        Contagem(30, 150),  # sai todo dia, sempre saiu
    ]
    assert acelerados(pares, BASE) == [0]


def test_quando_a_base_inteira_cresce_ninguem_acelerou():
    """No último mês a coleta triplicou: um par que triplicou junto não é sinal."""
    dobrada = Contagem(3000, 5000)
    assert acelerados([Contagem(9, 15)], dobrada) == []


def test_base_nova_nao_tem_com_o_que_comparar():
    assert acelerados([Contagem(20, 0)], Contagem(500, 0)) == []
    assert acelerados([], Contagem(0, 0)) == []


def test_o_mais_improvavel_vem_primeiro():
    pares = [Contagem(8, 4), Contagem(15, 2)]
    assert acelerados(pares, BASE) == [1, 0]


def test_no_acaso_puro_quase_nada_e_apontado():
    """Dois mil pares sem mudança nenhuma, vinte rodadas: o teste sem correção apontaria dezenas em
    cada uma."""
    sorteio = random.Random(7)
    rodadas_com_alarme = 0
    for _ in range(20):
        pares = []
        for _ in range(2000):
            n = sorteio.randint(3, 40)
            recentes = sum(sorteio.random() < 1 / 6 for _ in range(n))
            pares.append(Contagem(recentes, n - recentes))
        rodadas_com_alarme += bool(acelerados(pares, BASE))
    assert rodadas_com_alarme <= 3
