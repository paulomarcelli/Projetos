"""Cache semântico do Optimizer (Fase 5): só casa reformulações próximas da MESMA pergunta, no
mesmo contexto. Um acerto errado entregaria a resposta de outra pergunta: na dúvida, recusa."""

from __future__ import annotations

import pytest

from optimizer.cache_semantico import (
    CacheSemanticoEmMemoria,
    ContextoSemantico,
    palavras,
    semelhanca_lexical,
)

CTX = ContextoSemantico(
    tarefa="conversa", escopo="inv-1", versao="conversa-1", base="2026-12-03T00:00"
)


def test_palavras_sem_acento_caixa_pontuacao_e_vazias():
    assert palavras("Quais são os INTERESSES do Brasil?") == {"inter", "brasi"}
    assert palavras("O que muda no cenário B em 2028?") == {"muda", "cenario_b", "2028"}


@pytest.mark.parametrize(
    ("a", "b"),
    [
        ("Quais são os interesses do Brasil?", "quais sao os interesses do brasil"),
        ("Quais os interesses do Brasil?", "E quais são os interesses do Brasil?"),
        ("O que alteraria os cenários?", "O que poderia alterar os cenários?"),
        ("O que poderia alterar esses cenários?", "O que poderia alterar os cenários?"),
        ("Quais indicadores devemos acompanhar?", "Quais indicadores devo acompanhar?"),
    ],
)
def test_reformulacoes_proximas_casam(a, b):
    cache = CacheSemanticoEmMemoria()
    cache.guardar(CTX, a, {"texto": "R"})
    assert cache.buscar(CTX, b) == {"texto": "R"}


@pytest.mark.parametrize(
    ("a", "b"),
    [
        ("Quais são os interesses do Brasil?", "Quais são os interesses da China?"),
        ("O que favorece o cenário A?", "O que favorece o cenário C?"),
        ("O que favorece o cenário A?", "O que favorece os cenários?"),
        ("Quais sinais indicam ruptura?", "Quais sinais indicam continuidade?"),
        ("Qual a história do conflito?", "Quais os indicadores do conflito?"),
        ("Como isso afeta o Brasil?", "Como isso afeta a China?"),
        ("Quais são os interesses da Alemanha?", "Quais são os interesses da Ucrânia?"),
        # revisão da Sabrina (M1): ordem, com/sem, mais, cenário em minúscula
        ("Como a Alemanha pressiona a Rússia?", "Como a Rússia pressiona a Alemanha?"),
        ("Como fica a Europa com a OTAN?", "Como fica a Europa sem a OTAN?"),
        (
            "O que muda para a Ucrânia se houver mais sanções?",
            "O que muda para a Ucrânia se houver sanções?",
        ),
        ("O que acontece no cenário a?", "O que acontece no cenário?"),
        ("O que acontece antes do acordo?", "O que acontece depois do acordo?"),
    ],
)
def test_perguntas_diferentes_nao_casam(a, b):
    cache = CacheSemanticoEmMemoria()
    cache.guardar(CTX, a, {"texto": "R"})
    assert cache.buscar(CTX, b) is None


def test_outro_contexto_nao_casa_nem_com_a_mesma_pergunta():
    cache = CacheSemanticoEmMemoria()
    cache.guardar(CTX, "Quais os interesses do Brasil?", {"texto": "R"})
    for outro in (
        ContextoSemantico("conversa", "inv-2", "conversa-1", CTX.base),  # outra investigação
        ContextoSemantico("conversa", "inv-1", "conversa-2", CTX.base),  # outro prompt
        ContextoSemantico("conversa", "inv-1", "conversa-1", "2026-12-04T00:00"),  # base nova
    ):
        assert cache.buscar(outro, "Quais os interesses do Brasil?") is None


def test_com_vetores_usa_cosseno():
    class Vetores:
        nome = "falso"

        def embed_query(self, texto):
            return [1.0, 0.0] if "Brasil" in texto else [0.0, 1.0]

    cache = CacheSemanticoEmMemoria(embeddings=Vetores())
    cache.guardar(CTX, "Interesses do Brasil", {"texto": "R"})
    assert cache.buscar(CTX, "O que o Brasil quer") == {"texto": "R"}  # cosseno 1
    assert cache.buscar(CTX, "O que a China quer") is None  # cosseno 0


def test_semelhanca_lexical_simetrica_e_limitada():
    assert semelhanca_lexical("a b c", "a b c") == 1.0
    assert semelhanca_lexical("", "") == 0.0
    s = semelhanca_lexical("interesses brasil", "interesses china")
    assert s == semelhanca_lexical("interesses china", "interesses brasil") and 0 < s < 1
