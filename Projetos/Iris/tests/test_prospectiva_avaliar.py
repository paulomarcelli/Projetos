"""Métricas da avaliação do motor prospectivo (sem rede): o que se mede em cada análise."""

from __future__ import annotations

import json

import analise_v4
import pytest
from test_prospectiva_motor import CENARIOS, ESTRUTURA, motor, sdk_em_sequencia
from test_prospectiva_validacao import dossie

from prospective_engine.avaliar import CASOS, carregar_casos, medir
from prospective_engine.dossie import Dossie


@pytest.fixture
def analise(make_settings):
    return motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(dossie()).analise


def test_medir_conta_afirmacoes_citacoes_e_cenarios(analise):
    m = medir(analise, espera="suficiente")
    assert m["estado"] == "pronta" and m["evidencia_suficiente"] is True
    assert m["acertou_a_espera"] is True
    assert m["afirmacoes"]["fato"] >= 1 and m["citacoes"] >= 1
    assert m["fatos_sem_citacao"] == 0
    assert m["textos_com_probabilidade"] == 0
    assert set(m["cenarios"]) == {"A", "B", "C"}
    for c in m["cenarios"].values():
        assert {"a_favor", "contra", "marcos", "sinais", "plausibilidade", "confianca"} <= set(c)
    assert 0 <= m["semelhanca_maxima_entre_narrativas"] <= 1
    assert m["fontes_citadas"] == len(analise.fontes)


def test_medir_o_que_a_versao_4_acrescentou():
    m = medir(analise_v4.analise(), espera="suficiente")
    assert m["acontecimentos"] == {"ocorridos": 4, "marcados": 1}
    assert (m["influencias"], m["posicoes"], m["curinga"]) == (6, 6, True)
    assert m["forcas_com_impacto_e_incerteza"] == m["forcas"] == 6
    assert set(m["opcoes"].values()) == {"condicional", "ajustavel", "aposta"}
    assert [c["tensoes"] for c in m["cenarios"].values()] == [2, 0, 0]
    assert len(m["conferencias_que_falharam"]) == 1
    json.dumps(m)  # vai para avaliacao.json


def test_espera_fina_confere_a_evidencia_e_a_confianca(make_settings):
    a = motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(dossie(False)).analise
    m = medir(a, espera="fina")
    assert m["acertou_a_espera"] is True
    assert m["confianca_baixa_em_todos"] is True
    assert medir(a, espera="suficiente")["acertou_a_espera"] is False


def test_espera_vazia(make_settings):
    a = motor(sdk_em_sequencia(), make_settings).gerar(Dossie(delimitacao=dossie().delimitacao))
    assert medir(a.analise, espera="vazia")["acertou_a_espera"] is True


def test_casos_da_avaliacao_sao_validos():
    casos = carregar_casos(CASOS)
    assert len(casos) >= 6 and len({c.id for c in casos}) == len(casos)
    assert {c.espera for c in casos} == {"suficiente", "fina", "vazia"}
    json.dumps([c.delimitacao.model_dump(mode="json") for c in casos])


def test_configuracao_da_rodada_vai_para_a_avaliacao_sem_credenciais(make_settings):
    """Revisão das Fases 4 e 5: sem a configuração, a avaliação não se reproduz (M6, pendência)."""
    from prospective_engine.avaliar import configuracao_da_rodada

    settings = make_settings(
        database_url="postgresql+psycopg://iris:segredo123@127.0.0.1:5545/iris_karol_f3b",
        deepseek_api_key="proxy-injected",
        embeddings_backend="desligado",
        rag_k_inicial=6,
    )
    c = configuracao_da_rodada(settings)
    assert c["banco"] == "iris_karol_f3b"
    assert c["embeddings"] == {"backend": "desligado", "modelo": settings.embedding_model}
    assert c["rerank"]["backend"] == settings.rerank_backend
    assert c["rag"] == {"k_inicial": 6, "k_maximo": settings.rag_k_maximo, "max_por_fonte": 2}
    assert c["modelos"]["raciocinio"] == "deepseek-v4-pro" and c["provedor"] == "deepseek"
    assert c["versao_do_motor"] and c["data"]
    texto = json.dumps(c)
    assert "segredo123" not in texto and "proxy-injected" not in texto and "iris:" not in texto
