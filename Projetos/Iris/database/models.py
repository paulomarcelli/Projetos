"""Modelos do banco (Fase 2): documentos PDF e o texto de cada página.

O arquivo PDF em si fica no disco (STORAGE_DIR). O banco guarda só a chave relativa dele
(`storage_key`), que nunca aparece nas respostas da API.
"""

from __future__ import annotations

import hashlib
import uuid
from datetime import date, datetime
from enum import StrEnum

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Computed,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, TSVECTOR
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.base import Base


class DocumentStatus(StrEnum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class PageStatus(StrEnum):
    OK = "ok"  # texto extraído
    EMPTY = "empty"  # página lida, mas sem texto extraível (ex.: imagem escaneada)
    ERROR = "error"  # a extração desta página falhou


# Transições permitidas. `failed → processing` existe para um reprocessamento futuro.
TRANSICOES: dict[DocumentStatus, frozenset[DocumentStatus]] = {
    DocumentStatus.PENDING: frozenset({DocumentStatus.PROCESSING, DocumentStatus.FAILED}),
    DocumentStatus.PROCESSING: frozenset({DocumentStatus.COMPLETED, DocumentStatus.FAILED}),
    DocumentStatus.FAILED: frozenset({DocumentStatus.PROCESSING}),
    DocumentStatus.COMPLETED: frozenset(),
}


def _valores(enum: type[StrEnum]) -> str:
    return ", ".join(f"'{v.value}'" for v in enum)


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (
        CheckConstraint(f"status IN ({_valores(DocumentStatus)})", name="status_valido"),
        CheckConstraint("sha256 ~ '^[0-9a-f]{64}$'", name="sha256_hex"),
        CheckConstraint("size_bytes > 0", name="tamanho_positivo"),
        CheckConstraint("page_count IS NULL OR page_count >= 1", name="paginas_positivas"),
        CheckConstraint(
            "publication_year IS NULL OR publication_year BETWEEN 1000 AND 2100",
            name="ano_plausivel",
        ),
        # Um documento concluído sempre sabe quantas páginas tem; um que falhou sempre diz por quê.
        CheckConstraint(
            "status <> 'completed' OR (page_count IS NOT NULL AND processed_at IS NOT NULL)",
            name="concluido_coerente",
        ),
        CheckConstraint("status <> 'failed' OR error_code IS NOT NULL", name="falha_coerente"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    # Única: é o que impede duplicatas, inclusive com uploads simultâneos do mesmo arquivo.
    sha256: Mapped[str] = mapped_column(String(64), unique=True)
    original_filename: Mapped[str] = mapped_column(String(255))
    size_bytes: Mapped[int] = mapped_column(BigInteger)
    mime_type: Mapped[str] = mapped_column(String(100), default="application/pdf")
    storage_key: Mapped[str] = mapped_column(String(200))  # relativo a STORAGE_DIR; interno
    status: Mapped[str] = mapped_column(String(20), default=DocumentStatus.PENDING.value)

    # Metadados bibliográficos. Desconhecido fica NULL: nada é inventado.
    title: Mapped[str | None] = mapped_column(Text)
    authors: Mapped[list[str] | None] = mapped_column(JSONB)
    publication_year: Mapped[int | None] = mapped_column(Integer)
    journal: Mapped[str | None] = mapped_column(Text)
    publisher: Mapped[str | None] = mapped_column(Text)
    institution: Mapped[str | None] = mapped_column(Text)
    doi: Mapped[str | None] = mapped_column(String(255))
    source_url: Mapped[str | None] = mapped_column(Text)
    language: Mapped[str | None] = mapped_column(String(35))
    # De onde veio cada campo acima: "user", "pdf_info", "xmp", "pdf_catalog" ou "heuristic".
    metadata_sources: Mapped[dict[str, str]] = mapped_column(JSONB, default=dict)
    # Metadados embutidos no PDF, como estavam (só texto, com tamanho limitado).
    pdf_metadata: Mapped[dict[str, str] | None] = mapped_column(JSONB)

    page_count: Mapped[int | None] = mapped_column(Integer)
    text_extractable: Mapped[bool | None] = mapped_column(Boolean)
    warnings: Mapped[list[str]] = mapped_column(JSONB, default=list)
    error_code: Mapped[str | None] = mapped_column(String(50))
    error_message: Mapped[str | None] = mapped_column(Text)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    pages: Mapped[list[DocumentPage]] = relationship(
        back_populates="document",
        order_by="DocumentPage.page_number",
        cascade="all, delete-orphan",
        passive_deletes=True,  # o banco apaga as páginas (ON DELETE CASCADE)
    )

    def mudar_status(self, novo: DocumentStatus) -> None:
        """Aplica uma transição de estado, recusando as que não fazem sentido."""
        atual = DocumentStatus(self.status)
        if novo not in TRANSICOES[atual]:
            raise ValueError(f"transição inválida: {atual.value} → {novo.value}")
        self.status = novo.value


class DocumentPage(Base):
    __tablename__ = "document_pages"
    __table_args__ = (
        UniqueConstraint("document_id", "page_number", name="uq_document_pages_documento_pagina"),
        CheckConstraint("page_number >= 1", name="pagina_positiva"),
        CheckConstraint(f"extraction_status IN ({_valores(PageStatus)})", name="status_valido"),
        CheckConstraint("char_count >= 0", name="caracteres_nao_negativos"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    document_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("documents.id", ondelete="CASCADE"), index=True
    )
    page_number: Mapped[int] = mapped_column(Integer)  # 1 = primeira página do PDF
    text: Mapped[str] = mapped_column(Text, default="")  # normalizado (conservador)
    text_raw: Mapped[str] = mapped_column(Text, default="")  # como o extrator devolveu
    char_count: Mapped[int] = mapped_column(Integer, default=0)
    has_text: Mapped[bool] = mapped_column(Boolean, default=False)
    extraction_status: Mapped[str] = mapped_column(String(20))
    extraction_error: Mapped[str | None] = mapped_column(String(200))

    # Auditoria: permite saber como e quando este texto foi produzido, e conferir se mudou.
    text_sha256: Mapped[str | None] = mapped_column(String(64))
    extractor: Mapped[str] = mapped_column(String(50))
    normalization_version: Mapped[str] = mapped_column(String(20))
    extracted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    document: Mapped[Document] = relationship(back_populates="pages")


# --------------------------------------------------------------------------------------------
# Notícias em tempo real, RAG e GraphRAG (Fase 3). Migração 0003.
# --------------------------------------------------------------------------------------------


class EtapaStatus(StrEnum):
    PENDENTE = "pending"
    CONCLUIDA = "done"
    FALHOU = "failed"
    IGNORADA = "skipped"  # ex.: sem chave de LLM configurada


class NewsArticle(Base):
    """Uma matéria vista numa fonte (GDELT ou RSS). Guarda metadados e um trecho curto, nunca a
    página inteira: o texto integral continua no veículo, pelo link."""

    __tablename__ = "news_articles"
    __table_args__ = (
        CheckConstraint("origin IN ('gdelt', 'rss')", name="origem_valida"),
        CheckConstraint(f"index_status IN ({_valores(EtapaStatus)})", name="indexacao_valida"),
        CheckConstraint(f"graph_status IN ({_valores(EtapaStatus)})", name="grafo_valido"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    url: Mapped[str] = mapped_column(Text)
    # Única: é o que impede a mesma matéria duas vezes, mesmo com dois coletores ao mesmo tempo.
    canonical_url: Mapped[str] = mapped_column(Text, unique=True)
    title: Mapped[str] = mapped_column(Text)
    outlet: Mapped[str] = mapped_column(String(255), index=True)  # domínio do veículo
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)
    collected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    language: Mapped[str | None] = mapped_column(String(35))
    source_country: Mapped[str | None] = mapped_column(String(100))
    origin: Mapped[str] = mapped_column(String(10))
    feed: Mapped[str | None] = mapped_column(Text)  # URL do feed RSS ou a consulta GDELT
    excerpt: Mapped[str | None] = mapped_column(Text)
    excerpt_source: Mapped[str | None] = mapped_column(String(20))  # "feed" ou "trafilatura"
    index_status: Mapped[str] = mapped_column(String(10), default=EtapaStatus.PENDENTE.value)
    graph_status: Mapped[str] = mapped_column(String(10), default=EtapaStatus.PENDENTE.value)
    error_code: Mapped[str | None] = mapped_column(String(50))


# --------------------------------------------------------------------------------------------
# Base documental única (Fase 1 da inteligência). Migração 0004.
# PDF e notícia viram `sources` com o MESMO id do documento ou da matéria; os trechos de qualquer
# fonte ficam em `source_chunks` (a antiga `news_chunks`, com os ids preservados) e os vetores em
# `chunk_embeddings`. Três níveis: original (trecho literal, imutável no banco), sintético (texto
# derivado, com `derived_from`) e semântico (vetores e grafo).
# --------------------------------------------------------------------------------------------

# Dimensão dos vetores locais (intfloat/multilingual-e5-base). Outra dimensão exige migração nova.
DIMENSAO_DOS_VETORES = 768


class SourceKind(StrEnum):
    PDF = "pdf"
    NOTICIA = "noticia"
    ACERVO = "acervo"


class TipoDoAcervo(StrEnum):
    HISTORIA = "historia"
    ARTIGO = "artigo"
    LIVRO = "livro"
    DISCURSO = "discurso"
    DEPOIMENTO = "depoimento"
    TRANSCRICAO = "transcricao"
    DOCUMENTO_OFICIAL = "documento_oficial"
    TRATADO = "tratado"
    RELATORIO = "relatorio"
    ARQUIVO_DE_JORNAL = "arquivo_de_jornal"
    OUTRO = "outro"


class LicencaAberta(StrEnum):
    """Só o que dispensa autorização (decisão do Paulo, Fase 7). Licença incerta não entra."""

    DOMINIO_PUBLICO = "dominio_publico"
    # Ato oficial sem proteção autoral (Lei 9.610/98, art. 8º, IV; 17 U.S.C. §105 etc.)
    DOCUMENTO_OFICIAL = "documento_oficial"
    CC0 = "cc0"
    CC_BY = "cc-by"
    CC_BY_SA = "cc-by-sa"
    OGL = "ogl"  # Open Government Licence (Reino Unido)


_DATA_PARCIAL = "~ '^[0-9]{4}(-[0-9]{2}(-[0-9]{2})?)?$'"


class AcervoItem(Base):
    """Um item do acervo de RI (Fase 7): metadados, licença e link de origem obrigatórios.

    `content_sha256` é o hash do texto extraído: o mesmo conteúdo não entra duas vezes. Datas
    parciais em texto (AAAA, AAAA-MM ou AAAA-MM-DD): `data_fato` é quando o fato aconteceu;
    `data_publicacao`, quando o texto saiu.
    """

    __tablename__ = "acervo_items"
    __table_args__ = (
        CheckConstraint(f"tipo IN ({_valores(TipoDoAcervo)})", name="tipo_valido"),
        CheckConstraint(f"licenca IN ({_valores(LicencaAberta)})", name="licenca_aberta"),
        CheckConstraint("origem ~ '^https?://'", name="origem_link"),
        CheckConstraint("status IN ('pendente', 'concluido', 'erro')", name="status"),
        CheckConstraint(
            f"(data_fato IS NULL OR data_fato {_DATA_PARCIAL}) AND "
            f"(data_publicacao IS NULL OR data_publicacao {_DATA_PARCIAL})",
            name="datas",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    content_sha256: Mapped[str] = mapped_column(String(64), unique=True)
    arquivo: Mapped[str] = mapped_column(Text)
    formato: Mapped[str] = mapped_column(String(10))
    tipo: Mapped[str] = mapped_column(String(30))
    titulo: Mapped[str] = mapped_column(Text)
    autores: Mapped[list[str]] = mapped_column(JSONB, default=list)
    veiculo: Mapped[str | None] = mapped_column(Text)
    data_fato: Mapped[str | None] = mapped_column(String(10))
    data_publicacao: Mapped[str | None] = mapped_column(String(10))
    idioma: Mapped[str | None] = mapped_column(String(35))
    origem: Mapped[str] = mapped_column(Text)
    licenca: Mapped[str] = mapped_column(String(20))
    licenca_detalhe: Mapped[str] = mapped_column(Text)
    caracteres: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(12), default="pendente")
    erro: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    partes: Mapped[list[AcervoPart]] = relationship(
        back_populates="item",
        order_by="AcervoPart.ordinal",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class AcervoPart(Base):
    """O texto extraído de um item, em partes (página do PDF, capítulo, bloco)."""

    __tablename__ = "acervo_parts"
    __table_args__ = (UniqueConstraint("item_id", "ordinal"),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    item_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("acervo_items.id", ondelete="CASCADE"))
    ordinal: Mapped[int] = mapped_column(Integer)
    page_number: Mapped[int | None] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)

    item: Mapped[AcervoItem] = relationship(back_populates="partes")


class Credibility(StrEnum):
    ALTA = "alta"
    MEDIA = "media"
    BAIXA = "baixa"
    NAO_AVALIADA = "nao_avaliada"


class ChunkLevel(StrEnum):
    ORIGINAL = "original"
    SINTETICO = "sintetico"


class Source(Base):
    """Uma fonte da base única. `id` = `documents.id` (PDF) ou `news_articles.id` (notícia)."""

    __tablename__ = "sources"
    __table_args__ = (
        CheckConstraint(f"kind IN ({_valores(SourceKind)})", name="tipo_valido"),
        CheckConstraint(f"credibility IN ({_valores(Credibility)})", name="credibilidade_valida"),
        CheckConstraint(f"index_status IN ({_valores(EtapaStatus)})", name="indexacao_valida"),
        CheckConstraint(
            "(kind = 'pdf' AND document_id = id AND news_article_id IS NULL "
            "AND acervo_item_id IS NULL) OR "
            "(kind = 'noticia' AND news_article_id = id AND document_id IS NULL "
            "AND acervo_item_id IS NULL) OR "
            "(kind = 'acervo' AND acervo_item_id = id AND document_id IS NULL "
            "AND news_article_id IS NULL)",
            name="origem_coerente",
        ),
        CheckConstraint(
            "date_precision IS NULL OR date_precision IN ('dia', 'mes', 'ano')",
            name="precisao_valida",
        ),
        Index("ix_sources_countries", "countries", postgresql_using="gin"),
        Index("ix_sources_regions", "regions", postgresql_using="gin"),
        Index("ix_sources_themes", "themes", postgresql_using="gin"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    kind: Mapped[str] = mapped_column(String(10), index=True)
    document_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("documents.id", ondelete="CASCADE"), unique=True
    )
    news_article_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("news_articles.id", ondelete="CASCADE"), unique=True
    )
    acervo_item_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("acervo_items.id", ondelete="CASCADE"), unique=True
    )
    title: Mapped[str] = mapped_column(Text)
    url: Mapped[str | None] = mapped_column(Text)
    publisher: Mapped[str | None] = mapped_column(Text)  # veículo, periódico ou editora
    authors: Mapped[list[str]] = mapped_column(JSONB, default=list)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)
    # "ano" quando só se sabe o ano (PDF): published_at fica em 1º de janeiro, sem fingir o dia.
    date_precision: Mapped[str | None] = mapped_column(String(5))
    language: Mapped[str | None] = mapped_column(String(35), index=True)
    countries: Mapped[list[str]] = mapped_column(ARRAY(String(3)), default=list)
    regions: Mapped[list[str]] = mapped_column(ARRAY(String(20)), default=list)
    themes: Mapped[list[str]] = mapped_column(ARRAY(String(30)), default=list)
    credibility: Mapped[str] = mapped_column(String(15), default=Credibility.NAO_AVALIADA.value)
    # Hash do texto original inteiro e versão do pipeline que o indexou: se os dois não mudaram,
    # a fonte não é reprocessada (ingestão incremental).
    content_sha256: Mapped[str | None] = mapped_column(String(64))
    pipeline_version: Mapped[str | None] = mapped_column(String(40))
    index_status: Mapped[str] = mapped_column(String(10), default=EtapaStatus.PENDENTE.value)
    index_error: Mapped[str | None] = mapped_column(String(50))
    indexed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    chunks: Mapped[list[SourceChunk]] = relationship(
        back_populates="source",
        order_by="SourceChunk.ordinal",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class SourceChunk(Base):
    """Trecho de uma fonte, com a posição exata no texto de origem (na página, para PDF)."""

    __tablename__ = "source_chunks"
    __table_args__ = (
        UniqueConstraint("source_id", "level", "ordinal", name="uq_source_chunks_fonte_ordem"),
        CheckConstraint("start_char >= 0 AND end_char > start_char", name="posicao_valida"),
        CheckConstraint(f"level IN ({_valores(ChunkLevel)})", name="nivel_valido"),
        CheckConstraint("page_number IS NULL OR page_number >= 1", name="pagina_positiva"),
        CheckConstraint(
            "level <> 'sintetico' OR (derived_from IS NOT NULL AND generator IS NOT NULL)",
            name="sintetico_rastreavel",
        ),
        Index("ix_source_chunks_tsv", "tsv", postgresql_using="gin"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    source_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("sources.id", ondelete="CASCADE"), index=True
    )
    level: Mapped[str] = mapped_column(String(10), default=ChunkLevel.ORIGINAL.value)
    ordinal: Mapped[int] = mapped_column(Integer)
    page_number: Mapped[int | None] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    start_char: Mapped[int] = mapped_column(Integer)
    end_char: Mapped[int] = mapped_column(Integer)
    text_sha256: Mapped[str] = mapped_column(String(64))
    splitter_version: Mapped[str] = mapped_column(String(20))
    language: Mapped[str | None] = mapped_column(String(35))
    countries: Mapped[list[str]] = mapped_column(ARRAY(String(3)), default=list)
    derived_from: Mapped[list[int] | None] = mapped_column(JSONB)
    generator: Mapped[str | None] = mapped_column(String(100))
    # Tokens lematizados para o BM25 (rag/tokenizacao.py), guardados para não refazer o spaCy.
    bm25_tokens: Mapped[list[str] | None] = mapped_column(ARRAY(Text))
    tokenizer_version: Mapped[str | None] = mapped_column(String(20))
    # Vetores da OpenAI (512) de antes da migração 0004: preservados, mas fora da busca.
    legacy_embedding: Mapped[list[float] | None] = mapped_column(Vector(512))
    legacy_embedding_model: Mapped[str | None] = mapped_column(String(100))
    legacy_embedding_dim: Mapped[int | None] = mapped_column(Integer)
    # Busca lexical do PostgreSQL (configuração 'simple'): fica como apoio; o ranking é BM25.
    tsv: Mapped[str] = mapped_column(
        TSVECTOR, Computed("to_tsvector('simple', text)", persisted=True)
    )

    source: Mapped[Source] = relationship(back_populates="chunks")
    embeddings: Mapped[list[ChunkEmbedding]] = relationship(
        back_populates="chunk", cascade="all, delete-orphan", passive_deletes=True
    )


class ChunkEmbedding(Base):
    """Vetor de um trecho para um modelo. `text_sha256` permite reaproveitar o vetor de um texto
    idêntico (cache) e saber se o trecho mudou depois de vetorizado."""

    __tablename__ = "chunk_embeddings"
    __table_args__ = (
        Index(
            "ix_chunk_embeddings_hnsw",
            "embedding",
            postgresql_using="hnsw",
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
    )

    chunk_id: Mapped[int] = mapped_column(
        ForeignKey("source_chunks.id", ondelete="CASCADE"), primary_key=True
    )
    model: Mapped[str] = mapped_column(String(100), primary_key=True)
    dim: Mapped[int] = mapped_column(Integer)
    embedding: Mapped[list[float]] = mapped_column(Vector(DIMENSAO_DOS_VETORES))
    text_sha256: Mapped[str] = mapped_column(String(64), index=True)
    pipeline_version: Mapped[str] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    chunk: Mapped[SourceChunk] = relationship(back_populates="embeddings")


class OptimizerCache(Base):
    """Registro de cache do IRIS Optimizer (optimizer/cache.py), chave versionada."""

    __tablename__ = "optimizer_cache"

    digest: Mapped[str] = mapped_column(String(64), primary_key=True)
    task: Mapped[str] = mapped_column(String(40))
    model: Mapped[str] = mapped_column(String(100))
    pipeline_version: Mapped[str] = mapped_column(String(40))
    content_sha256: Mapped[str] = mapped_column(String(64))
    value: Mapped[dict] = mapped_column(JSONB)
    hits: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class GraphEntity(Base):
    __tablename__ = "graph_entities"
    __table_args__ = (
        UniqueConstraint("normalized_name", "kind", name="uq_graph_entities_nome_tipo"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(Text)  # primeira grafia vista
    normalized_name: Mapped[str] = mapped_column(Text, index=True)
    kind: Mapped[str] = mapped_column(String(30))
    description: Mapped[str | None] = mapped_column(Text)
    aliases: Mapped[list[str]] = mapped_column(JSONB, default=list)
    mention_count: Mapped[int] = mapped_column(Integer, default=0)
    # País em ISO 3166-1 alfa-3 (só entidades `pais`), para o mapa. Migração 0005.
    iso3: Mapped[str | None] = mapped_column(String(3), index=True)
    first_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    last_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class GraphMention(Base):
    """A entidade aparece neste trecho (liga o grafo de volta ao texto e à matéria)."""

    __tablename__ = "graph_mentions"

    entity_id: Mapped[int] = mapped_column(
        ForeignKey("graph_entities.id", ondelete="CASCADE"), primary_key=True
    )
    chunk_id: Mapped[int] = mapped_column(
        ForeignKey("source_chunks.id", ondelete="CASCADE"), primary_key=True, index=True
    )


def _sha256(texto: str) -> str:
    return hashlib.sha256((texto or "").encode("utf-8")).hexdigest()


class GraphRelation(Base):
    """Uma relação afirmada num trecho de uma fonte (PDF ou notícia). `evidence` é uma citação
    literal do trecho: relação sem evidência no texto é descartada na extração.

    Grafo temporal (migração 0005): o que se afirma (`assertion`: fato, anúncio, intenção,
    especulação), quando vale (`validity`, `valid_from`/`valid_until` com precisão), intensidade e
    confiança em palavras, e um retrato da fonte (`doc_*`). Trecho, fonte e matéria são
    `SET NULL`: a relação já paga não some com a retenção nem com a reindexação. `kind` é o
    predicado (graphrag/predicados.py); `map_type`, o tipo de relação do mapa.
    """

    __tablename__ = "graph_relations"
    __table_args__ = (
        UniqueConstraint(
            "source_id",
            "target_id",
            "kind",
            "doc_source_id",
            "evidence_sha256",
            name="uq_graph_relations_por_evidencia",
        ),
        Index("ix_graph_relations_par_tipo_data", "source_id", "target_id", "map_type", "doc_date"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    source_id: Mapped[int] = mapped_column(
        ForeignKey("graph_entities.id", ondelete="CASCADE"), index=True
    )
    target_id: Mapped[int] = mapped_column(
        ForeignKey("graph_entities.id", ondelete="CASCADE"), index=True
    )
    kind: Mapped[str] = mapped_column(String(40))
    evidence: Mapped[str] = mapped_column(Text)
    evidence_sha256: Mapped[str] = mapped_column(  # migração 0006: chave de unicidade
        String(64), default=lambda ctx: _sha256(ctx.get_current_parameters()["evidence"])
    )
    chunk_id: Mapped[int | None] = mapped_column(
        ForeignKey("source_chunks.id", ondelete="SET NULL", deferrable=True, initially="DEFERRED")
    )
    chunk_sha256: Mapped[str] = mapped_column(String(64))
    article_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("news_articles.id", ondelete="SET NULL", deferrable=True, initially="DEFERRED"),
        index=True,
    )
    doc_source_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("sources.id", ondelete="SET NULL", deferrable=True, initially="DEFERRED"),
        index=True,
    )
    extractor: Mapped[str] = mapped_column(String(100))  # modelo + versão do prompt
    map_type: Mapped[str | None] = mapped_column(String(20), index=True)
    claim_type: Mapped[str | None] = mapped_column(String(25))
    assertion: Mapped[str | None] = mapped_column(String(12))
    validity: Mapped[str | None] = mapped_column(String(14))
    valid_from: Mapped[date | None] = mapped_column(Date)
    valid_from_precision: Mapped[str | None] = mapped_column(String(5))
    valid_until: Mapped[date | None] = mapped_column(Date)
    valid_until_precision: Mapped[str | None] = mapped_column(String(5))
    intensity: Mapped[str | None] = mapped_column(String(10))
    confidence: Mapped[str | None] = mapped_column(String(10))
    doc_kind: Mapped[str | None] = mapped_column(String(10))
    doc_title: Mapped[str | None] = mapped_column(Text)
    doc_url: Mapped[str | None] = mapped_column(Text)
    doc_publisher: Mapped[str | None] = mapped_column(Text)
    doc_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)
    doc_date_precision: Mapped[str | None] = mapped_column(String(5))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class GraphExtraction(Base):
    """Registro do que já foi extraído: o mesmo texto com a mesma versão do extrator não volta ao
    modelo. Sai junto com o trecho (é contabilidade); as relações ficam."""

    __tablename__ = "graph_extractions"

    chunk_id: Mapped[int] = mapped_column(
        ForeignKey("source_chunks.id", ondelete="CASCADE"), primary_key=True
    )
    extractor: Mapped[str] = mapped_column(String(100), primary_key=True)
    text_sha256: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(10))  # "done" | "failed"
    relations: Mapped[int] = mapped_column(Integer, default=0)
    discarded: Mapped[dict] = mapped_column(JSONB, default=dict)
    error_code: Mapped[str | None] = mapped_column(String(50))
    extracted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class GraphRelationChange(Base):
    """Mudança no tempo entre duas afirmações sobre o mesmo par de entidades (graphrag/mudancas.py).
    Dado derivado: recalculado por par; as relações em si nunca são alteradas."""

    __tablename__ = "graph_relation_changes"
    __table_args__ = (
        UniqueConstraint("before_id", "after_id", "kind", name="uq_graph_relation_changes_par"),
        Index("ix_graph_relation_changes_par", "entity_a", "entity_b"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    entity_a: Mapped[int] = mapped_column(ForeignKey("graph_entities.id", ondelete="CASCADE"))
    entity_b: Mapped[int] = mapped_column(ForeignKey("graph_entities.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(20))
    map_type: Mapped[str] = mapped_column(String(20))
    before_id: Mapped[int] = mapped_column(ForeignKey("graph_relations.id", ondelete="CASCADE"))
    after_id: Mapped[int] = mapped_column(ForeignKey("graph_relations.id", ondelete="CASCADE"))
    doc_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class GraphCommunity(Base):
    """Comunidade de entidades (Louvain) com resumo gerado: base da busca global do GraphRAG."""

    __tablename__ = "graph_communities"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    # Hash dos membros: se a comunidade não mudou, o resumo não é refeito (economiza chamadas).
    signature: Mapped[str] = mapped_column(String(64), unique=True)
    member_ids: Mapped[list[int]] = mapped_column(JSONB)
    title: Mapped[str | None] = mapped_column(Text)
    summary: Mapped[str | None] = mapped_column(Text)
    summarizer: Mapped[str | None] = mapped_column(String(100))
    generated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class ProspectiveAnalysis(Base):
    """Análise prospectiva (Fase 4): pedido, estado da geração e resultado. Migração 0007.

    `analysis` guarda a `AnaliseProspectiva` inteira (JSON conferido pelo motor); `error_code` é um
    código fixo (nunca a mensagem interna da exceção)."""

    __tablename__ = "prospective_analyses"
    __table_args__ = (
        CheckConstraint(
            "status IN ('gerando', 'pronta', 'evidencia_insuficiente', 'falhou')",
            name="estado_valido",
        ),
        CheckConstraint("cost_usd >= 0", name="custo_nao_negativo"),
        Index("ix_prospective_analyses_criada", "created_at"),
        Index("ix_prospective_analyses_estado", "status"),
        Index("ix_prospective_analyses_dono", "owner", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    question: Mapped[str] = mapped_column(Text)
    scope: Mapped[dict] = mapped_column(JSONB)  # Delimitacao
    status: Mapped[str] = mapped_column(String(32), default="gerando")
    analysis: Mapped[dict | None] = mapped_column(JSONB)
    engine_version: Mapped[str] = mapped_column(String(40))
    models: Mapped[dict] = mapped_column(JSONB, default=dict)
    calls: Mapped[list] = mapped_column(JSONB, default=list)
    cost_usd: Mapped[float] = mapped_column(Float, default=0.0)
    error_code: Mapped[str | None] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # B3 (migração 0009): o `X-Iris-Usuario` de quem criou. Separação, não autenticação.
    owner: Mapped[str] = mapped_column(String(64), default="anonimo", server_default="anonimo")


class OptimizerEvent(Base):
    """Uma chamada de modelo (Fase 5): só números e rótulos, nunca pedido, resposta ou chave.
    Fonte do painel do Monitor e do gasto do dia no orçamento. Migração 0008."""

    __tablename__ = "optimizer_events"
    __table_args__ = (
        Index("ix_optimizer_events_momento", "at"),
        Index("ix_optimizer_events_usuario_momento", "user_id", "at"),
        Index("ix_optimizer_events_ip_momento", "ip", "at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    provider: Mapped[str] = mapped_column(String(40))
    model: Mapped[str] = mapped_column(String(80))
    task: Mapped[str] = mapped_column(String(40))
    input_tokens: Mapped[int] = mapped_column(Integer, default=0)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cache_hit_tokens: Mapped[int] = mapped_column(Integer, default=0)
    cache_miss_tokens: Mapped[int] = mapped_column(Integer, default=0)
    reasoning_tokens: Mapped[int] = mapped_column(Integer, default=0)
    duration_ms: Mapped[float] = mapped_column(Float, default=0.0)
    cost_usd: Mapped[float | None] = mapped_column(Float)
    from_cache: Mapped[bool] = mapped_column(Boolean, default=False)
    success: Mapped[bool] = mapped_column(Boolean, default=True)
    error: Mapped[str | None] = mapped_column(String(80))
    user_id: Mapped[str] = mapped_column(String(64), default="anonimo")
    origin: Mapped[str] = mapped_column(String(60), default="")
    ip: Mapped[str] = mapped_column(String(64), default="local", server_default="local")  # 0009


class OptimizerReservation(Base):
    """Reserva do custo máximo de uma ação paga antes de gastar (Fase 5). Migração 0008."""

    __tablename__ = "optimizer_reservations"
    __table_args__ = (
        CheckConstraint("amount_usd >= 0", name="valor_nao_negativo"),
        Index("ix_optimizer_reservations_abertas", "user_id", "created_at"),
        Index("ix_optimizer_reservations_ip", "ip", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[str] = mapped_column(String(64))
    origin: Mapped[str] = mapped_column(String(60), default="")
    amount_usd: Mapped[float] = mapped_column(Float)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    ip: Mapped[str] = mapped_column(String(64), default="local", server_default="local")  # 0009


class User(Base):
    """Conta da Iris (Fase 6, migração 0010). `email` minúsculo; `password_hash` (Argon2id) vazio
    para quem só entra com o Google; `google_sub` é o identificador estável da conta Google."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(120), default="")
    password_hash: Mapped[str | None] = mapped_column(String(200))
    google_sub: Mapped[str | None] = mapped_column(String(64), unique=True)
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    @property
    def dono(self) -> str:
        """O identificador que vai para `owner` e `user_id` (análises, orçamento e Monitor)."""
        return f"u-{self.id.hex}"


class UserSession(Base):
    """Sessão de login (migração 0010). Guarda só o SHA-256 do token do cookie, nunca o token."""

    __tablename__ = "user_sessions"
    __table_args__ = (Index("ix_user_sessions_usuario", "user_id"),)

    token_sha256: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    csrf: Mapped[str] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ip: Mapped[str] = mapped_column(String(64), default="")


class AuthAttempt(Base):
    """Tentativa de entrar que falhou (migração 0010), para o limite por IP e por e-mail. O e-mail
    fica só como SHA-256."""

    __tablename__ = "auth_attempts"
    __table_args__ = (
        Index("ix_auth_attempts_ip", "ip", "at"),
        Index("ix_auth_attempts_email", "email_sha256", "at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    ip: Mapped[str] = mapped_column(String(64))
    email_sha256: Mapped[str] = mapped_column(String(64))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
