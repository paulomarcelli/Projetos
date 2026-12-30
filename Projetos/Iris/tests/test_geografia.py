"""Países e regiões (shared/geografia)."""

from __future__ import annotations

import time
import unicodedata

import pytest

from shared.geografia import (
    detectar_paises,
    normalizar_iso3,
    paises,
    regiao_de,
    regioes_de,
    so_paises,
)


def test_tabela_completa():
    tabela = paises()
    assert len(tabela) == 250  # os 249 da ISO 3166-1 e o Kosovo, com o código de uso comum
    assert tabela["BRA"].nome_pt == "Brasil" and tabela["BRA"].regiao == "america-sul"
    assert tabela["DEU"].nome_es == "Alemania"
    assert tabela["XKX"].nome_pt == "Kosovo" and tabela["XKX"].regiao == "europa"


def test_nomes_que_servem_de_rotulo():
    nomes = {i: paises()[i].nome_pt for i in ("COD", "HKG", "MAC", "PSE", "MMR")}
    assert nomes == {
        "COD": "República Democrática do Congo",
        "HKG": "Hong Kong",
        "MAC": "Macau",
        "PSE": "Palestina",
        "MMR": "Mianmar",
    }


def test_todo_estado_tem_regiao_e_todo_nome_em_portugues_e_achado():
    """Só os territórios sem população ficam sem região. O nome que também é palavra comum ou nome
    de gente só vale escrito por inteiro (veja os casos de "Reunião" abaixo)."""
    sem_regiao = {i for i, p in paises().items() if p.regiao is None}
    assert sem_regiao == {"ATA", "ATF", "BVT", "HMD", "IOT", "SGS", "UMI"}
    ambiguos = {"AIA", "BLM", "DMA", "GGY", "GLP", "GRD", "JEY", "MAF", "MUS", "REU", "SHN"}
    for iso3, pais in paises().items():
        assert detectar_paises(pais.nome_pt) == ([] if iso3 in ambiguos else [iso3]), pais.nome_pt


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


@pytest.mark.parametrize(
    "texto, esperado",
    [
        # feminino e plural, em pt, es e en
        ("empresas chinesas e francesas", ["CHN", "FRA"]),
        ("exportadoras mexicanas, colombianas e canadenses", ["MEX", "COL", "CAN"]),
        ("tropas sul-coreanas e norte-coreanas", ["KOR", "PRK"]),
        ("as polonesas, as ucranianas e as alemãs", ["POL", "UKR", "DEU"]),
        ("las empresas brasileñas, alemanas e iraníes", ["BRA", "DEU", "IRN"]),
        ("Polish, Hungarian and Iraqi officials", ["POL", "HUN", "IRQ"]),
        # países que a lista antiga não tinha
        ("queniano, etíope, marroquina e vietnamitas", ["KEN", "ETH", "MAR", "VNM"]),
        ("Filipino and Thai fishermen", ["PHL", "THA"]),
        ("a proposta indiana e a Indian Navy", ["IND"]),
        ("os sérvios e os kosovares", ["SRB", "XKX"]),
        # nome e gentílico de um país dentro do nome de outro
        ("refugiados sul-sudaneses; South Sudanese refugees", ["SSD"]),
        ("Irlanda do Norte e Irlanda", ["GBR", "IRL"]),
        ("Papua Nova Guiné e a ilha da Nova Guiné", ["PNG"]),
        ("the Republic of Korea and the DPRK", ["KOR", "PRK"]),
        ("rebeldes do M23 no leste do Congo", ["COD"]),
        ("República do Congo e República Democrática do Congo", ["COG", "COD"]),
    ],
)
def test_gentilicos_em_todas_as_formas(texto, esperado):
    assert detectar_paises(texto) == esperado


@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("As relações sino-brasileiras até 2030", ["CHN", "BRA"]),
        ("a rivalidade sino-americana", ["CHN", "USA"]),
        ("Sino-Russian ties and the Franco-German engine", ["CHN", "RUS", "FRA", "DEU"]),
        ("a guerra russo-ucraniana", ["RUS", "UKR"]),
        ("cooperação luso-brasileira e nipo-brasileira", ["PRT", "BRA", "JPN"]),
        ("comércio Brasil-China", ["BRA", "CHN"]),
        ("US-China trade", ["USA", "CHN"]),
        ("o governo\nnorte-\namericano e os Estados\nUnidos", ["USA"]),  # quebra de linha do PDF
        ("países latino-americanos e hispano-americanos", []),
        ("o franco-atirador ouviu o sino", []),
        ("no Indo-Pacífico", []),
    ],
)
def test_nomes_compostos(texto, esperado):
    assert detectar_paises(texto) == esperado


