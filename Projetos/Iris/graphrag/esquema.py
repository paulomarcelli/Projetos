"""O que o extrator pode devolver: tipos fechados de entidade e de relação para Relações
Internacionais. Tipos fechados deixam o grafo consultável e evitam sinônimos soltos."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

TipoEntidade = Literal[
    "pais", "organizacao", "pessoa", "acordo", "conflito", "evento", "lugar", "tema"
]
TipoRelacao = Literal[
    "coopera_com",
    "em_conflito_com",
    "negocia_com",
    "sanciona",
    "ataca",
    "apoia",
    "critica",
    "membro_de",
    "lidera",
    "assina",
    "participa_de",
    "localizado_em",
]

TIPOS_ENTIDADE: tuple[str, ...] = TipoEntidade.__args__  # type: ignore[attr-defined]
TIPOS_RELACAO: tuple[str, ...] = TipoRelacao.__args__  # type: ignore[attr-defined]


class Entidade(BaseModel):
    nome: str = Field(description="Nome como aparece no texto, sem abreviar.")
    tipo: TipoEntidade
    descricao: str | None = Field(
        default=None, description="Uma frase curta, só com o que o trecho diz."
    )


class Relacao(BaseModel):
    origem: str = Field(description="Nome exato de uma entidade da lista.")
    destino: str = Field(description="Nome exato de uma entidade da lista.")
    tipo: TipoRelacao
    evidencia: str = Field(
        description="Citação LITERAL e curta do trecho que afirma a relação (copiada do texto)."
    )


class Extracao(BaseModel):
    entidades: list[Entidade] = Field(default_factory=list)
    relacoes: list[Relacao] = Field(default_factory=list)
