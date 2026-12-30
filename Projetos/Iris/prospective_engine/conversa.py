"""Conversa com a Iris (Fase 5): o que `frontend/src/services/conversa.ts` precisa do servidor.

Contrato do frontend (`frontend/src/types/conversa.ts`, lido, não alterado):
- entrada: a pergunta e um `ContextoDaPergunta` (investigacaoId, anteriores, horizonte em anos,
  delimitação, foco);
- saída: um fluxo de `EventoDaPergunta`: `{tipo:"etapa", etapa}` e, ao fim,
  `{tipo:"resposta", resposta}`.

Este módulo tem as partes puras (intenção, delimitação, formato SSE). A orquestração (dossiê,
motor, gravação, complemento) fica em `prospective_engine/conversa_servico.py`.
"""

from __future__ import annotations

import json
import re
import uuid
from datetime import UTC, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints

from prospective_engine.esquema import MAX_ANEXOS, Delimitacao
from shared.geografia import REGIOES, sem_acento

HORIZONTE_PADRAO = 5

# Mesmos padrões e mesma ordem de frontend/src/components/analysis/conversa/complementos.ts.
PADROES_DE_INTENCAO: list[tuple[str, re.Pattern[str]]] = [
    ("indicadores", re.compile(r"indicador|sinal|sinais|acompanhar|monitor", re.I)),
    (
        "historia",
        re.compile(r"hist[óo]ri|evolu|antecedente|origem|linha do tempo|como chegamos", re.I),
    ),
    (
        "alteracoes",
        re.compile(
            r"alterar|mudar|virar|reverter|ruptura|gatilho|disrupt|o que poderia|plaus[ií]vel|"
            r"ganh(a|ar) for[cç]a|impedi|separa|diferen|contrari",
            re.I,
        ),
    ),
    ("interesses", re.compile(r"interess|objetivo|quer(em)?\b|estrat[ée]gi|motiva", re.I)),
    ("brasil", re.compile(r"brasil|brasileir", re.I)),
]

# Nomes curtos aceitos no recorte, além do id e do nome completo de cada região.
APELIDOS_DE_REGIAO = {
    "america do norte": "america-norte",
    "america central": "america-norte",
    "caribe": "america-norte",
    "america do sul": "america-sul",
    "america latina": "america-sul",
    "europa": "europa",
    "eurasia": "eurasia",
    "asia central": "eurasia",
    "oriente medio": "mena",
    "norte da africa": "mena",
    "africa subsaariana": "africa",
    "africa": "africa",
    "sul da asia": "asia-sul",
    "asia-pacifico": "asia-pacifico",
    "asia pacifico": "asia-pacifico",
    "oceania": "asia-pacifico",
    "leste asiatico": "asia-pacifico",
    "asia oriental": "asia-pacifico",
    "sudeste asiatico": "asia-pacifico",
    "leste europeu": "europa",
    "balcas": "europa",
    "golfo persico": "mena",
    "sahel": "africa",
}

Texto = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]


class _Modelo(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class DelimitacaoDaConversa(_Modelo):
    recorte: Texto | None = None
    atores: list[Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]] = Field(
        default_factory=list, max_length=12
    )
    objetivo: Texto | None = None
    ano: int | None = Field(default=None, ge=1900, le=2200)
    inicio: int | None = Field(default=None, ge=1900, le=2200)
    documentos: list[Annotated[str, StringConstraints(max_length=100)]] = Field(
        default_factory=list, max_length=50
    )


MAXIMO_DE_ANTERIORES = 50
MAXIMO_POR_ANTERIOR = 2000
MAXIMO_DO_ROTULO = 500


def _cortar(maximo: int):
    """M4 da revisão: texto longo é cortado, não recusado (um 422 vira silêncio na conversa)."""
    return lambda v: v[:maximo] if isinstance(v, str) else v


def _ultimas_anteriores(v):
    """O frontend manda todas as perguntas anteriores: fica com as 50 últimas, cada uma cortada."""
    if not isinstance(v, list):
        return v
    return [_cortar(MAXIMO_POR_ANTERIOR)(x) for x in v[-MAXIMO_DE_ANTERIORES:]]


class FocoDoTurno(_Modelo):
    tipo: Literal["parada", "cenario", "ator", "sinal", "fator", "evidencia", "trecho"]
    rotulo: Annotated[Texto, BeforeValidator(_cortar(MAXIMO_DO_ROTULO))]
    cenario: Literal["A", "B", "C"] | None = None


