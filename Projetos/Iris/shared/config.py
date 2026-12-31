"""Configuração da aplicação, lida de variáveis de ambiente (ou de um arquivo `.env` local).

Todas as configurações passam por validação ao iniciar. Se algo estiver inválido, o erro mostra
o NOME da variável e o motivo, nunca o valor: URLs de banco e chaves de API contêm segredos.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, ValidationError, field_validator, model_validator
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

    # Provedor de IA (shared/llm/provedores.py). DeepSeek é o padrão; a OpenAI continua disponível.
    # As chaves são opcionais: só são exigidas quando o cliente é usado, e nunca aparecem em erro.
    llm_provider: Literal["deepseek", "openai", "catalysts"] = "deepseek"
    deepseek_api_key: SecretStr | None = None
    deepseek_base_url: str = Field(default="https://api.deepseek.com", min_length=1)
    # Modelo por tipo de tarefa. Vazio = padrão do provedor (DeepSeek: flash para extração, resposta
    # e resumo; v4-pro com raciocínio para cenários. OpenAI: OPENAI_MODEL em todas).
    llm_model_extracao: str | None = None
    llm_model_resposta: str | None = None
    llm_model_resumo: str | None = None
    llm_model_raciocinio: str | None = None
    llm_timeout_seconds: float = Field(default=120.0, gt=0, le=1800)
    llm_max_retries: int = Field(default=2, ge=0, le=5)
    # TokenGuard (optimizer/token_guard.py): conferido antes de cada chamada.
    llm_max_input_tokens: int = Field(default=200_000, ge=1000, le=1_048_576)
    llm_max_output_tokens: int = Field(default=16_000, ge=100, le=393_216)
    # A tarefa `raciocinio` (deepseek-v4-pro com thinking) conta o pensamento na saída: 16 mil
    # cortava o JSON dos cenários (avaliação da Fase 4, 06/12/2026), e a primeira análise de verdade
    # usou 29.460 (30/12/2026).
    llm_max_output_tokens_raciocinio: int = Field(default=48_000, ge=100, le=393_216)
    llm_token_budget: int | None = Field(
        default=5_000_000,
        ge=1000,
        description="Orçamento de tokens por processo; vazio = sem teto.",
    )

    # OpenAI (provedor alternativo). A chave é opcional: só é exigida quando o cliente é usado.
    openai_api_key: SecretStr | None = None
    openai_model: str = Field(default="gpt-4o-mini", min_length=1)
    openai_base_url: str | None = Field(
        default=None,
        description="Endereço alternativo compatível com a API da OpenAI (opcional).",
    )
    openai_timeout_seconds: float = Field(default=30.0, gt=0, le=300)
    openai_max_retries: int = Field(default=2, ge=0, le=5)

    # Catalysts (revenda com API compatível com a OpenAI; LLM_PROVIDER=catalysts). A resposta dela
    # vem com `usage` zerado: a Iris estima os tokens localmente para o TokenGuard e o Monitor.
    catalysts_api_key: SecretStr | None = None
    catalysts_base_url: str = Field(default="https://api-mytokenscata.online/v1", min_length=1)
    catalysts_model: str = Field(default="gpt-5.6-terra", min_length=1)

    # NVIDIA (API do catálogo, compatível com a OpenAI). Opcional: uma tarefa só vai para a NVIDIA
    # se NVIDIA_MODEL_<TAREFA> estiver definido; se a NVIDIA falhar (429, 5xx, tempo), a mesma
    # chamada cai no provedor principal (DeepSeek). Os termos do catálogo são de TESTE, não de
    # produção (ver docs/BACKEND.md); por isso nada vai para a NVIDIA por padrão.
    nvidia_api_key: SecretStr | None = None
    nvidia_base_url: str = Field(default="https://integrate.api.nvidia.com/v1", min_length=1)
    nvidia_timeout_seconds: float = Field(default=120.0, gt=0, le=1800)
    nvidia_max_retries: int = Field(default=0, ge=0, le=5)  # 0: cai logo na reserva
    nvidia_model_extracao: str | None = None
    nvidia_model_resposta: str | None = None
    nvidia_model_resumo: str | None = None
    nvidia_model_raciocinio: str | None = None

    # Ingestão de documentos (Fase 2). Os PDFs ficam em disco, nunca no banco.
    storage_dir: Path = Field(
        default=Path("data/documents"),
        description="Diretório persistente dos PDFs recebidos (fora do controle de versão).",
    )
    max_upload_mb: int = Field(default=50, ge=1, le=1024)
    max_pdf_pages: int = Field(default=2000, ge=1, le=100_000)

    # Embeddings LOCAIS (sentence-transformers, CPU): a DeepSeek não oferece embeddings. Modelo e
    # dimensão ficam gravados com cada vetor; trocar de dimensão exige migração e reindexar.
    # Escolha medida em scripts/avaliar_embeddings.py (ver docs/BACKEND.md, "Embeddings e rerank").
    embeddings_backend: Literal["local", "desligado"] = "local"
    embedding_model: str = Field(default="intfloat/multilingual-e5-base", min_length=1)
    embedding_dim: int = Field(default=768, ge=64, le=4096)
    embedding_batch_size: int = Field(default=16, ge=1, le=512)
    # Rerank local (cross-encoder) sobre os candidatos da busca híbrida.
    rerank_backend: Literal["local", "desligado"] = "local"
    rerank_model: str = Field(default="cross-encoder/mmarco-mMiniLMv2-L12-H384-v1", min_length=1)
    rag_aquecer: bool = Field(
        default=True, description="A API carrega os modelos de busca ao subir, em segundo plano."
    )
    # Recuperação adaptativa: começa com poucos trechos e só amplia se faltar evidência.
    rag_k_inicial: int = Field(default=4, ge=1, le=50)
    rag_k_maximo: int = Field(default=16, ge=1, le=100)
    rag_max_por_fonte: int = Field(default=2, ge=1, le=20)

    # Notícias em tempo real (daily_intelligence). Só metadados e um trecho curto de cada matéria
    # são guardados (direito autoral): o texto integral fica no veículo, pelo link.
    news_poll_minutes: int = Field(default=15, ge=1, le=1440)
    # Revisão jurídica (M1): lide curto (300 a 500 caracteres) e, por padrão, sem baixar a página
    # da matéria; ligado, o download respeita o robots.txt do veículo.
    news_excerpt_chars: int = Field(default=400, ge=300, le=500)
    news_fetch_article_text: bool = Field(
        default=False,
        description="Baixar a página da matéria para extrair o trecho (trafilatura) quando o feed "
        "traz só o título. Respeita o robots.txt.",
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
    gdelt_deadline_seconds: float = Field(
        default=10.0,
        gt=0,
        le=60,
        description="Quanto a busca de notícias de uma análise espera pela GDELT. Os feeds e as "
        "fontes oficiais correm ao lado; o que a GDELT não trouxer a tempo fica de fora.",
    )
    gdelt_max_records: int = Field(default=75, ge=1, le=250)
    news_feeds_deadline_seconds: float = Field(
        default=8.0,
        gt=0,
        le=60,
        description="Quanto a busca de uma análise espera pelos feeds. O jornal que não "
        "responder a tempo fica de fora.",
    )
    rss_feeds: list[str] = Field(
        default_factory=lambda: [
            # em português
            "https://agenciabrasil.ebc.com.br/rss/internacional/feed.xml",
            "https://agenciabrasil.ebc.com.br/rss/economia/feed.xml",
            "https://feeds.folha.uol.com.br/mundo/rss091.xml",
            "https://www.canalrural.com.br/feed/",
            "https://feeds.bbci.co.uk/portuguese/rss.xml",
            "https://rss.dw.com/xml/rss-br-all",
            "https://www.rfi.fr/br/rss",
            "https://pt.euronews.com/rss?level=theme&name=news",
            "https://www.rtp.pt/noticias/rss/mundo",
            "https://news.un.org/feed/subscribe/pt/news/all/rss.xml",
            # em espanhol
            "https://feeds.bbci.co.uk/mundo/rss.xml",
            "https://www.france24.com/es/rss",
            # em inglês: o mundo todo
            "https://feeds.bbci.co.uk/news/world/rss.xml",
            "https://www.theguardian.com/world/rss",
            "https://www.aljazeera.com/xml/rss/all.xml",
            "https://news.un.org/feed/subscribe/en/news/all/rss.xml",
            # América do Sul, União Europeia, Rússia e Ucrânia
            "https://en.mercopress.com/rss",
            "https://www.euractiv.com/feed/",
            "https://kyivindependent.com/news-archive/rss/",
            "https://www.themoscowtimes.com/rss/news",
            # África, Oriente Médio e Ásia
            "https://allafrica.com/tools/headlines/rdf/latest/headlines.rdf",
            "https://www.africanews.com/feed/",
            "https://www.middleeasteye.net/rss",
            "https://www.thehindu.com/news/international/feeder/default.rss",
            "https://www.scmp.com/rss/4/feed",
            "https://www.japantimes.co.jp/feed/",
            # clima, florestas e energia
            "https://news.mongabay.com/feed/",
            "https://oilprice.com/rss/main",
        ],
        description="Jornais lidos por RSS/Atom (no .env, uma lista JSON). O que não responder a "
        "tempo fica de fora daquela busca.",
    )
    graph_extraction_enabled: bool = True

    # Motor prospectivo (prospective_engine/, Fase 4): teto de custo de UMA análise (preço de pico,
    # saída máxima) e quantas podem estar sendo geradas ao mesmo tempo.
    prospective_max_usd: float = Field(default=0.25, gt=0, le=2)
    # Analista rival (fase 3): segunda leitura sem ver a primeira. Mais tempo e mais custo, dentro
    # do mesmo teto. Desligado até a avaliação com casos reais.
    prospective_rival: bool = False
    # Motor enxuto (prospective_engine/enxuta.py): três passos menores no lugar de dois grandes, e
    # cada coisa escrita uma vez. Desligado até a comparação com o modelo real.
    prospective_lean: bool = False
    # O quanto o modelo pensa nas etapas que pensam. Vazio: o padrão da API ("high").
    prospective_effort: Literal["", "low", "high", "max"] = ""
    prospective_max_simultaneous: int = Field(default=2, ge=1, le=10)

    # Optimizer (Fase 5): orçamento diário em US$ (dia UTC) por usuário (cabeçalho X-Iris-Usuario,
    # que NÃO é autenticação) e global. Ações pagas reservam o custo máximo antes de gastar.
    optimizer_user_daily_usd: float = Field(default=1.0, gt=0, le=100)
    optimizer_daily_usd: float = Field(default=5.0, gt=0, le=1000)
    # Revisão das Fases 4 e 5. M2: limite diário por IP (vazio = o mesmo do usuário), para trocar
    # o cabeçalho não multiplicar o limite. B3: token da visão global (todas as análises e o
    # Monitor de todos), no cabeçalho X-Iris-Admin; sem ele, a visão global fica desligada.
    optimizer_ip_daily_usd: float | None = Field(default=None, gt=0, le=1000)
    optimizer_admin_token: SecretStr | None = None
    # M3: quantas perguntas da conversa podem estar em curso (no processo e por usuário); acima
    # disso a resposta é "ocupado" na hora, sem prender thread.
    conversation_max_streams: int = Field(default=16, ge=1, le=200)
    conversation_max_streams_per_user: int = Field(default=2, ge=1, le=50)

    # Login (Fase 6, backend/auth). Sessão em cookie httpOnly; senha com Argon2id.
    # IRIS_EXIGIR_LOGIN: sem sessão, as rotas que gastam ou mostram dados do usuário dão 401.
    # Desligado, quem não entrou continua como `anonimo@<ip>`.
    iris_exigir_login: bool = False
    # O cabeçalho X-Iris-Usuario (fase sem login) só vale com esta opção ligada (testes e
    # desenvolvimento). Em produção fica desligada: o usuário vem só da sessão.
    iris_aceitar_cabecalho_usuario: bool = False
    # Segredo para assinar o cookie do fluxo do Google (state, PKCE e nonce). Obrigatório para o
    # login do Google; gere com `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
    iris_session_secret: SecretStr | None = None
    # Revisão jurídica M2: chave do HMAC do e-mail nas tentativas de login (o SHA-256 puro dá
    # para reverter por dicionário). Sem ela, usa IRIS_SESSION_SECRET; sem as duas, uma chave
    # aleatória por processo (desenvolvimento: as tentativas "esquecem" ao reiniciar).
    iris_hash_secret: SecretStr | None = None
    # Revisão jurídica M2: depois deste prazo, as tentativas de login são apagadas e o IP sai do
    # Monitor, das reservas de orçamento e das sessões (o registro de custo fica, sem IP).
    iris_retencao_ip_dias: int = Field(default=90, ge=1, le=3650)
    iris_retencao_automatica: bool = Field(
        default=True, description="Aplica o prazo na subida da API e a cada 24 h."
    )
    iris_sessao_dias: int = Field(default=30, ge=1, le=365)
    # Cookies com Secure. Desligue só em http fora de localhost (os navegadores já aceitam Secure
    # em http://localhost).
    iris_cookie_seguro: bool = True
    # Endereço público (https://seu-dominio), base do retorno do Google e da conferência de origem.
    # Vazio: usa o endereço do próprio pedido (desenvolvimento).
    iris_url_publica: str | None = None
    google_client_id: str | None = None
    google_client_secret: SecretStr | None = None
    # Envio de e-mail (recuperação de senha e confirmação): nenhum serviço escolhido ainda.
    # Enquanto for "desligado", essas rotas respondem "indisponivel".
    iris_email_envio: Literal["desligado"] = "desligado"
    # Tentativas de entrar ou criar conta numa janela de 15 minutos, antes do 429: por IP, por
    # e-mail vindo de um mesmo IP (quem erra de outro IP não tranca o dono, M2 da rev6) e por
    # e-mail somando todos os IPs (teto maior). Acima de `auth_tentativas_por_email` no total, cada
    # tentativa espera um pouco mais, até `auth_atraso_max_s` segundos.
    auth_tentativas_por_ip: int = Field(default=20, ge=1, le=1000)
    auth_tentativas_por_email: int = Field(default=5, ge=1, le=100)
    auth_tentativas_por_email_global: int = Field(default=50, ge=1, le=10_000)
    auth_atraso_max_s: float = Field(default=3.0, ge=0, le=30)
    # Proxies reversos confiáveis à frente da API (S2 da rev6). 0: o IP é o da conexão e o
    # X-Forwarded-For é ignorado. N: o IP é o N-ésimo item a partir do FIM do X-Forwarded-For
    # (o que o proxy acrescentou); os itens à esquerda vêm do cliente e não valem. Render: 1.
    iris_proxy_saltos: int = Field(default=0, ge=0, le=5)
    # Build do frontend servido pela API (mesma origem). Vazio: frontend/dist, se existir.
    iris_frontend_dist: Path | None = Field(
        default_factory=lambda: Path(__file__).resolve().parents[1] / "frontend" / "dist"
    )

    # Notícias sob demanda (daily_intelligence/sob_demanda.py): buscadas só quando uma análise é
    # criada, sobre o tema dela. É o modo principal; a coleta contínua (worker) é opcional.
    news_context_cache_minutes: int = Field(default=180, ge=0, le=1440)
    news_context_candidates: int = Field(default=50, ge=5, le=250)
    news_context_use_rss: bool = Field(
        default=True, description="Além da GDELT, filtra os feeds RSS pelo tema."
    )
    news_context_use_fontes: bool = Field(
        default=True,
        description="Também lê chancelarias, organismos e centros de análise (fontes_oficiais).",
    )
    # Fase 7: notícias recentes no dossiê da análise (prospective_engine/noticias_recentes.py).
    # 0 desliga. Só título, lide curto, veículo, data e link; contexto marcado, não citável.
    news_analysis_max: int = Field(default=5, ge=0, le=5)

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

    @field_validator(
        "openai_api_key",
        "deepseek_api_key",
        "catalysts_api_key",
        "nvidia_api_key",
        "nvidia_model_extracao",
        "nvidia_model_resposta",
        "nvidia_model_resumo",
        "nvidia_model_raciocinio",
        "llm_model_extracao",
        "llm_model_resposta",
        "llm_model_resumo",
        "llm_model_raciocinio",
        "llm_token_budget",
        "optimizer_ip_daily_usd",
        "optimizer_admin_token",
        "iris_session_secret",
        "iris_hash_secret",
        "iris_url_publica",
        "google_client_id",
        "google_client_secret",
        mode="before",
    )
    @classmethod
    def _chave_vazia_e_ausente(cls, valor: object) -> object:
        if isinstance(valor, str) and not valor.strip():
            return None
        return valor

    @field_validator("deepseek_base_url", "nvidia_base_url", "catalysts_base_url")
    @classmethod
    def _deepseek_com_https(cls, valor: str) -> str:
        """A chave vai no cabeçalho: só https (ou a própria máquina, para testes locais)."""
        from urllib.parse import urlsplit

        partes = urlsplit(valor.strip())
        local = partes.scheme == "http" and partes.hostname in {"127.0.0.1", "localhost", "::1"}
        if not (partes.scheme == "https" and partes.hostname) and not local:
            raise ValueError("a URL do provedor de IA precisa começar com https://")
        return valor.strip()

    @field_validator("openai_base_url", mode="before")
    @classmethod
    def _base_url_vazia_e_ausente(cls, valor: object) -> object:
        if isinstance(valor, str) and not valor.strip():
            return None
        return valor

    @model_validator(mode="after")
    def _producao_exige_url_publica(self) -> Settings:
        # B2 da rev6: sem ela, o retorno do Google e a origem aceita viriam do Host do pedido.
        if self.app_env == "production" and not self.iris_url_publica:
            raise ValueError("IRIS_URL_PUBLICA é obrigatória com APP_ENV=production")
        return self

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    @property
    def database_configured(self) -> bool:
        return self.database_url is not None

    @property
    def llm_configured(self) -> bool:
        """Há chave para o provedor escolhido em LLM_PROVIDER."""
        chave = {
            "deepseek": self.deepseek_api_key,
            "openai": self.openai_api_key,
            "catalysts": self.catalysts_api_key,
        }[self.llm_provider]
        return chave is not None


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
