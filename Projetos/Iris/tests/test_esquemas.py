"""Modelos compartilhados (shared/esquemas): prospectiva, não previsão."""

from __future__ import annotations

import uuid
from datetime import date

import pytest
from pydantic import ValidationError

from shared.esquemas import (
    Cenario,
    Entidade,
    Evidencia,
    Fonte,
    RelacaoEntrePaises,
    RelacaoTemporal,
    TipoDeAfirmacao,
    TipoDeAssercao,
    Trecho,
    sem_probabilidade_numerica,
)

FONTE = uuid.uuid4()


def evidencia(**extra):
    dados = {
        "id": "ev-1",
        "fonte_id": FONTE,
        "trecho_id": 10,
        "citacao": "O bloco retomou as negociações.",
        "tipo_de_afirmacao": "fato_documentado",
        "confianca": "alta",
    }
    return Evidencia(**(dados | extra))


def cenario(**extra):
    dados = {
        "papel": "A",
        "nome": "Continuidade negociada",
        "narrativa": "O acordo avança devagar, com salvaguardas ambientais.",
        "plausibilidade": {"nivel": "moderada", "justificativa": "Há sinais nos dois sentidos."},
        "confianca_da_analise": {"nivel": "moderada", "justificativa": "Poucas fontes primárias."},
        "qualidade_das_evidencias": {"nivel": "baixa", "justificativa": "Só notícias."},
        "horizonte": {"inicio": 2026, "fim": 2031},
        "evidencias": ["ev-1"],
    }
    return Cenario(**(dados | extra))


def test_fonte_e_trecho_basicos():
    f = Fonte(id=FONTE, tipo="pdf", titulo="Relatório", idioma="pt", paises=["BRA", "ARG"])
    assert f.credibilidade == "nao_avaliada"
    t = Trecho(id=1, fonte_id=FONTE, ordem=0, texto="abc", inicio=0, fim=3, pagina=2)
    assert t.nivel == "original"


def test_trecho_com_posicao_invertida_e_recusado():
    with pytest.raises(ValidationError):
        Trecho(id=1, fonte_id=FONTE, ordem=0, texto="abc", inicio=5, fim=3)


def test_trecho_sintetico_exige_origem():
    with pytest.raises(ValidationError):
        Trecho(id=2, fonte_id=FONTE, ordem=1, texto="resumo", inicio=0, fim=6, nivel="sintetico")
    ok = Trecho(
        id=2,
        fonte_id=FONTE,
        ordem=1,
        texto="resumo",
        inicio=0,
        fim=6,
        nivel="sintetico",
        derivado_de=[1],
        gerador="deepseek-flash/resumo-v1",
    )
    assert ok.derivado_de == [1]


def test_iso3_validado_e_normalizado():
    assert Fonte(id=FONTE, tipo="noticia", titulo="x", paises=["bra"]).paises == ["BRA"]
    with pytest.raises(ValidationError):
        Fonte(id=FONTE, tipo="noticia", titulo="x", paises=["BR"])
    with pytest.raises(ValidationError):
        Fonte(id=FONTE, tipo="noticia", titulo="x", paises=["XYZ"])


def test_os_cinco_tipos_de_afirmacao():
    assert {t.value for t in TipoDeAfirmacao} == {
        "fato_documentado",
        "afirmacao_de_fonte",
        "interpretacao",
        "hipotese",
        "inferida_pelo_sistema",
    }


def test_relacao_temporal_com_validade_e_origem():
    r = RelacaoTemporal(
        origem="Mercosul",
        destino="União Europeia",
        tipo="cooperacao",
        tipo_de_afirmacao="afirmacao_de_fonte",
        assercao="fato",
        vigencia="em_vigor",
        valida_de=date(2024, 1, 1),
        valida_ate=None,
        confianca="moderada",
        fonte_id=FONTE,
        data_da_afirmacao=date(2024, 3, 2),
        evidencias=[evidencia()],
    )
    assert r.vigente_em(date(2025, 1, 1))
    assert not r.vigente_em(date(2023, 1, 1))
    with pytest.raises(ValidationError):
        RelacaoTemporal(
            origem="a",
            destino="b",
            tipo="conflito",
            tipo_de_afirmacao="hipotese",
            assercao="especulacao",
            valida_de=date(2025, 1, 1),
            valida_ate=date(2024, 1, 1),
            confianca="baixa",
            fonte_id=FONTE,
        )


def test_fato_documentado_exige_evidencia():
    with pytest.raises(ValidationError):
        RelacaoTemporal(
            origem="a",
            destino="b",
            tipo="conflito",
            tipo_de_afirmacao="fato_documentado",
            assercao="fato",
            confianca="alta",
            fonte_id=FONTE,
            evidencias=[],
        )


