"""Persistência das análises prospectivas (tabela `prospective_analyses`, migração 0007).

Ciclo: `criar` (estado `gerando`) → `concluir` (`pronta` ou `evidencia_insuficiente`) ou `falhar`
(`falhou`, com um código fixo). Cada passo é uma transação curta: se o processo morrer no meio da
geração, a linha fica em `gerando`, e quem lê a vê como `falhou` (`tempo_esgotado`) passados
`PRAZO_DA_GERACAO`. Só o dono apaga uma análise (`excluir`).
"""

from __future__ import annotations

import uuid
from dataclasses import asdict
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.orm import Session, load_only

from database.models import ProspectiveAnalysis
from prospective_engine.esquema import VERSAO_DO_MOTOR, Delimitacao
from prospective_engine.motor import Geracao

PRAZO_DA_GERACAO = timedelta(minutes=30)

# Códigos de erro e a mensagem fixa de cada um (nunca o texto interno da exceção).
ERROS = {
    "orcamento_excedido": "O custo máximo da análise passaria do teto configurado.",
    "resposta_invalida": "O modelo não devolveu uma análise válida. Tente de novo.",
    "llm_indisponivel": "O provedor de IA não respondeu. Tente de novo mais tarde.",
    "llm_sem_saldo": "A conta do provedor de IA está sem saldo. Quem cuida deste servidor "
    "precisa recarregar.",
    "llm_chave_recusada": "O provedor de IA recusou a chave deste servidor. Quem cuida dele "
    "precisa conferir a configuração.",
    "llm_ocupado": "O provedor de IA está com pedidos demais agora. Espere um pouco e tente "
    "de novo.",
    "tempo_esgotado": "A geração não terminou no prazo (o processo pode ter sido interrompido).",
    "erro_interno": "Erro interno ao gerar a análise.",
}


def _agora() -> datetime:
    return datetime.now(UTC)


def criar(sessao: Session, delimitacao: Delimitacao, dono: str = "anonimo") -> uuid.UUID:
    """Registra o pedido em `gerando`, com o dono (`X-Iris-Usuario`). Quem chama faz o commit."""
    linha = ProspectiveAnalysis(
        id=uuid.uuid4(),
        owner=dono,
        question=delimitacao.pergunta,
        scope=delimitacao.model_dump(mode="json"),
        status="gerando",
        engine_version=VERSAO_DO_MOTOR,
        models={},
        calls=[],
        cost_usd=0.0,
    )
    sessao.add(linha)
    sessao.flush()
    return linha.id


def _vencida(linha: ProspectiveAnalysis, agora: datetime) -> bool:
    return linha.status == "gerando" and linha.created_at < agora - PRAZO_DA_GERACAO


def obter(sessao: Session, ident: uuid.UUID) -> ProspectiveAnalysis | None:
    """A linha, com `gerando` vencido lido como `falhou` (`tempo_esgotado`), sem gravar."""
    linha = sessao.get(ProspectiveAnalysis, ident)
    if linha is not None and _vencida(linha, _agora()):
        sessao.expunge(linha)
        linha.status, linha.error_code = "falhou", "tempo_esgotado"
    return linha


def listar(
    sessao: Session, *, limite: int, deslocamento: int = 0, dono: str | None = None
) -> list[ProspectiveAnalysis]:
    """As mais recentes; com `dono`, só as dele (None = todas, a visão do admin).

    Traz só as colunas do resumo: a análise inteira (dezenas de KB de JSON por linha) fica no banco,
    e lê-la aqui levanta erro em vez de fazer uma consulta por linha. Para ela, use `obter`."""
    p = ProspectiveAnalysis
    consulta = select(p).options(
        load_only(
            p.id,
            p.owner,
            p.question,
            p.scope,
            p.status,
            p.error_code,
            p.cost_usd,
            p.created_at,
            p.finished_at,
            raiseload=True,
        )
    )
    if dono is not None:
        consulta = consulta.where(ProspectiveAnalysis.owner == dono)
    linhas = list(
        sessao.scalars(
            consulta.order_by(ProspectiveAnalysis.created_at.desc(), ProspectiveAnalysis.id)
            .limit(limite)
            .offset(deslocamento)
        )
    )
    agora = _agora()
    for linha in linhas:
        if _vencida(linha, agora):
            sessao.expunge(linha)
            linha.status, linha.error_code = "falhou", "tempo_esgotado"
    return linhas


