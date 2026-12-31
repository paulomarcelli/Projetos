"""Geração de uma análise registrada, fora da requisição (tarefa em segundo plano ou CLI).

Lê a delimitação da linha em `gerando`, monta o dossiê (busca híbrida + grafo temporal), chama o
motor com o teto por análise da configuração e grava o resultado. Toda falha vira um código fixo
em `armazenamento.ERROS` (o log só leva o tipo da exceção: a mensagem do SDK pode ter dados).
"""

from __future__ import annotations

import logging
import uuid
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

from daily_intelligence.servicos import embeddings_ou_nada
from database.models import ProspectiveAnalysis
from optimizer.token_guard import OrcamentoExcedido
from prospective_engine import armazenamento
from prospective_engine.dossie import montar
from prospective_engine.esquema import Delimitacao
from prospective_engine.motor import MotorProspectivo
from prospective_engine.noticias_recentes import buscar_para
from prospective_engine.validacao import ErroDeAnalise
from rag.modelos_locais import reranqueador_ou_nada
from shared.config import Settings
from shared.llm.erros import (
    LLMAuthenticationError,
    LLMError,
    LLMRateLimitError,
    LLMSaldoInsuficienteError,
)
from shared.llm.provedores import ClienteLLM

logger = logging.getLogger(__name__)

# Etapa do motor → etapa que a conversa mostra (`Etapa` em frontend/src/types/conversa.ts). A
# "escrita" do motor enxuto acontece dentro da última e não aparece.
ETAPA_NA_CONVERSA = {"estrutura": "atores", "cenarios": "cenarios", "plano": "cenarios"}


def _codigo(erro: Exception) -> str:
    if isinstance(erro, OrcamentoExcedido):
        return "orcamento_excedido"
    if isinstance(erro, ErroDeAnalise):
        return "resposta_invalida"
    if isinstance(erro, LLMError):
        return codigo_do_provedor(erro)
    return "erro_interno"


def codigo_do_provedor(erro: LLMError) -> str:
    """Sem saldo e chave recusada não se resolvem tentando de novo: a pessoa precisa saber."""
    if isinstance(erro, LLMSaldoInsuficienteError):
        return "llm_sem_saldo"
    if isinstance(erro, LLMAuthenticationError):
        return "llm_chave_recusada"
    if isinstance(erro, LLMRateLimitError):
        return "llm_ocupado"
    return "llm_indisponivel"


def executar(
    fabrica,
    settings: Settings,
    ident: uuid.UUID,
    cliente: ClienteLLM,
    *,
    hoje: datetime | None = None,
    progresso: Callable[[str], None] | None = None,
    buscar_noticias: Callable | None = None,
) -> str:
    """Gera e grava a análise `ident`. Devolve o estado final. Nunca levanta.

    `progresso`, se vier, recebe as etapas da conversa: "evidencias" (antes do dossiê), "atores"
    e "cenarios" (no início de cada etapa do motor). `buscar_noticias` (o `buscar` do
    BuscadorDeNoticias) traz as notícias recentes do tema; sem ele, ou se falhar, segue sem."""

    def avisar(etapa: str | None) -> None:
        if progresso is not None and etapa is not None:
            try:
                progresso(etapa)
            except Exception:
                logger.warning("Aviso de progresso falhou (%s)", etapa)

    # Os jornais podem levar segundos para responder: vão sendo lidos enquanto a base é consultada.
    paralelo = ThreadPoolExecutor(max_workers=1, thread_name_prefix="noticias")
    try:
        with fabrica() as sessao:
            linha = sessao.get(ProspectiveAnalysis, ident)
            if linha is None or linha.status != "gerando":
                return linha.status if linha else "inexistente"
            delimitacao = Delimitacao(**linha.scope)
            avisar("evidencias")
            noticias = paralelo.submit(
                buscar_para, delimitacao, buscar_noticias, settings.news_analysis_max
            )
            dossie = montar(
                sessao,
                delimitacao,
                embeddings=embeddings_ou_nada(settings),
                reranqueador=reranqueador_ou_nada(settings),
                hoje=hoje,
            )
        motor = MotorProspectivo(
            cliente, teto_usd=settings.prospective_max_usd, rival=settings.prospective_rival
        )
        geracao = motor.gerar(
            dossie,
            id=ident,
            hoje=hoje,
            ao_iniciar_etapa=lambda e: avisar(ETAPA_NA_CONVERSA.get(e)),
            noticias=noticias.result,
        )
    except Exception as erro:
        codigo = _codigo(erro)
        chamadas = getattr(erro, "chamadas", [])
        if codigo == "erro_interno":
            logger.exception("Análise prospectiva %s falhou (%s)", ident, type(erro).__name__)
        else:
            # O motivo da recusa é uma frase nossa (nunca texto de fonte ou chave).
            motivo = f" ({erro})" if isinstance(erro, ErroDeAnalise) else ""
            logger.warning("Análise prospectiva %s falhou: %s%s", ident, codigo, motivo)
        try:
            armazenamento.falhar(
                fabrica,
                ident,
                codigo,
                chamadas=chamadas,
                custo_usd=sum(c.custo_usd for c in chamadas),
            )
        except Exception:
            logger.exception("Não deu para registrar a falha da análise %s", ident)
        return "falhou"
    finally:
        paralelo.shutdown(wait=False)
    try:
        armazenamento.concluir(fabrica, ident, geracao)
    except Exception as erro:  # B4: "nunca levanta"; a linha não fica presa em `gerando`
        logger.exception("Não deu para gravar a análise %s (%s)", ident, type(erro).__name__)
        try:
            armazenamento.falhar(
                fabrica,
                ident,
                "erro_interno",
                chamadas=geracao.chamadas,
                custo_usd=geracao.custo_usd,
            )
        except Exception:
            logger.exception("Não deu para registrar a falha da análise %s", ident)
        return "falhou"
    return geracao.analise.estado
