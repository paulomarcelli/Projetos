"""Cache semântico: a resposta de uma pergunta serve para uma reformulação PRÓXIMA dela, no mesmo
contexto (Fase 5; usado pela conversa).

O contexto (`ContextoSemantico`) junta tarefa, escopo (a investigação), versão do prompt e a
assinatura da base: mudar qualquer um invalida. Dentro do contexto, a pergunta casa com uma
guardada quando:
- com embeddings: cosseno >= LIMIAR_COSSENO;
- sem embeddings: Jaccard das palavras >= LIMIAR_JACCARD. As palavras ficam sem acento, sem
  palavras vazias e cortadas nas 5 primeiras letras ("alteraria" e "alterar" casam), e "cenário A"
  vira o termo `cenario_a`.

É conservador de propósito: um acerto errado entregaria a resposta de outra pergunta. Em caso de
dúvida, não casa (chama o modelo).
"""

from __future__ import annotations

import copy
import math
import re
import threading
import unicodedata
from dataclasses import dataclass
from typing import Protocol

LIMIAR_JACCARD = 0.85
LIMIAR_COSSENO = 0.92
MAX_CANDIDATOS = 200

VAZIAS = frozenset(
    [
        "a",
        "o",
        "as",
        "os",
        "e",
        "é",
        "de",
        "do",
        "da",
        "dos",
        "das",
        "que",
        "qual",
        "quais",
        "como",
        "em",
        "no",
        "na",
        "nos",
        "nas",
        "um",
        "uma",
        "uns",
        "umas",
        "sobre",
        "isso",
        "isto",
        "essa",
        "esse",
        "esses",
        "essas",
        "estes",
        "estas",
        "aquele",
        "aquela",
        "aqueles",
        "aquelas",
        "nisso",
        "devo",
        "deve",
        "devem",
        "devemos",
        "deveria",
        "deveriamos",
        "gente",
        "esta",
        "este",
        "nessa",
        "nesse",
        "neste",
        "nesta",
        "me",
        "eu",
        "voce",
        "voces",
        "se",
        "ha",
        "tem",
        "ter",
        "sao",
        "ser",
        "seria",
        "poderia",
        "pode",
        "podem",
        "podera",
        "iria",
        "vai",
        "ao",
        "aos",
        "muito",
        "ja",
        "entao",
        "the",
        "of",
        "and",
        "to",
        "in",
        "what",
        "which",
        "how",
        "is",
        "are",
        "does",
        "do",
    ]
)
_CENARIO = re.compile(r"\bcen[aá]rios?\s+([ABC])\b", re.I)
_PALAVRA = re.compile(r"[a-z0-9_]+")


@dataclass(frozen=True)
class ContextoSemantico:
    tarefa: str
    escopo: str  # ex.: id da investigação
    versao: str  # versão do prompt/pipeline
    base: str  # assinatura da base de evidências (evidência nova invalida)

    @property
    def chave(self) -> str:
        return "\x1e".join((self.tarefa, self.escopo, self.versao, self.base))


def _sem_acento(texto: str) -> str:
    decomposto = unicodedata.normalize("NFKD", texto)
    return "".join(c for c in decomposto if not unicodedata.combining(c))


def palavras(texto: str) -> set[str]:
    texto = _CENARIO.sub(lambda m: f" cenario_{m.group(1).lower()} ", texto)
    saida = set()
    for p in _PALAVRA.findall(_sem_acento(texto).casefold()):
        if p in VAZIAS:
            continue
        saida.add(p if p.startswith("cenario_") or p.isdigit() else p[:5])
    return saida


def _em_ordem(texto: str) -> list[str]:
    texto = _CENARIO.sub(lambda m: f" cenario_{m.group(1).lower()} ", texto)
    saida: list[str] = []
    for p in _PALAVRA.findall(_sem_acento(texto).casefold()):
        if p in VAZIAS:
            continue
        p = p if p.startswith("cenario_") or p.isdigit() else p[:5]
        if p not in saida:
            saida.append(p)
    return saida


def semelhanca_lexical(a: str, b: str) -> float:
    """Jaccard das palavras; 0 se as palavras em comum aparecem em outra ordem ("a Alemanha
    pressiona a Rússia" não é "a Rússia pressiona a Alemanha")."""
    x, y = palavras(a), palavras(b)
    comuns = x & y
    if [p for p in _em_ordem(a) if p in comuns] != [p for p in _em_ordem(b) if p in comuns]:
        return 0.0
    return len(comuns) / len(x | y) if x | y else 0.0


def cosseno(u: list[float], v: list[float]) -> float:
    nu, nv = math.sqrt(sum(a * a for a in u)), math.sqrt(sum(b * b for b in v))
    if not nu or not nv or len(u) != len(v):
        return 0.0
    return sum(a * b for a, b in zip(u, v, strict=True)) / (nu * nv)


@dataclass
class Entrada:
    pergunta: str
    vetor: list[float] | None
    modelo_do_vetor: str | None
    valor: dict


def melhor(entradas: list[Entrada], pergunta: str, vetor, modelo) -> Entrada | None:
    """A entrada que casa com a pergunta, ou None. Vetores só se comparam do mesmo modelo."""
    achada, maior = None, 0.0
    for e in entradas:
        if vetor is not None and e.vetor is not None and e.modelo_do_vetor == modelo:
            s, limiar = cosseno(vetor, e.vetor), LIMIAR_COSSENO
        else:
            s, limiar = semelhanca_lexical(pergunta, e.pergunta), LIMIAR_JACCARD
        if s >= limiar and s > maior:
            achada, maior = e, s
    return achada


class CacheSemantico(Protocol):
    def buscar(self, contexto: ContextoSemantico, pergunta: str) -> dict | None: ...

    def guardar(self, contexto: ContextoSemantico, pergunta: str, valor: dict) -> None: ...


class _ComVetores:
    def __init__(self, embeddings=None) -> None:
        self.embeddings = embeddings

    def _vetor(self, pergunta: str):
        if self.embeddings is None:
            return None, None
        try:
            return list(self.embeddings.embed_query(pergunta)), getattr(
                self.embeddings, "nome", "sem-nome"
            )
        except Exception:  # sem vetor, cai na comparação de palavras
            return None, None


class CacheSemanticoEmMemoria(_ComVetores):
    def __init__(self, embeddings=None) -> None:
        super().__init__(embeddings)
        self._dados: dict[str, list[Entrada]] = {}
        self._trava = threading.Lock()

    def buscar(self, contexto: ContextoSemantico, pergunta: str) -> dict | None:
        vetor, modelo = self._vetor(pergunta)
        with self._trava:
            entradas = list(self._dados.get(contexto.chave, []))
        e = melhor(entradas, pergunta, vetor, modelo)
        return copy.deepcopy(e.valor) if e else None

    def guardar(self, contexto: ContextoSemantico, pergunta: str, valor: dict) -> None:
        vetor, modelo = self._vetor(pergunta)
        with self._trava:
            lista = self._dados.setdefault(contexto.chave, [])
            lista.append(Entrada(pergunta, vetor, modelo, copy.deepcopy(valor)))
            del lista[:-MAX_CANDIDATOS]
