"""Extração de entidades e relações com LLM, por saída estruturada (`with_structured_output`).

Validação depois do modelo (o modelo pode errar; o grafo não pode mentir):
- relação só entra se origem e destino estão entre as entidades extraídas;
- relação só entra se a evidência é uma citação que existe no trecho;
- relação de uma entidade com ela mesma é descartada.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from langchain_core.language_models import BaseChatModel
from langchain_core.prompts import ChatPromptTemplate

from graphrag.esquema import TIPOS_ENTIDADE, TIPOS_RELACAO, Extracao
from graphrag.normalizacao import evidencia_no_texto, normalizar

VERSAO_DO_PROMPT = "grafo-1"

PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Você extrai um grafo de conhecimento de Relações Internacionais a partir de UM trecho "
            "de notícia.\n"
            "Regras:\n"
            "- Use só o que o trecho afirma. Não complete com conhecimento próprio.\n"
            "- Tipos de entidade: {tipos_entidade}.\n"
            "- Tipos de relação: {tipos_relacao}.\n"
            "- Cada relação precisa de `evidencia`: citação literal e curta copiada do trecho.\n"
            "- Se o trecho não afirma relações, devolva listas vazias.\n"
            "- Mantenha os nomes no idioma do trecho.",
        ),
        ("human", "Título da matéria: {titulo}\n\nTrecho:\n{trecho}"),
    ]
)


@dataclass
class Descartes:
    sem_entidade: int = 0
    sem_evidencia: int = 0
    reflexiva: int = 0


def validar(extracao: Extracao, trecho: str) -> tuple[Extracao, Descartes]:
    descartes = Descartes()
    entidades = {}
    for e in extracao.entidades:
        chave = normalizar(e.nome)
        if chave and chave not in entidades:
            entidades[chave] = e
    relacoes = []
    for r in extracao.relacoes:
        origem, destino = normalizar(r.origem), normalizar(r.destino)
        if origem not in entidades or destino not in entidades:
            descartes.sem_entidade += 1
        elif origem == destino:
            descartes.reflexiva += 1
        elif not evidencia_no_texto(r.evidencia, trecho):
            descartes.sem_evidencia += 1
        else:
            relacoes.append(r)
    return Extracao(entidades=list(entidades.values()), relacoes=relacoes), descartes


class ExtratorDeGrafo:
    """`estruturar` recebe as variáveis do prompt e devolve `Extracao` (injetável nos testes)."""

    def __init__(self, estruturar: Callable[[dict], Extracao], *, nome: str) -> None:
        self._estruturar = estruturar
        self.nome = f"{nome}/{VERSAO_DO_PROMPT}"

    @classmethod
    def com_modelo(cls, modelo: BaseChatModel, *, nome_do_modelo: str) -> ExtratorDeGrafo:
        cadeia = PROMPT | modelo.with_structured_output(Extracao)
        return cls(cadeia.invoke, nome=nome_do_modelo)

    def extrair(self, *, titulo: str, trecho: str) -> tuple[Extracao, Descartes]:
        bruta = self._estruturar(
            {
                "titulo": titulo,
                "trecho": trecho,
                "tipos_entidade": ", ".join(TIPOS_ENTIDADE),
                "tipos_relacao": ", ".join(TIPOS_RELACAO),
            }
        )
        return validar(bruta, trecho)
