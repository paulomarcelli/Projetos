"""Configuração da aplicação, lida de variáveis de ambiente (ou de um arquivo `.env` local).

Todas as configurações passam por validação ao iniciar. Se algo estiver inválido, o erro mostra
o NOME da variável e o motivo, nunca o valor: URLs de banco e chaves de API contêm segredos.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, ValidationError, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError


class ConfigError(RuntimeError):
    """Configuração ausente ou inválida. A mensagem nunca contém valores de variáveis."""


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",  # o mesmo .env também guarda POSTGRES_* usados pelo docker-compose
        case_sensitive=False,
    )

    app_env: Literal["development", "test", "production"] = "development"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    # Banco de dados. Opcional para a API subir; /health/ready informa se falta configurar.
    database_url: SecretStr | None = None
    db_connect_timeout_seconds: float = Field(default=3.0, gt=0, le=60)

    # Modelo de linguagem (OpenAI). A chave é opcional: só é exigida quando o cliente é usado.
    openai_api_key: SecretStr | None = None
    openai_model: str = Field(default="gpt-4o-mini", min_length=1)
    openai_base_url: str | None = Field(
        default=None,
        description="Endereço alternativo compatível com a API da OpenAI (opcional).",
    )
    openai_timeout_seconds: float = Field(default=30.0, gt=0, le=300)
    openai_max_retries: int = Field(default=2, ge=0, le=5)

    # Ingestão de documentos (Fase 2). Os PDFs ficam em disco, nunca no banco.
    storage_dir: Path = Field(
        default=Path("data/documents"),
        description="Diretório persistente dos PDFs recebidos (fora do controle de versão).",
    )
    max_upload_mb: int = Field(default=50, ge=1, le=1024)
    max_pdf_pages: int = Field(default=2000, ge=1, le=100_000)

    # Embeddings (RAG). Modelo e dimensão ficam gravados com cada vetor: trocar exige reindexar.
    # 512 dimensões (Matryoshka: o text-embedding-3 corta o vetor sem treinar de novo) ocupam um
    # terço de 1536, com perda pequena de qualidade na busca.
    embedding_model: str = Field(default="text-embedding-3-small", min_length=1)
    embedding_dim: int = Field(default=512, ge=64, le=4096)

    # Notícias em tempo real (daily_intelligence). Só metadados e um trecho curto de cada matéria
    # são guardados (direito autoral): o texto integral fica no veículo, pelo link.
    news_poll_minutes: int = Field(default=15, ge=1, le=1440)
    news_excerpt_chars: int = Field(default=1500, ge=200, le=5000)
    news_fetch_article_text: bool = Field(
        default=True,
        description="Baixar a página da matéria para extrair o trecho (trafilatura) quando o feed "
        "traz só o título.",
    )
    news_http_timeout_seconds: float = Field(default=15.0, gt=0, le=120)
    gdelt_enabled: bool = True
    gdelt_base_url: str = "https://api.gdeltproject.org/api/v2/doc/doc"
    gdelt_query: str = Field(
        default=(
            '(diplomacy OR sanctions OR treaty OR summit OR "foreign minister" OR "united nations"'
            ' OR NATO OR geopolitics OR "trade agreement")'
        ),
        description="Consulta da GDELT DOC 2.0 (operadores da própria GDELT).",
    )
    gdelt_max_records: int = Field(default=75, ge=1, le=250)
    rss_feeds: list[str] = Field(
        default_factory=lambda: [
            "https://agenciabrasil.ebc.com.br/rss/internacional/feed.xml",
            "https://news.un.org/feed/subscribe/pt/news/all/rss.xml",
            "https://feeds.bbci.co.uk/portuguese/rss.xml",
            "https://rss.dw.com/xml/rss-br-all",
            "https://news.un.org/feed/subscribe/en/news/all/rss.xml",
            "https://feeds.bbci.co.uk/news/world/rss.xml",
        ],
        description="Feeds RSS/Atom (no .env, uma lista JSON).",
    )
    graph_extraction_enabled: bool = True

    # Notícias sob demanda (daily_intelligence/sob_demanda.py): buscadas só quando uma análise é
    # criada, sobre o tema dela. É o modo principal; a coleta contínua (worker) é opcional.
    news_context_cache_minutes: int = Field(default=180, ge=0, le=1440)
    news_context_candidates: int = Field(default=50, ge=5, le=250)
    news_context_use_rss: bool = Field(
        default=True, description="Além da GDELT, filtra os feeds RSS pelo tema."
    )

    # Contra o inchaço do banco (ver docs/NOTICIAS.md, "Crescimento controlado").
    news_relevance_min: int = Field(
        default=4,
        ge=0,
        le=50,
        description="Pontos mínimos de relevância para RI (daily_intelligence/relevancia.py); "
        "0 desliga o filtro.",
    )
    news_max_per_feed: int = Field(default=30, ge=1, le=500)
    news_max_new_per_round: int = Field(default=120, ge=1, le=2000)
    news_embedding_retention_days: int = Field(
        default=30,
        ge=1,
        le=3650,
        description="Depois disso o vetor do trecho é apagado; a matéria segue na busca lexical.",
    )
    news_retention_days: int = Field(
        default=180,
        ge=1,
        le=3650,
        description="Depois disso a matéria sai do banco com trechos, menções e relações.",
    )

    @field_validator("database_url")
    @classmethod
    def _validar_database_url(cls, valor: SecretStr | None) -> SecretStr | None:
        """Aceita só PostgreSQL com o driver psycopg 3; `postgresql://` é normalizado."""
        if valor is None or not valor.get_secret_value().strip():
            return None
        try:
            url = make_url(valor.get_secret_value().strip())
        except ArgumentError:
            raise ValueError("não é uma URL de banco válida") from None
        if url.get_backend_name() != "postgresql":
            raise ValueError("deve ser uma URL PostgreSQL (postgresql+psycopg://...)")
        if url.get_driver_name() not in ("psycopg", "postgresql"):
            raise ValueError("o driver deve ser psycopg (postgresql+psycopg://...)")
        if not url.host or not url.database:
            raise ValueError("a URL precisa de servidor e nome do banco")
        url = url.set(drivername="postgresql+psycopg")
        return SecretStr(url.render_as_string(hide_password=False))

    @field_validator("openai_api_key", mode="before")
    @classmethod
    def _chave_vazia_e_ausente(cls, valor: object) -> object:
        if isinstance(valor, str) and not valor.strip():
            return None
        return valor

    @field_validator("openai_base_url", mode="before")
    @classmethod
    def _base_url_vazia_e_ausente(cls, valor: object) -> object:
        if isinstance(valor, str) and not valor.strip():
            return None
        return valor

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def database_configured(self) -> bool:
        return self.database_url is not None

    @property
    def llm_configured(self) -> bool:
        return self.openai_api_key is not None


def load_settings(**overrides: object) -> Settings:
    """Lê e valida as configurações, trocando o erro técnico do pydantic por um sem valores."""
    try:
        return Settings(**overrides)  # type: ignore[arg-type]
    except ValidationError as erro:
        problemas = "; ".join(
            f"{'.'.join(str(parte) for parte in e['loc']).upper()}: {e['msg']}"
            for e in erro.errors(include_input=False, include_url=False)
        )
        raise ConfigError(f"Configuração inválida: {problemas}") from None


@lru_cache
def get_settings() -> Settings:
    return load_settings()