class ContextoDaPergunta(_Modelo):
    investigacao_id: str | None = Field(default=None, alias="investigacaoId", max_length=100)
    anteriores: Annotated[
        list[Annotated[str, StringConstraints(max_length=MAXIMO_POR_ANTERIOR)]],
        BeforeValidator(_ultimas_anteriores),
    ] = Field(default_factory=list, max_length=MAXIMO_DE_ANTERIORES)
    horizonte: Literal[1, 3, 5, 10, 25] | None = None
    delimitacao: DelimitacaoDaConversa | None = None
    foco: FocoDoTurno | None = None


class PedidoDeConversa(_Modelo):
    pergunta: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=500)]
    contexto: ContextoDaPergunta = Field(default_factory=ContextoDaPergunta)


def detectar_intencao(pergunta: str) -> str:
    return next((nome for nome, re_ in PADROES_DE_INTENCAO if re_.search(pergunta)), "livre")


def regioes_do_recorte(recorte: str | None) -> list[str]:
    if not recorte:
        return []
    texto = f" {sem_acento(recorte).casefold()} "
    achadas = set()
    nomes = {sem_acento(n).casefold(): i for i, n in REGIOES.items()} | APELIDOS_DE_REGIAO
    nomes |= {i: i for i in REGIOES}
    for nome, ident in nomes.items():
        if re.search(rf"(?<![\w-]){re.escape(nome)}(?![\w-])", texto):
            achadas.add(ident)
    return sorted(achadas)


_ANO_NA_PERGUNTA = re.compile(r"(?<![\d.,])20\d\d(?![\d%])")
_PROXIMOS_ANOS = re.compile(r"\bproximos (\d{1,2}|dois|tres|cinco|dez) anos\b")
_POR_EXTENSO = {"dois": 2, "tres": 3, "cinco": 5, "dez": 10}
_MAXIMO_DE_ANOS_DA_PERGUNTA = 50


def ano_da_pergunta(pergunta: str, ano: int) -> int | None:
    """O ano-limite escrito na pergunta ("até 2032", "na próxima década", "nos próximos 5 anos"),
    com a mesma regra da Nova investigação (`delimitacao.ts`). Se ela não diz nada, None."""
    texto = sem_acento(pergunta).casefold()
    limite = ano + _MAXIMO_DE_ANOS_DA_PERGUNTA
    anos = [a for a in map(int, _ANO_NA_PERGUNTA.findall(texto)) if ano < a <= limite]
    if anos:
        return max(anos)
    if "proxima decada" in texto:
        return ano + 10
    if m := _PROXIMOS_ANOS.search(texto):
        n = _POR_EXTENSO.get(m[1]) or int(m[1])
        return min(ano + n, limite) if n else None
    return None


def _documentos(brutos: list[str]) -> list[uuid.UUID]:
    """Os ids válidos, sem repetição, até o máximo de uma análise."""
    achados = []
    for bruto in brutos:
        try:
            achados.append(uuid.UUID(bruto))
        except ValueError:
            continue
    return list(dict.fromkeys(achados))[:MAX_ANEXOS]


def delimitacao_da_pergunta(
    pergunta: str, contexto: ContextoDaPergunta, hoje: datetime | None = None
) -> Delimitacao:
    """A delimitação de uma investigação nova: o horizonte vai do ano que vem até o ano atual mais
    o horizonte escolhido (ou o intervalo da Nova investigação). Sem prazo escolhido, vale o que a
    pergunta diz e, se ela não diz nada, o padrão. Atores, região, objetivo e anexos, se vieram."""
    ano = (hoje or datetime.now(UTC)).year
    d = contexto.delimitacao or DelimitacaoDaConversa()
    if d.ano is not None:
        fim = d.ano
        inicio = d.inicio if d.inicio is not None else min(ano + 1, fim)
    else:
        inicio = ano + 1
        escrito = None if contexto.horizonte else ano_da_pergunta(pergunta, ano)
        fim = max(escrito or ano + (contexto.horizonte or HORIZONTE_PADRAO), inicio)
    return Delimitacao(
        pergunta=pergunta,
        horizonte={"inicio": inicio, "fim": fim},
        regiao=regioes_do_recorte(d.recorte),
        atores=list(d.atores),
        recorte=(d.recorte or "")[:200].strip() or None,
        objetivo=d.objetivo or None,
        documentos=_documentos(d.documentos),
    )


def evento_sse(evento: dict) -> str:
    """Um evento Server-Sent Events: `data: <json numa linha>` e uma linha em branco."""
    return f"data: {json.dumps(evento, ensure_ascii=False, separators=(',', ':'))}\n\n"
