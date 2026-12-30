"""Notícias recentes na hora da análise (Fase 7).

Na criação da análise, o buscador sob demanda (`daily_intelligence.sob_demanda`) procura as
notícias da última semana que falam dos atores e do assunto da pergunta (`daily_intelligence.tema`).
Entram no dossiê no máximo `MAX_NOTICIAS`, e só as que citam algum ator da delimitação. De cada uma
fica só o título, um lide de até `MAX_LIDE` caracteres, o veículo, a data e o link, nunca o texto da
matéria.

São contexto marcado ("notícia recente"), não evidência: as afirmações da análise continuam citando
só a base conferível (T e G). Posições oficiais e análises (`fontes_oficiais`) têm lugar guardado e
vão com o tipo. Se nada for relevante, nada entra. Se a busca falhar, a análise segue sem notícias
(falha é caso normal). Nos dois casos, os limites da análise dizem o que houve.

Orçamento: a busca não chama LLM (US$ 0); no prompt, cinco notícias somam no máximo ~2 mil
caracteres (~600 tokens de entrada por etapa).
"""

from __future__ import annotations

import logging
from collections.abc import Callable

from daily_intelligence.relevancia import atores_em
from daily_intelligence.sob_demanda import com_reserva
from daily_intelligence.texto import cortar
from prospective_engine.dossie import cobre
from prospective_engine.esquema import Delimitacao, NoticiaRecente
from shared.esquemas import sem_probabilidade_numerica

logger = logging.getLogger(__name__)

MAX_NOTICIAS = 5
MAX_LIDE = 300
HORAS = 7 * 24
ADERENCIA_MINIMA = 2  # pelo menos um ator ou o assunto do tema no título ou no resumo


def selecionar(
    contexto, delimitacao: Delimitacao, maximo: int = MAX_NOTICIAS
) -> list[NoticiaRecente]:
    saida: list[NoticiaRecente] = []
    atores = list(delimitacao.atores)
    for n in contexto.noticias:
        texto = f"{n.titulo}\n{n.trecho or ''}"
        if n.aderencia < ADERENCIA_MINIMA:
            continue
        citados = set(atores_em(texto))  # também pela capital ou pelo governo ("Pequim")
        if atores and not any(cobre(a, texto) or citados & set(atores_em(a)) for a in atores):
            continue
        if not str(n.url).startswith(("http://", "https://")):
            continue
        if not sem_probabilidade_numerica(texto):  # regra da Iris: nem vinda de manchete
            continue
        lide = cortar(" ".join((n.trecho or "").split()), MAX_LIDE) if n.trecho else None
        if lide and len(lide) > MAX_LIDE:  # `cortar` pode pôr reticências depois do limite
            lide = lide[:MAX_LIDE]
        saida.append(
            NoticiaRecente(
                titulo=n.titulo[:300],
                veiculo=(n.veiculo or "")[:120],
                url=n.url,
                publicada_em=n.publicada_em,
                lide=lide or None,
                tipo=n.tipo,
            )
        )
    return com_reserva(saida, min(maximo, MAX_NOTICIAS))


def buscar_para(
    delimitacao: Delimitacao,
    buscar: Callable | None,
    maximo: int = MAX_NOTICIAS,
) -> tuple[list[NoticiaRecente], str]:
    """Busca e seleciona: as notícias e, se não houver nenhuma, o motivo (`Dossie.sem_noticias`).
    Nunca levanta."""
    if buscar is None or maximo <= 0:
        return [], ""
    tema = " ".join([delimitacao.pergunta, *delimitacao.atores])[:300]
    try:
        contexto = buscar(tema, limite=maximo * 2, horas=HORAS)
        escolhidas = selecionar(contexto, delimitacao, maximo)
    except Exception as erro:
        logger.warning(
            "Notícias recentes indisponíveis (%s); a análise segue sem", type(erro).__name__
        )
        return [], "sem_resposta"
    if escolhidas:
        return escolhidas, ""
    return [], "sem_resposta" if contexto.falhas_de_fonte else "nada"
