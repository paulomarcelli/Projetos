"""RAG e GraphRAG sem banco nem chave: segmentação, RRF, citações, extração e comunidades."""

from __future__ import annotations

import uuid

from langchain_core.language_models.fake_chat_models import FakeListChatModel

from graphrag import comunidades
from graphrag.consulta import ContextoDoGrafo, RelacaoComFonte
from graphrag.esquema import Entidade, Extracao, Relacao
from graphrag.extracao import ExtratorDeGrafo, validar
from graphrag.normalizacao import evidencia_no_texto, normalizar
from rag.busca import Resultado, fundir_rrf, termos
from rag.resposta import SEM_BASE, limpar_citacoes, montar_fontes, responder
from rag.segmentacao import segmentar, texto_da_materia

TRECHO = (
    "O governo dos EUA anunciou novas sanções contra a Rússia nesta quinta-feira. "
    "A União Europeia disse que apoia a medida."
)


# ---------------------------------------------------------------- segmentação


def test_trechos_guardam_a_posicao_exata():
    texto = texto_da_materia("Título", ("Frase sobre diplomacia e comércio. " * 60).strip())
    trechos = segmentar(texto, tamanho=300, sobreposicao=50)
    assert len(trechos) > 3
    for t in trechos:
        assert texto[t.inicio : t.fim] == t.texto
        assert len(t.texto) <= 300
    assert [t.ordem for t in trechos] == list(range(len(trechos)))
    assert trechos[0].sha256 != trechos[1].sha256


def test_materia_so_com_titulo_vira_um_trecho():
    assert [t.texto for t in segmentar(texto_da_materia("Só o título", None))] == ["Só o título"]


# ---------------------------------------------------------------- RRF


def test_rrf_premia_o_que_aparece_nas_duas_buscas():
    fundidos = fundir_rrf({"vetorial": [1, 2, 3], "lexical": [3, 4]})
    assert fundidos[0][0] == 3 and fundidos[0][2] == ["vetorial", "lexical"]
    assert [i for i, _, _ in fundidos] == [3, 1, 2, 4]
    assert fundir_rrf({}) == []


# ---------------------------------------------------------------- resposta com fontes


def resultado(n: int, artigo: uuid.UUID, texto: str) -> Resultado:
    return Resultado(
        chunk_id=n,
        fonte_id=artigo,
        tipo="noticia",
        texto=texto,
        titulo=f"Matéria {n}",
        veiculo="exemplo.org",
        url=f"https://exemplo.org/{n}",
        publicada_em=None,
    )


def test_sem_contexto_nao_chama_o_modelo():
    modelo = FakeListChatModel(responses=["não deveria ser usado"])
    r = responder("pergunta?", [], ContextoDoGrafo(), modelo)
    assert r.texto == SEM_BASE and not r.usou_modelo and r.fontes == []


def test_fontes_agrupam_por_materia_e_citacoes_invalidas_saem():
    a1, a2 = uuid.uuid4(), uuid.uuid4()
    rel = RelacaoComFonte(
        "EUA",
        "sanciona",
        "Rússia",
        "novas sanções contra a Rússia",
        a2,
        9,
        "M2",
        "x.org",
        "https://x.org",
    )
    grafo = ContextoDoGrafo(entidades=["EUA"], relacoes=[rel], resumos=["Sanções: EUA e Rússia."])
    fontes, texto = montar_fontes([resultado(1, a1, "t1"), resultado(2, a1, "t2")], grafo)
    assert [f.numero for f in fontes] == [1, 2]
    assert fontes[0].trechos == ["t1", "t2"] and "Relação: EUA sanciona Rússia" in texto

    modelo = FakeListChatModel(responses=["Os EUA sancionaram a Rússia [2]. Algo inventado [7]."])
    r = responder("sanções?", [resultado(1, a1, "t1")], grafo, modelo)
    assert r.usou_modelo and r.citadas == [2] and r.citacoes_invalidas == 1
    assert "[7]" not in r.texto


