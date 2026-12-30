"""Validação das configurações."""

from __future__ import annotations

import re
from pathlib import Path

import pytest
from pydantic import ValidationError

from shared.config import ConfigError, Settings, get_settings, load_settings

RAIZ = Path(__file__).resolve().parents[1]


def test_padroes_funcionam_sem_nenhuma_variavel(make_settings):
    s = make_settings()
    assert s.app_env == "development"
    assert not s.database_configured
    assert not s.llm_configured
    assert s.openai_timeout_seconds == 30


def test_le_variaveis_de_ambiente(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_MODEL", "modelo-x")
    monkeypatch.setenv("OPENAI_API_KEY", "chave-teste")
    monkeypatch.setenv("OPENAI_TIMEOUT_SECONDS", "12.5")
    s = Settings(_env_file=None)
    assert s.openai_model == "modelo-x"
    assert s.openai_timeout_seconds == 12.5
    assert s.llm_configured


def test_database_url_postgresql_e_normalizada_para_psycopg(make_settings):
    s = make_settings(database_url="postgresql://u:p@localhost:5432/db")
    assert s.database_url.get_secret_value() == "postgresql+psycopg://u:p@localhost:5432/db"
    assert s.database_configured


@pytest.mark.parametrize(
    "url",
    [
        "mysql://u:p@localhost/db",
        "sqlite:///arquivo.db",
        "postgresql+asyncpg://u:p@localhost/db",
        "isto nao e uma url",
        "postgresql://u:p@localhost",
    ],
)
def test_database_url_invalida_e_rejeitada(url):
    with pytest.raises(ConfigError) as erro:
        load_settings(_env_file=None, database_url=url)
    assert "DATABASE_URL" in str(erro.value)


def test_erro_de_configuracao_nao_vaza_o_valor():
    with pytest.raises(ConfigError) as erro:
        load_settings(_env_file=None, database_url="mysql://usuario:SENHA_SECRETA_123@host/db")
    assert "SENHA_SECRETA_123" not in str(erro.value)
    assert "usuario" not in str(erro.value)


@pytest.mark.parametrize(
    ("campo", "valor"),
    [
        ("openai_timeout_seconds", 0),
        ("openai_timeout_seconds", 9999),
        ("openai_max_retries", -1),
        ("openai_max_retries", 50),
        ("db_connect_timeout_seconds", 0),
        ("log_level", "FALADOR"),
        ("app_env", "staging"),
        ("openai_model", ""),
    ],
)
def test_valores_fora_do_permitido_sao_rejeitados(campo, valor):
    with pytest.raises(ConfigError) as erro:
        load_settings(_env_file=None, **{campo: valor})
    assert campo.upper() in str(erro.value)


def test_strings_vazias_viram_ausentes(make_settings):
    s = make_settings(database_url="  ", openai_api_key="", openai_base_url="")
    assert s.database_url is None
    assert s.openai_api_key is None
    assert s.openai_base_url is None
    # "vazio = o mesmo do usuário": o valor em branco impedia a API de subir
    s = make_settings(optimizer_ip_daily_usd="", optimizer_admin_token=" ", iris_hash_secret="")
    assert s.optimizer_ip_daily_usd is None
    assert s.optimizer_admin_token is None and s.iris_hash_secret is None


def test_repr_nao_expoe_segredos(make_settings):
    s = make_settings(
        database_url="postgresql://u:SENHA_DB@localhost/db", openai_api_key="sk-CHAVE-SECRETA"
    )
    texto = f"{s!r} {s}"
    assert "SENHA_DB" not in texto
    assert "sk-CHAVE-SECRETA" not in texto


def test_env_example_e_um_arquivo_de_configuracao_valido():
    """O exemplo documentado precisa realmente funcionar quando copiado para .env."""
    s = Settings(_env_file=RAIZ / ".env.example")
    assert s.database_configured
    assert s.llm_configured
    assert s.openai_model


def test_get_settings_e_cacheada(monkeypatch):
    monkeypatch.setenv("OPENAI_MODEL", "primeiro")
    primeiro = get_settings()
    monkeypatch.setenv("OPENAI_MODEL", "segundo")
    assert get_settings() is primeiro


@pytest.mark.parametrize(
    "endereco", ["http://api.deepseek.com", "ftp://api.deepseek.com", "api.deepseek.com"]
)
def test_endereco_da_deepseek_exige_https(make_settings, endereco):
    """Revisão da Sabrina (M-3): a chave não pode sair em texto aberto."""
    with pytest.raises(ValidationError):
        make_settings(deepseek_base_url=endereco)


def test_endereco_da_deepseek_https_ou_local(make_settings):
    assert make_settings(deepseek_base_url="https://api.deepseek.com/v1").deepseek_base_url
    assert make_settings(deepseek_base_url="http://127.0.0.1:8080").deepseek_base_url


def test_producao_exige_endereco_publico(make_settings):
    """B2 (rev6): sem IRIS_URL_PUBLICA, o retorno do Google sairia do Host do pedido."""
    with pytest.raises(ValidationError, match="IRIS_URL_PUBLICA"):
        make_settings(app_env="production")
    s = make_settings(app_env="production", iris_url_publica="https://iris.example")
    assert s.iris_url_publica == "https://iris.example"


def test_env_example_traz_todas_as_opcoes_e_so_as_que_existem():
    """Quem copia o arquivo vê tudo o que dá para ajustar, com o valor padrão de verdade."""
    texto = (RAIZ / ".env.example").read_text(encoding="utf-8")
    no_arquivo = set(re.findall(r"^#? ?([A-Z][A-Z0-9_]+)=", texto, re.M))
    do_compose = {"POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_DB", "POSTGRES_PORT"}
    opcoes = {nome.upper() for nome in Settings.model_fields}
    assert opcoes - no_arquivo == set()
    assert no_arquivo - opcoes - do_compose == set()
