"""API de notícias sem banco: respostas de erro estáveis, sem vazar detalhes."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.api import routes_news
from backend.main import create_app


@pytest.fixture
def cliente(make_settings, tmp_path):
    with TestClient(create_app(make_settings(storage_dir=tmp_path))) as c:
        yield c


@pytest.mark.parametrize(
    ("metodo", "caminho", "corpo"),
    [
        ("get", "/news", None),
        ("get", "/news/search?q=sanções", None),
        ("post", "/news/ask", {"pergunta": "O que mudou nas sanções?"}),
        ("post", "/news/collect", None),
        ("get", "/news/stream", None),
        ("get", "/graph/entities", None),
        ("get", "/graph/communities", None),
    ],
)
def test_sem_banco_responde_503(cliente, metodo, caminho, corpo):
    resposta = getattr(cliente, metodo)(caminho, **({"json": corpo} if corpo else {}))
    assert resposta.status_code == 503
    assert resposta.json()["code"] == "database_not_configured"


def test_validacao_da_busca_e_da_pergunta(cliente):
    cliente.app.dependency_overrides[routes_news.sessao_dep] = lambda: None
    assert cliente.get("/news/search?q=a").status_code == 422
    assert cliente.post("/news/ask", json={"pergunta": "oi"}).status_code == 422
    assert cliente.get("/news?limite=500").status_code == 422


def test_rotas_aparecem_na_documentacao(cliente):
    caminhos = cliente.get("/openapi.json").json()["paths"]
    for c in (
        "/news",
        "/news/stream",
        "/news/search",
        "/news/ask",
        "/news/collect",
        "/graph/entities",
    ):
        assert c in caminhos


def test_erro_do_provedor_na_pergunta_vira_erro_limpo_sem_a_chave(
    make_settings, tmp_path, monkeypatch, caplog
):
    """Revisão da Sabrina (M-2): erro da LangChain caía no handler genérico, que logava tudo."""
    import httpx
    import openai

    from rag import busca

    chave = "sk-VAZOU-123"
    pedido = httpx.Request("POST", "https://api.deepseek.com/chat/completions")

    def falha(*_a, **_k):
        raise openai.APIConnectionError(message=f"falhou com {chave}", request=pedido)

    monkeypatch.setattr(busca, "recuperar", lambda *a, **k: busca.Recuperacao([], 0, 0, False, "x"))
    monkeypatch.setattr(routes_news.grafo_consulta, "contexto", lambda *a, **k: None)
    monkeypatch.setattr(routes_news.resposta, "responder", falha)
    from types import SimpleNamespace

    from backend.api import routes_conversa

    orcamento_falso = SimpleNamespace(reservar=lambda *a, **k: "r", liberar=lambda r: None)
    monkeypatch.setattr(routes_conversa, "orcamento_de", lambda *a: orcamento_falso)
    app = create_app(make_settings(storage_dir=tmp_path, deepseek_api_key=chave))
    app.state.session_factory = lambda: None  # sem banco: a sessão e o orçamento são falsos
    app.dependency_overrides[routes_news.sessao_dep] = lambda: None
    with TestClient(app, raise_server_exceptions=False) as c:
        r = c.post("/news/ask", json={"pergunta": "O que mudou nas sanções?"})
    assert r.status_code == 503 and r.json()["code"] == "llm_unavailable"
    assert chave not in r.text and chave not in caplog.text
