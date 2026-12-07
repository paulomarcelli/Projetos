"""Mudanças no tempo entre afirmações sobre o mesmo par de entidades.

Nada é sobrescrito: cada afirmação continua no grafo, e a mudança é um registro a mais que liga a
afirmação de antes à de depois. As afirmações são postas na ordem da data do documento (não da
extração), então uma fonte antiga extraída depois entra no lugar certo da linha do tempo.

Regras (só conta mudança quando a fonte é de um DIA mais novo, em UTC; no mesmo dia, mesmo em
horas diferentes, é divergência entre fontes, não mudança):
- inversao e novo_tipo comparam só asserções comparáveis: fato com fato, anúncio ou intenção
  com anúncio ou intenção, especulação com especulação ("pode atacar" depois de "coopera" não
  inverte uma relação de fato);
- inversao: o tom do par vira (aproximação ↔ atrito) em relação às afirmações mais recentes
  anteriores, que eram todas do tom oposto;
- novo_tipo: aparece um tipo que o par ainda não tinha, sem inverter o tom;
- no mesmo tipo, comparando com a afirmação anterior desse tipo:
  encerramento (estava em vigor, prevista ou indeterminada e passa a encerrada), retomada
  (encerrada → em vigor), concretizacao (intenção, anúncio ou especulação → fato),
  intensificacao / atenuacao (intensidade sobe ou desce).
Afirmação sem data ou sem tipo do mapa (extrator antigo) fica fora; campo desconhecido (None)
não gera mudança.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, date, datetime

from sqlalchemy import and_, delete, or_, select, text
from sqlalchemy.orm import Session

from database.models import GraphRelation, GraphRelationChange
from graphrag.predicados import polaridade

ATIVAS = {"em_vigor", "prevista", "indeterminada"}
NAO_FATO = {"intencao", "anuncio", "especulacao"}
NIVEL = {"baixa": 0, "moderada": 1, "alta": 2}


@dataclass(frozen=True)
class Afirmacao:
    id: int
    tipo: str | None
    predicado: str
    assercao: str | None
    vigencia: str | None
    intensidade: str | None
    data: datetime | None


@dataclass(frozen=True)
class Mudanca:
    tipo: str
    tipo_do_mapa: str
    antes_id: int
    depois_id: int
    data: datetime


GRUPO_DA_ASSERCAO = {"fato": "fato", "anuncio": "declarado", "intencao": "declarado"}


def _grupo(a: Afirmacao) -> str | None:
    """Asserções comparáveis entre si (None = extrator antigo, comparado só com None)."""
    return GRUPO_DA_ASSERCAO.get(a.assercao, a.assercao)


def _dia(a: Afirmacao) -> date:
    return a.data.astimezone(UTC).date() if a.data.tzinfo else a.data.date()


def _no_mesmo_tipo(antes: Afirmacao, depois: Afirmacao) -> str | None:
    if antes.vigencia in ATIVAS and depois.vigencia == "encerrada":
        return "encerramento"
    if antes.vigencia == "encerrada" and depois.vigencia == "em_vigor":
        return "retomada"
    if antes.assercao in NAO_FATO and depois.assercao == "fato" and depois.vigencia != "encerrada":
        return "concretizacao"
    if antes.intensidade in NIVEL and depois.intensidade in NIVEL:
        if NIVEL[depois.intensidade] > NIVEL[antes.intensidade]:
            return "intensificacao"
        if NIVEL[depois.intensidade] < NIVEL[antes.intensidade]:
            return "atenuacao"
    return None


def detectar(afirmacoes: Iterable[Afirmacao]) -> list[Mudanca]:
    """Mudanças de UM par de entidades, na ordem do tempo."""
    linha = sorted(
        (a for a in afirmacoes if a.data is not None and a.tipo is not None),
        key=lambda a: (a.data, a.id),
    )
    mudancas: list[Mudanca] = []
    for i, atual in enumerate(linha):
        anteriores = [a for a in linha[:i] if _dia(a) < _dia(atual)]
        comparaveis = [a for a in anteriores if _grupo(a) == _grupo(atual)]
        if comparaveis:
            ultimo_dia = _dia(comparaveis[-1])
            recentes = [a for a in comparaveis if _dia(a) == ultimo_dia]
            tom = polaridade(atual.tipo)
            if tom and all(polaridade(a.tipo) == -tom for a in recentes):
                mudancas.append(
                    Mudanca("inversao", atual.tipo, recentes[-1].id, atual.id, atual.data)
                )
            elif atual.tipo not in {a.tipo for a in comparaveis}:
                mudancas.append(
                    Mudanca("novo_tipo", atual.tipo, comparaveis[-1].id, atual.id, atual.data)
                )
        mesmo_tipo = [a for a in anteriores if a.tipo == atual.tipo]
        if mesmo_tipo and (tipo := _no_mesmo_tipo(mesmo_tipo[-1], atual)):
            mudancas.append(Mudanca(tipo, atual.tipo, mesmo_tipo[-1].id, atual.id, atual.data))
    return mudancas


def _travar(sessao: Session, chave: str) -> None:
    """Trava da transação por chave (coletor e CLI recalculando o mesmo par ao mesmo tempo davam
    chave duplicada). Só no PostgreSQL; em ordem de par, para não haver impasse."""
    if sessao.get_bind().dialect.name == "postgresql":
        sessao.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": chave})


def recalcular(sessao: Session, pares: Iterable[tuple[int, int]]) -> int:
    """Refaz as mudanças dos pares tocados (dado derivado; as relações não mudam). Devolve quantas
    mudanças os pares têm agora."""
    total = 0
    for a, b in sorted({(min(p), max(p)) for p in pares}):
        _travar(sessao, f"mudancas:{a}:{b}")
        sessao.execute(
            delete(GraphRelationChange).where(
                GraphRelationChange.entity_a == a, GraphRelationChange.entity_b == b
            )
        )
        relacoes = sessao.scalars(
            select(GraphRelation).where(
                or_(
                    and_(GraphRelation.source_id == a, GraphRelation.target_id == b),
                    and_(GraphRelation.source_id == b, GraphRelation.target_id == a),
                )
            )
        ).all()
        afirmacoes = [
            Afirmacao(
                id=r.id,
                tipo=r.map_type,
                predicado=r.kind,
                assercao=r.assertion,
                vigencia=r.validity,
                intensidade=r.intensity,
                data=r.doc_date,
            )
            for r in relacoes
        ]
        for m in detectar(afirmacoes):
            sessao.add(
                GraphRelationChange(
                    entity_a=a,
                    entity_b=b,
                    kind=m.tipo,
                    map_type=m.tipo_do_mapa,
                    before_id=m.antes_id,
                    after_id=m.depois_id,
                    doc_date=m.data,
                )
            )
            total += 1
    sessao.flush()
    return total


def todos_os_pares(sessao: Session) -> set[tuple[int, int]]:
    pares: defaultdict = defaultdict(int)
    for o, d in sessao.execute(select(GraphRelation.source_id, GraphRelation.target_id)):
        pares[(min(o, d), max(o, d))] += 1
    return set(pares)