def excluir(sessao: Session, ident: uuid.UUID, dono: str) -> bool:
    """Apaga a análise se ela é de `dono` e não está gerando (a vencida pode ser apagada).

    Apagar uma em andamento soltaria a vaga com o modelo ainda rodando. Quem chama faz o commit."""
    p = ProspectiveAnalysis
    apagada = sessao.scalar(
        delete(p)
        .where(
            p.id == ident,
            p.owner == dono,
            or_(p.status != "gerando", p.created_at < _agora() - PRAZO_DA_GERACAO),
        )
        .returning(p.id)
    )
    return apagada is not None


def em_andamento(sessao: Session) -> int:
    """Quantas estão em `gerando` dentro do prazo."""
    return sessao.scalar(
        select(func.count())
        .select_from(ProspectiveAnalysis)
        .where(
            ProspectiveAnalysis.status == "gerando",
            ProspectiveAnalysis.created_at >= _agora() - PRAZO_DA_GERACAO,
        )
    )


def em_curso_igual(
    sessao: Session, delimitacao: Delimitacao, dono: str = "anonimo"
) -> uuid.UUID | None:
    """A análise que `dono` já está gerando com esta mesma delimitação, dentro do prazo."""
    p = ProspectiveAnalysis
    return sessao.scalar(
        select(p.id)
        .where(
            p.owner == dono,
            p.status == "gerando",
            p.created_at >= _agora() - PRAZO_DA_GERACAO,
            p.scope == delimitacao.model_dump(mode="json"),
        )
        .order_by(p.created_at.desc())
        .limit(1)
    )


class AnalisesDemais(Exception):
    """Já há `PROSPECTIVE_MAX_SIMULTANEOUS` análises em `gerando`."""


def registrar_se_houver_vaga(
    sessao: Session, delimitacao: Delimitacao, maximo: int, dono: str = "anonimo"
) -> uuid.UUID:
    """Confere o limite e cria a linha na mesma transação. Para valer sob corrida, quem chama
    precisa segurar uma trava (o `Orcamento.reservar_e` segura a do orçamento)."""
    if em_andamento(sessao) >= maximo:
        raise AnalisesDemais
    return criar(sessao, delimitacao, dono)


def concluir(fabrica, ident: uuid.UUID, geracao: Geracao) -> None:
    a = geracao.analise
    with fabrica() as sessao, sessao.begin():
        sessao.execute(
            update(ProspectiveAnalysis)
            .where(ProspectiveAnalysis.id == ident, ProspectiveAnalysis.status == "gerando")
            .values(
                status=a.estado,
                analysis=a.model_dump(mode="json"),
                engine_version=a.versao_do_motor,
                models=dict(a.modelos),
                calls=[asdict(c) for c in geracao.chamadas],
                cost_usd=geracao.custo_usd,
                error_code=None,
                finished_at=_agora(),
            )
        )


def falhar(fabrica, ident: uuid.UUID, codigo: str, *, chamadas=(), custo_usd: float = 0.0) -> None:
    if codigo not in ERROS:
        codigo = "erro_interno"
    with fabrica() as sessao, sessao.begin():
        sessao.execute(
            update(ProspectiveAnalysis)
            .where(ProspectiveAnalysis.id == ident, ProspectiveAnalysis.status == "gerando")
            .values(
                status="falhou",
                error_code=codigo,
                calls=[asdict(c) for c in chamadas],
                cost_usd=custo_usd,
                finished_at=_agora(),
            )
        )
