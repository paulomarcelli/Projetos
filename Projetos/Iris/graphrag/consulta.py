"""Contexto do grafo para uma pergunta.

- Busca local: entidades citadas na pergunta (ou nos trechos recuperados pelo RAG) → relações de
  1 salto vindas de notícias, cada uma com a evidência e a matéria de origem. A matéria vem do
  retrato guardado na relação (Fase 3): a relação continua depois que a retenção apaga a notícia,
  e aí `article_id` fica None.
- Busca global: resumos das comunidades que contêm essas entidades.
"""

from __future__ import annotations

import re
import uuid
from dataclasses import dataclass, field

from sqlalchemy import select
from sqlalchemy.orm import Session, aliased

from database.models import GraphCommunity, GraphEntity, GraphMention, GraphRelation
from graphrag.normalizacao import APELIDOS, nomeia, normalizar
from shared.geografia import detectar_paises


@dataclass
class RelacaoComFonte:
    origem: str
    tipo: str
    destino: str
    evidencia: str
    article_id: uuid.UUID | None  # None: a matéria saiu da base (retenção); o retrato fica
    chunk_id: int | None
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
    """Entidades citadas na pergunta, as mais mencionadas primeiro: países por nome ou gentílico, as
    outras pelo nome ou apelido (palavra inteira). Dispensa uma chamada de LLM só para isso."""
    paises = set(detectar_paises(pergunta))
    # Pontuação vira espaço ("China?" tem de achar "china"); hífen e letras ficam.
    frase = normalizar(re.sub(r"[^\w\s-]", " ", pergunta))
    canonicos = (canonico for apelido, canonico in APELIDOS.items() if nomeia(apelido, pergunta))
    alvo = f" {' | '.join([frase, *canonicos])} "
    candidatas = sessao.scalars(
        select(GraphEntity).order_by(GraphEntity.mention_count.desc()).limit(5000)
    ).all()

    def citada(e: GraphEntity) -> bool:
        codigos = [e.iso3] if e.iso3 else detectar_paises(e.name) if e.kind == "pais" else []
        if codigos:
            return not paises.isdisjoint(codigos)
        return len(e.normalized_name) > 2 and f" {e.normalized_name} " in alvo

    return [e for e in candidatas if citada(e)][:limite]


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
        select(GraphRelation, origem.name, destino.name)
        .join(origem, origem.id == GraphRelation.source_id)
        .join(destino, destino.id == GraphRelation.target_id)
        .where(GraphRelation.source_id.in_(ids) | GraphRelation.target_id.in_(ids))
        .where(GraphRelation.doc_kind == "noticia")
        .order_by(GraphRelation.doc_date.desc().nulls_last(), GraphRelation.id.desc())
        .limit(max_relacoes)
    ).all()
    relacoes = [
        RelacaoComFonte(
            origem=nome_o,
            tipo=r.kind,
            destino=nome_d,
            evidencia=r.evidence,
            article_id=r.article_id,
            chunk_id=r.chunk_id,
            titulo=r.doc_title or "",
            veiculo=r.doc_publisher or "",
            url=r.doc_url or "",
        )
        for r, nome_o, nome_d in linhas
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
