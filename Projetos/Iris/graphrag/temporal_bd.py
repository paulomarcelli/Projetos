"""Grava o grafo temporal e roda a extração incremental sobre a base única (PDFs e notícias).

Incremental: um trecho original vai ao modelo só se não há registro `done` em `graph_extractions`
para o mesmo trecho, o mesmo hash do texto e a mesma versão do extrator. O que falhou volta na
rodada seguinte. Relações nunca são apagadas aqui: a nova afirmação entra ao lado das antigas;
uma relação antiga sem asserção (extrator da Fase 2) é completada, não duplicada.

Cada trecho é uma transação: a falha de um não desfaz os outros. O TokenGuard interrompe a rodada
(sem marcar falha); o teto em US$ também, conferido pelo Monitor depois de cada chamada.
"""

from __future__ import annotations

import hashlib
import logging
from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime

from sqlalchemy import exists, func, select, text, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from database.models import (
    EtapaStatus,
    GraphEntity,
    GraphExtraction,
    GraphMention,
    GraphRelation,
    NewsArticle,
    Source,
    SourceChunk,
)
from graphrag.extracao_temporal import SAIDA_MAXIMA, EntidadeExtraida, ExtracaoTemporal
from optimizer.monitor import MonitorEmMemoria
from optimizer.precos import custo_para_orcamento
from optimizer.token_guard import OrcamentoExcedido

logger = logging.getLogger(__name__)

SAIDA_PROVAVEL = 500  # tokens de saída por trecho na estimativa "provável" (a amostra corrige)
PICO = datetime(2026, 12, 7, 2, tzinfo=UTC)  # uma segunda-feira, 02:00 UTC: preço cheio


@dataclass
class Relatorio:
    trechos: int = 0
    relacoes_novas: int = 0
    relacoes_completadas: int = 0
    falhas: int = 0
    do_cache: int = 0
    descartes: Counter = field(default_factory=Counter)
    parou_por: str | None = None  # "orcamento" | "teto_usd" | None
    pares: set[tuple[int, int]] = field(default_factory=set)
    custo_usd: float = 0.0


@dataclass
class Estimativa:
    trechos: int
    tokens_entrada: int
    tokens_saida_maxima: int
    custo_maximo_usd: float
    custo_provavel_usd: float


# ------------------------------------------------------------------ o que falta extrair


def _pendentes(
    sessao: Session,
    extrator: str,
    limite: int | None,
    fonte_id=None,
    *,
    so_com_atores: bool = False,
):
    """Trechos que faltam extrair. `so_com_atores` (Fase 7, custo controlado) deixa de fora o
    trecho que cita menos de dois atores (países ou organizações): sem dois atores não há
    relação entre atores para extrair, e a chamada seria paga à toa."""
    feito = exists().where(
        GraphExtraction.chunk_id == SourceChunk.id,
        GraphExtraction.extractor == extrator,
        GraphExtraction.status == "done",
        GraphExtraction.text_sha256 == SourceChunk.text_sha256,
    )
    consulta = (
        select(SourceChunk.id, Source.title, Source.published_at, Source.date_precision)
        .join(Source, Source.id == SourceChunk.source_id)
        .where(SourceChunk.level == "original", ~feito)
        .where(*([SourceChunk.source_id == fonte_id] if fonte_id is not None else []))
        .order_by(Source.published_at.asc().nulls_last(), Source.id, SourceChunk.ordinal)
    )
    if not so_com_atores:
        if limite is not None:
            consulta = consulta.limit(limite)
        return sessao.execute(consulta).all()
    from acervo.grafo import vale_extrair

    linhas = []
    for linha in sessao.execute(consulta.add_columns(SourceChunk.text)):
        if vale_extrair(linha[-1]):
            linhas.append(tuple(linha[:-1]))
            if limite is not None and len(linhas) >= limite:
                break
    return linhas


def _modelo(extrator) -> str:
    return getattr(extrator, "modelo", None) or "deepseek-flash"