@pytest.mark.parametrize(
    "texto, esperado",
    [
        # o til, a cedilha e o acento separam o país de outra palavra
        ("Israel e Irã depois do acordo", ["ISR", "IRN"]),
        ("Omã media as conversas; IRÃ responde", ["OMN", "IRN"]),
        ("Os ministros irão a Brasília, e o texto irá a voto", []),
        ("a ira dos eleitores", []),
        ("Zona Franca de Manaus, em conversa franca", []),
        ("França e Sérvia", ["FRA", "SRB"]),
        ("o acordo servia de base", []),
        ("a delegação camaronesa e o ministro camaronês", ["CMR"]),
        # a maiúscula também
        ("Milei gana las elecciones", []),
        ("Gana e Camarões", ["GHA", "CMR"]),
        ("exportação de camarões", []),
        ("Indiana Jones", []),
        ("to polish its image", []),
        ("US imposes tariffs on UK and UAE", ["USA", "GBR", "ARE"]),
        ("El gobierno usa US$ 10 millones, or US $11 million; let us go", []),
        ("Germán Garavano", []),
        # palavra comum ou nome de gente: só com o nome por inteiro
        ("Reunião de cúpula em Granada com Maurício", []),
        ("a ilha da Reunião, as Ilhas Maurício e Grenada", ["REU", "MUS", "GRD"]),
        ("New Jersey e Novo México", []),
        ("o primeiro-ministro Luís Montenegro e Jordan Bardella", []),
        ("Montenegro na OTAN", ["MNE"]),
        ("a linha do Equador e o Oceano Índico; the Indian Ocean", []),
        # nome de gente, de outro lugar ou de outra coisa
        ("Volker Türk, da ONU, cobrou uma resposta", []),
        ("University of New South Wales; the North Atlantic; New England", []),
        ("pirataria no Golfo da Guiné e no Gulf of Guinea", []),
        ("a doença holandesa, segundo a Fundação Rosa Luxemburgo", []),
        ("um navio no estreito de Formosa", ["TWN"]),
        # do continente, não dos Estados Unidos
        ("um acordo americano", []),
        ("o governo norte-americano", ["USA"]),
    ],
)
def test_nome_que_e_outra_palavra_nao_conta(texto, esperado):
    assert detectar_paises(texto) == esperado


def test_texto_decomposto_vale_como_o_composto():
    """PDF e site às vezes mandam a letra e o acento separados (NFD)."""
    assert detectar_paises(unicodedata.normalize("NFD", "Irã, França e Omã")) == [
        "IRN",
        "FRA",
        "OMN",
    ]


def test_detectar_e_rapido():
    """Roda em cada trecho de cada documento e em cada notícia. Folga larga: o tempo real é perto de
    0,15 ms neste texto de mil letras; o teste pega só a volta ao caminho lento."""
    texto = "O governo brasileiro e as autoridades chinesas discutiram a exportação de soja. " * 12
    inicio = time.process_time()  # de processador: a máquina ocupada não conta
    for _ in range(200):
        detectar_paises(texto)
    assert (time.process_time() - inicio) / 200 < 0.002


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        ("Reino Unido e França", ["GBR", "FRA"]),
        ("Alemanha, Índia e Japão", ["DEU", "IND", "JPN"]),
        ("Estados Unidos / China", ["USA", "CHN"]),
        ("Trinidad e Tobago", ["TTO"]),
        ("República Popular da China", ["CHN"]),
        ("EUA e aliados", []),
        ("Governo do Brasil", []),
        ("União Europeia", []),
        ("", []),
    ],
)
def test_nome_feito_so_de_paises(texto, esperado):
    assert so_paises(texto) == esperado


def test_normalizar_iso3():
    assert normalizar_iso3(" bra ") == "BRA"
    with pytest.raises(ValueError):
        normalizar_iso3("BR")
    with pytest.raises(ValueError):
        normalizar_iso3("ZZZ")


def test_regioes():
    assert regiao_de("UKR") == "europa"
    assert regioes_de(["BRA", "ARG", "CHN"]) == ["america-sul", "asia-pacifico"]
