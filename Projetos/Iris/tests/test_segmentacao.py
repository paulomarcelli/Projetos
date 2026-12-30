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
        # página da Wikipédia: a mesma nota chamada duas vezes
        '- 1 2 Zhang, Hongzhou; Bateman, Sam (2017). "Fishing Militia". JSTOR 446.\n'
        "- 1 2 3 Kennedy 2006, pp. 101–103.\n- 1 2 Dube, 2022.",
        # bibliografia em Chicago ou APA
        "Sources\n- Bateman, Sam; Emmers, Ralf, eds. (2008). Security and International Politics.\n"
        "- Yea, Andy (2011). Maritime territorial disputes in East Asia.\n"
        "- Zhang, Ketian (July 2019). Cautious Bully. International Security.",
        # bibliografia em ABNT, sem endereço
        "REFERÊNCIAS\nSILVA, A. B. A diplomacia do lítio. Revista X, v. 10, p. 33-55, 2019.\n"
        "SOUZA, Carla. Os Andes em disputa. São Paulo: Editora Y, 2021.\n"
        "DE LA CRUZ, María. El triángulo. Buenos Aires: Z, 2020.",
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
        # lista de tratados e lista numerada: têm ano e número, e dizem alguma coisa
        "- Tratado de Assunção (1991)\n- Protocolo de Ouro Preto (1994)\n- Protocolo de Ushuaia "
        "(1998)\n- Protocolo de Olivos (2002)",
        "- 1 Brasil\n- 2 Rússia\n- 3 Índia\n- 4 China: a ordem de entrada no grupo de fundadores",
        # citações no meio do texto de um artigo
        "A região concentra as reservas (SILVA, 2019; SOUZA, 2021). Para Silva (2019, p. 33), o "
        "preço caiu; para Souza (2021, p. 12), a procura cresceu, e Cruz (2020) discorda dos dois.",
    ],
)
def test_frase_curta_e_texto_que_cita_fonte_continuam_na_busca(texto):
    assert serve_para_busca(texto)
