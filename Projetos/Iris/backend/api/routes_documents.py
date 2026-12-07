"""Endpoints de documentos (o acervo): PDF, EPUB, HTML, TXT, MD, SRT e VTT.

Acesso (Fase 7 e revisão jurídica A1):
- quem envia (a sessão de login; sem ela, `anonimo@<ip>`) vira o DONO do documento;
- origem (link ou referência) e licença são obrigatórias; licença "não sei" entra em QUARENTENA:
  fora da busca e invisível para os outros até um administrador aprovar
  (`POST /documents/{id}/aprovar`);
- metadados de documento aprovado: qualquer pessoa que entra; texto inteiro (`/pages`) e
  remoção: só o dono ou um administrador (`X-Iris-Admin` = `OPTIMIZER_ADMIN_TOKEN`).
"""

from __future__ import annotations

import uuid
from collections.abc import Iterator
from typing import Annotated

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    Query,
    Request,
    Response,
    UploadFile,
    status,
)
from pydantic import ValidationError
from sqlalchemy.orm import Session

from backend import auth
from backend.api.routes_conversa import admin_dep
from database.models import DocumentStatus, Revisao
from database.session import get_session
from ingestion import errors, service
from ingestion.errors import ErroDocumento
from ingestion.schemas import (
    DocumentoDetalhe,
    DocumentoResumo,
    ErroResposta,
    MetadadosInformados,
    Pagina,
    PaginaResposta,
    UploadResposta,
)
from ingestion.storage import Armazenamento
from rag.base import indexar_documento
from shared.config import Settings

router = APIRouter(prefix="/documents", tags=["documentos"])

ERROS: dict[int | str, dict] = {
    codigo: {"model": ErroResposta} for codigo in (400, 401, 403, 404, 409, 413, 415, 422, 500, 503)
}


def sessao_documentos(request: Request) -> Iterator[Session]:
    if request.app.state.session_factory is None:
        raise errors.banco_nao_configurado()
    yield from get_session(request)


def armazenamento_da_app(request: Request) -> Armazenamento:
    return request.app.state.armazenamento


def settings_da_app(request: Request) -> Settings:
    return request.app.state.settings


def quem_pede(request: Request, admin: Annotated[bool, Depends(admin_dep)]) -> tuple[str, bool]:
    """(quem, é_admin). O administrador (cabeçalho) não precisa de sessão."""
    if admin:
        return "admin", True
    return auth.identidade(request), False


SessaoDep = Annotated[Session, Depends(sessao_documentos)]
QuemDep = Annotated[tuple[str, bool], Depends(quem_pede)]
ArmazenamentoDep = Annotated[Armazenamento, Depends(armazenamento_da_app)]
Limite = Annotated[int, Query(ge=1, le=100, description="Itens por página (1 a 100).")]
Deslocamento = Annotated[int, Query(ge=0, description="Quantos itens pular.")]
CampoTexto = Annotated[str | None, Form()]


def _metadados(**campos: str | None) -> MetadadosInformados:
    """Monta os metadados informados; campo vazio conta como não informado. Origem e licença
    são obrigatórias (acervo)."""
    dados: dict[str, object] = {
        nome: valor.strip() for nome, valor in campos.items() if valor and valor.strip()
    }
    if "authors" in dados:
        dados["authors"] = [a.strip() for a in str(dados["authors"]).split(";") if a.strip()]
    try:
        informados = MetadadosInformados(**dados)
    except ValidationError as erro:
        nomes = set()
        for e in erro.errors():
            if e["loc"]:
                nomes.add(str(e["loc"][0]))
            else:  # validação do modelo inteiro: a mensagem começa com o nome do campo
                nomes.add(str(e.get("msg", "")).removeprefix("Value error, ").split(":", 1)[0])
        raise errors.metadados_invalidos(sorted(nomes)) from None
    faltando = informados.faltando_do_acervo()
    if faltando:
        raise errors.metadados_invalidos(faltando)
    return informados


