"""Países e regiões (shared/geografia)."""

from __future__ import annotations

import pytest

from shared.geografia import (
    detectar_paises,
    normalizar_iso3,
    paises,
    regiao_de,
    regioes_de,
)


def test_tabela_completa():
    tabela = paises()
    assert len(tabela) == 249
    assert tabela["BRA"].nome_pt == "Brasil" and tabela["BRA"].regiao == "america-sul"
    assert tabela["DEU"].nome_es == "Alemania"


@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("O Brasil e a Argentina assinaram o acordo.", ["BRA", "ARG"]),
        ("Brazil and the United States signed it.", ["BRA", "USA"]),
        ("México y EE.UU. acordaron reforzar la frontera.", ["MEX", "USA"]),
        ("Os EUA e a Coreia do Sul", ["USA", "KOR"]),
        ("o governo brasileiro respondeu", ["BRA"]),
        ("Papua-Nova Guiné e Guiné", ["PNG", "GIN"]),
        ("Guiné-Bissau e Guiné Equatorial", ["GNB", "GNQ"]),
        ("a nova lei da União Europeia", []),
        ("América Latina e América do Sul", []),
        ("", []),
    ],
)
def test_detecta_paises(texto, esperado):
    assert detectar_paises(texto) == esperado


def test_normalizar_iso3():
    assert normalizar_iso3(" bra ") == "BRA"
    with pytest.raises(ValueError):
        normalizar_iso3("BR")
    with pytest.raises(ValueError):
        normalizar_iso3("ZZZ")


def test_regioes():
    assert regiao_de("UKR") == "europa"
    assert regioes_de(["BRA", "ARG", "CHN"]) == ["america-sul", "asia-pacifico"]
