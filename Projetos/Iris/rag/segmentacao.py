"""Divide o texto de uma fonte em trechos, guardando a posição de cada um no texto de origem, e
diz o que de cada trecho vai para a busca."""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass

from langchain_text_splitters import RecursiveCharacterTextSplitter

VERSAO = "rcts-1"  # muda se tamanho, sobreposição ou separadores mudarem (exige reindexar)

MINIMO_DE_LETRAS = 20  # "* * * * *", "[71] See p. 120." e título solto não respondem a nada
MARCAS_DE_REFERENCIA = 3
_REFERENCIA = re.compile(
    r"dispon[ií]vel em:|acesso em:|consultado e[mln]|retrieved |archived from|arquivad[oa]|"
    r"archivado|\bdoi:|\bisbn\b|- ↑",
    re.IGNORECASE,
)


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


def texto_para_busca(titulo: str | None, trecho: str) -> str:
    """O texto que a busca lê: o trecho com o título do documento na frente. O trecho nem sempre
    diz de que documento é ("VII. Belgium must be evacuated…"). O texto guardado não muda."""
    titulo = (titulo or "").strip()
    return f"{titulo}\n\n{trecho}" if titulo and not trecho.startswith(titulo) else trecho


def lista_de_referencias(trecho: str) -> bool:
    """O trecho é a bibliografia do documento: cita muita gente e não afirma nada."""
    return len(_REFERENCIA.findall(trecho)) >= MARCAS_DE_REFERENCIA


def serve_para_busca(trecho: str) -> bool:
    """Falso para enfeite, título solto e lista de referências: tomam a vaga de quem responde."""
    letras = sum(c.isalpha() for c in trecho)
    return letras >= MINIMO_DE_LETRAS and not lista_de_referencias(trecho)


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
