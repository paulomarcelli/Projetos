"""Orquestração da conversa (Fase 5): o fluxo de `EventoDaPergunta` de uma pergunta.

- **Pergunta que abre a investigação** (sem `investigacaoId`): etapas `pergunta` → `evidencias` →
  `atores` → `cenarios` e, ao fim, `{tipo:"resposta", resposta:{tipo:"analise", ...}}`. A análise
  é a mesma do motor prospectivo, gravada em `prospective_analyses`; o frontend a lê em
  `GET /prospective/analyses/{id}?formato=frontend`.
- **Pergunta seguinte** (com `investigacaoId`): etapa `evidencias` e
  `{tipo:"resposta", resposta:{tipo:"complemento", ..., afirmacoes}}`, só a partir da análise.

Antes de gastar, reserva o custo máximo no orçamento do usuário; libera ao terminar. A geração
roda numa thread própria: se a pessoa fechar a página, a análise termina e fica gravada (o que já
foi pago não se perde). Se ela repetir a mesma pergunta enquanto a análise ainda roda (a conexão
caiu, ela tocou em "Tentar de novo"), acompanha a que está em andamento, sem pagar outra. Todo erro
vira `{tipo:"erro", mensagem}` com texto fixo.
"""

from __future__ import annotations

import logging
import queue
import threading
import time
import uuid
from collections.abc import Callable, Iterator
from dataclasses import dataclass
from datetime import datetime

from pydantic import ValidationError

from database.models import ProspectiveAnalysis
from optimizer.cache_semantico import CacheSemantico
from optimizer.orcamento import Orcamento
from optimizer.token_guard import OrcamentoExcedido
from prospective_engine import armazenamento, complemento, servico
from prospective_engine.conversa import PedidoDeConversa, delimitacao_da_pergunta
from prospective_engine.esquema import AnaliseProspectiva
from prospective_engine.validacao import ErroDeAnalise
from shared.config import Settings
from shared.llm.erros import LLMError
from shared.llm.provedores import ClienteLLM

logger = logging.getLogger(__name__)

# Custo máximo de um complemento: até ~15 mil tokens de entrada e 2 mil de saída no flash, no
# preço de pico (US$ 0,0069), com folga para uma segunda tentativa.
RESERVA_DO_COMPLEMENTO_USD = 0.02
ESPERA_MAXIMA_S = 35 * 60  # acima do prazo da geração (30 min): depois disso, a thread se perdeu
CONSULTA_S = 1.0  # de quanto em quanto tempo quem acompanha uma análise olha se ela terminou

MENSAGENS = {
    "llm_nao_configurado": "O provedor de IA não está configurado no servidor.",
    "nao_encontrada": "Investigação não encontrada. Comece uma nova pergunta.",
    "nao_pronta": "Esta investigação não tem uma análise pronta para aprofundar.",
    "ocupado": "Já há análises sendo geradas. Espere uma terminar e tente de novo.",
    "complemento_invalido": "O modelo não devolveu uma resposta válida. Tente reformular.",
    "erro_interno": "Erro interno ao processar a pergunta.",
    "curta": "A pergunta precisa ter pelo menos 10 caracteres.",
    "com_numero": "A Iris não trabalha com probabilidade em número. Reescreva sem a porcentagem.",
    "pedido_invalido": "Confira a pergunta, o horizonte, a região e os atores, e tente de novo.",
    "sem_evidencia": "A base não tem evidência sobre esta pergunta; a Iris não monta cenários.",
}
_FIM = object()
# As etapas que cada análise em andamento neste processo já avisou; sai quando ela termina.
_etapas_em_curso: dict[uuid.UUID, list[str]] = {}


@dataclass
class Servicos:
    fabrica: Callable
    settings: Settings
    criar_cliente: Callable[[], ClienteLLM]
    orcamento: Orcamento
    usuario: str
    cache_semantico: CacheSemantico | None = None
    ip: str | None = None  # M2: o orçamento também limita por IP
    buscar_noticias: Callable | None = None  # Fase 7: notícias recentes do tema


