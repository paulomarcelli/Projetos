"""Comunidades do grafo (Louvain, networkx) e um resumo por comunidade: a "busca global" do
GraphRAG (Edge et al., 2024) responde a perguntas amplas lendo os resumos, não trechos soltos.

O peso de uma aresta é o número de trechos que afirmam relações entre as duas entidades.
Comunidade que não mudou (mesma assinatura) não é resumida de novo.
"""

from __future__ import annotations

import hashlib
from collections.abc import Callable, Iterable

import networkx as nx
from langchain_core.language_models import BaseChatModel
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from sqlalchemy import select
from sqlalchemy.orm import Session

from database.models import GraphCommunity, GraphEntity, GraphRelation

TAMANHO_MINIMO = 3
MAX_RELACOES_NO_RESUMO = 40

PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Você resume um grupo de entidades de Relações Internacionais ligadas em notícias "
            "recentes. Escreva um título curto (linha 1) e 3 a 5 frases (linhas seguintes) só "
            "com o que as relações e as evidências dizem. Sem previsões, sem probabilidades, sem "
            "conhecimento externo. Em português.",
        ),
        ("human", "Entidades:\n{entidades}\n\nRelações (com evidência):\n{relacoes}"),
    ]
)


def montar_grafo(arestas: Iterable[tuple[int, int]]) -> nx.Graph:
    g = nx.Graph()
    for a, b in arestas:
        if a == b:
            continue
        peso = g[a][b]["weight"] + 1 if g.has_edge(a, b) else 1
        g.add_edge(a, b, weight=peso)
    return g


def detectar(g: nx.Graph, *, semente: int = 42) -> list[list[int]]:
    if g.number_of_edges() == 0:
        return []
    grupos = nx.community.louvain_communities(g, weight="weight", seed=semente)
    return sorted(
        (sorted(grupo) for grupo in grupos if len(grupo) >= TAMANHO_MINIMO),
        key=lambda m: (-len(m), m),
    )


def assinatura(membros: list[int]) -> str:
    return hashlib.sha256(",".join(map(str, sorted(membros))).encode()).hexdigest()


def atualizar(
    sessao: Session,
    resumir: Callable[[dict], str] | None,
    *,
    nome_do_resumidor: str | None = None,
) -> dict[str, int]:
    arestas = sessao.execute(select(GraphRelation.source_id, GraphRelation.target_id)).all()
    grupos = detectar(montar_grafo(arestas))
    existentes = {c.signature: c for c in sessao.scalars(select(GraphCommunity))}
    validas = set()
    novas = 0
    for membros in grupos:
        chave = assinatura(membros)
        validas.add(chave)
        if chave in existentes:
            continue
        titulo = resumo = None
        if resumir is not None:
            texto = resumir(_contexto(sessao, membros)).strip()
            titulo, _, resumo = texto.partition("\n")
            titulo, resumo = titulo.strip("# ").strip() or None, resumo.strip() or None
        sessao.add(
            GraphCommunity(
                signature=chave,
                member_ids=membros,
                title=titulo,
                summary=resumo,
                summarizer=nome_do_resumidor if resumir else None,
            )
        )
        novas += 1
    removidas = 0
    for chave, comunidade in existentes.items():
        if chave not in validas:
            sessao.delete(comunidade)
            removidas += 1
    sessao.flush()
    return {"comunidades": len(grupos), "novas": novas, "removidas": removidas}


def _contexto(sessao: Session, membros: list[int]) -> dict:
    entidades = sessao.scalars(select(GraphEntity).where(GraphEntity.id.in_(membros))).all()
    nomes = {e.id: e.name for e in entidades}
    relacoes = sessao.scalars(
        select(GraphRelation)
        .where(GraphRelation.source_id.in_(membros), GraphRelation.target_id.in_(membros))
        .order_by(GraphRelation.created_at.desc())
        .limit(MAX_RELACOES_NO_RESUMO)
    ).all()
    return {
        "entidades": "\n".join(f"- {e.name} ({e.kind})" for e in entidades),
        "relacoes": "\n".join(
            f'- {nomes[r.source_id]} {r.kind} {nomes[r.target_id]}: "{r.evidence}"'
            for r in relacoes
        ),
    }


def resumidor(modelo: BaseChatModel) -> Callable[[dict], str]:
    return (PROMPT | modelo | StrOutputParser()).invoke
