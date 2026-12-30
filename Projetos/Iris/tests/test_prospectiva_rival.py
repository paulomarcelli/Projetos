"""Analista rival (fase 3, opcional): a segunda leitura não vê a primeira e nunca a derruba."""

from __future__ import annotations

import json

import pytest
from test_prospectiva_motor import CENARIOS, ESTRUTURA, motor, sdk_em_sequencia
from test_prospectiva_validacao import RETALIACAO, SANCAO, SOJA, af, dossie

from prospective_engine import prompts
from prospective_engine.avaliar import medir_rival
from prospective_engine.esquema import AnaliseProspectiva, textos_com_probabilidade
from prospective_engine.frontend import para_resultado
from prospective_engine.validacao import (
    ErroDeAnalise,
    interpretar_comparacao,
    interpretar_rival,
)
from shared.config import Settings


def futuro(nome="Soja muda de rota", **extra):
    return {
        "nome": nome,
        "ideia": "Exportadores buscam outros compradores antes de um acordo.",
        "evidencias_a_favor": [af("Há medo de perder o mercado.", "fato", SOJA)],
        "evidencias_contra": [af("A retaliação foi só anunciada.", "inferencia", RETALIACAO)],
    } | extra


def rival_bruto(**extra) -> dict:
    return {
        "leitura": "O que pesa é a reação dos exportadores.",
        "incerteza": {
            "nome": "Reação do agro",
            "pergunta": "Os exportadores pressionam por recuo?",
            "polos": ["Pressionam", "Diversificam"],
            "por_que": af("Exportadores temem perder o mercado.", "fato", SOJA),
        },
        "futuros": [futuro(), futuro("Trégua")],
    } | extra


def comparacao_bruta(**extra) -> dict:
    return {
        "incerteza": {"igual_a": None, "diferenca": "A primeira olha a retaliação; esta, o agro."},
        "futuros": [
            {"id": "r1", "parecido_com": None, "diferenca": "Traz a troca de compradores."},
            {"id": "r2", "parecido_com": "A", "diferenca": "O acordo vem por outro motivo."},
        ],
    } | extra


RIVAL, COMPARACAO = json.dumps(rival_bruto()), json.dumps(comparacao_bruta())


def _motor(sdk, make_settings, **k):
    m = motor(sdk, make_settings, **k)
    return type(m)(m.cliente, teto_usd=m.teto_usd, rival=True)


def test_desligado_por_padrao(make_settings):
    assert Settings.model_fields["prospective_rival"].default is False
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    g = motor(sdk, make_settings).gerar(dossie())
    assert len(sdk.chamadas) == 2 and g.analise.leitura_rival is None
    assert "leituraRival" not in para_resultado(g.analise)


def test_o_rival_nao_recebe_nada_da_primeira_analise(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS, RIVAL, COMPARACAO)
    a = _motor(sdk, make_settings).gerar(dossie()).analise
    rival, comparacao = sdk.chamadas[2:]
    pedido = json.dumps(rival["messages"], ensure_ascii=False)
    for texto in (a.sintese, *(c.nome for c in a.cenarios), *(i.pergunta for i in a.incertezas)):
        assert texto not in pedido
    assert prompts.mensagens_rival(dossie())[1] in rival["messages"][-1]["content"]
    assert rival["extra_body"] == {"thinking": {"type": "enabled"}}
    assert comparacao["extra_body"] == {"thinking": {"type": "disabled"}}
    assert a.cenarios[0].nome in comparacao["messages"][-1]["content"]


def test_a_analise_sai_com_a_comparacao_e_passa_na_varredura(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS, RIVAL, COMPARACAO)
    g = _motor(sdk, make_settings).gerar(dossie())
    x = g.analise.leitura_rival
    assert x.comparada and x.incerteza_igual_a is None
    assert [f.parecido_com for f in x.futuros] == [None, "A"]
    assert [c.etapa for c in g.chamadas] == ["estrutura", "cenarios", "rival", "comparacao"]
    assert textos_com_probabilidade(g.analise.model_dump(mode="json")) == []
    assert AnaliseProspectiva.model_validate(g.analise.model_dump(mode="json")) == g.analise
    m = medir_rival(g.analise)
    assert m["outra_incerteza"] and m["futuros_que_faltavam"] == ["Soja muda de rota"]
    assert m["cenarios_sem_par"] == ["B", "C"]


