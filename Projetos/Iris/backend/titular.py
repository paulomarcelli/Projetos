"""Direitos do titular (revisão jurídica M3; LGPD, art. 18): ver/exportar e apagar os dados.

- `exportar`: conta (sem hash de senha nem tokens), sessões, análises, documentos enviados,
  eventos do Monitor e reservas de orçamento. As conversas não são guardadas no servidor.
- `apagar`: remove a conta, as sessões e as análises; tira a pessoa dos eventos e reservas
  (`user_id` = "excluido", IP vazio: o custo agregado fica, sem identificar ninguém); apaga as
  tentativas de login do e-mail; e, nos documentos enviados, tira o dono (o acervo é compartilhado
  e o conteúdo não é dado pessoal) ou, se pedido, apaga os documentos.
"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import delete, select, update

from database.models import (
    AuthAttempt,
    Document,
    OptimizerEvent,
    OptimizerReservation,
    ProspectiveAnalysis,
    User,
    UserSession,
)
from ingestion import service

EXCLUIDO = "excluido"


def _iso(valor):
    return valor.isoformat() if isinstance(valor, datetime) else valor


def exportar(fabrica, usuario_id) -> dict:
    with fabrica() as s:
        u = s.get(User, usuario_id)
        dono = u.dono
        sessoes = s.scalars(select(UserSession).where(UserSession.user_id == u.id)).all()
        analises = s.scalars(
            select(ProspectiveAnalysis)
            .where(ProspectiveAnalysis.owner == dono)
            .order_by(ProspectiveAnalysis.created_at)
        ).all()
        documentos = s.scalars(
            select(Document).where(Document.owner == dono).order_by(Document.created_at)
        ).all()
        eventos = s.scalars(
            select(OptimizerEvent).where(OptimizerEvent.user_id == dono).order_by(OptimizerEvent.at)
        ).all()
        reservas = s.scalars(
            select(OptimizerReservation).where(OptimizerReservation.user_id == dono)
        ).all()
        return {
            "exportado_em": datetime.now(UTC).isoformat(),
            "conta": {
                "id": str(u.id),
                "nome": u.name,
                "email": u.email,
                "email_confirmado": u.email_verified,
                "entra_com_google": u.google_sub is not None,
                "senha_definida": u.password_hash is not None,
                "criada_em": _iso(u.created_at),
            },
            "sessoes": [
                {"criada_em": _iso(x.created_at), "vence_em": _iso(x.expires_at), "ip": x.ip}
                for x in sessoes
            ],
            "analises": [
                {
                    "id": str(a.id),
                    "question": a.question,
                    "status": a.status,
                    "scope": a.scope,
                    "analysis": a.analysis,
                    "cost_usd": a.cost_usd,
                    "created_at": _iso(a.created_at),
                    "finished_at": _iso(a.finished_at),
                }
                for a in analises
            ],
            "documentos": [
                {
                    "id": str(d.id),
                    "original_filename": d.original_filename,
                    "title": d.title,
                    "mime_type": d.mime_type,
                    "origin": d.origin,
                    "license": d.license,
                    "review_status": d.review_status,
                    "created_at": _iso(d.created_at),
                }
                for d in documentos
            ],
            "eventos": [
                {
                    "at": _iso(e.at),
                    "task": e.task,
                    "model": e.model,
                    "input_tokens": e.input_tokens,
                    "output_tokens": e.output_tokens,
                    "cost_usd": e.cost_usd,
                    "origin": e.origin,
                    "ip": e.ip,
                }
                for e in eventos
            ],
            "reservas": [
                {
                    "created_at": _iso(r.created_at),
                    "amount_usd": r.amount_usd,
                    "origin": r.origin,
                    "ip": r.ip,
                }
                for r in reservas
            ],
            "conversas": {
                "guardadas": False,
                "nota": "As conversas não são guardadas no servidor; só as análises geradas.",
            },
        }


def apagar(fabrica, armazenamento, usuario_id, chave_do_email: str, *, documentos: bool) -> dict:
    with fabrica() as s:
        dono = s.get(User, usuario_id).dono
        ids = s.scalars(select(Document.id).where(Document.owner == dono)).all()
    apagados = 0
    if documentos:
        for doc_id in ids:
            with fabrica() as s:
                service.remover(s, armazenamento, doc_id)  # trava, lixeira e arquivo
                apagados += 1
    with fabrica() as s, s.begin():
        s.execute(update(Document).where(Document.owner == dono).values(owner=None))
        s.execute(delete(ProspectiveAnalysis).where(ProspectiveAnalysis.owner == dono))
        s.execute(
            update(OptimizerEvent)
            .where(OptimizerEvent.user_id == dono)
            .values(user_id=EXCLUIDO, ip="")
        )
        s.execute(
            update(OptimizerReservation)
            .where(OptimizerReservation.user_id == dono)
            .values(user_id=EXCLUIDO, ip="")
        )
        s.execute(delete(AuthAttempt).where(AuthAttempt.email_sha256 == chave_do_email))
        s.execute(delete(User).where(User.id == usuario_id))  # as sessões saem em cascata
    return {"documentos_apagados": apagados, "documentos_mantidos": len(ids) - apagados}
