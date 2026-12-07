"""Mudanças no tempo de um par de entidades (graphrag/mudancas.py): função pura."""

from __future__ import annotations

import random
from datetime import UTC, datetime

from graphrag.mudancas import Afirmacao, detectar


def af(
    ident,
    tipo,
    ano,
    mes=1,
    *,
    assercao="fato",
    vigencia="em_vigor",
    intensidade="moderada",
    predicado=None,
):
    return Afirmacao(
        id=ident,
        tipo=tipo,
        predicado=predicado or tipo,
        assercao=assercao,
        vigencia=vigencia,
        intensidade=intensidade,
        data=datetime(ano, mes, 1, tzinfo=UTC),
    )


def kinds(mudancas):
    return [(m.tipo, m.antes_id, m.depois_id) for m in mudancas]


def test_primeira_afirmacao_nao_e_mudanca():
    assert detectar([af(1, "cooperacao", 2025)]) == []


def test_inversao_de_cooperacao_para_conflito_e_volta():
    r = detectar([af(1, "cooperacao", 2025), af(2, "conflito", 2026), af(3, "cooperacao", 2027)])
    assert kinds(r) == [("inversao", 1, 2), ("inversao", 2, 3)]


def test_fonte_antiga_extraida_depois_entra_na_ordem_das_datas():
    lista = [af(1, "cooperacao", 2026, 11), af(2, "conflito", 2026, 12), af(3, "conflito", 2025)]
    for _ in range(5):
        random.shuffle(lista)
        assert kinds(detectar(lista)) == [("inversao", 3, 1), ("inversao", 1, 2)]


def test_encerramento_e_retomada_do_mesmo_tipo():
    r = detectar(
        [
            af(1, "cooperacao", 2024),
            af(2, "cooperacao", 2025, vigencia="encerrada"),
            af(3, "cooperacao", 2026, vigencia="em_vigor"),
        ]
    )
    assert kinds(r) == [("encerramento", 1, 2), ("retomada", 2, 3)]


def test_concretizacao_de_intencao_em_fato():
    r = detectar(
        [
            af(1, "fluxo", 2025, assercao="intencao", vigencia="prevista"),
            af(2, "fluxo", 2026, assercao="fato", vigencia="em_vigor"),
        ]
    )
    assert kinds(r) == [("concretizacao", 1, 2)]


def test_intensificacao_e_atenuacao():
    r = detectar(
        [
            af(1, "conflito", 2024, intensidade="baixa"),
            af(2, "conflito", 2025, intensidade="alta"),
            af(3, "conflito", 2026, intensidade="moderada"),
        ]
    )
    assert kinds(r) == [("intensificacao", 1, 2), ("atenuacao", 2, 3)]


def test_novo_tipo_sem_polaridade_oposta():
    r = detectar([af(1, "cooperacao", 2024), af(2, "dependencia", 2025)])
    assert kinds(r) == [("novo_tipo", 1, 2)]


def test_mesma_data_e_divergencia_nao_mudanca():
    r = detectar([af(1, "cooperacao", 2025), af(2, "conflito", 2025)])
    assert r == []


def test_sem_data_ou_sem_tipo_fica_fora_da_linha_do_tempo():
    sem_data = Afirmacao(
        id=9,
        tipo="conflito",
        predicado="ataca",
        assercao="fato",
        vigencia="em_vigor",
        intensidade="alta",
        data=None,
    )
    legado = Afirmacao(
        id=8,
        tipo=None,
        predicado="lidera",
        assercao=None,
        vigencia=None,
        intensidade=None,
        data=datetime(2025, 6, 1, tzinfo=UTC),
    )
    assert detectar([af(1, "cooperacao", 2024), sem_data, legado]) == []


def test_afirmacao_antiga_sem_assercao_nao_inventa_mudanca_de_vigencia():
    antiga = af(1, "cooperacao", 2024, assercao=None, vigencia=None, intensidade=None)
    r = detectar([antiga, af(2, "cooperacao", 2025, vigencia="encerrada")])
    assert kinds(r) == []


# ------------------------------------------------------------------ revisão da Sabrina (Fase 3)


def _hora(ident, tipo, dia, hora, **kw):
    a = af(ident, tipo, 2026, 12, **kw)
    return Afirmacao(**{**a.__dict__, "data": datetime(2026, 12, dia, hora, tzinfo=UTC)})


def test_mesmo_dia_em_horas_diferentes_nao_e_mudanca():
    assert detectar([_hora(1, "cooperacao", 2, 10), _hora(2, "conflito", 2, 23)]) == []


def test_mesmo_dia_conta_pela_data_em_utc():
    # 23h de 01/12 em Brasília = 02h de 02/12 em UTC: dias diferentes em UTC, é mudança
    from datetime import timedelta, timezone

    brt = timezone(timedelta(hours=-3))
    a = Afirmacao(
        **{**af(1, "cooperacao", 2026).__dict__, "data": datetime(2026, 12, 1, 12, tzinfo=UTC)}
    )
    b = Afirmacao(
        **{**af(2, "conflito", 2026).__dict__, "data": datetime(2026, 12, 1, 23, tzinfo=brt)}
    )
    assert [m.tipo for m in detectar([a, b])] == ["inversao"]


def test_especulacao_nao_inverte_relacao_de_fato():
    m = detectar(
        [_hora(1, "cooperacao", 1, 10), _hora(2, "conflito", 3, 10, assercao="especulacao")]
    )
    assert m == []


def test_anuncio_de_conflito_depois_de_anuncio_de_cooperacao_inverte():
    m = detectar(
        [
            _hora(1, "cooperacao", 1, 10, assercao="anuncio"),
            _hora(2, "conflito", 3, 10, assercao="intencao"),
        ]
    )
    assert [x.tipo for x in m] == ["inversao"]


def test_intencao_que_vira_fato_continua_concretizacao():
    m = detectar(
        [_hora(1, "cooperacao", 1, 10, assercao="intencao"), _hora(2, "cooperacao", 3, 10)]
    )
    assert [x.tipo for x in m] == ["concretizacao"]
