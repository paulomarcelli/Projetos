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
