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
    descricao: str  # para o modelo escolher
    frase: str  # para a pessoa ler: "A critica B"; simétrico, no plural: "A e B cooperam"


_LISTA = (
    Predicado("coopera_com", "cooperacao", True, "cooperam, atuam juntos, se aliam", "cooperam"),
    Predicado(
        "negocia_com", "cooperacao", True, "negociam, dialogam, se reúnem para acordo", "negociam"
    ),
    Predicado(
        "firma_acordo_com", "cooperacao", True, "assinam ou fecham acordo entre si", "fecham acordo"
    ),
    Predicado("apoia", "cooperacao", False, "A apoia, defende ou ajuda B", "apoia"),
    Predicado(
        "compete_com", "competicao", True, "disputam mercado, influência ou posição", "competem"
    ),
    Predicado("critica", "competicao", False, "A critica, condena ou protesta contra B", "critica"),
    Predicado(
        "em_conflito_com",
        "conflito",
        True,
        "estão em guerra, confronto ou disputa aberta",
        "estão em conflito",
    ),
    Predicado("ataca", "conflito", False, "A ataca militarmente ou agride B", "ataca"),
    Predicado(
        "sanciona", "conflito", False, "A impõe sanção, tarifa punitiva ou embargo a B", "sanciona"
    ),
    Predicado("ameaca", "conflito", False, "A ameaça B", "ameaça"),
    Predicado(
        "depende_de",
        "dependencia",
        False,
        "A depende de B (energia, crédito, segurança)",
        "depende de",
    ),
    Predicado(
        "influencia", "influencia", False, "A influencia ou orienta decisões de B", "influencia"
    ),
    Predicado(
        "pressiona", "influencia", False, "A pressiona B a agir ou mudar de posição", "pressiona"
    ),
    Predicado("comercia_com", "fluxo", True, "comércio entre os dois", "fazem comércio"),
    Predicado("exporta_para", "fluxo", False, "A exporta ou vende para B", "exporta para"),
    Predicado(
        "fornece_a",
        "fluxo",
        False,
        "A fornece armas, energia, ajuda ou insumos a B",
        "fornece para",
    ),
    Predicado("investe_em", "fluxo", False, "A investe ou empresta em B", "investe em"),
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


def em_frase(nome: str, origem: str, destino: str) -> str:
    """A relação como se lê: "Brasil critica China", "Brasil e China cooperam"."""
    p = PREDICADOS.get(nome)
    if p is None:  # relação antiga, de antes da lista fechada
        return f"{origem} e {destino}: {nome.replace('_', ' ')}"
    return f"{origem} e {destino} {p.frase}" if p.simetrico else f"{origem} {p.frase} {destino}"


def lista_para_prompt() -> str:
    return "\n".join(f"- {p.nome}: {p.descricao}" for p in _LISTA)