def test_limpar_citacoes():
    assert limpar_citacoes("a [1] b [3] c [0]", 2) == ("a [1] b  c", [1], 2)


# ---------------------------------------------------------------- normalização e extração


def test_normalizacao_de_nomes_e_apelidos():
    assert normalizar("EUA") == normalizar("Estados Unidos") == normalizar("United States")
    assert normalizar("  Organização das Nações Unidas ") == "nacoes unidas"
    assert normalizar("São Paulo") == "sao paulo"


def test_evidencia_precisa_estar_no_texto():
    assert evidencia_no_texto("“novas sanções contra a Rússia”", TRECHO)
    assert not evidencia_no_texto("ataque nuclear", TRECHO)
    assert not evidencia_no_texto("EUA", TRECHO)  # curta demais para provar algo


def extracao_do_modelo() -> Extracao:
    return Extracao(
        entidades=[
            Entidade(nome="EUA", tipo="pais"),
            Entidade(nome="Rússia", tipo="pais"),
            Entidade(nome="União Europeia", tipo="organizacao"),
            Entidade(nome="Estados Unidos", tipo="pais"),  # mesma entidade, outra grafia
        ],
        relacoes=[
            Relacao(
                origem="EUA",
                destino="Rússia",
                tipo="sanciona",
                evidencia="novas sanções contra a Rússia",
            ),
            Relacao(
                origem="União Europeia",
                destino="EUA",
                tipo="apoia",
                evidencia="disse que apoia a medida",
            ),
            Relacao(
                origem="EUA",
                destino="China",
                tipo="critica",
                evidencia="novas sanções contra a Rússia",
            ),
            Relacao(
                origem="EUA",
                destino="Rússia",
                tipo="ataca",
                evidencia="bombardeou Moscou ontem à noite",
            ),
            Relacao(
                origem="EUA",
                destino="Estados Unidos",
                tipo="apoia",
                evidencia="novas sanções contra a Rússia",
            ),
        ],
    )


def test_validacao_descarta_o_que_o_texto_nao_sustenta():
    limpa, descartes = validar(extracao_do_modelo(), TRECHO)
    assert len(limpa.entidades) == 3
    assert [(r.origem, r.tipo) for r in limpa.relacoes] == [
        ("EUA", "sanciona"),
        ("União Europeia", "apoia"),
    ]
    assert (descartes.sem_entidade, descartes.sem_evidencia, descartes.reflexiva) == (1, 1, 1)


def test_extrator_passa_os_tipos_permitidos_ao_prompt():
    vistos = {}

    def falso(variaveis):
        vistos.update(variaveis)
        return extracao_do_modelo()

    extrator = ExtratorDeGrafo(falso, nome="modelo-x")
    limpa, _ = extrator.extrair(titulo="Sanções", trecho=TRECHO)
    assert "sanciona" in vistos["tipos_relacao"] and "pais" in vistos["tipos_entidade"]
    assert extrator.nome == "modelo-x/grafo-1" and len(limpa.relacoes) == 2


# ---------------------------------------------------------------- comunidades


def test_comunidades_louvain_deterministicas():
    arestas = [(1, 2), (2, 3), (1, 3), (1, 2), (4, 5), (5, 6), (4, 6), (3, 4), (7, 7)]
    g = comunidades.montar_grafo(arestas)
    assert g[1][2]["weight"] == 2 and not g.has_node(7)
    grupos = comunidades.detectar(g)
    assert sorted(map(sorted, grupos)) == [[1, 2, 3], [4, 5, 6]]
    assert comunidades.detectar(g) == grupos
    assert comunidades.assinatura([3, 1, 2]) == comunidades.assinatura([1, 2, 3])
    assert comunidades.detectar(comunidades.montar_grafo([])) == []


def test_termos_seguros_para_to_tsquery():
    assert termos("Tarifas & China | EUA: 'o que' muda? tarifas") == [
        "tarifas",
        "china",
        "eua",
        "que",
        "muda",
    ]
