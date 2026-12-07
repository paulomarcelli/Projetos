"""Esquema do motor prospectivo (Fase 4): o contrato que a análise cumpre depois do modelo."""

from __future__ import annotations

import uuid

import pytest
from pydantic import ValidationError

from prospective_engine.esquema import (
    COR_DO_PAPEL,
    Afirmacao,
    AnaliseProspectiva,
    CenarioProspectivo,
    Citacao,
    Delimitacao,
    textos_com_probabilidade,
)

FONTE = uuid.uuid4()


def cit(texto="O Brasil assinou o acordo com a UE.") -> Citacao:
    return Citacao(ref="T1", fonte_id=FONTE, chunk_id=1, citacao=texto)


def fato(texto="O acordo foi assinado.") -> Afirmacao:
    return Afirmacao(texto=texto, tipo="fato", citacoes=[cit()])


def hip(texto="O acordo pode travar no Parlamento Europeu.") -> Afirmacao:
    return Afirmacao(texto=texto, tipo="hipotese")


def cenario(papel="A", **extra) -> CenarioProspectivo:
    base = dict(
        papel=papel,
        nome=f"Cenário {papel}",
        ideia="Ideia central.",
        narrativa="Narrativa do cenário.",
        premissas=[hip()],
        linha_do_tempo=[{"ano": 2027, "texto": "Ratificação parcial.", "tipo": "hipotese"}],
        sinais=["s1"],
        implicacoes=[{"texto": "Mais comércio.", "tipo": "inferencia", "atores": ["a1"]}],
        evidencias_a_favor=[fato()],
        evidencias_contra=[],
        gatilhos=["Veto francês."],
        posicao={"i1": 0},
        direcao_das_forcas={"f1": "estável"},
        plausibilidade={"nivel": "moderada", "justificativa": "Há sinais nos dois sentidos."},
        confianca_da_analise={"nivel": "baixa", "justificativa": "Poucas fontes."},
        qualidade_das_evidencias={"nivel": "baixa", "justificativa": "Uma fonte só."},
    )
    return CenarioProspectivo(**base | extra)


def test_delimitacao_valida_e_normaliza_atores():
    d = Delimitacao(
        pergunta="O acordo Mercosul-UE entra em vigor até 2028?",
        horizonte={"inicio": 2027, "fim": 2030},
        regiao=["america-sul", "europa"],
        atores=["Brasil", "União Europeia"],
    )
    assert d.horizonte.fim == 2030
    assert d.atores == ["Brasil", "União Europeia"]


@pytest.mark.parametrize(
    "campos",
    [
        {"pergunta": "curta"},
        {"horizonte": {"inicio": 2030, "fim": 2027}},
        {"regiao": ["lua"]},
        {"atores": ["x" * 201]},
        {"desconhecido": 1},
    ],
)
def test_delimitacao_recusa_entrada_invalida(campos):
    base = {
        "pergunta": "Qual o futuro do acordo Mercosul-UE?",
        "horizonte": {"inicio": 2027, "fim": 2030},
    }
    with pytest.raises(ValidationError):
        Delimitacao(**base | campos)


def test_fato_sem_citacao_e_recusado():
    with pytest.raises(ValidationError, match="fato"):
        Afirmacao(texto="O acordo foi assinado.", tipo="fato", citacoes=[])


def test_tipo_de_afirmacao_so_fato_inferencia_hipotese():
    with pytest.raises(ValidationError):
        Afirmacao(texto="x", tipo="certeza")


@pytest.mark.parametrize(
    "texto",
    ["Há 70% de chance de ruptura.", "Probabilidade de 0,3.", "Ruptura provável (60%)."],
)
def test_numero_de_probabilidade_recusado_em_qualquer_texto(texto):
    with pytest.raises(ValidationError):
        hip(texto)
    with pytest.raises(ValidationError):
        cenario(narrativa=texto)
    with pytest.raises(ValidationError):
        cenario(plausibilidade={"nivel": "alta", "justificativa": texto})


def test_papel_define_rotulo_e_cor_fixos():
    c = cenario("C")
    assert c.rotulo == "ruptura"
    assert c.arquetipo == "Ruptura"
    assert c.cor == COR_DO_PAPEL["C"] == "cenario-c"


def test_plausibilidade_so_em_palavras():
    with pytest.raises(ValidationError):
        cenario(plausibilidade={"nivel": 0.4, "justificativa": "x"})
    with pytest.raises(ValidationError):
        cenario(plausibilidade={"nivel": "muito alta", "justificativa": "x"})


def test_cenario_vira_cenario_compartilhado():
    c = cenario("B").para_cenario_compartilhado({"inicio": 2027, "fim": 2030})
    assert c.papel == "B" and c.rotulo == "transformacao"
    assert c.plausibilidade.nivel == "moderada"


def _analise(**extra) -> AnaliseProspectiva:
    base = dict(
        id=uuid.uuid4(),
        delimitacao={
            "pergunta": "Qual o futuro do acordo Mercosul-UE?",
            "horizonte": {"inicio": 2027, "fim": 2030},
        },
        estado="pronta",
        evidencia_suficiente=True,
        sintese="Síntese.",
        conjuntura=[fato()],
        cenarios=[cenario("A"), cenario("B"), cenario("C")],
        gerada_em="2026-12-06T10:00:00Z",
        versao_do_motor="prospectiva-1",
    )
    return AnaliseProspectiva(**base | extra)


def test_analise_pronta_exige_os_tres_papeis_uma_vez():
    assert [c.papel for c in _analise().cenarios] == ["A", "B", "C"]
    with pytest.raises(ValidationError, match="A, B e C"):
        _analise(cenarios=[cenario("A"), cenario("A"), cenario("C")])
    with pytest.raises(ValidationError, match="A, B e C"):
        _analise(cenarios=[cenario("A"), cenario("B")])


def test_analise_com_evidencia_insuficiente_pode_vir_sem_cenarios():
    a = _analise(estado="evidencia_insuficiente", evidencia_suficiente=False, cenarios=[])
    assert a.cenarios == []
    with pytest.raises(ValidationError):
        _analise(estado="evidencia_insuficiente", evidencia_suficiente=True, cenarios=[])


def test_varredura_acha_probabilidade_em_dict_qualquer():
    assert textos_com_probabilidade({"a": ["ok", {"b": "30% de chance"}]}) == ["a.1.b"]
    assert textos_com_probabilidade(_analise().model_dump(mode="json")) == []


def test_citacao_longa_e_cortada_no_codigo_em_25_palavras_e_200_caracteres():
    """Revisão jurídica (B4): o limite de citação vale no código, não só no prompt."""
    from prospective_engine.esquema import MAX_CARACTERES_CITACAO, MAX_PALAVRAS_CITACAO, Citacao

    longa = " ".join(f"palavra{i}" for i in range(60))
    c = Citacao(ref="T1", citacao=longa)
    assert len(c.citacao.split()) <= MAX_PALAVRAS_CITACAO == 25
    assert len(c.citacao) <= MAX_CARACTERES_CITACAO == 200
    assert longa.startswith(c.citacao)  # continua literal: é o começo do trecho
    curta = "O Brasil e a China assinaram um acordo."
    assert Citacao(ref="T1", citacao=curta).citacao == curta
    sem_espaco = "x" * 500
    assert Citacao(ref="T1", citacao=sem_espaco).citacao == "x" * 200
