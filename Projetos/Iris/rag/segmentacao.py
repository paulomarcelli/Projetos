"""Divide o texto de uma matéria em trechos, guardando a posição de cada um no texto de origem."""

from __future__ import annotations

import hashlib
from dataclasses import dataclass

from langchain_text_splitters import RecursiveCharacterTextSplitter

VERSAO = "rcts-1"  # muda se tamanho, sobreposição ou separadores mudarem (exige reindexar)


@dataclass(frozen=True)
class Trecho:
    ordem: int
    texto: str
    inicio: int
    fim: int

    @property
    def sha256(self) -> str:
        return hashlib.sha256(self.texto.encode("utf-8")).hexdigest()


def texto_da_materia(titulo: str, trecho: str | None) -> str:
    """O que é indexado: título + trecho guardado. O título sozinho também vale (vira um trecho)."""
    return f"{titulo.strip()}\n\n{trecho.strip()}" if trecho and trecho.strip() else titulo.strip()


def segmentar(texto: str, *, tamanho: int = 800, sobreposicao: int = 120) -> list[Trecho]:
    divisor = RecursiveCharacterTextSplitter(
        chunk_size=tamanho,
        chunk_overlap=sobreposicao,
        separators=["\n\n", "\n", ". ", "; ", ", ", " ", ""],
        add_start_index=True,
    )
    trechos = []
    for ordem, doc in enumerate(divisor.create_documents([texto])):
        inicio = doc.metadata["start_index"]
        conteudo = doc.page_content
        if inicio < 0 or texto[inicio : inicio + len(conteudo)] != conteudo:
            # Não deveria acontecer; sem posição confiável o trecho não entra (rastreabilidade).
            continue
        trechos.append(
            Trecho(ordem=ordem, texto=conteudo, inicio=inicio, fim=inicio + len(conteudo))
        )
    return trechos
