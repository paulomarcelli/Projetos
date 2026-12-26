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


# ---------------------------------------------------- fontes de cada relação (pedido da Sofia)


def test_fontes_da_relacao_vem_das_evidencias_sem_inventar():
    from dataclasses import replace

    from graphrag.temporal import _fontes_da_relacao

    fonte = uuid.uuid4()
    a1 = replace(
        af(1, "coopera_com", "em_vigor", 4, fonte=fonte),
        url="https://n.example/a",
        veiculo="Agência X",
        titulo="Brasil e China",
    )
    repetida = replace(a1, id=2)  # a mesma citação da mesma fonte: uma entrada só
    sem_metadado = replace(
        af(3, "coopera_com", "em_vigor", 2), veiculo=None, titulo=None, url=None, data=None
    )
    no_ano = replace(af(4, "coopera_com", "em_vigor", 1), precisao_da_data="ano", url=None)
    fontes = _fontes_da_relacao([a1, repetida, sem_metadado, no_ano])
    assert fontes[0] == {
        "citacao": a1.evidencia,
        "veiculo": "Agência X",
        "data": "2026-12-04",
        "titulo": "Brasil e China",
        "url": "https://n.example/a",
    }
    assert len(fontes) == 2  # a sem veículo, título, url e data não vira fonte inventada
    assert fontes[1]["data"] == "2026" and "url" not in fontes[1]
    assert _fontes_da_relacao([sem_metadado]) == []


def test_fonte_do_acervo_leva_o_documento_e_a_pagina():
    from dataclasses import replace

    from graphrag.temporal import _fontes_da_relacao
    from shared.esquemas import FonteDaRelacao

    documento = uuid.uuid4()
    do_acervo = replace(
        af(1, "coopera_com", "em_vigor", 4, fonte=documento), tipo_da_fonte="pdf", chunk_id=31
    )
    (com_pagina,) = _fontes_da_relacao([do_acervo], {31: 7})
    assert (com_pagina["documento"], com_pagina["pagina"]) == (str(documento), 7)
    assert FonteDaRelacao(**com_pagina).model_dump() == com_pagina
    (sem_pagina,) = _fontes_da_relacao([do_acervo])
    assert sem_pagina["documento"] == str(documento) and "pagina" not in sem_pagina
    (noticia,) = _fontes_da_relacao([replace(do_acervo, tipo_da_fonte="noticia")], {31: 7})
    assert not {"documento", "pagina"} & set(noticia)  # notícia só tem o endereço dela


def test_fonte_da_relacao_omite_campos_ausentes_no_json():
    from shared.esquemas import FonteDaRelacao

    f = FonteDaRelacao(citacao="O Brasil e a China cooperam", veiculo="v", data="2026")
    assert f.model_dump(mode="json") == {
        "citacao": "O Brasil e a China cooperam",
        "veiculo": "v",
        "data": "2026",
    }
