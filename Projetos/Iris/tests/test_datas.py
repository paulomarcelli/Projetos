"""A data de um acontecimento só vai até onde a fonte vai."""

from __future__ import annotations

from datetime import UTC, datetime

import pytest

from prospective_engine import datas

DEZ = datetime(2026, 12, 1, tzinfo=UTC)
HOJE = datetime(2026, 12, 25, tzinfo=UTC)


@pytest.mark.parametrize(
    ("proposta", "texto", "publicada", "esperado"),
    [
        # o texto traz tudo
        ("2026-10-04", "O primeiro turno foi em 4 de outubro de 2026.", DEZ, "2026-10-04"),
        ("2026-10-04", "The vote took place on October 4, 2026.", None, "2026-10-04"),
        ("2026-10-04", "Firmado em 04/10/2026, em Genebra.", None, "2026-10-04"),
        # o dia inventado cai
        ("2026-10-04", "O primeiro turno foi em outubro de 2026.", None, "2026-10"),
        # o mês inventado cai
        ("2019-03-12", "Em 2019, a China suspendeu a compra de canola.", DEZ, "2019"),
        # sem ano no texto, vale a data da publicação
        ("2026-11-30", "O governo impôs sanções na segunda-feira.", DEZ, "2026-11"),
        ("2026-12-01", "O governo impôs sanções nesta terça-feira (1).", DEZ, "2026-12-01"),
        ("2026-03", "O acordo saiu em março, depois de meses.", DEZ, "2026-03"),
        ("2027-05", "La cumbre será en mayo, en Lima.", DEZ, "2027-05"),
        ("2026", "O governo impôs sanções.", DEZ, "2026"),
        # nada confirma
        ("2024-03", "O governo impôs sanções na segunda-feira.", DEZ, None),
        ("2026-08-10", "O governo impôs sanções na segunda-feira.", DEZ, None),
        ("2024-03", "O acordo saiu em março, depois de meses.", DEZ, None),
        ("2026-10", "O governo impôs sanções.", None, None),
        # "may" verbo não é maio
        ("2026-05", "The ministers may meet again, officials said.", DEZ, None),
        ("2027-05", "Leaders will meet in May, officials said.", DEZ, "2027-05"),
        # não é data
        ("em breve", "Em 2026.", DEZ, None),
        ("2026-13", "Em 2026.", DEZ, None),
        (None, "Em 2026.", DEZ, None),
    ],
)
def test_conferir(proposta, texto, publicada, esperado):
    data = datas.conferir(proposta, [(texto, publicada)])
    assert (data.iso if data else None) == esperado


def test_fica_a_fonte_que_confirma_mais():
    fontes = [("Foi em 2026.", None), ("Foi em 4 de outubro de 2026.", None)]
    assert datas.conferir("2026-10-04", fontes).iso == "2026-10-04"


@pytest.mark.parametrize(
    ("data", "agendado", "esperado"),
    [
        ("2026-10-04", False, "ocorreu"),
        ("2026", False, "ocorreu"),
        ("2027-10", False, "agendado"),  # a fonte é de dezembro: não pode contar outubro de 2027
        ("2027-10", True, "agendado"),
        ("2026-12", True, "agendado"),
        ("2026-12-10", True, None),  # estava marcado, venceu, e a base não sabe se aconteceu
        ("2026-12-10", False, None),  # depois da publicação e antes de hoje: idem
    ],
)
def test_situar(data, agendado, esperado):
    assert datas.situar(datas.ler(data), DEZ, HOJE, agendado=agendado) == esperado


def test_rotulo_igual_ao_da_linha_do_tempo():
    assert datas.rotulo("2026-10-04") == "4 out. 2026"
    assert datas.rotulo("2026-05") == "mai. 2026"
    assert datas.rotulo("2026") == "2026"
