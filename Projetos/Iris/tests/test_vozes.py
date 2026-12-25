"""Vozes independentes: cópia de agência não vira consenso."""

from __future__ import annotations

import json
from itertools import combinations
from pathlib import Path
from types import SimpleNamespace

import pytest

from prospective_engine.vozes import agencia_creditada, agrupar, quase_iguais, sequencias

CONJUNTO = json.loads(
    (Path(__file__).parent / "fixtures" / "vozes_pt_en_es.json").read_text("utf-8")
)


def _item(texto, veiculo="", fonte=None):
    return SimpleNamespace(texto=texto, veiculo=veiculo, fonte=fonte)


def _grupos(*itens):
    grupos = agrupar(
        itens, texto=lambda i: i.texto, veiculo=lambda i: i.veiculo, fonte=lambda i: i.fonte
    )
    return [[itens.index(i) for i in g] for g in grupos]


def test_separa_copia_de_cobertura_propria_em_tres_linguas():
    """Todas as cópias são achadas e nenhum texto diferente é juntado."""
    itens = []
    for h, x in enumerate(CONJUNTO["historias"]):
        itens += [(f"{h}", t) for t in (x["original"], *x["copias"])]
        itens += [(f"{h}-{i}", t) for i, t in enumerate(x["outras"])]
    itens += [(f"d{i}", t) for i, t in enumerate(CONJUNTO["declaracao_comum"])]
    pares = list(combinations(itens, 2))
    assert sum(a[0] == b[0] for a, b in pares) == 16  # o conjunto tem cópias de verdade
    errados = [
        (a[1][:40], b[1][:40])
        for a, b in pares
        if quase_iguais(sequencias(a[1]), sequencias(b[1])) != (a[0] == b[0])
    ]
    assert errados == []


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        ("BRASÍLIA (Reuters) - O governo anunciou a medida.", "reuters"),
        ("GENEVA (AP) — Officials said on Monday.", "apnews"),
        ("O acordo foi assinado. *Com informações da AFP", "afp"),
        ("Texto da matéria (com agência EFE)", "efe"),
        ("Com informações da Agência Brasil.", "ebc"),
        ("O ministro disse à Reuters que não assina.", None),  # citada, não autora
        ("A AFP mostrou imagens do local.", None),
        ("", None),
    ],
)
def test_credito_de_agencia(texto, esperado):
    assert agencia_creditada(texto) == esperado


def test_agrupa_por_veiculo_agencia_e_texto_e_a_ligacao_passa_adiante():
    original = CONJUNTO["historias"][0]["original"]
    copia = CONJUNTO["historias"][0]["copias"][0]
    itens = (
        _item(original, "folha"),
        _item(copia, "uol"),  # cópia do primeiro
        _item("Outra matéria do mesmo portal, sobre um assunto diferente.", "uol"),
        _item("CAIRO (Reuters) - Negociadores voltaram à mesa.", "g1"),
        _item("Texto próprio da agência sobre outra coisa.", "reuters"),
        _item("Livro sem veículo.", "", "f1"),
        _item("Outra página do mesmo livro.", "", "f1"),
        _item("Voz sozinha.", "nexo"),
    )
    assert _grupos(*itens) == [[0, 1, 2], [3, 4], [5, 6], [7]]


def test_textos_curtos_pedem_mais_semelhanca():
    a = sequencias("Brasil e China assinam acordo sobre soja")
    b = sequencias("Brasil e China assinam acordo para exportar carne bovina")
    assert not quase_iguais(a, b)
    frase = "o Brasil impôs sanções à China"
    assert quase_iguais(sequencias(frase), sequencias(f"“{frase.upper()}”"))
    assert not quase_iguais(sequencias("três palavras só"), sequencias("três palavras só"))