def estimar(
    fabrica, extrator, *, limite: int | None = None, so_com_atores: bool = False
) -> Estimativa:
    """Tokens e custo do que falta, ANTES de chamar: entrada pela estimativa do TokenGuard, saída
    pelo teto por chamada (máximo) ou por `SAIDA_PROVAVEL` (provável), tudo sem cache e no preço
    de pico da tabela oficial (optimizer/precos.py)."""
    entrada = 0
    with fabrica() as sessao:
        linhas = _pendentes(sessao, extrator.nome, limite, so_com_atores=so_com_atores)
        for chunk_id, titulo, publicada, precisao in linhas:
            texto = sessao.get(SourceChunk, chunk_id).text
            entrada += extrator.estimar_entrada(
                titulo=titulo,
                trecho=texto,
                data_do_documento=publicada.date() if publicada else None,
                precisao_da_data=precisao,
            )
    n = len(linhas)
    modelo = _modelo(extrator)
    maximo = custo_para_orcamento("deepseek", modelo, 0, entrada, n * SAIDA_MAXIMA, momento=PICO)
    provavel = custo_para_orcamento(
        "deepseek", modelo, 0, entrada, n * SAIDA_PROVAVEL, momento=PICO
    )
    return Estimativa(
        trechos=n,
        tokens_entrada=entrada,
        tokens_saida_maxima=n * SAIDA_MAXIMA,
        custo_maximo_usd=maximo or 0.0,
        custo_provavel_usd=provavel or 0.0,
    )


# ------------------------------------------------------------------ gravação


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


def _entidade(sessao: Session, e: EntidadeExtraida) -> int:
    if e.iso3:  # o país já gravado, mesmo que com outro nome
        ident = sessao.scalar(
            update(GraphEntity)
            .where(
                GraphEntity.id
                == select(func.min(GraphEntity.id))
                .where(GraphEntity.kind == "pais", GraphEntity.iso3 == e.iso3)
                .scalar_subquery()
            )
            .values(last_seen_at=func.now())
            .returning(GraphEntity.id)
        )
        if ident is not None:
            return ident
    ident = sessao.execute(
        insert(GraphEntity)
        .values(
            name=e.nome,
            normalized_name=e.chave,
            kind=e.tipo,
            iso3=e.iso3,
            aliases=[e.nome],
            mention_count=0,
        )
        .on_conflict_do_update(
            constraint="uq_graph_entities_nome_tipo",
            set_={
                "last_seen_at": func.now(),
                "iso3": func.coalesce(GraphEntity.iso3, e.iso3),
            },
        )
        .returning(GraphEntity.id)
    ).scalar_one()
    return ident


def _sha256(texto: str) -> str:
    return hashlib.sha256((texto or "").encode("utf-8")).hexdigest()


