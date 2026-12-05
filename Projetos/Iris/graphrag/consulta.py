"""Contexto do grafo para uma pergunta.

- Busca local: entidades citadas na pergunta (ou nos trechos recuperados pelo RAG) → relações de
  1 salto, cada uma com a evidência e a matéria de origem.
- Busca global: resumos das comunidades que contêm essas entidades.
"""

from __future__ import annotations

import re
import uuid
from dataclasses import dataclass, field

from sqlalchemy import select
from sqlalchemy.orm import Session, aliased

from database.models import GraphCommunity, GraphEntity, GraphMention, GraphRelation, NewsArticle
from graphrag.normalizacao import normalizar


@dataclass
class RelacaoComFonte:
    origem: str
    tipo: str
    destino: str
    evidencia: str
    article_id: uuid.UUID
    chunk_id: int
    titulo: str
    veiculo: str
    url: str


@dataclass
class ContextoDoGrafo:
    entidades: list[str] = field(default_factory=list)
    relacoes: list[RelacaoComFonte] = field(default_factory=list)
    resumos: list[str] = field(default_factory=list)

    @property
    def vazio(self) -> bool:
        return not (self.relacoes or self.resumos)


def entidades_na_pergunta(sessao: Session, pergunta: str, *, limite: int = 10) -> list[GraphEntity]:
    """Entidades cujo nome normalizado aparece na pergunta (palavra inteira), as mais citadas
    primeiro. Simples e previsível; dispensa uma chamada de LLM só para achar entidades."""
    # Pontuação vira espaço ("China?" tem de achar "china"); hífen e letras ficam.
    alvo = f" {normalizar(re.sub(r'[^\w\s-]', ' ', pergunta))} "
    candidatas = sessao.scalars(
        select(GraphEntity).order_by(GraphEntity.mention_count.desc()).limit(5000)
    ).all()
    achadas = [
        e for e in candidatas if len(e.normalized_name) > 2 and f" {e.normalized_name} " in alvo
    ]
    return achadas[:limite]


def entidades_dos_trechos(
    sessao: Session, chunk_ids: list[int], *, limite: int = 10
) -> list[GraphEntity]:
    if not chunk_ids:
        return []
    return list(
        sessao.scalars(
            select(GraphEntity)
            .join(GraphMention, GraphMention.entity_id == GraphEntity.id)
            .where(GraphMention.chunk_id.in_(chunk_ids))
            .group_by(GraphEntity.id)
            .order_by(GraphEntity.mention_count.desc())
            .limit(limite)
        )
    )


def contexto(
    sessao: Session,
    pergunta: str,
    *,
    chunk_ids: list[int] | None = None,
    max_relacoes: int = 20,
    max_resumos: int = 3,
) -> ContextoDoGrafo:
    entidades = {e.id: e for e in entidades_na_pergunta(sessao, pergunta)}
    for e in entidades_dos_trechos(sessao, chunk_ids or []):
        entidades.setdefault(e.id, e)
    if not entidades:
        return ContextoDoGrafo()

    ids = list(entidades)
    origem, destino = aliased(GraphEntity), aliased(GraphEntity)
    linhas = sessao.execute(
        select(GraphRelation, origem.name, destino.name, NewsArticle)
        .join(origem, origem.id == GraphRelation.source_id)
        .join(destino, destino.id == GraphRelation.target_id)
        .join(NewsArticle, NewsArticle.id == GraphRelation.article_id)
        .where(GraphRelation.source_id.in_(ids) | GraphRelation.target_id.in_(ids))
        .order_by(NewsArticle.published_at.desc().nulls_last(), GraphRelation.id.desc())
        .limit(max_relacoes)
    ).all()
    relacoes = [
        RelacaoComFonte(
            origem=nome_o,
            tipo=r.kind,
            destino=nome_d,
            evidencia=r.evidence,
            article_id=a.id,
            chunk_id=r.chunk_id,
            titulo=a.title,
            veiculo=a.outlet,
            url=a.url,
        )
        for r, nome_o, nome_d, a in linhas
    ]

    resumos = []
    for c in sessao.scalars(select(GraphCommunity).where(GraphCommunity.summary.is_not(None))):
        if set(c.member_ids) & set(ids):
            resumos.append(f"{c.title or 'Grupo'}: {c.summary}")
        if len(resumos) >= max_resumos:
            break
    return ContextoDoGrafo(
        entidades=[e.name for e in entidades.values()], relacoes=relacoes, resumos=resumos
    )