def _etapa(etapa: str, ident: uuid.UUID | None = None) -> dict:
    """Com o id assim que a análise existe: se a conexão cair, a tela a acompanha por ele."""
    evento = {"tipo": "etapa", "etapa": etapa}
    return evento if ident is None else evento | {"investigacaoId": str(ident)}


def _resposta(resposta: dict) -> dict:
    return {"tipo": "resposta", "resposta": resposta}


def _erro(mensagem: str) -> dict:
    return _resposta({"tipo": "erro", "mensagem": mensagem})


def perguntar(
    pedido: PedidoDeConversa, s: Servicos, *, hoje: datetime | None = None
) -> Iterator[dict]:
    """Os eventos da pergunta, na ordem. Nunca levanta: o erro é o último evento."""
    if not s.settings.llm_configured:
        yield _resposta({"tipo": "indisponivel"})
        return
    try:
        if pedido.contexto.investigacao_id:
            yield from _complemento(pedido, s)
        else:
            yield from _investigacao(pedido, s, hoje)
    except Exception as erro:
        logger.exception("Conversa falhou (%s)", type(erro).__name__)
        yield _erro(MENSAGENS["erro_interno"])


def _liberar(s: Servicos, reserva: uuid.UUID) -> None:
    try:
        s.orcamento.liberar(reserva)
    except Exception as erro:  # a reserva vence sozinha em 30 min
        logger.warning("Não deu para liberar a reserva (%s)", type(erro).__name__)


def _investigacao(pedido: PedidoDeConversa, s: Servicos, hoje: datetime | None) -> Iterator[dict]:
    yield _etapa("pergunta")
    try:
        delimitacao = delimitacao_da_pergunta(pedido.pergunta, pedido.contexto, hoje)
    except ValidationError as erro:
        curta = any(e["type"].endswith("too_short") for e in erro.errors())
        numero = any("probabilidade" in e["msg"] for e in erro.errors())
        yield _erro(MENSAGENS["curta" if curta else "com_numero" if numero else "pedido_invalido"])
        return
    with s.fabrica() as sessao:
        em_curso = armazenamento.em_curso_igual(sessao, delimitacao, s.usuario)
    if em_curso is not None:
        yield from _acompanhar(em_curso, s)
        return
    maximo = s.settings.prospective_max_simultaneous
    try:
        reserva, ident = s.orcamento.reservar_e(
            s.usuario,
            s.settings.prospective_max_usd,
            origem="conversa:investigacao",
            ip=s.ip,
            junto=lambda sessao: armazenamento.registrar_se_houver_vaga(
                sessao, delimitacao, maximo, s.usuario
            ),
        )
    except OrcamentoExcedido as erro:
        yield _erro(str(erro))  # texto nosso, fixo, com o limite
        return
    except armazenamento.AnalisesDemais:
        yield _erro(MENSAGENS["ocupado"])
        return
    try:
        cliente = s.criar_cliente()
    except Exception:
        _liberar(s, reserva)
        raise

    fila: queue.Queue = queue.Queue()
    etapas = _etapas_em_curso[ident] = []

    def avisar(etapa: str) -> None:
        etapas.append(etapa)
        fila.put(etapa)

    def trabalhar() -> None:
        try:
            servico.executar(
                s.fabrica,
                s.settings,
                ident,
                cliente,
                hoje=hoje,
                progresso=avisar,
                buscar_noticias=s.buscar_noticias,
            )
        finally:
            _liberar(s, reserva)
            _etapas_em_curso.pop(ident, None)
            fila.put(_FIM)

    threading.Thread(target=trabalhar, name=f"conversa-{ident}", daemon=True).start()
    while True:
        try:
            item = fila.get(timeout=ESPERA_MAXIMA_S)
        except queue.Empty:
            yield _erro(armazenamento.ERROS["tempo_esgotado"])
            return
        if item is _FIM:
            break
        yield _etapa(item, ident)
    yield _desfecho(ident, s)


