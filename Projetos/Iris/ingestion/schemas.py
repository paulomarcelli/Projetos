"""Formatos de entrada e saída da API de documentos.

As respostas nunca incluem `storage_key` nem qualquer caminho do servidor.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, ClassVar
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

from database.models import Licenca, TipoDoAcervo
from ingestion.metadata import normalizar_doi, normalizar_idioma

Texto = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
# Data parcial: AAAA, AAAA-MM ou AAAA-MM-DD (o mesmo formato da restrição no banco).
DataParcial = Annotated[str, StringConstraints(pattern=r"^\d{4}(-\d{2}(-\d{2})?)?$")]
# Campos sem os quais o envio do acervo é recusado (a rota e a linha de comando exigem).
OBRIGATORIOS_DO_ACERVO = ("origin", "license")


class MetadadosInformados(BaseModel):
    """Metadados opcionais enviados junto com o PDF. Têm prioridade sobre os do arquivo."""

    model_config = ConfigDict(extra="forbid")

    title: Texto | None = None
    authors: list[Annotated[str, StringConstraints(min_length=1, max_length=300)]] | None = Field(
        default=None, max_length=200
    )
    publication_year: int | None = Field(default=None, ge=1000, le=2100)
    journal: Texto | None = None
    publisher: Texto | None = None
    institution: Texto | None = None
    doi: str | None = None
    source_url: str | None = Field(default=None, max_length=2048)
    language: str | None = None
    # Acervo (Fase 7). `origin` é link ou referência ("Arquivo Nacional, fundo X").
    item_type: TipoDoAcervo | None = None
    origin: Texto | None = None
    license: Licenca | None = None
    license_name: (
        Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=60)] | None
    ) = None
    event_date: DataParcial | None = None
    publication_date: DataParcial | None = None

    @model_validator(mode="after")
    def _licenca_aberta_tem_nome(self) -> MetadadosInformados:
        if self.license is Licenca.LICENCA_ABERTA and not self.license_name:
            raise ValueError("license_name: diga qual licença aberta (ex.: CC BY 4.0)")
        if self.license is not Licenca.LICENCA_ABERTA:
            self.license_name = None
        return self

    CAMPOS_BIBLIOGRAFICOS: ClassVar[frozenset[str]] = frozenset(
        {
            "title",
            "authors",
            "publication_year",
            "journal",
            "publisher",
            "institution",
            "doi",
            "source_url",
            "language",
        }
    )

    def faltando_do_acervo(self) -> list[str]:
        return [c for c in OBRIGATORIOS_DO_ACERVO if getattr(self, c) is None]

    @field_validator("doi")
    @classmethod
    def _doi(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        doi = normalizar_doi(valor)
        if doi is None:
            raise ValueError("DOI em formato inválido (esperado 10.xxxx/...)")
        return doi

    @field_validator("source_url")
    @classmethod
    def _url(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        valor = valor.strip()
        partes = urlsplit(valor)
        if partes.scheme not in ("http", "https") or not partes.netloc:
            raise ValueError("a URL deve começar com http:// ou https://")
        return valor

    @field_validator("language")
    @classmethod
    def _idioma(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        idioma = normalizar_idioma(valor)
        if idioma is None:
            raise ValueError("código de idioma inválido (ex.: pt, en, es, pt-BR)")
        return idioma

    def preenchidos(self) -> dict[str, Any]:
        return self.model_dump(exclude_none=True, mode="json")


class ErroResposta(BaseModel):
    detail: str
    code: str


class ErroDeProcessamento(BaseModel):
    code: str
    message: str | None


class DocumentoResumo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    status: str
    original_filename: str
    size_bytes: int
    sha256: str
    page_count: int | None
    text_extractable: bool | None
    title: str | None
    authors: list[str] | None
    publication_year: int | None
    language: str | None
    created_at: datetime
    processed_at: datetime | None
    mime_type: str
    item_type: str | None = None
    origin: str | None = None
    license: str | None = None
    license_name: str | None = None
    review_status: str = "aprovado"
    event_date: str | None = None
    publication_date: str | None = None


class DocumentoDetalhe(DocumentoResumo):
    reviewed_by: str | None = None
    reviewed_at: datetime | None = None
    journal: str | None
    publisher: str | None
    institution: str | None
    doi: str | None
    source_url: str | None
    metadata_sources: dict[str, str]
    pdf_metadata: dict[str, str] | None
    warnings: list[str]
    error: ErroDeProcessamento | None = None
    updated_at: datetime

    @classmethod
    def de(cls, documento: Any, **extras: Any) -> Any:
        """Monta a resposta a partir do modelo do banco (sem `storage_key`)."""
        erro = (
            ErroDeProcessamento(code=documento.error_code, message=documento.error_message)
            if documento.error_code
            else None
        )
        campos = {c: getattr(documento, c) for c in DocumentoDetalhe.model_fields if c != "error"}
        return cls(**campos, error=erro, **extras)


class UploadResposta(DocumentoDetalhe):
    duplicate: bool = Field(
        description="true quando o mesmo arquivo (mesmo SHA-256) já existia; nada novo foi salvo."
    )


class PaginaResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    page_number: int
    text: str
    text_raw: str | None = None
    char_count: int
    has_text: bool
    extraction_status: str
    extraction_error: str | None
    text_sha256: str | None
    extractor: str
    normalization_version: str
    extracted_at: datetime


class Pagina[T](BaseModel):
    items: list[T]
    total: int
    limit: int
    offset: int
