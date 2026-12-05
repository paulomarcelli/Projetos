"""Predicados fechados do grafo temporal (Fase 3).

O modelo de linguagem escolhe um predicado desta lista; o tipo de relação do mapa (os seis de
`shared.esquemas.TipoDeRelacao`) e a simetria vêm daqui, nunca do modelo. Assim a mesma frase não
vira "cooperação" numa chamada e "influência" na outra.

Simétrico: "A coopera com B" diz o mesmo que "B coopera com A" (no mapa, bidirecional).
Polaridade: +1 aproximação (cooperação, fluxo), -1 atrito (competição, conflito), 0 neutra
(dependência, influência). Serve para achar inversões no tempo (graphrag/mudancas.py).
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Predicado:
    nome: str
    tipo: str  # tipo de relação do mapa
    simetrico: bool
    descricao: str


_LISTA = (
    Predicado("coopera_com", "cooperacao", True, "cooperam, atuam juntos, se aliam"),
    Predicado("negocia_com", "cooperacao", True, "negociam, dialogam, se reúnem para acordo"),
    Predicado("firma_acordo_com", "cooperacao", True, "assinam ou fecham acordo entre si"),
    Predicado("apoia", "cooperacao", False, "A apoia, defende ou ajuda B"),
    Predicado("compete_com", "competicao", True, "disputam mercado, influência ou posição"),
    Predicado("critica", "competicao", False, "A critica, condena ou protesta contra B"),
    Predicado("em_conflito_com", "conflito", True, "estão em guerra, confronto ou disputa aberta"),
    Predicado("ataca", "conflito", False, "A ataca militarmente ou agride B"),
    Predicado("sanciona", "conflito", False, "A impõe sanção, tarifa punitiva ou embargo a B"),
    Predicado("ameaca", "conflito", False, "A ameaça B"),
    Predicado("depende_de", "dependencia", False, "A depende de B (energia, crédito, segurança)"),
    Predicado("influencia", "influencia", False, "A influencia ou orienta decisões de B"),
    Predicado("pressiona", "influencia", False, "A pressiona B a agir ou mudar de posição"),
    Predicado("comercia_com", "fluxo", True, "comércio entre os dois"),
    Predicado("exporta_para", "fluxo", False, "A exporta ou vende para B"),
    Predicado("fornece_a", "fluxo", False, "A fornece armas, energia, ajuda ou insumos a B"),
    Predicado("investe_em", "fluxo", False, "A investe ou empresta em B"),
)

PREDICADOS: dict[str, Predicado] = {p.nome: p for p in _LISTA}

_POLARIDADE = {
    "cooperacao": 1,
    "fluxo": 1,
    "dependencia": 0,
    "influencia": 0,
    "competicao": -1,
    "conflito": -1,
}


def predicado(nome: str) -> Predicado:
    """O predicado pelo nome; KeyError se não está na lista fechada."""
    return PREDICADOS[nome]


def polaridade(tipo: str) -> int:
    return _POLARIDADE[tipo]


def lista_para_prompt() -> str:
    return "\n".join(f"- {p.nome}: {p.descricao}" for p in _LISTA)