def salvar(
    sessao: Session, trecho: SourceChunk, extracao: ExtracaoTemporal, *, extrator: str
) -> tuple[int, int, set[tuple[int, int]]]:
    """Grava entidades, menções e relações de um trecho. Devolve (novas, completadas, pares)."""
    fonte = trecho.source
    ids: dict[tuple[str, str], int] = {}
    for e in extracao.entidades:
        ident = _entidade(sessao, e)
        ids[(e.chave, e.tipo)] = ident
        nova = sessao.execute(
            insert(GraphMention)
            .values(entity_id=ident, chunk_id=trecho.id)
            .on_conflict_do_nothing()
            .returning(GraphMention.entity_id)
        ).first()
        if nova is not None:
            sessao.execute(
                update(GraphEntity)
                .where(GraphEntity.id == ident)
                .values(mention_count=GraphEntity.mention_count + 1)
            )

    novas = completadas = 0
    pares: set[tuple[int, int]] = set()
    retrato = retrato_da_fonte(fonte)
    for r in extracao.relacoes:
        origem, destino = (
            ids[(r.origem.chave, r.origem.tipo)],
            ids[(r.destino.chave, r.destino.tipo)],
        )
        temporais = {
            "map_type": r.tipo,
            "claim_type": "afirmacao_de_fonte",
            "assertion": r.assercao,
            "validity": r.vigencia,
            "valid_from": r.inicio,
            "valid_from_precision": r.inicio_precisao,
            "valid_until": r.fim,
            "valid_until_precision": r.fim_precisao,
            "intensity": r.intensidade,
            "confidence": r.confianca,
        }
        chave = (
            GraphRelation.source_id == origem,
            GraphRelation.target_id == destino,
            GraphRelation.kind == r.predicado,
            GraphRelation.doc_source_id == fonte.id,
            GraphRelation.evidence_sha256 == _sha256(r.evidencia),
        )
        existente = sessao.scalars(select(GraphRelation).where(*chave).with_for_update()).first()
        if existente is None:
            # Legado da Fase 2 (sem asserção): a evidência era outra citação do mesmo trecho.
            existente = sessao.scalars(
                select(GraphRelation)
                .where(
                    *chave[:4],
                    GraphRelation.assertion.is_(None),
                    GraphRelation.chunk_sha256 == trecho.text_sha256,
                )
                .with_for_update()
            ).first()
        if existente is None:
            linha = sessao.execute(
                insert(GraphRelation)
                .values(
                    source_id=origem,
                    target_id=destino,
                    kind=r.predicado,
                    evidence=r.evidencia,
                    evidence_sha256=_sha256(r.evidencia),
                    chunk_id=trecho.id,
                    chunk_sha256=trecho.text_sha256,
                    article_id=fonte.news_article_id,
                    doc_source_id=fonte.id,
                    extractor=extrator,
                    **temporais,
                    **retrato,
                )
                .on_conflict_do_nothing(constraint="uq_graph_relations_por_evidencia")
                .returning(GraphRelation.id)
            ).first()
            if linha is not None:  # None: outro processo gravou a mesma afirmação agora
                novas += 1
                pares.add((min(origem, destino), max(origem, destino)))
            continue
        # A mesma afirmação (mesma citação na mesma fonte) já está paga: volta a apontar para o
        # trecho atual (reindexação), e a do extrator antigo, sem asserção, é completada.
        if existente.chunk_id != trecho.id:
            existente.chunk_id = trecho.id
            existente.chunk_sha256 = trecho.text_sha256
        if existente.assertion is None:
            for campo, valor in temporais.items():
                setattr(existente, campo, valor)
            for campo, valor in retrato.items():
                if getattr(existente, campo) is None:
                    setattr(existente, campo, valor)
            completadas += 1
            pares.add((min(origem, destino), max(origem, destino)))
    sessao.flush()
    return novas, completadas, pares


def _registrar(
    sessao: Session,
    trecho_id: int,
    sha: str,
    extrator: str,
    *,
    status: str,
    relacoes: int = 0,
    descartes: dict | None = None,
    erro: str | None = None,
) -> None:
    valores = {
        "text_sha256": sha,
        "status": status,
        "relations": relacoes,
        "discarded": dict(descartes or {}),
        "error_code": erro,
        "extracted_at": func.now(),
    }
    sessao.execute(
        insert(GraphExtraction)
        .values(chunk_id=trecho_id, extractor=extrator, **valores)
        .on_conflict_do_update(index_elements=["chunk_id", "extractor"], set_=valores)
    )


def _status_das_noticias(sessao: Session, fontes: set, extrator: str) -> None:
    """`graph_status` das notícias tocadas: done quando todos os trechos foram extraídos."""
    for fonte_id in fontes:
        fonte = sessao.get(Source, fonte_id)
        if fonte is None or fonte.news_article_id is None:
            continue
        faltam = sessao.scalar(
            select(func.count())
            .select_from(SourceChunk)
            .where(
                SourceChunk.source_id == fonte_id,
                SourceChunk.level == "original",
                ~exists().where(
                    GraphExtraction.chunk_id == SourceChunk.id,
                    GraphExtraction.extractor == extrator,
                    GraphExtraction.status == "done",
                    GraphExtraction.text_sha256 == SourceChunk.text_sha256,
                ),
            )
        )
        estado = EtapaStatus.CONCLUIDA if not faltam else EtapaStatus.FALHOU
        sessao.execute(
            update(NewsArticle)
            .where(NewsArticle.id == fonte.news_article_id)
            .values(graph_status=estado.value)
        )


# ------------------------------------------------------------------ rodada