def test_entidade_com_pais():
    e = Entidade(nome="Itamaraty", tipo="organizacao", pais="bra")
    assert e.pais == "BRA"


# ---------------------------------------------------------------- prospectiva, não previsão


def test_cenario_valido():
    c = cenario()
    assert c.papel == "A" and c.rotulo == "continuidade"
    assert c.plausibilidade.nivel == "moderada"


@pytest.mark.parametrize("valor", [0.7, 70, "70%", "0,7", "alta (70%)"])
def test_plausibilidade_numerica_recusada(valor):
    with pytest.raises(ValidationError):
        cenario(plausibilidade={"nivel": valor, "justificativa": "x"})


def test_campo_de_probabilidade_recusado():
    with pytest.raises(ValidationError):
        cenario(probabilidade=0.4)


@pytest.mark.parametrize(
    "texto",
    [
        "Há 70% de chance de ruptura.",
        "probabilidade de 0,3 para o acordo",
        "a chance é de 1 em 4",
        "There is a 60 percent likelihood of escalation.",
        "La probabilidad es del 25 %.",
        "p = 0.8",
    ],
)
def test_narrativa_com_probabilidade_recusada(texto):
    assert sem_probabilidade_numerica(texto) is False
    with pytest.raises(ValidationError):
        cenario(narrativa=texto)


@pytest.mark.parametrize(
    "texto",
    [
        "As tarifas subiram 25% em 2025.",  # número que não é probabilidade
        "A meta da OTAN é de 5% do PIB.",
        "É pouco provável que o acordo seja assinado antes de 2027.",
        "Plausibilidade moderada: sinais nos dois sentidos.",
    ],
)
def test_texto_com_numeros_comuns_passa(texto):
    assert sem_probabilidade_numerica(texto) is True


def test_horizonte_invertido_recusado():
    with pytest.raises(ValidationError):
        cenario(horizonte={"inicio": 2031, "fim": 2026})


def test_justificativa_obrigatoria():
    with pytest.raises(ValidationError):
        cenario(confianca_da_analise={"nivel": "alta", "justificativa": " "})


def test_relacao_entre_paises():
    r = RelacaoEntrePaises(
        origem="bra",
        destino="CHN",
        tipo="dependencia",
        intensidade="alta",
        direcao="origem_para_destino",
        confianca="moderada",
        evidencias=["ev-1"],
        cenario="B",
    )
    assert r.origem == "BRA"
    # intensidade não é plausibilidade: número é recusado nos dois
    with pytest.raises(ValidationError):
        RelacaoEntrePaises(
            origem="BRA",
            destino="CHN",
            tipo="dependencia",
            intensidade=0.9,
            direcao="bidirecional",
            confianca="alta",
            evidencias=["ev-1"],
            cenario="B",
        )
    with pytest.raises(ValidationError):
        RelacaoEntrePaises(
            origem="BRA",
            destino="BRA",
            tipo="cooperacao",
            intensidade="baixa",
            direcao="bidirecional",
            confianca="alta",
            evidencias=["ev-1"],
            cenario="A",
        )
    assert "plausibilidade" not in RelacaoEntrePaises.model_fields


def relacao_temporal(**extra):
    dados = {
        "origem": "Brasil",
        "destino": "Argentina",
        "tipo": "cooperacao",
        "tipo_de_afirmacao": "afirmacao_de_fonte",
        "assercao": "anuncio",
        "confianca": "moderada",
        "fonte_id": FONTE,
        "evidencias": [evidencia()],
    }
    return RelacaoTemporal(**(dados | extra))


def test_relacao_temporal_exige_o_tipo_de_assercao():
    assert {a.value for a in TipoDeAssercao} == {"fato", "anuncio", "intencao", "especulacao"}
    with pytest.raises(ValidationError):
        relacao_temporal(assercao=None)
    with pytest.raises(ValidationError):
        relacao_temporal(assercao="rumor")


def test_vigencia_padrao_e_honesta_e_encerrada_pede_coerencia():
    assert relacao_temporal().vigencia == "indeterminada"
    assert relacao_temporal(vigencia="encerrada", valida_ate=date(2025, 5, 1)).vigencia
    with pytest.raises(ValidationError):
        relacao_temporal(vigencia="extinta")


def test_predicado_precisa_existir_e_combinar_com_o_tipo():
    assert relacao_temporal(predicado="negocia_com").predicado == "negocia_com"
    with pytest.raises(ValidationError):
        relacao_temporal(predicado="namora")
    with pytest.raises(ValidationError):
        relacao_temporal(predicado="ataca")  # ataca é conflito, não cooperação