def _acompanhar(ident: uuid.UUID, s: Servicos) -> Iterator[dict]:
    """Os eventos de uma análise que outro pedido da mesma pessoa começou. A geração vencida
    (30 min) é lida como falha, então a espera sempre acaba."""
    yield _etapa(
        "evidencias", ident
    )  # a primeira de todas; vale também se ela roda noutro processo
    vistas = 1
    while True:
        etapas = _etapas_em_curso.get(ident, [])[vistas:]  # a lista só cresce
        vistas += len(etapas)
        yield from (_etapa(e, ident) for e in etapas)
        with s.fabrica() as sessao:
            linha = armazenamento.obter(sessao, ident)
            if linha is None or linha.status != "gerando":
                break
        time.sleep(CONSULTA_S)
    yield _desfecho(ident, s)


def _desfecho(ident: uuid.UUID, s: Servicos) -> dict:
    """O último evento de uma análise que terminou."""
    with s.fabrica() as sessao:
        linha = armazenamento.obter(sessao, ident)
        if linha is None:  # apagada enquanto alguém a acompanhava
            return _erro(MENSAGENS["nao_encontrada"])
        estado, codigo = linha.status, linha.error_code
        analise = linha.analysis or {}
    if estado == "evidencia_insuficiente" and not analise.get("cenarios"):
        # B1: sem cenários não há o que dizer "prontos"; a síntese da análise diz o que faltou
        return _erro(analise.get("sintese") or MENSAGENS["sem_evidencia"])
    if estado in ("pronta", "evidencia_insuficiente"):
        return _resposta(
            {
                "tipo": "analise",
                "investigacaoId": str(ident),
                "versao": 1,
                "cenarios": "prontos",
                "demonstracao": False,
            }
        )
    return _erro(armazenamento.ERROS.get(codigo or "", armazenamento.ERROS["erro_interno"]))


def _foco(pedido: PedidoDeConversa) -> str | None:
    f = pedido.contexto.foco
    if f is None:
        return None
    return f"{f.tipo} {f.rotulo}" + (f" (cenário {f.cenario})" if f.cenario else "")


def _complemento(pedido: PedidoDeConversa, s: Servicos) -> Iterator[dict]:
    yield _etapa("evidencias")
    try:
        ident = uuid.UUID(pedido.contexto.investigacao_id or "")
    except ValueError:
        yield _erro(MENSAGENS["nao_encontrada"])
        return
    with s.fabrica() as sessao:
        linha: ProspectiveAnalysis | None = armazenamento.obter(sessao, ident)
        if linha is None or linha.owner != s.usuario:  # B3: a de outro "não existe"
            yield _erro(MENSAGENS["nao_encontrada"])
            return
        if linha.status != "pronta" or not linha.analysis:
            yield _erro(MENSAGENS["nao_pronta"])
            return
        analise = AnaliseProspectiva.model_validate(linha.analysis)
    try:
        reserva = s.orcamento.reservar(
            s.usuario, RESERVA_DO_COMPLEMENTO_USD, origem="conversa:complemento", ip=s.ip
        )
    except OrcamentoExcedido as erro:
        yield _erro(str(erro))
        return
    try:
        r = complemento.responder(
            s.criar_cliente(),
            analise,
            pedido.pergunta,
            cache_semantico=s.cache_semantico,
            anteriores=pedido.contexto.anteriores,
            foco=_foco(pedido),
            usuario=s.usuario,
        )
    except ErroDeAnalise:
        yield _erro(MENSAGENS["complemento_invalido"])
        return
    except OrcamentoExcedido:
        yield _erro(armazenamento.ERROS["orcamento_excedido"])
        return
    except LLMError as erro:
        yield _erro(armazenamento.ERROS[servico.codigo_do_provedor(erro)])
        return
    finally:
        _liberar(s, reserva)
    yield _resposta(
        {
            "tipo": "complemento",
            "investigacaoId": str(ident),
            "intencao": r.intencao,
            "demonstracao": False,
            "afirmacoes": r.afirmacoes,
        }
    )
