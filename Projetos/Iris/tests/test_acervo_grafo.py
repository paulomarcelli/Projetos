"""Filtro de custo do grafo do acervo (Fase 7): só trechos com dois atores ou mais."""

from __future__ import annotations

from acervo.grafo import atores_do_trecho, custo_estimado_do_grafo, vale_extrair


def test_dois_atores_vale_extrair_um_nao():
    assert vale_extrair("The United States must supply assistance to Greece and Turkey.")
    assert vale_extrair("O Brasil levou a proposta à ONU.")
    assert not vale_extrair("O Brasil anunciou o plano da safra.")
    assert not vale_extrair("A paz perpétua é um ideal da razão.")


def test_palavras_comuns_nao_viram_sigla():
    """ "who" (inglês), "un" (francês, espanhol) e "eu" (português) só contam em caixa alta."""
    texto = "Those who wage war, un homme, eu acho: nothing about states here."
    assert atores_do_trecho(texto) == set()
    assert "organizacao mundial da saude" in atores_do_trecho("The WHO warned France.")


def test_custo_estimado_cresce_com_os_trechos():
    assert custo_estimado_do_grafo(0) == 0.0
    assert 0 < custo_estimado_do_grafo(10) < custo_estimado_do_grafo(100)


def test_lista_de_referencias_nao_e_paga():
    """Na página do BRICS, a lista de fontes cita países em toda linha e não afirma nada."""
    referencias = (
        "- ↑ «Brasil e China assinam acordo». Reuters. Consultado em 30 de julho de 2023. "
        "Cópia arquivada em 12 de setembro de 2025 - ↑ «Índia recebe a cúpula». Reuters. "
        "Consultado em 30 de julho de 2023."
    )
    assert len(atores_do_trecho(referencias)) >= 2
    assert not vale_extrair(referencias)
