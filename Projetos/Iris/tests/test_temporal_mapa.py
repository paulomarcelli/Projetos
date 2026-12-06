"""Regras do agregado do mapa (graphrag/temporal.py), puras: revisão da Sabrina, Fase 3."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from graphrag.temporal import (
    AfirmacaoComFonte,
    EntidadeDoGrafo,
    _confianca,
    _fontes_independentes,
    _vigentes,
)

BRA = EntidadeDoGrafo(1, "Brasil", "pais", "BRA")
CHN = EntidadeDoGrafo(2, "China", "pais", "CHN")


def af(ident, predicado, vigencia, dia, *, evidencia=None, fonte=None, assercao="fato"):
    return AfirmacaoComFonte(
        id=ident,
        origem=BRA,
        destino=CHN,
        predicado=predicado,
        tipo="cooperacao",
        assercao=assercao,
        vigencia=vigencia,
        valida_de=None,
        valida_ate=None,
        intensidade="moderada",
        confianca="alta",
        evidencia=evidencia or f"O Brasil e a China {predicado} ({ident})",
        fonte_id=fonte or uuid.uuid4(),
        tipo_da_fonte="noticia",
        titulo="t",
        veiculo="v",
        url=None,
        data=datetime(2026, 12, dia, tzinfo=UTC),
        precisao_da_data="dia",
        chunk_id=None,
        chave_da_fonte=str(fonte or uuid.uuid4()),
    )


def test_encerrada_mais_nova_tira_so_o_proprio_predicado():
    # mais recente primeiro, como sai da consulta
    lista = [
        af(3, "firma_acordo_com", "encerrada", 5),
        af(2, "coopera_com", "em_vigor", 4),
        af(1, "firma_acordo_com", "em_vigor", 1),
    ]
    assert [a.id for a in _vigentes(lista)] == [2]


def test_predicado_retomado_depois_de_encerrado_fica():
    lista = [af(2, "coopera_com", "em_vigor", 5), af(1, "coopera_com", "encerrada", 1)]
    assert [a.id for a in _vigentes(lista)] == [2, 1]


def test_nota_de_agencia_repetida_conta_uma_fonte():
    texto = "O Brasil e a China assinaram o acordo, informou a agência."
    lista = [
        af(1, "coopera_com", "em_vigor", 1, evidencia=texto),
        af(2, "coopera_com", "em_vigor", 1, evidencia=texto),
    ]
    assert _fontes_independentes(lista) == 1
    assert _confianca(lista) == "moderada"  # antes: "alta" (duas fontes e um fato)
    outra = af(3, "coopera_com", "em_vigor", 2, evidencia="Pequim confirmou o acordo com o Brasil.")
    assert _fontes_independentes([*lista, outra]) == 2
    assert _confianca([*lista, outra]) == "alta"