def _pegar_trecho(sessao: Session, chunk_id: int, extrator: str) -> bool:
    """Trava o trecho para esta transação (só PostgreSQL) e confere que ninguém o extraiu
    enquanto esperava na fila."""
    if sessao.get_bind().dialect.name != "postgresql":
        return True
    chave = f"grafo:{extrator}:{chunk_id}"
    if not sessao.scalar(
        text("SELECT pg_try_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": chave}
    ):
        return False
    return not sessao.scalar(
        select(
            exists().where(
                GraphExtraction.chunk_id == chunk_id,
                GraphExtraction.extractor == extrator,
                GraphExtraction.status == "done",
                GraphExtraction.text_sha256 == SourceChunk.text_sha256,
                SourceChunk.id == chunk_id,
            )
        )
    )


def extrair_pendentes(
    fabrica,
    extrator,
    *,
    limite: int | None = None,
    teto_usd: float | None = None,
    monitor: MonitorEmMemoria | None = None,
    depois: Callable[[Session, set[tuple[int, int]]], object] | None = None,
    fonte_id=None,
    so_com_atores: bool = False,
) -> Relatorio:
    """Extrai os trechos que faltam, um por transação. `depois(sessao, pares)` roda no fim (o
    recálculo das mudanças no tempo, graphrag/mudancas.py). `fonte_id` limita a uma fonte (o
    coletor extrai só a matéria que acabou de indexar)."""
    relatorio = Relatorio()
    inicio_do_monitor = len(monitor.eventos) if monitor is not None else 0
    with fabrica() as sessao:
        fila = _pendentes(sessao, extrator.nome, limite, fonte_id, so_com_atores=so_com_atores)
    fontes: set = {fonte_id} if fonte_id is not None else set()
    for chunk_id, titulo, publicada, precisao in fila:
        with fabrica() as sessao:
            if not _pegar_trecho(sessao, chunk_id, extrator.nome):
                continue  # outro processo (coletor ou CLI) está nele ou já terminou: não paga 2×
            trecho = sessao.get(SourceChunk, chunk_id)
            if trecho is None:  # apagado por uma reindexação no meio da rodada
                continue
            fontes.add(trecho.source_id)
            sha = trecho.text_sha256
            try:
                extracao = extrator.extrair(
                    titulo=titulo,
                    trecho=trecho.text,
                    data_do_documento=publicada.date() if publicada else None,
                    precisao_da_data=precisao,
                )
                novas, completadas, pares = salvar(sessao, trecho, extracao, extrator=extrator.nome)
                _registrar(
                    sessao,
                    chunk_id,
                    sha,
                    extrator.nome,
                    status="done",
                    relacoes=len(extracao.relacoes),
                    descartes=extracao.descartes,
                )
                sessao.commit()
            except OrcamentoExcedido:
                sessao.rollback()
                relatorio.parou_por = "orcamento"
                break
            except Exception as erro:  # o modelo erra de muitos jeitos; a rodada segue
                sessao.rollback()
                logger.warning("Extração do trecho %s falhou (%s)", chunk_id, type(erro).__name__)
                _registrar(
                    sessao, chunk_id, sha, extrator.nome, status="failed", erro=type(erro).__name__
                )
                sessao.commit()
                relatorio.trechos += 1
                relatorio.falhas += 1
                continue
        relatorio.trechos += 1
        relatorio.relacoes_novas += novas
        relatorio.relacoes_completadas += completadas
        relatorio.do_cache += bool(getattr(extracao, "de_cache", False))
        relatorio.descartes.update(extracao.descartes)
        relatorio.pares |= pares
        if monitor is not None:
            relatorio.custo_usd = sum(
                e.custo_usd or 0.0 for e in monitor.eventos[inicio_do_monitor:]
            )
            if teto_usd is not None and relatorio.custo_usd >= teto_usd:
                relatorio.parou_por = "teto_usd"
                break
    with fabrica() as sessao:
        _status_das_noticias(sessao, fontes, extrator.nome)
        if depois is not None and relatorio.pares:
            depois(sessao, relatorio.pares)
        sessao.commit()
    return relatorio
