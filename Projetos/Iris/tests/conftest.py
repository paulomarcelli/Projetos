"""Fixtures compartilhadas. Os testes comuns não dependem de chave, banco nem internet."""

from __future__ import annotations

import ipaddress
import os
import socket
from pathlib import Path

import pytest

from shared.config import Settings, get_settings

PREFIXOS_DE_CONFIG = (
    "OPENAI_",
    "DATABASE_",
    "DB_",
    "APP_",
    "LOG_",
    "POSTGRES_",
    "STORAGE_",
    "MAX_",
    "EMBEDDING_",
    "NEWS_",
    "GDELT_",
    "RSS_",
    "GRAPH_",
    "LLM_",
    "DEEPSEEK_",
    "NVIDIA_",
    "EMBEDDINGS_",
    "RERANK_",
    "RAG_",
    "PROSPECTIVE_",
    "OPTIMIZER_",
)


@pytest.fixture(autouse=True)
def ambiente_limpo(monkeypatch):
    """Cada teste começa sem variáveis de configuração herdadas da máquina de quem roda."""
    for nome in list(os.environ):
        if nome.startswith(PREFIXOS_DE_CONFIG):
            monkeypatch.delenv(nome)
    # Modelos locais (download do Hugging Face) só carregam num teste que peça.
    monkeypatch.setenv("EMBEDDINGS_BACKEND", "desligado")
    monkeypatch.setenv("RERANK_BACKEND", "desligado")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture(autouse=True)
def sem_rede_externa(monkeypatch):
    """Falha se algum teste tentar conectar fora da própria máquina.

    Garante que nenhum teste faça chamada (paga) à OpenAI ou a qualquer serviço externo. Conexões
    para 127.0.0.1/localhost continuam permitidas (o banco local dos testes de integração).
    """
    conectar_original = socket.socket.connect

    def conectar_somente_local(self, endereco):
        if isinstance(endereco, tuple):
            host = str(endereco[0])
            try:
                local = ipaddress.ip_address(host).is_loopback
            except ValueError:
                local = host == "localhost"
            if not local:
                raise RuntimeError(f"Rede externa bloqueada nos testes (destino: {host}).")
        return conectar_original(self, endereco)

    monkeypatch.setattr(socket.socket, "connect", conectar_somente_local)


@pytest.fixture
def make_settings():
    """Cria Settings ignorando o arquivo .env da máquina."""

    def _criar(**valores) -> Settings:
        # os testes das fases anteriores identificam o usuário pelo cabeçalho X-Iris-Usuario;
        # os de login (test_auth*) desligam isto para valer o comportamento de produção
        valores.setdefault("iris_aceitar_cabecalho_usuario", True)
        # sem o build do frontend: os testes não dependem de frontend/dist existir na máquina
        valores.setdefault("iris_frontend_dist", Path("/nao-existe/frontend-dist"))
        # sem notícias recentes na análise: nenhum teste busca na GDELT de verdade
        valores.setdefault("news_analysis_max", 0)
        # a rotina de retenção roda em thread na subida: nos testes, só quando chamada
        valores.setdefault("iris_retencao_automatica", False)
        # os modelos de busca não são carregados na subida da API de teste
        valores.setdefault("rag_aquecer", False)
        return Settings(_env_file=None, **valores)

    return _criar


@pytest.fixture(autouse=True)
def _sem_eventos_pendentes():
    """Os eventos pendentes do Monitor (B5) vivem na memória do processo: um teste não vê os do
    outro."""
    from optimizer import monitor_bd

    monitor_bd.PENDENTES.clear()
    yield
    monitor_bd.PENDENTES.clear()
