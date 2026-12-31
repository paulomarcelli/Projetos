"""Busca da base única sem banco: filtros validados, diversidade e recuperação adaptativa."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

import pytest

from rag import busca
from rag.busca import FiltroInvalido, Filtros, Resultado, diversificar


def test_filtros_normalizam():
    f = Filtros(
        paises=["bra", "Argentina", "BRA"],
        regioes=["America-Sul"],
        temas=["Economia"],
        idiomas=["pt-BR", "en"],
        tipos=["PDF"],
        credibilidade_minima=" Media ",
    )
    assert f.paises == ("BRA", "ARG")
    assert f.regioes == ("america-sul",) and f.temas == ("economia",)
    assert f.idiomas == ("pt", "en") and f.tipos == ("pdf",)
    assert f.credibilidade_minima == "media"
    assert not f.vazio and Filtros().vazio
    assert len(f.condicoes()) == 6


@pytest.mark.parametrize(
    ("campos", "trecho_da_mensagem"),
    [
        ({"paises": ["XYZ"]}, "ISO alfa-3"),
        ({"paises": ["Brasil e Argentina"]}, "ISO alfa-3"),  # nome ambíguo não vira dois
        ({"regioes": ["atlantida"]}, "america-sul"),
        ({"temas": ["astrologia"]}, "economia"),
        ({"tipos": ["video"]}, "noticia"),
        ({"idiomas": ["português"]}, "ISO 639-1"),
        ({"credibilidade_minima": "otima"}, "baixa, media, alta"),
        (
            {"desde": datetime(2026, 2, 1, tzinfo=UTC), "ate": datetime(2026, 1, 1, tzinfo=UTC)},
            "depois do fim",
        ),
    ],
)
def test_filtro_invalido_tem_erro_claro(campos, trecho_da_mensagem):
    with pytest.raises(FiltroInvalido, match=trecho_da_mensagem):
        Filtros(**campos)


def res(n: int, fonte: uuid.UUID, origens=("lexical",)) -> Resultado:
    return Resultado(
        chunk_id=n,
        fonte_id=fonte,
        tipo="pdf",
        texto=f"texto {n}",
        titulo="t",
        veiculo="",
        url=None,
        publicada_em=None,
        origens=list(origens),
        pontuacao=1 / (60 + n),
    )


def test_diversificar_limita_por_fonte_e_completa_se_faltar():
    a, b = uuid.uuid4(), uuid.uuid4()
    itens = [res(1, a), res(2, a), res(3, a), res(4, b), res(5, a)]
    assert [r.chunk_id for r in diversificar(itens, 3, 2)] == [1, 2, 4]
    # só a fonte A sobrou: completa com ela em vez de devolver menos
    assert [r.chunk_id for r in diversificar(itens, 5, 1)] == [1, 4, 2, 3, 5]
    assert [r.chunk_id for r in diversificar(itens, 2, None)] == [1, 2]


class RerankFalso:
    def __init__(self, notas: dict[str, float]):
        self.notas, self.pontuados = notas, []

    def pontuar(self, pergunta, textos):
        self.pontuados += textos
        return [self.notas.get(t.split("\n\n")[-1], -5.0) for t in textos]


@pytest.fixture
def candidatos(monkeypatch):
    fontes = [uuid.uuid4() for _ in range(40)]
    itens = [res(n, fontes[n]) for n in range(40)]

    def falso(sessao, pergunta, **_):
        return [Resultado(**{**r.__dict__, "origens": list(r.origens)}) for r in itens]

    monkeypatch.setattr(busca, "_fundidos", falso)
    return itens


def rec(rr, **extra):
    opcoes = {"k_inicial": 4, "k_maximo": 16} | extra
    return busca.recuperar(None, "p", embeddings=None, reranqueador=rr, **opcoes)


def test_adaptativa_para_cedo_quando_a_evidencia_cabe(candidatos):
    rr = RerankFalso({"texto 3": 4.0, "texto 11": 2.0})  # o 11 está fundo na fusão
    r = rec(rr)
    assert r.suficiente and r.expansoes == 0 and r.k_usado == 4
    assert [x.chunk_id for x in r.resultados[:2]] == [3, 11]
    assert r.reranqueados == busca.JANELA_RERANK == 24 and len(rr.pontuados) == 24
    assert r.modo == "lexical+rerank"


def test_adaptativa_expande_quando_ha_mais_evidencia_do_que_cabe(candidatos):
    relevantes = [1, 3, 5, 7, 9, 11]
    r = rec(RerankFalso({f"texto {n}": 1.0 for n in relevantes}))
    assert r.suficiente and r.expansoes == 1 and r.k_usado == 8
    assert set(relevantes) <= {x.chunk_id for x in r.resultados}


def test_adaptativa_reranqueia_mais_quando_a_relevancia_chega_ao_fim_da_janela(candidatos):
    relevantes = list(range(17, 28))  # do fim da janela até depois dela
    rr = RerankFalso({f"texto {n}": 1.0 for n in relevantes})
    r = rec(rr)
    assert r.reranqueados == 32 and len(rr.pontuados) == len(set(rr.pontuados)) == 32
    assert r.k_usado == 16 and r.expansoes == 2
    assert set(relevantes) <= {x.chunk_id for x in r.resultados}


def test_sem_evidencia_na_primeira_janela_le_a_seguinte(candidatos):
    """Pergunta aberta: os trechos certos estavam nas posições 29 e 40 da fusão, e ninguém lia."""
    rr = RerankFalso({"texto 28": 2.0, "texto 39": 1.0})
    r = rec(rr, k_inicial=24, k_maximo=24)
    assert r.reranqueados == len(rr.pontuados) == 40
    assert r.suficiente and [x.chunk_id for x in r.resultados[:2]] == [28, 39]


def test_o_que_quase_passou_vem_a_parte(candidatos):
    r = rec(RerankFalso({"texto 1": 3.0, "texto 2": -0.5, "texto 3": -1.9, "texto 4": -2.1}))
    assert [x.chunk_id for x in r.proximos] == [2, 3]
    assert not r.suficiente  # não conta como evidência: só o dossiê, com poucos trechos, os usa


def test_sem_rerank_nada_quase_passa(candidatos):
    assert rec(None).proximos == []


def test_adaptativa_nao_expande_sem_mais_evidencia(candidatos):
    """Uma evidência só: mais trechos só aumentariam o prompt. Para em k_inicial e avisa que a
    evidência não basta."""
    r = rec(RerankFalso({"texto 1": 3.0}))
    assert not r.suficiente and r.expansoes == 0 and r.k_usado == 4
    assert r.resultados[0].chunk_id == 1


def test_adaptativa_sem_evidencia_nenhuma(candidatos):
    r = rec(RerankFalso({}), k_maximo=8)
    assert not r.suficiente and r.k_usado == 4 and r.expansoes == 0


def test_mesma_fonte_alem_do_limite_nao_forca_expansao(monkeypatch):
    a = uuid.uuid4()
    itens = [res(n, a) for n in range(6)] + [res(n, uuid.uuid4()) for n in range(6, 20)]
    monkeypatch.setattr(busca, "_fundidos", lambda *a, **k: itens)
    r = rec(RerankFalso({f"texto {n}": 1.0 for n in range(6)}), max_por_fonte=2)
    assert r.expansoes == 0 and r.k_usado == 4  # só 2 trechos da fonte A podem entrar


def test_evidencia_de_uma_fonte_so_nao_basta():
    a = uuid.uuid4()
    um = [res(1, a), res(2, a)]
    assert not busca.evidencia_suficiente(um)
    assert busca.evidencia_suficiente([res(1, a), res(2, uuid.uuid4())])


def test_k_invalido():
    with pytest.raises(FiltroInvalido):
        busca.recuperar(None, "p", embeddings=None, k_inicial=5, k_maximo=2)


def test_datas_sem_fuso_viram_utc_e_comparam_com_as_com_fuso():
    """Revisão da Sabrina (I-4): uma data com fuso e outra sem davam erro 500."""
    from rag.busca import Filtros

    f = Filtros(desde=datetime(2026, 1, 1), ate=datetime(2026, 12, 1, tzinfo=UTC))
    assert f.desde == datetime(2026, 1, 1, tzinfo=UTC) and f.ate.tzinfo is not None
    with pytest.raises(FiltroInvalido):
        Filtros(desde=datetime(2026, 12, 2), ate=datetime(2026, 12, 1, tzinfo=UTC))


def test_a_busca_procura_o_assunto_e_nao_a_forma_da_pergunta(monkeypatch):
    """ "Para onde vai…" e "até 2032" não estão em documento nenhum: só derrubam a nota."""
    vistas = []

    class Rerank:
        def pontuar(self, pergunta, textos):
            vistas.append(pergunta)
            return [1.0] * len(textos)

    def fundidos(sessao, pergunta, **_):
        vistas.append(pergunta)
        return [res(1, uuid.uuid4())]

    monkeypatch.setattr(busca, "_fundidos", fundidos)
    pergunta = "Para onde vai a venda de soja brasileira à China até 2032?"
    busca.recuperar(None, pergunta, embeddings=None, reranqueador=Rerank())
    busca.buscar(None, pergunta, embeddings=None, reranqueador=Rerank())
    assert vistas == ["venda de soja brasileira à China"] * 4


def test_o_reranqueador_le_o_titulo_junto_do_trecho(monkeypatch):
    """O trecho nem sempre diz de que documento é ("VII. Belgium must be evacuated…")."""
    item = res(1, uuid.uuid4())
    item.titulo = "Os Quatorze Pontos"
    monkeypatch.setattr(busca, "_fundidos", lambda *a, **k: [item])
    rr = RerankFalso({})
    busca.buscar(None, "Bélgica nos Quatorze Pontos", embeddings=None, reranqueador=rr)
    assert rr.pontuados == ["Os Quatorze Pontos\n\ntexto 1"]


def test_busca_simples_reranqueia_pelo_menos_a_janela(candidatos):
    """O trecho certo pode estar fundo na fusão, mesmo quando se pedem poucos resultados."""
    rr = RerankFalso({"texto 20": 3.0})
    achados = busca.buscar(None, "p", embeddings=None, reranqueador=rr, k=2)
    assert achados[0].chunk_id == 20 and len(rr.pontuados) == busca.JANELA_RERANK


def test_vaga_garantida_troca_so_o_fim_da_janela():
    ordem = [1, 2, 3, 4, 5, 6, 7, 8]
    vagas = busca.garantir_vagas(ordem, [[1, 2, 3], [7, 8]], janela=4, vagas=1)
    assert vagas == [1, 2, 3, 7, 4, 5, 6, 8]  # o 7 entra no lugar do 4, que vem logo depois
    assert busca.garantir_vagas(ordem, [], janela=4, vagas=3) == ordem
    assert busca.garantir_vagas(ordem, [[1], [2]], janela=4, vagas=3) == ordem


def test_vaga_garantida_nao_perde_nem_repete_ninguem():
    ordem = list(range(30))
    vagas = busca.garantir_vagas(ordem, [ordem, [25, 28, 29], [27]], janela=24, vagas=3)
    assert sorted(vagas) == ordem and {25, 27, 28, 29} <= set(vagas[:24])
    assert vagas[:20] == ordem[:20]


def _com_notas(monkeypatch, *itens: tuple[int, uuid.UUID, float]) -> RerankFalso:
    lista = [res(n, fonte) for n, fonte, _ in itens]
    monkeypatch.setattr(busca, "_fundidos", lambda *a, **k: list(lista))
    return RerankFalso({f"texto {n}": nota for n, _, nota in itens})


def test_documento_unico_sobre_o_assunto_da_mais_de_dois_trechos(monkeypatch):
    """Só um documento da base fala dos BRICS: os outros trechos dele valem mais que o lugar dado a
    quem não fala do assunto."""
    unico = uuid.uuid4()
    dele = [(n, unico, 9.0 - n) for n in range(6)]
    alheios = [(n, uuid.uuid4(), -3.0) for n in range(6, 20)]
    r = rec(_com_notas(monkeypatch, *alheios, *dele), k_inicial=8, max_por_fonte=2)
    assert [x.chunk_id for x in r.resultados[:6]] == [0, 1, 2, 3, 4, 5]
    assert not r.suficiente  # muitos trechos, uma voz só


def test_cada_fonte_fala_antes_de_alguma_repetir(monkeypatch):
    a, b = uuid.uuid4(), uuid.uuid4()
    rr = _com_notas(monkeypatch, *[(n, a, 9.0 - n) for n in range(4)], (7, b, 1.0))
    r = rec(rr, k_inicial=5, max_por_fonte=2)
    assert [x.chunk_id for x in r.resultados] == [0, 1, 7, 2, 3]


def test_so_volta_trecho_que_o_rerank_leu(monkeypatch):
    """Sem nota, um trecho achado por palavras parecia relevante e tomava o lugar de um lido."""
    a = uuid.uuid4()
    itens = [(n, a, -1.0) for n in range(busca.JANELA_RERANK)]
    itens += [(n, uuid.uuid4(), -1.0) for n in range(30, 38)]  # a segunda janela, até o teto
    itens += [(n, uuid.uuid4(), 5.0) for n in range(50, 60)]
    r = rec(_com_notas(monkeypatch, *itens), max_por_fonte=2)
    assert all(x.nota_rerank is not None for x in r.resultados)
    assert not any(x.relevante for x in r.resultados)
