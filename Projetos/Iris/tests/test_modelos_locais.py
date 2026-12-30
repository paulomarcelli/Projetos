"""Embeddings e rerank locais, com modelos falsos injetados (nenhum download nos testes)."""

from __future__ import annotations

import numpy as np
import pytest

from rag.modelos_locais import (
    EmbeddingsLocais,
    ReranqueadorLocal,
    embeddings_locais_ou_nada,
    reranqueador_ou_nada,
)


class StFalso:
    def __init__(self, dim=4):
        self.dim = dim
        self.recebidos: list[list[str]] = []

    def get_sentence_embedding_dimension(self):
        return self.dim

    def encode(self, textos, *, normalize_embeddings, batch_size, show_progress_bar):
        assert normalize_embeddings is True
        self.recebidos.append(list(textos))
        return np.array([[len(t), 1.0, 0.0, 0.0][: self.dim] for t in textos], dtype=np.float32)


class CeFalso:
    def predict(self, pares, *, batch_size, show_progress_bar):
        return np.array([float(len(set(q.split()) & set(t.split()))) for q, t in pares])


def test_prefixos_do_e5():
    st = StFalso()
    emb = EmbeddingsLocais("intfloat/multilingual-e5-base", dimensao=4, modelo=st)
    emb.embed_documents(["texto um"])
    emb.embed_query("pergunta")
    assert st.recebidos == [["passage: texto um"], ["query: pergunta"]]


def test_modelo_sem_prefixo():
    st = StFalso()
    EmbeddingsLocais("outro/modelo", dimensao=4, modelo=st).embed_documents(["a"])
    assert st.recebidos == [["a"]]


def test_dimensao_errada_recusada():
    with pytest.raises(ValueError, match="dimensão"):
        EmbeddingsLocais("x", dimensao=768, modelo=StFalso(dim=4)).embed_query("a")


def test_lista_vazia():
    assert EmbeddingsLocais("x", dimensao=4, modelo=StFalso()).embed_documents([]) == []


def test_rerank_ordena_por_nota():
    r = ReranqueadorLocal("ce", modelo=CeFalso())
    notas = r.pontuar(
        "sanções contra a Rússia", ["clima no Brasil", "sanções contra a Rússia hoje"]
    )
    assert notas[1] > notas[0]
    assert r.pontuar("x", []) == []


def test_desligados_pela_configuracao(make_settings):
    s = make_settings(embeddings_backend="desligado", rerank_backend="desligado")
    assert embeddings_locais_ou_nada(s) is None
    assert reranqueador_ou_nada(s) is None


def test_carga_preguicosa(make_settings, monkeypatch):
    import rag.modelos_locais as m

    criados = []
    monkeypatch.setattr(m, "_carregar_st", lambda nome: criados.append(nome) or StFalso(dim=768))
    emb = m.embeddings_locais_ou_nada(make_settings(embeddings_backend="local"))
    assert criados == []  # nada carregado até o primeiro uso
    emb.embed_query("a")
    emb.embed_query("b")
    assert criados == ["intfloat/multilingual-e5-base"]


def test_aquecer_carrega_os_dois_modelos_uma_vez(make_settings, monkeypatch):
    from rag import modelos_locais as m

    lidos = []
    monkeypatch.setattr(m, "_EMBEDDINGS", {})
    monkeypatch.setattr(m, "_RERANKS", {})
    monkeypatch.setattr(m, "_carregar_st", lambda nome: lidos.append(nome) or StFalso(dim=768))
    monkeypatch.setattr(m, "_carregar_ce", lambda nome: lidos.append(nome) or object())
    s = make_settings(embeddings_backend="local", rerank_backend="local")
    m.aquecer(s).join(5)
    m.aquecer(s).join(5)
    assert lidos == [s.embedding_model, s.rerank_model]


def test_aquecer_com_tudo_desligado_nao_faz_nada_e_falha_nao_derruba(make_settings, monkeypatch):
    from rag import modelos_locais as m

    desligados = make_settings(embeddings_backend="desligado", rerank_backend="desligado")
    assert m.aquecer(desligados) is None

    def quebra(nome):
        raise OSError("sem o arquivo do modelo")

    monkeypatch.setattr(m, "_EMBEDDINGS", {})
    monkeypatch.setattr(m, "_RERANKS", {})
    monkeypatch.setattr(m, "_carregar_st", quebra)
    monkeypatch.setattr(m, "_carregar_ce", quebra)
    ligados = make_settings(embeddings_backend="local", rerank_backend="local")
    m.aquecer(ligados).join(5)  # só registra no log; o pedido tenta de novo depois