def test_intensidade_em_palavras():
    assert relacao_temporal(intensidade="alta").intensidade == "alta"
    with pytest.raises(ValidationError):
        relacao_temporal(intensidade="0.8")


# Revisão da Sabrina (I-3): formas de probabilidade que passavam.
BARRAR = [
    "70% de chance",
    "plausibilidade de 70%",
    "plausibilidade: 0,7",
    "70% de plausibilidade",
    "probabilidade de 70",
    "probabilidade estimada em 70 pontos percentuais",
    "probability = .7",
    "probabilidade de .7",
    "1/3 de chance",
    "chance em torno de 2/3",
    "odds of 3 to 1",
    "chance de 3 para 1",
    "três em quatro de chance",
    "likely (70%)",
    "cenário com 65% de confiança",
    "estimamos 65% para o cenário B",
    "probabilidade de setenta por cento",
    "risco de 40%",
    "70-80% de chance",
    "probabilidade ≈ 0,7",
    "La probabilidad es del 25 %",
    "a 60 percent likelihood",
]
DEIXAR = [
    "as tarifas subiram 25%",
    "PIB cresceu 0,7% em 2025",
    "No cenário B, as tarifas sobem 25%.",
    "A confiança do consumidor caiu 3% em março.",
    "Em 2025, 30% das exportações foram para a China.",
    "A plausibilidade é moderada: há sinais nos dois sentidos.",
    "Há chance real de acordo até 2027.",
    "O acordo cobre 2/3 do comércio bilateral.",
]


@pytest.mark.parametrize("frase", BARRAR)
def test_probabilidade_disfarcada_e_barrada(frase):
    assert not sem_probabilidade_numerica(frase)


@pytest.mark.parametrize("frase", DEIXAR)
def test_numero_comum_continua_passando(frase):
    assert sem_probabilidade_numerica(frase)


def test_detector_de_probabilidade_e_linear_em_texto_hostil():
    import time

    hostis = [
        "probabilidade " * 5000,
        "1 " * 50000,
        "0,7 " * 30000,
        "setenta e " * 10000,
        ("a" * 39 + " ") * 3000 + "chance",
        "cenario 70% " * 8000,
        "probabilidade" + " de" * 20000,
    ]
    # tempo de processador, e não de relógio: com a máquina ocupada, o relógio triplica
    inicio = time.process_time()
    for texto in hostis:
        sem_probabilidade_numerica(texto)
    assert time.process_time() - inicio < 3


# ------------------------------------------------------------------ revisão da Sabrina (Fase 3)


@pytest.mark.parametrize(
    "frase",
    [
        "Nível de confiança: 0,85 para o cenário de ruptura.",
        "Cenário B — 60%.",
        "Cenário C: 15 %",
        "Grau de certeza 0.9 de que haverá acordo.",
        "Risco de ruptura: 0,3.",
        "Confidence level = 0.7",
    ],
)
def test_probabilidade_sem_porcentagem_ou_com_rotulo_de_cenario(frase):
    assert not sem_probabilidade_numerica(frase), frase


@pytest.mark.parametrize(
    "frase",
    [
        "A inflação ficou em 0,5% e a chance de corte é alta.",
        "No cenário B, as tarifas sobem 25% até 2028.",
        "O risco de ruptura cresceu desde 2024.",
        "Com 0,3 ponto de alta no PIB, a confiança do mercado voltou.",
    ],
)
def test_numero_perto_de_palavra_de_chance_mas_sem_ligacao_passa(frase):
    assert sem_probabilidade_numerica(frase), frase


# --- revisão da Sabrina (Fases 4 e 5, M5)


@pytest.mark.parametrize(
    "frase",
    [
        "Três em cada quatro chances de o acordo sair.",
        "O cenário A tem peso 0.6 na análise.",
        "Peso de 0,4 para o cenário B.",
        "Cenário A: 60/40 contra o B.",
        "É quase certo (90%) que a tarifa venha.",
        "Com 80% de certeza, a tarifa vem.",
        "Provavelmente (75%) haverá acordo.",
    ],
)
def test_probabilidade_por_extenso_peso_razao_e_certeza(frase):
    assert not sem_probabilidade_numerica(frase), frase


@pytest.mark.parametrize(
    "frase",
    [
        "O agronegócio tem peso de 25% nas exportações.",
        "É certo que a tarifa subiu 25% em 2025.",
        "O cenário B cobre 2/3 do comércio bilateral até 2030.",
        "Três em cada quatro exportadores usam o porto.",
        "A cúpula de 2026/2027 adiou a decisão.",
    ],
)
def test_numeros_comuns_perto_dessas_palavras_passam(frase):
    assert sem_probabilidade_numerica(frase), frase
