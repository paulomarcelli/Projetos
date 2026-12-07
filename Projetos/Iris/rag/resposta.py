"""Resposta a uma pergunta sobre as notícias: trechos do RAG + contexto do GraphRAG, em LCEL.

Integridade:
- sem contexto, não há chamada ao modelo: a resposta diz que não há base nas notícias coletadas;
- cada afirmação deve citar [n]; números de citação inexistentes são removidos e contados;
- inferência marcada como tal; nunca probabilidade numérica (regra do método da Iris).
"""

from __future__ import annotations

import re
import uuid
from dataclasses import dataclass, field
from datetime import datetime

from langchain_core.language_models import BaseChatModel
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate

from graphrag.consulta import ContextoDoGrafo
from rag.busca import Resultado

SEM_BASE = (
    "As notícias coletadas até agora não trazem base para responder a esta pergunta. "
    "Tente outros termos ou aguarde a próxima coleta."
)

PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Você é a Iris, assistente de Relações Internacionais. Responda em português, só com "
            "base nas FONTES numeradas abaixo (trechos de notícias e relações extraídas delas).\n"
            "Regras:\n"
            "- Cite a fonte de cada afirmação com [n] logo depois dela.\n"
            "- Se algo não está nas fontes, diga que as fontes não informam; não complete.\n"
            "- Marque como (inferência) o que for conclusão sua a partir das fontes.\n"
            "- Nunca dê probabilidades em números; use palavras e explique a incerteza.\n"
            "- Seja direto: até 3 parágrafos curtos.",
        ),
        ("human", "FONTES:\n{fontes}\n\nPANORAMA DO GRAFO:\n{panorama}\n\nPERGUNTA: {pergunta}"),
    ]
)

_CITACAO = re.compile(r"\[(\d{1,3})\]")


@dataclass
class Fonte:
    numero: int
    article_id: uuid.UUID | None  # None: matéria que saiu da base; o grafo guardou o retrato
    titulo: str
    veiculo: str
    url: str
    publicada_em: datetime | None
    trechos: list[str] = field(default_factory=list)


@dataclass
class Resposta:
    texto: str
    fontes: list[Fonte]
    citadas: list[int]
    citacoes_invalidas: int = 0
    usou_modelo: bool = False


def montar_fontes(resultados: list[Resultado], grafo: ContextoDoGrafo) -> tuple[list[Fonte], str]:
    """Uma fonte por matéria; trechos do RAG e evidências do grafo entram na mesma matéria."""
    por_artigo: dict[object, Fonte] = {}

    def fonte(aid, titulo, veiculo, url, data) -> Fonte:
        chave = aid if aid is not None else ("retrato", url, titulo)
        if chave not in por_artigo:
            por_artigo[chave] = Fonte(len(por_artigo) + 1, aid, titulo, veiculo, url, data)
        return por_artigo[chave]

    for r in resultados:
        fonte(r.article_id, r.titulo, r.veiculo, r.url, r.publicada_em).trechos.append(r.texto)
    for rel in grafo.relacoes:
        f = fonte(rel.article_id, rel.titulo, rel.veiculo, rel.url, None)
        f.trechos.append(f'Relação: {rel.origem} {rel.tipo} {rel.destino} — "{rel.evidencia}"')

    blocos = []
    for f in por_artigo.values():
        data = f.publicada_em.date().isoformat() if f.publicada_em else "sem data"
        corpo = "\n".join(f"  · {t}" for t in f.trechos)
        blocos.append(f"[{f.numero}] {f.titulo} ({f.veiculo}, {data})\n{corpo}")
    return list(por_artigo.values()), "\n\n".join(blocos)


def limpar_citacoes(texto: str, total: int) -> tuple[str, list[int], int]:
    invalidas = 0
    citadas: set[int] = set()

    def trocar(m: re.Match) -> str:
        nonlocal invalidas
        n = int(m.group(1))
        if 1 <= n <= total:
            citadas.add(n)
            return m.group(0)
        invalidas += 1
        return ""

    return _CITACAO.sub(trocar, texto).strip(), sorted(citadas), invalidas


def responder(
    pergunta: str,
    resultados: list[Resultado],
    grafo: ContextoDoGrafo,
    modelo: BaseChatModel,
) -> Resposta:
    fontes, texto_fontes = montar_fontes(resultados, grafo)
    if not fontes:
        return Resposta(texto=SEM_BASE, fontes=[], citadas=[])
    cadeia = PROMPT | modelo | StrOutputParser()
    bruto = cadeia.invoke(
        {
            "fontes": texto_fontes,
            "panorama": "\n".join(grafo.resumos) or "(sem resumos de comunidade ainda)",
            "pergunta": pergunta,
        }
    )
    texto, citadas, invalidas = limpar_citacoes(bruto, len(fontes))
    return Resposta(
        texto=texto,
        fontes=fontes,
        citadas=citadas,
        citacoes_invalidas=invalidas,
        usou_modelo=True,
    )
