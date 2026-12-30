"""O núcleo da pergunta: o que a busca procura quando a pergunta é sobre o futuro."""

from __future__ import annotations

import pytest

from rag.pergunta import nucleo


@pytest.mark.parametrize(
    ("pergunta", "esperado"),
    [
        (
            "Para onde vai a venda de soja brasileira à China até 2032?",
            "venda de soja brasileira à China",
        ),
        ("Qual o futuro do programa nuclear do Irã?", "programa nuclear do Irã"),
        ("Como pode evoluir a crise em Cuba nos próximos cinco anos?", "crise em Cuba"),
        ("Como a guerra no Sudão pode evoluir até 2030?", "guerra no Sudão"),
        ("O que pode mudar com as eleições na Argentina em 2027?", "eleições na Argentina em 2027"),
        ("O que vem depois das sanções entre Brasil e China?", "sanções entre Brasil e China"),
        (
            "Como a guerra na Ucrânia pode mudar a relação entre Alemanha e Rússia?",
            "guerra na Ucrânia pode mudar a relação entre Alemanha e Rússia",
        ),
        ("Quais os cenários possíveis para o Haiti na próxima década?", "Haiti"),
        ("O comércio com a Índia entre 2027 e 2032", "O comércio com a Índia"),
        ("What will happen to trade between the EU and Mercosur by 2032?",)
        + ("trade between the EU and Mercosur",),
        ("How could the war in Sudan evolve over the next five years?", "war in Sudan"),
        ("What is the future of NATO spending in the long term?", "NATO spending"),
        ("¿Cómo puede evolucionar la migración venezolana hasta 2030?", "migración venezolana"),
        ("¿Hacia dónde va el litio de Bolivia en los próximos diez años?", "litio de Bolivia"),
        ("¿Qué puede pasar con la violencia en Ecuador de aquí a 2030?", "violencia en Ecuador"),
    ],
)
def test_pergunta_sobre_o_futuro_vira_o_assunto(pergunta, esperado):
    assert nucleo(pergunta) == esperado
    assert nucleo(esperado) == esperado  # aplicar de novo não muda nada


@pytest.mark.parametrize(
    "texto",
    [
        "Por que o Brasil suspendeu a venda de carne para a China?",
        "Quem vai liderar a força internacional contra as gangues no Haiti?",
        "What did NATO decide about defence budgets?",
        "¿Por qué Colombia dejó de comprar armas israelíes?",
        "Crise diplomática entre Brasil e Israel",
        "A eleição de 2030 no Brasil",  # o ano faz parte do assunto
        "Como",
        "",
    ],
)
def test_o_que_nao_e_sobre_o_futuro_fica_como_esta(texto):
    assert nucleo(texto).strip("?") == texto.strip("¿?")
