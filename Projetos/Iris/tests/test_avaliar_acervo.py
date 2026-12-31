"""Conjunto de avaliação da busca no acervo (Fase 7, passo 5) e as métricas do script."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "scripts"))

from avaliar_acervo import medir, posicao  # noqa: E402

DADOS = json.loads((RAIZ / "tests/fixtures/avaliacao_acervo.json").read_text("utf-8"))
ATUAIS = json.loads((RAIZ / "tests/fixtures/avaliacao_atual.json").read_text("utf-8"))
ABERTAS = json.loads((RAIZ / "tests/fixtures/avaliacao_aberta.json").read_text("utf-8"))


def test_conjunto_tem_20_a_30_perguntas_com_gabarito():
    ps = DADOS["perguntas"]
    assert 20 <= len(ps) <= 30
    assert len({p["id"] for p in ps}) == len(ps)
    for p in ps:
        assert p["texto"].strip() and p["doc"] and p["ordinais"]
        assert p["idioma"] in ("pt", "en", "es")


def test_conjunto_atual_tem_marca_valida_e_documento_conhecido():
    titulos = {d["titulo"] for d in ATUAIS["documentos"]}
    ps = ATUAIS["perguntas"]
    assert len(ps) == len({p["id"] for p in ps}) == 34 and len(ATUAIS["sem_resposta"]) == 8
    for p in ps:
        assert p["doc"] in titulos and p["idioma"] in ("pt", "en", "es")
        assert re.compile(p["marca"])


def test_conjunto_aberto_separa_o_que_ajusta_do_que_confere():
    conhecidos = {d["titulo"] for d in ATUAIS["documentos"]} | {
        p["doc"] for p in DADOS["perguntas"]
    }
    textos = []
    for grupo in ("ajuste", "confere"):
        for p in ABERTAS[grupo]["perguntas"]:
            assert any(t.startswith(p["doc"]) for t in conhecidos), p["doc"]
        for p in ABERTAS[grupo]["perguntas"] + ABERTAS[grupo]["sem_resposta"]:
            assert p["idioma"] in ("pt", "en", "es") and isinstance(p["atores"], list)
            textos.append(p["texto"])
    assert len(textos) == len(set(textos)) == 46


def test_posicao_pela_marca_ignora_a_lista_de_referencias():
    p = {"doc": "BRICS", "marca": "não compareceria pessoalmente"}
    texto = "O presidente\nnão compareceria pessoalmente à cúpula."
    achados = [("BRICS", 80, f"- ↑ «{texto}»"), ("Outro", 1, texto), ("BRICS", 69, texto)]
    assert posicao(p, achados) == 3


def test_posicao_e_o_primeiro_trecho_esperado_da_lista():
    p = {"doc": "Doutrina Truman", "ordinais": [6, 11]}
    achados = [
        ("Carta do Atlântico", 0),
        ("Doutrina Truman (mensagem)", 11),
        ("Doutrina Truman", 6),
    ]
    assert posicao(p, achados) == 2
    assert posicao(p, [("Doutrina Monroe", 6)]) is None


def test_medir_recall_e_mrr():
    m = medir([1, 3, None, 9])
    assert m == {
        "recall@1": 0.25,
        "recall@4": 0.5,
        "recall@8": 0.5,
        "recall@10": 0.75,
        "mrr": 0.361,
    }