def test_o_front_recebe_a_leitura_com_evidencias_que_existem(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS, RIVAL, COMPARACAO)
    r = para_resultado(_motor(sdk, make_settings).gerar(dossie()).analise)
    x = r["leituraRival"]
    ids = {e["id"] for e in r["evidencias"]}
    citadas = [i for f in x["futuros"] for a in f["favoraveis"] for i in a["evidencias"]]
    assert citadas and set(citadas) <= ids
    assert "parecidoCom" not in x["futuros"][0] and x["futuros"][1]["parecidoCom"] == "A"


def test_rival_que_falha_nao_derruba_a_analise(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS, "{}", "{}")
    g = _motor(sdk, make_settings).gerar(dossie())
    assert g.analise.estado == "pronta" and g.analise.leitura_rival is None
    assert any("segunda leitura" in t for t in g.analise.limitacoes)
    assert [c.valida for c in g.chamadas] == [True, True, False, False]  # o custo dela conta


def test_comparacao_que_falha_deixa_a_leitura_sem_conclusao(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS, RIVAL, "{}", "{}")
    a = _motor(sdk, make_settings).gerar(dossie()).analise
    assert a.leitura_rival and not a.leitura_rival.comparada
    assert any("comparação automática" in t for t in a.limitacoes)
    m = medir_rival(a)
    assert m["futuros_que_faltavam"] == [] and m["outra_incerteza"] is False


def test_sem_folga_no_teto_o_rival_nem_e_chamado(make_settings, monkeypatch):
    monkeypatch.setattr("prospective_engine.motor.SAIDA_RIVAL", (10_000_000,))
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    g = _motor(sdk, make_settings).gerar(dossie())
    assert len(sdk.chamadas) == 2 and g.analise.estado == "pronta"
    assert any("teto" in t for t in g.analise.limitacoes)


def test_nova_tentativa_do_rival_nao_fura_o_teto(make_settings, monkeypatch):
    """Cada resposta custa 0,30 e o teto é 1: depois de três pagas, a quarta não cabe."""
    monkeypatch.setattr("prospective_engine.motor.custo_para_orcamento", lambda *a, **k: 0.3)
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS, "{}")
    g = _motor(sdk, make_settings, teto_usd=1.0).gerar(dossie())
    assert len(sdk.chamadas) == 3 and g.custo_usd == pytest.approx(0.9)
    assert g.analise.estado == "pronta" and g.analise.leitura_rival is None


def test_futuro_sem_citacao_contra_sai_e_sem_nenhum_e_recusado():
    bruto = rival_bruto(futuros=[futuro(), futuro("Sem contra", evidencias_contra=[])])
    x, descartes = interpretar_rival(json.dumps(bruto), dossie())
    assert [f.id for f in x.futuros] == ["r1"] and descartes["futuro_do_rival_invalido"] == 1
    ruim = futuro(evidencias_a_favor=[af("Inventado.", "fato", ("T1", "frase que não existe"))])
    with pytest.raises(ErroDeAnalise):
        interpretar_rival(json.dumps(rival_bruto(futuros=[ruim])), dossie())


@pytest.mark.parametrize(
    "extra",
    [
        {"incerteza": {"igual_a": "i9", "diferenca": "Outra."}},
        {"incerteza": {"igual_a": None, "diferenca": "A segunda leitura é mais convincente."}},
        {"incerteza": {"igual_a": None, "diferenca": "Tem 70% de chance."}},
        {"futuros": [{"id": "r1", "parecido_com": "A", "diferenca": "Igual."}]},
        {
            "futuros": [
                {"id": "r1", "parecido_com": "D", "diferenca": "x"},
                {"id": "r2", "parecido_com": None, "diferenca": "y"},
            ]
        },
    ],
)
def test_comparacao_incompleta_ou_com_vencedora_e_recusada(extra):
    x, _ = interpretar_rival(RIVAL, dossie())
    with pytest.raises(ErroDeAnalise):
        interpretar_comparacao(json.dumps(comparacao_bruta(**extra)), x, [])


def test_sancao_citada_vale_tambem_na_segunda_leitura():
    bruto = rival_bruto(futuros=[futuro(evidencias_contra=[af("Sanções.", "fato", SANCAO)])])
    x, _ = interpretar_rival(json.dumps(bruto), dossie())
    assert x.futuros[0].evidencias_contra[0].citacoes[0].ref == "T1"
