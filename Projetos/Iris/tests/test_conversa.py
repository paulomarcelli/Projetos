"""Conversa (Fase 5), partes puras: intenção, delimitação a partir do contexto e eventos SSE."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from prospective_engine.conversa import (
    ContextoDaPergunta,
    PedidoDeConversa,
    delimitacao_da_pergunta,
    detectar_intencao,
    evento_sse,
    regioes_do_recorte,
)
from prospective_engine.conversa_servico import perguntar

HOJE = datetime(2026, 12, 6, tzinfo=UTC)


@pytest.mark.parametrize(
    ("pergunta", "intencao"),
    [
        ("Como isso afeta o Brasil?", "brasil"),
        ("Quais são os interesses dos países envolvidos?", "interesses"),
        ("O que poderia alterar esses cenários?", "alteracoes"),
        ("Como essa situação evoluiu historicamente?", "historia"),
        ("Quais indicadores devemos acompanhar?", "indicadores"),
        ("Quais sinais do Brasil devo acompanhar?", "indicadores"),  # a ordem do frontend vale
        ("Fale mais sobre a Alemanha.", "livre"),
    ],
)
def test_intencao_igual_a_do_frontend(pergunta, intencao):
    assert detectar_intencao(pergunta) == intencao


def test_regioes_do_recorte_por_nome_ou_id():
    assert regioes_do_recorte("Europa e América do Sul") == ["america-sul", "europa"]
    assert regioes_do_recorte("mena") == ["mena"]
    assert regioes_do_recorte("Global") == []
    assert regioes_do_recorte(None) == []


@pytest.mark.parametrize(
    ("recorte", "regioes"),
    [
        ("Sahel", ["africa"]),
        ("Golfo Pérsico", ["mena"]),
        ("Leste Europeu", ["europa"]),
        ("Balcãs", ["europa"]),
        ("Sudeste Asiático", ["asia-pacifico"]),
        ("Ásia Oriental", ["asia-pacifico"]),
        ("Global", []),
        ("Brasil", []),
    ],
)
def test_apelidos_de_regiao_que_nao_deixam_duvida(recorte, regioes):
    assert regioes_do_recorte(recorte) == regioes


def test_a_delimitacao_guarda_a_regiao_e_o_objetivo_que_a_pessoa_escreveu():
    ctx = ContextoDaPergunta.model_validate(
        {
            "delimitacao": {
                "recorte": " Amazônia ",
                "objetivo": "Preparar uma nota para o conselho.",
            }
        }
    )
    d = delimitacao_da_pergunta("Como a mineração pode mudar a floresta?", ctx, HOJE)
    assert d.recorte == "Amazônia" and d.regiao == []
    assert d.objetivo == "Preparar uma nota para o conselho."


def test_resposta_em_branco_e_o_mesmo_que_nao_responder():
    ctx = ContextoDaPergunta.model_validate({"delimitacao": {"recorte": " ", "objetivo": ""}})
    d = delimitacao_da_pergunta("Como a mineração pode mudar a floresta?", ctx, HOJE)
    assert (d.recorte, d.objetivo) == (None, None)


def test_recorte_comprido_e_cortado_e_nao_derruba_a_analise():
    ctx = ContextoDaPergunta.model_validate({"delimitacao": {"recorte": "Bacia do Prata " * 30}})
    d = delimitacao_da_pergunta("Como a mineração pode mudar a floresta?", ctx, HOJE)
    assert d.recorte.startswith("Bacia do Prata") and len(d.recorte) <= 200


@pytest.mark.parametrize(
    ("pergunta", "delimitacao", "diz"),
    [
        ("Irã?", {}, "pelo menos 10 caracteres"),
        ("Há 60% de chance de guerra no Irã?", {}, "probabilidade em número"),
        (
            "Como a mineração pode mudar a floresta?",
            {"objetivo": "Saber se há 60% de chance de lucro."},
            "probabilidade em número",
        ),
    ],
)
def test_pedido_que_a_iris_nao_aceita_diz_o_motivo(pergunta, delimitacao, diz):
    """Antes saía "Erro interno ao processar a pergunta", e a pessoa não sabia o que mudar."""
    pedido = PedidoDeConversa.model_validate(
        {"pergunta": pergunta, "contexto": {"delimitacao": delimitacao}}
    )
    servicos = SimpleNamespace(settings=SimpleNamespace(llm_configured=True))
    ultimo = list(perguntar(pedido, servicos, hoje=HOJE))[-1]["resposta"]
    assert ultimo["tipo"] == "erro" and diz in ultimo["mensagem"]


def test_delimitacao_usa_horizonte_atores_e_recorte():
    ctx = ContextoDaPergunta.model_validate(
        {
            "anteriores": [],
            "horizonte": 3,
            "delimitacao": {"recorte": "Europa", "atores": ["Alemanha", "Rússia"]},
        }
    )
    d = delimitacao_da_pergunta("Como a guerra muda a relação entre Alemanha e Rússia?", ctx, HOJE)
    assert (d.horizonte.inicio, d.horizonte.fim) == (2027, 2029)
    assert d.regiao == ["europa"] and d.atores == ["Alemanha", "Rússia"]


def test_delimitacao_com_intervalo_explicito_e_sem_horizonte():
    ctx = ContextoDaPergunta.model_validate(
        {"anteriores": [], "delimitacao": {"inicio": 2028, "ano": 2035}}
    )
    d = delimitacao_da_pergunta("Qual o futuro do Mercosul até 2035?", ctx, HOJE)
    assert (d.horizonte.inicio, d.horizonte.fim) == (2028, 2035)
    d = delimitacao_da_pergunta("Qual o futuro do Mercosul?", ContextoDaPergunta(), HOJE)
    assert (d.horizonte.inicio, d.horizonte.fim) == (2027, 2031)  # padrão: 5 anos


def test_contexto_recusa_campos_desconhecidos_e_horizonte_invalido():
    with pytest.raises(ValueError):
        ContextoDaPergunta.model_validate({"anteriores": [], "horizonte": 7})
    with pytest.raises(ValueError):
        ContextoDaPergunta.model_validate({"anteriores": [], "senha": "x"})


def test_evento_sse_e_uma_linha_data_json():
    linha = evento_sse({"tipo": "etapa", "etapa": "pergunta"})
    assert linha.startswith("data: ") and linha.endswith("\n\n")
    assert json.loads(linha[6:]) == {"tipo": "etapa", "etapa": "pergunta"}
    assert "\n" not in linha[:-2]  # o JSON vai numa linha só
