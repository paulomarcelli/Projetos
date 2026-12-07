"""Grava uma extração validada no banco: entidades (upsert), menções e relações com procedência."""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from database.models import GraphEntity, GraphMention, GraphRelation, Source, SourceChunk
from graphrag.esquema import Extracao
from graphrag.normalizacao import normalizar


def retrato_da_fonte(fonte: Source) -> dict:
    """Cópia dos dados da fonte que a relação guarda: ela continua legível se a fonte sair."""
    return {
        "doc_kind": fonte.kind,
        "doc_title": fonte.title,
        "doc_url": fonte.url,
        "doc_publisher": fonte.publisher,
        "doc_date": fonte.published_at,
        "doc_date_precision": fonte.date_precision,
    }


def _entidade(sessao: Session, nome: str, tipo: str, descricao: str | None) -> int:
    chave = normalizar(nome)
    comando = (
        insert(GraphEntity)
        .values(
            name=nome.strip(),
            normalized_name=chave,
            kind=tipo,
            description=descricao,
            aliases=[nome.strip()],
            mention_count=0,
        )
        .on_conflict_do_update(
            constraint="uq_graph_entities_nome_tipo",
            set_={
                "last_seen_at": func.now(),
                "description": func.coalesce(GraphEntity.description, descricao),
            },
        )
        .returning(GraphEntity.id)
    )
    ident = sessao.execute(comando).scalar_one()
    entidade = sessao.get(GraphEntity, ident)
    if entidade is not None and nome.strip() not in (entidade.aliases or []):
        entidade.aliases = [*(entidade.aliases or []), nome.strip()][:20]
    return ident


def salvar(sessao: Session, trecho: SourceChunk, extracao: Extracao, *, extrator: str) -> int:
    """Devolve quantas relações novas entraram. Por enquanto só trechos de notícia (o id da fonte é
    o da matéria); o grafo dos PDFs e a temporalidade das relações ficam para a Fase 6."""
    ids: dict[str, int] = {}
    for e in extracao.entidades:
        ident = _entidade(sessao, e.nome, e.tipo, e.descricao)
        ids[normalizar(e.nome)] = ident
        nova = sessao.execute(
            insert(GraphMention)
            .values(entity_id=ident, chunk_id=trecho.id)
            .on_conflict_do_nothing()
            .returning(GraphMention.entity_id)
        ).first()
        if nova is not None:
            sessao.get(GraphEntity, ident).mention_count += 1  # type: ignore[union-attr]

    novas = 0
    fonte = trecho.source
    for r in extracao.relacoes:
        resultado = sessao.execute(
            insert(GraphRelation)
            .values(
                source_id=ids[normalizar(r.origem)],
                target_id=ids[normalizar(r.destino)],
                kind=r.tipo,
                evidence=r.evidencia.strip(),
                chunk_id=trecho.id,
                chunk_sha256=trecho.text_sha256,
                article_id=fonte.news_article_id,
                doc_source_id=fonte.id,
                extractor=extrator,
                claim_type="afirmacao_de_fonte",
                **retrato_da_fonte(fonte),
            )
            .on_conflict_do_nothing(constraint="uq_graph_relations_por_evidencia")
            .returning(GraphRelation.id)
        ).first()
        novas += resultado is not None
    sessao.flush()
    return novas


def contar(sessao: Session) -> dict[str, int]:
    return {
        "entidades": sessao.scalar(select(func.count()).select_from(GraphEntity)) or 0,
        "relacoes": sessao.scalar(select(func.count()).select_from(GraphRelation)) or 0,
    }
