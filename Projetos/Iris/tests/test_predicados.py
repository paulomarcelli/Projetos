"""Predicados fechados do grafo temporal: o tipo do mapa e a simetria vêm da tabela."""

from __future__ import annotations

import pytest

from graphrag.predicados import PREDICADOS, polaridade, predicado

TIPOS_DO_MAPA = {"cooperacao", "competicao", "conflito", "dependencia", "influencia", "fluxo"}


def test_todo_predicado_tem_um_tipo_do_mapa():
    assert {p.tipo for p in PREDICADOS.values()} == TIPOS_DO_MAPA
    assert len(PREDICADOS) == 17


@pytest.mark.parametrize(
    ("nome", "tipo", "simetrico"),
    [
        ("coopera_com", "cooperacao", True),
        ("sanciona", "conflito", False),
        ("ataca", "conflito", False),
        ("comercia_com", "fluxo", True),
        ("exporta_para", "fluxo", False),
        ("depende_de", "dependencia", False),
        ("critica", "competicao", False),
    ],
)
def test_tipo_e_simetria(nome, tipo, simetrico):
    p = predicado(nome)
    assert (p.tipo, p.simetrico) == (tipo, simetrico)


def test_predicado_desconhecido():
    with pytest.raises(KeyError):
        predicado("namora")


def test_polaridade_separa_aproximacao_de_atrito():
    assert polaridade("cooperacao") == polaridade("fluxo") == 1
    assert polaridade("conflito") == polaridade("competicao") == -1
    assert polaridade("dependencia") == polaridade("influencia") == 0