@router.post(
    "/upload",
    response_model=UploadResposta,
    status_code=status.HTTP_201_CREATED,
    summary="Envia um documento do acervo, extrai o texto e grava os metadados",
    responses={200: {"model": UploadResposta, "description": "Arquivo já existente"}, **ERROS},
)
def upload(
    request: Request,
    response: Response,
    tarefas: BackgroundTasks,
    sessao: SessaoDep,
    armazenamento: ArmazenamentoDep,
    quem: QuemDep,
    file: Annotated[UploadFile, File(description="PDF, EPUB, HTML, TXT, MD, SRT ou VTT.")],
    origin: Annotated[
        str | None, Form(description="Obrigatório: link ou referência de onde veio.")
    ] = None,
    license: Annotated[
        str | None,
        Form(
            description="Obrigatório: dominio_publico, documento_oficial, licenca_aberta ou "
            "nao_sei (fica em quarentena até a aprovação)."
        ),
    ] = None,
    license_name: Annotated[
        str | None, Form(description="Qual licença aberta (com licenca_aberta).")
    ] = None,
    item_type: CampoTexto = None,
    event_date: Annotated[str | None, Form(description="Data do fato: AAAA[-MM[-DD]].")] = None,
    publication_date: Annotated[
        str | None, Form(description="Data da publicação: AAAA[-MM[-DD]].")
    ] = None,
    title: CampoTexto = None,
    authors: Annotated[str | None, Form(description="Autores separados por ';'.")] = None,
    publication_year: CampoTexto = None,
    journal: CampoTexto = None,
    publisher: CampoTexto = None,
    institution: CampoTexto = None,
    doi: CampoTexto = None,
    source_url: CampoTexto = None,
    language: Annotated[str | None, Form(description="Código do idioma: pt, en, es...")] = None,
) -> UploadResposta:
    # Rota síncrona (`def`): o FastAPI a roda numa thread, então a extração não trava o servidor.
    informados = _metadados(
        title=title,
        authors=authors,
        publication_year=publication_year,
        journal=journal,
        publisher=publisher,
        institution=institution,
        doi=doi,
        source_url=source_url,
        language=language,
        origin=origin,
        license=license,
        license_name=license_name,
        item_type=item_type,
        event_date=event_date,
        publication_date=publication_date,
    )
    dono, admin = quem
    documento, duplicado = service.receber_upload(
        sessao,
        armazenamento,
        settings_da_app(request),
        file.file,
        file.filename,
        file.content_type,
        informados,
        dono="admin" if admin else dono,
    )
    if duplicado:
        if not service.pode_ver(documento, dono, admin):
            raise errors.duplicata_em_revisao()
        response.status_code = status.HTTP_200_OK
    elif (
        documento.status == DocumentStatus.COMPLETED.value
        and documento.review_status == Revisao.APROVADO.value
    ):
        # Base única (rag/base.py): o PDF vira fonte e é indexado DEPOIS da resposta, para um PDF
        # grande não segurar o upload. Falha na indexação fica registrada na fonte, não no upload.
        tarefas.add_task(
            indexar_documento,
            request.app.state.session_factory,
            settings_da_app(request),
            documento.id,
        )
    return UploadResposta.de(documento, duplicate=duplicado)


@router.get("", response_model=Pagina[DocumentoResumo], summary="Lista os documentos")
def listar(
    sessao: SessaoDep,
    quem: QuemDep,
    limit: Limite = 20,
    offset: Deslocamento = 0,
    status_filtro: Annotated[DocumentStatus | None, Query(alias="status")] = None,
    review: Annotated[
        Revisao | None, Query(description="aprovado ou quarentena (a fila de revisão).")
    ] = None,
) -> Pagina[DocumentoResumo]:
    itens, total = service.listar(
        sessao, limit, offset, status_filtro, quem=quem[0], admin=quem[1], revisao=review
    )
    return Pagina[DocumentoResumo](
        items=[DocumentoResumo.model_validate(d) for d in itens],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{document_id}",
    response_model=DocumentoDetalhe,
    summary="Detalhes e metadados de um documento",
    responses=ERROS,
)
def detalhe(document_id: uuid.UUID, sessao: SessaoDep, quem: QuemDep) -> DocumentoDetalhe:
    return DocumentoDetalhe.de(service.obter(sessao, document_id, quem=quem[0], admin=quem[1]))


@router.post(
    "/{document_id}/aprovar",
    response_model=DocumentoDetalhe,
    summary="Tira da quarentena (só administrador) e manda para a busca",
    responses=ERROS,
)
def aprovar(
    request: Request,
    tarefas: BackgroundTasks,
    document_id: uuid.UUID,
    sessao: SessaoDep,
    admin: Annotated[bool, Depends(admin_dep)],
) -> DocumentoDetalhe:
    if not admin:
        raise ErroDocumento(403, "forbidden", "Só um administrador aprova documentos.")
    documento = service.aprovar(sessao, document_id, "admin")
    if documento.status == DocumentStatus.COMPLETED.value:
        tarefas.add_task(
            indexar_documento,
            request.app.state.session_factory,
            settings_da_app(request),
            documento.id,
        )
    return DocumentoDetalhe.de(documento)


@router.get(
    "/{document_id}/pages",
    response_model=Pagina[PaginaResposta],
    response_model_exclude_none=False,
    summary="Texto extraído, página por página (só o dono ou um administrador)",
    responses=ERROS,
)
def paginas(
    document_id: uuid.UUID,
    sessao: SessaoDep,
    quem: QuemDep,
    limit: Limite = 20,
    offset: Deslocamento = 0,
    include_raw: Annotated[
        bool, Query(description="Inclui o texto bruto, antes da normalização.")
    ] = False,
) -> Pagina[PaginaResposta]:
    itens, total = service.listar_paginas(
        sessao, document_id, limit, offset, quem=quem[0], admin=quem[1]
    )
    respostas = []
    for p in itens:
        resposta = PaginaResposta.model_validate(p)
        if not include_raw:
            resposta.text_raw = None
        respostas.append(resposta)
    return Pagina[PaginaResposta](items=respostas, total=total, limit=limit, offset=offset)


@router.delete(
    "/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove o documento, suas páginas e o arquivo (só o dono ou um administrador)",
    responses=ERROS,
)
def remover(
    document_id: uuid.UUID, sessao: SessaoDep, armazenamento: ArmazenamentoDep, quem: QuemDep
) -> Response:
    service.remover(sessao, armazenamento, document_id, quem=quem[0], admin=quem[1])
    return Response(status_code=status.HTTP_204_NO_CONTENT)
