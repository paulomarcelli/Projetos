"""O texto que vai para a busca: o trecho com o título do documento, sem listas de referências."""

from __future__ import annotations

import pytest

from rag.segmentacao import serve_para_busca, texto_para_busca

REFERENCIAS = (
    "SILVA, A. A diplomacia do lítio. Revista X, 2021. Disponível em: https://x.example/1. "
    "Acesso em: 3 mar. 2024. SOUZA, B. Os Andes. Disponível em: https://x.example/2. "
    "Acesso em: 4 mar. 2024."
)


def test_o_trecho_leva_o_titulo_do_documento():
    """ "O que os Quatorze Pontos dizem sobre a Bélgica?": o trecho da Bélgica não diz de que
    documento é, e sem o título a busca não o achava."""
    texto = "VII. Belgium, the whole world will agree, must be evacuated and restored."
    assert texto_para_busca("Os Quatorze Pontos", texto) == f"Os Quatorze Pontos\n\n{texto}"


def test_o_titulo_nao_se_repete_nem_vem_vazio():
    noticia = "Mercosul e UE retomam conversa\n\nO Brasil pediu mudanças."
    assert texto_para_busca("Mercosul e UE retomam conversa", noticia) == noticia
    assert texto_para_busca("  ", "Um trecho.") == "Um trecho."


@pytest.mark.parametrize(
    "texto",
    [
        "* * * * *",
        "_Disarmament._",
        "[71] See p. 120.",
        REFERENCIAS,
        "- ↑ «BRICS» (em inglês). Reuters. Consultado em 30 de julho de 2023 - ↑ «Mantega». "
        "Reuters. Consultado em 30 de julho de 2023. Cópia arquivada em 12 de setembro de 2025",
        '"Water dispute". USC Today. Retrieved 19 November 2023. - "Ethiopia official". The Post. '
        "Archived from the original on 13 June 2018. Retrieved 5 June 2013. doi:10.1016/x",
    ],
)
def test_referencias_e_enfeites_ficam_fora_da_busca(texto):
    assert not serve_para_busca(texto)


@pytest.mark.parametrize(
    "texto",
    [
        "O Chile negocia um acordo de lítio.",
        "Segundo o relatório (doi:10.1/x), a seca reduziu a safra de soja e o governo de Goiás "
        "pediu ajuda. O dado foi consultado em 2024.",
    ],
)
def test_frase_curta_e_texto_que_cita_fonte_continuam_na_busca(texto):
    assert serve_para_busca(texto)
