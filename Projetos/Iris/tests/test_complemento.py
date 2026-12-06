"""Complemento da conversa (Fase 5): resposta a uma pergunta seguinte, só a partir da análise
gravada, citando as evidências dela por id. SDK falso, sem rede."""

from __future__ import annotations

import json

import pytest
from test_prospectiva_motor import CENARIOS, ESTRUTURA, motor, sdk_em_sequencia
from test_prospectiva_validacao import dossie

from optimizer.cache import CacheEmMemoria
from optimizer.cache_semantico import CacheSemanticoEmMemoria
from optimizer.monitor import MonitorEmMemoria
from prospective_engine.complemento import interpretar, mensagens, responder
from prospective_engine.frontend import para_resultado
from prospective_engine.validacao import ErroDeAnalise
from shared.llm.erros import LLMError
from shared.llm.provedores import ClienteLLM, criar_provedor


@pytest.fixture
def analise(make_settings):
    return motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(dossie()).analise


@pytest.fixture
def ids(analise):
    return {e["id"] for e in para_resultado(analise)["evidencias"]}


def _cliente(make_settings, sdk):
    s = make_settings(deepseek_api_key="proxy-injected")
    return ClienteLLM(
        criar_provedor(s, sdk=sdk), settings=s, cache=CacheEmMemoria(), monitor=MonitorEmMemoria()
    )


def _resposta(*afirmacoes):
    return json.dumps({"afirmacoes": list(afirmacoes)})


def test_prompt_traz_a_analise_as_evidencias_e_a_pergunta(analise, ids):
    sistema, usuario = mensagens(analise, "Como isso afeta o Brasil?", "brasil", anteriores=["x"])
    assert "DADO" in sistema and "evidencias" in sistema
    assert "Como isso afeta o Brasil?" in usuario and "brasil" in usuario
    assert all(i in usuario for i in ids)  # o modelo vê os ids que pode citar
    assert analise.cenarios[0].nome in usuario


def test_interpretar_aceita_ids_validos_e_descarta_o_resto(ids):
    um = sorted(ids)[0]
    saida, descartes = interpretar(
        _resposta(
            {"texto": "A sanção está em vigor.", "tipo": "fato", "evidencias": [um, "e-z9-9"]},
            {"texto": "Fato sem evidência válida.", "tipo": "fato", "evidencias": ["e-z9-9"]},
            {"texto": "Pode haver retaliação.", "tipo": "hipotese"},
            {"texto": "A análise não cobre o setor de carne.", "tipo": "limitacao"},
            {"texto": "Tem 70% de chance de escalar.", "tipo": "inferencia"},
            {"texto": "Tipo estranho.", "tipo": "certeza"},
        ),
        ids,
    )
    assert [a["tipo"] for a in saida] == ["fato", "hipotese", "limitacao"]
    assert saida[0]["evidencias"] == [um] and "evidencias" not in saida[1]
    assert descartes == {
        "evidencia_inexistente": 2,
        "fato_sem_evidencia": 1,
        "probabilidade_numerica": 1,
        "afirmacao_invalida": 1,
    }


@pytest.mark.parametrize("bruto", ["não é json", "{}", '{"afirmacoes": []}'])
def test_resposta_sem_afirmacao_valida_e_erro(bruto, ids):
    with pytest.raises(ErroDeAnalise):
        interpretar(bruto, ids)


def test_responder_usa_flash_sem_raciocinio_e_o_cache_semantico(make_settings, analise, ids):
    um = sorted(ids)[0]
    texto = _resposta({"texto": "A sanção pesa no comércio.", "tipo": "fato", "evidencias": [um]})
    sdk = sdk_em_sequencia(texto)
    cliente, cache = _cliente(make_settings, sdk), CacheSemanticoEmMemoria()
    r = responder(cliente, analise, "Como isso afeta o Brasil?", cache_semantico=cache)
    assert r.intencao == "brasil" and not r.de_cache and r.custo_usd > 0
    assert r.afirmacoes[0]["evidencias"] == [um]
    pedido = sdk.chamadas[0]
    assert pedido["model"] == "deepseek-flash"
    assert pedido["extra_body"] == {"thinking": {"type": "disabled"}}

    # reformulação: vem do cache semântico, sem chamar o modelo
    r2 = responder(cliente, analise, "E como isso afeta o Brasil?", cache_semantico=cache)
    assert r2.de_cache and r2.custo_usd == 0 and r2.afirmacoes == r.afirmacoes
    assert len(sdk.chamadas) == 1
    # análise nova (outra versão): chama de novo (a fila do SDK falso está vazia: erro ao chamar)
    outra = analise.model_copy(update={"sintese": "Outra síntese da análise."})
    with pytest.raises(LLMError):
        responder(cliente, outra, "Como isso afeta o Brasil?", cache_semantico=cache)
