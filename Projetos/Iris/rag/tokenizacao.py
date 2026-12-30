"""Tokens para o BM25 em português, inglês e espanhol, com os modelos pequenos do spaCy.

Cada texto vira lemas em minúsculas e sem acento ("sanções" → "sancao", "attacked" → "attack"),
sem stopwords, pontuação e espaços. Lematizar faz plural e singular, e formas verbais, casarem;
tirar o acento evita perder "politica" × "política".

- Trechos: tokenizados no idioma da fonte (ou no adivinhado pelas stopwords, se não se sabe).
- Pergunta: tokenizada nos três idiomas e unida, porque não se sabe em que língua está a resposta.
  Termos que não existem na base têm peso zero no BM25.

Sem o modelo do spaCy instalado, cai para palavras simples (minúsculas, sem acento, sem stopwords).
"""

from __future__ import annotations

import logging
import re
from functools import lru_cache

from shared.geografia import sem_acento

logger = logging.getLogger(__name__)

VERSAO = "spacy-lema-1"
MODELOS = {"pt": "pt_core_news_sm", "en": "en_core_web_sm", "es": "es_core_news_sm"}
_DESLIGAR = ["parser", "ner"]
_PALAVRA = re.compile(r"\w+", re.UNICODE)


# As listas do spaCy trazem palavras que são conteúdo em Relações Internacionais ("acuerdo",
# "embargo", "estado", "conselho"…). Elas continuam valendo para a busca.
CONTEUDO_EM_RI = frozenset(
    [
        "acuerdo",
        "embargo",
        "estado",
        "estados",
        "conselho",
        "sistema",
        "relacao",
        "questao",
        "posicao",
        "maioria",
        "maiorias",
        "direita",
        "contra",
        "cuenta",
        "caminho",
        "corrente",
        "numero",
        "numeros",
        "grande",
        "grandes",
    ]
)


@lru_cache
def _stopwords(idioma: str) -> frozenset[str]:
    from importlib import import_module

    modulo = import_module(f"spacy.lang.{idioma}.stop_words")
    return frozenset(sem_acento(p) for p in modulo.STOP_WORDS) - CONTEUDO_EM_RI


@lru_cache
def _nlp(idioma: str):
    try:
        import spacy

        return spacy.load(MODELOS[idioma], disable=_DESLIGAR)
    except (ImportError, OSError):
        logger.warning("Modelo do spaCy para %s indisponível: tokenização simples.", idioma)
        return None


def adivinhar_idioma(texto: str) -> str:
    """O idioma (pt, en, es) com mais stopwords no texto; empate ou nada → 'pt'."""
    palavras = [sem_acento(p) for p in _PALAVRA.findall(texto)]
    contagem = {i: sum(p in _stopwords(i) for p in palavras) for i in ("pt", "es", "en")}
    melhor = max(contagem, key=lambda i: contagem[i])
    return melhor if contagem[melhor] > 0 else "pt"


def _idioma(idioma: str | None, texto: str) -> str:
    curto = (idioma or "").split("-")[0].casefold()
    return curto if curto in MODELOS else adivinhar_idioma(texto)


def _de_doc(doc, idioma: str) -> list[str]:
    paradas = _stopwords(idioma)
    tokens = []
    for t in doc:
        if t.is_punct or t.is_space or sem_acento(t.text) in paradas:
            continue
        lema = sem_acento((t.lemma_ or t.text).strip())
        for parte in _PALAVRA.findall(lema):
            if len(parte) > 1 and parte not in paradas:
                tokens.append(parte)
    return tokens


def _simples(texto: str, idioma: str) -> list[str]:
    paradas = _stopwords(idioma)
    return [
        p
        for p in (sem_acento(x) for x in _PALAVRA.findall(texto))
        if len(p) > 1 and p not in paradas
    ]


def tokenizar(texto: str, idioma: str | None) -> list[str]:
    return tokenizar_documentos([(texto, idioma)])[0]


def tokenizar_documentos(pares: list[tuple[str, str | None]]) -> list[list[str]]:
    """Tokeniza em lote (um `nlp.pipe` por idioma), devolvendo na ordem recebida."""
    saida: list[list[str]] = [[] for _ in pares]
    grupos: dict[str, list[int]] = {}
    for i, (texto, idioma) in enumerate(pares):
        if texto and texto.strip():
            grupos.setdefault(_idioma(idioma, texto), []).append(i)
    for idioma, posicoes in grupos.items():
        nlp = _nlp(idioma)
        textos = [pares[i][0] for i in posicoes]
        if nlp is None:
            resultados = [_simples(t, idioma) for t in textos]
        else:
            resultados = [_de_doc(doc, idioma) for doc in nlp.pipe(textos, batch_size=64)]
        for i, tokens in zip(posicoes, resultados, strict=True):
            saida[i] = tokens
    return saida


def tokens_da_pergunta(pergunta: str) -> list[str]:
    vistos: dict[str, None] = {}
    for idioma in ("pt", "es", "en"):
        for t in tokenizar(pergunta, idioma):
            vistos.setdefault(t, None)
    return list(vistos)


def substantivos(texto: str) -> list[str]:
    """Substantivos, nomes próprios e adjetivos do texto, como estão escritos e na ordem: o que uma
    pergunta tem de assunto, sem os verbos. Sem o modelo do spaCy, todas as palavras de conteúdo."""
    idioma = adivinhar_idioma(texto)
    nlp, paradas = _nlp(idioma), _stopwords(idioma)
    if nlp is None:
        palavras = _PALAVRA.findall(texto)
    else:
        palavras = [t.text for t in nlp(texto) if t.pos_ in ("NOUN", "PROPN", "ADJ")]
    return [p for p in dict.fromkeys(palavras) if p.isalpha() and sem_acento(p) not in paradas]
