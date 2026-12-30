"""O que a DeepSeek de fato respondeu, e não o que o prompt pede.

As duas respostas da primeira análise de verdade (30/12/2026) estão em `fixtures/` como vieram. A
conferência jogava fora as 5 forças (o modelo escreveu a descrição em texto solto) e, com elas, as
4 influências; a página abria com "0 forças". Aqui nada chama o modelo.
"""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from pathlib import Path

import pytest

from prospective_engine.dossie import Dossie, ItemDoDossie
from prospective_engine.esquema import Delimitacao, NoticiaRecente
from prospective_engine.validacao import interpretar_cenarios, interpretar_estrutura

REAL = json.loads(
    (Path(__file__).parent / "fixtures/resposta_real_deepseek.json").read_text("utf-8")
)
HOJE = datetime.fromisoformat(REAL["hoje"]).replace(tzinfo=UTC)
FONTE = uuid.uuid4()


@pytest.fixture(scope="module")
def dossie() -> Dossie:
    return Dossie(
        delimitacao=Delimitacao(
            pergunta=REAL["pergunta"], horizonte=REAL["horizonte"], atores=REAL["atores"]
        ),
        trechos=[
            ItemDoDossie(
                ref=ref,
                fonte_id=FONTE,
                chunk_id=int(ref[1:]),
                tipo_da_fonte="pdf",
                titulo="Territorial disputes in the South China Sea",
                veiculo=None,
                url=None,
                data=None,
                texto=texto,
            )
            for ref, texto in REAL["trechos"].items()
        ],
        # Só o título: a notícia é contexto, e a conferência não a lê.
        noticias=[
            NoticiaRecente(
                titulo="China anuncia patrulhas",
                veiculo="agencia.example",
                url="https://agencia.example/1",
                publicada_em=HOJE,
            )
        ],
        evidencia_suficiente=False,
    )


@pytest.fixture(scope="module")
def estrutura(dossie):
    return interpretar_estrutura(json.dumps(REAL["estrutura"]), dossie, hoje=HOJE)


@pytest.fixture(scope="module")
def cenarios(dossie, estrutura):
    return interpretar_cenarios(json.dumps(REAL["cenarios"]), dossie, estrutura)


def _textos(valor):
    """Todo texto que a pessoa pode ler, menos as citações (essas são literais)."""
    if hasattr(valor, "model_dump"):
        valor = valor.model_dump(mode="json")
    if isinstance(valor, dict):
        for chave, item in valor.items():
            if chave != "citacoes":
                yield from _textos(item)
    elif isinstance(valor, list):
        for item in valor:
            yield from _textos(item)
    elif isinstance(valor, str):
        yield valor


def test_as_cinco_forcas_e_as_quatro_influencias_ficam(estrutura):
    assert [f.nome for f in estrutura.forcas] == [f["nome"] for f in REAL["estrutura"]["forcas"]]
    # Sem tipo nem citação, é a leitura do modelo: nunca fato.
    assert {(f.descricao.tipo, len(f.descricao.citacoes)) for f in estrutura.forcas} == {
        ("inferencia", 0)
    }
    assert [(x.de, x.para) for x in estrutura.influencias] == [
        ("f1", "f3"),
        ("f2", "f3"),
        ("f4", "f3"),
        ("f5", "f2"),
    ]
    assert [i.forcas for i in estrutura.incertezas] == [["f3", "f1"], ["f4"], ["f1", "f5"]]


def test_o_que_veio_de_noticia_fica_como_hipotese_sem_prova_emprestada(estrutura):
    """O modelo escreveu `"tipo": "posição oficial"` e citou um trecho sobre outro assunto."""
    assert len(estrutura.conjuntura) == 5
    patrulhas, pista = estrutura.conjuntura[3:]
    assert patrulhas.texto.startswith("As notícias de 30/12/2026 indicam")
    assert (patrulhas.tipo, patrulhas.citacoes) == ("hipotese", [])
    assert (pista.tipo, pista.citacoes) == ("hipotese", [])
    assert [a.data for a in estrutura.acontecimentos] == ["2013", "2015", "2016", "2023"]


def test_quem_le_nao_ve_palavra_de_dentro_do_motor(estrutura, cenarios):
    textos = [*_textos(list(vars(estrutura).values())), *_textos(list(vars(cenarios).values()))]
    assert len(textos) > 200
    assert [t for t in textos if "dossi" in t.lower() or "(m)" in t] == []
    assert estrutura.sintese.startswith("A disputa China-Filipinas no mar do Sul da China gira em")
    assert "O material reunido é magro" in estrutura.sintese


def test_a_propria_arbitragem_nao_e_precedente_dela(cenarios):
    assert cenarios.precedentes == []
    assert cenarios.descartes["precedente_do_proprio_caso"] == 2


def test_o_resto_da_resposta_continua_inteiro(cenarios):
    assert [c.papel for c in cenarios.cenarios] == ["A", "B", "C"]
    assert all(c.evidencias_a_favor and c.evidencias_contra for c in cenarios.cenarios)
    assert (len(cenarios.sinais), len(cenarios.relacoes), len(cenarios.opcoes)) == (4, 4, 4)
    assert len(cenarios.leituras_teoricas) == 3 and cenarios.curinga is not None


# O mesmo que o modelo respondeu, com acento, maiúscula e sinônimo, como se escreve em português.
DE_OUTRO_JEITO = {
    "inferencia": "inferência",
    "hipotese": "Hipótese",
    "estavel": "estável",
    "media": "média",
    "forte": "Forte",
    "reforca": "reforça",
    "organizacao": "organização",
    "decisiva": "Decisiva",
    "baixa": "Baixo",
    "moderada": "média",
    "baixa a moderada": "Baixa a média",
    "moderada a alta": "Moderada a alta",
    "competicao": "competição",
    "seguranca": "segurança",
    "instituicoes": "instituições",
    "influencia": "influência",
    "cooperacao": "cooperação",
    "reforcada": "Reforçada",
    "institucionalismo": "Institucionalismo liberal",
    "ajuste": "Ajuste",
}


def _trocar(valor, troca):
    if isinstance(valor, dict):
        return {k: _trocar(v, troca) for k, v in valor.items()}
    if isinstance(valor, list):
        return [_trocar(v, troca) for v in valor]
    return troca.get(valor, valor) if isinstance(valor, str) else valor


def test_acento_maiuscula_e_sinonimo_nao_mudam_a_analise(dossie, estrutura, cenarios):
    """Um "Moderada" com maiúscula recusava a resposta inteira, já paga, e pagava outra."""
    e = interpretar_estrutura(
        json.dumps(_trocar(REAL["estrutura"], DE_OUTRO_JEITO)), dossie, hoje=HOJE
    )
    assert vars(e) == vars(estrutura)
    c = interpretar_cenarios(json.dumps(_trocar(REAL["cenarios"], DE_OUTRO_JEITO)), dossie, e)
    assert vars(c) == vars(cenarios)


def test_ano_papel_e_lista_em_texto_nao_mudam_a_analise(dossie, estrutura, cenarios):
    bruto = json.loads(json.dumps(REAL["cenarios"]))
    for c in bruto["cenarios"]:
        c["papel"] = c["papel"].lower()
        c["sinais"] = ", ".join(c["sinais"])
        for marco in c["linha_do_tempo"]:
            marco["ano"] = str(marco["ano"])
    for s in bruto["sinais"]:
        s["favorece"] = " e ".join(s["favorece"])
        s["enfraquece"] = ", ".join(s["enfraquece"])
    assert vars(interpretar_cenarios(json.dumps(bruto), dossie, estrutura)) == vars(cenarios)
