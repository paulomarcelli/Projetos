"""Conversa (Fase 5), partes puras: intenção, delimitação a partir do contexto e eventos SSE."""

from __future__ import annotations

import asyncio
import json
import time
import uuid
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from backend.api import routes_conversa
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


@pytest.mark.parametrize(
    ("pergunta", "fim"),
    [
        ("Para onde vai a venda de soja brasileira à China até 2032?", 2032),
        ("Como o acordo de 2015 muda entre 2028 e 2035?", 2035),
        ("O que muda no Ártico na próxima década?", 2036),
        ("O que muda na OTAN nos próximos três anos?", 2029),
        ("O que muda na OTAN nos próximos 12 anos?", 2038),
        ("O que mudou desde 2014 na Crimeia?", 2031),
    ],
)
def test_sem_prazo_escolhido_vale_o_que_a_pergunta_diz(pergunta, fim):
    d = delimitacao_da_pergunta(pergunta, ContextoDaPergunta(), HOJE)
    assert (d.horizonte.inicio, d.horizonte.fim) == (2027, fim)
    escolhido = ContextoDaPergunta.model_validate({"horizonte": 3})
    assert delimitacao_da_pergunta(pergunta, escolhido, HOJE).horizonte.fim == 2029


def test_documentos_anexados_vao_na_delimitacao():
    a, b = str(uuid.uuid4()), str(uuid.uuid4())
    ctx = ContextoDaPergunta.model_validate({"delimitacao": {"documentos": [a, "x", b, a]}})
    d = delimitacao_da_pergunta("O que muda no Ártico até 2035?", ctx, HOJE)
    assert [str(x) for x in d.documentos] == [a, b]  # sem repetição, e o que não é id fica de fora
    muitos = [str(uuid.uuid4()) for _ in range(12)]
    ctx = ContextoDaPergunta.model_validate({"delimitacao": {"documentos": muitos}})
    d = delimitacao_da_pergunta("O que muda no Ártico até 2035?", ctx, HOJE)
    assert [str(x) for x in d.documentos] == muitos[:8]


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


def test_fluxo_manda_sinal_de_vida_enquanto_o_modelo_pensa(monkeypatch):
    """A etapa dos cenários passou 4 min 33 s calada na análise real de 30/12/2026, e a tela (que
    espera 3 minutos sem nada) desistiu dela. O sinal é um comentário SSE: não é evento."""
    monkeypatch.setattr(routes_conversa, "SINAL_DE_VIDA_S", 0.03)
    etapa = {"tipo": "etapa", "etapa": "cenarios"}
    fim = {"tipo": "resposta", "resposta": {"tipo": "indisponivel"}}
    terminou = []

    def gerar():
        yield etapa
        time.sleep(0.25)
        yield fim

    async def ler():
        fluxo = routes_conversa._fluxo_em_thread(gerar, lambda: terminou.append(True))
        return [parte async for parte in fluxo]

    partes = asyncio.run(ler())
    assert partes[0] == evento_sse(etapa) and partes[-1] == evento_sse(fim)
    vida = partes[1:-1]
    assert len(vida) >= 3 and set(vida) == {": ok\n\n"}
    assert terminou == [True]


def test_sinal_de_vida_vem_antes_do_corte_comum_dos_proxies():
    """nginx e a maioria dos serviços de hospedagem fecham uma conexão calada em 30 a 60 s."""
    assert 5 <= routes_conversa.SINAL_DE_VIDA_S <= 20
