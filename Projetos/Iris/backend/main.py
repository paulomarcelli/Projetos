"""Ponto de entrada da API: cria a aplicação FastAPI e registra as rotas.

Execução local:  uvicorn backend.main:create_app --factory --reload
(`--factory` evita carregar a configuração só por importar este módulo.)
"""

from __future__ import annotations

import json
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request, Response
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DataError, InterfaceError, OperationalError

from backend import __version__, retencao
from backend.api import (
    routes_auth,
    routes_busca,
    routes_conversa,
    routes_documents,
    routes_fontes,
    routes_grafo,
    routes_health,
    routes_news,
    routes_prospectiva,
)
from backend.api.upload_limit import CorpoGrandeDemais, LimiteDeUpload
from backend.auth import identidade
from backend.auth.origem import ConferenciaDeOrigem
from backend.frontend_estatico import FrontendEstatico
from backend.seguranca import (
    CabecalhosDeSeguranca,
    IpDoProxy,
    hashes_dos_scripts_em_linha,
    politica_de_conteudo,
)
from database.session import build_engine, build_session_factory
from ingestion import errors
from ingestion.storage import Armazenamento, StorageError
from rag import modelos_locais
from shared.config import Settings, get_settings

logger = logging.getLogger(__name__)


def _erro(e: errors.ErroDocumento) -> JSONResponse:
    return JSONResponse(status_code=e.status, content={"detail": e.mensagem, "code": e.codigo})


def _registrar_tratadores(app: FastAPI) -> None:
    """Respostas de erro curtas e fixas: sem caminhos, URLs, stack traces ou mensagens internas."""

    @app.exception_handler(errors.ErroDocumento)
    async def _documento(_: Request, e: errors.ErroDocumento) -> JSONResponse:
        return _erro(e)

    @app.exception_handler(CorpoGrandeDemais)
    async def _grande(_: Request, e: CorpoGrandeDemais) -> Response:
        return Response(e.corpo, status_code=413, media_type="application/json")

    @app.exception_handler(RequestValidationError)
    async def _pedido_invalido(_: Request, e: RequestValidationError) -> Response:
        """O 422 do FastAPI sem o valor recebido: ele devolvia a senha recusada, e um caractere
        Unicode partido fazia a própria resposta falhar (por isso o JSON só com ASCII)."""
        erros = [{k: x[k] for k in ("type", "loc", "msg")} for x in e.errors()]
        corpo = json.dumps({"detail": jsonable_encoder(erros)})
        return Response(corpo, status_code=422, media_type="application/json")

    @app.exception_handler(DataError)
    @app.exception_handler(OverflowError)
    async def _valor_impossivel(_: Request, e: Exception) -> JSONResponse:
        """Caractere nulo, número que não cabe no banco, data fora do calendário."""
        logger.warning("Valor recusado pelo banco (%s)", type(e).__name__)
        return _erro(
            errors.ErroDocumento(
                422, "invalid_value", "O pedido tem um caractere ou um número que não dá para usar."
            )
        )

    @app.exception_handler(StorageError)
    async def _armazenamento(_: Request, e: StorageError) -> JSONResponse:
        logger.error("Falha no armazenamento: %s", e)
        return _erro(errors.armazenamento_indisponivel())

    @app.exception_handler(OperationalError)
    @app.exception_handler(InterfaceError)
    async def _banco(_: Request, e: Exception) -> JSONResponse:
        logger.error("Banco indisponível (%s)", type(e).__name__)
        return _erro(errors.banco_indisponivel())

    @app.exception_handler(Exception)
    async def _inesperado(_: Request, e: Exception) -> JSONResponse:
        logger.exception("Erro inesperado")
        return JSONResponse(
            status_code=500, content={"detail": "Erro interno.", "code": "internal_error"}
        )


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    logging.basicConfig(
        level=settings.log_level, format="%(asctime)s %(levelname)s %(name)s: %(message)s"
    )

    engine = build_engine(settings)  # só prepara o pool; a conexão real é feita sob demanda

    @asynccontextmanager
    async def lifespan(app_: FastAPI) -> AsyncIterator[None]:
        # Revisão jurídica M2: prazo dos IPs e das tentativas de login (backend/retencao.py).
        fabrica = app_.state.session_factory
        parar = (
            retencao.iniciar(fabrica, settings.iris_retencao_ip_dias)
            if fabrica is not None and settings.iris_retencao_automatica
            else None
        )
        if fabrica is not None and settings.rag_aquecer:
            modelos_locais.aquecer(settings)
        yield
        if parar is not None:
            parar.set()
        if engine is not None:
            engine.dispose()

    app = FastAPI(
        title="Projeto Iris",
        version=__version__,
        description=(
            "Plataforma de IA para prospectiva geopolítica e Relações Internacionais. "
            "Fase 2: ingestão de documentos científicos em PDF. "
            "Fase 3: notícias em tempo real com RAG híbrido e GraphRAG. "
            "Fase 6: login (e-mail e senha, Google) com sessão em cookie."
        ),
        lifespan=lifespan,
        # B3 da rev6: o mapa da API fica fechado com login exigido ou em produção.
        **(
            {"docs_url": None, "redoc_url": None, "openapi_url": None}
            if settings.iris_exigir_login or settings.app_env == "production"
            else {}
        ),
    )
    # Estado compartilhado, definido já na criação para funcionar também em testes sem lifespan.
    app.state.settings = settings
    app.state.engine = engine
    app.state.session_factory = build_session_factory(engine) if engine is not None else None
    # Só guarda o caminho; as pastas são criadas no primeiro upload.
    app.state.armazenamento = Armazenamento(settings.storage_dir)

    app.add_middleware(ConferenciaDeOrigem, url_publica=settings.iris_url_publica)
    app.add_middleware(
        LimiteDeUpload,
        caminhos={"/documents/upload"},
        max_bytes=settings.max_upload_bytes,
        max_mb=settings.max_upload_mb,
    )
    # Por fora de tudo (o último adicionado roda primeiro): cabeçalhos em toda resposta, inclusive
    # nas recusas; e, antes deles, o IP real do cliente atrás do proxy.
    app.add_middleware(
        CabecalhosDeSeguranca,
        csp=politica_de_conteudo(hashes_dos_scripts_em_linha(settings.iris_frontend_dist)),
        hsts=settings.iris_cookie_seguro,
    )
    app.add_middleware(IpDoProxy, saltos=settings.iris_proxy_saltos)
    _registrar_tratadores(app)
    app.include_router(routes_health.router)
    # Fase 6: com IRIS_EXIGIR_LOGIN, documentos, notícias, busca e grafo também pedem sessão; com
    # sessão, o que muda estado pede o CSRF. A base de documentos é compartilhada (sem dono).
    login = [Depends(identidade)]
    app.include_router(routes_documents.router, dependencies=login)
    app.include_router(routes_news.router, dependencies=login)
    app.include_router(routes_busca.router, dependencies=login)
    app.include_router(routes_grafo.router, dependencies=login)
    app.include_router(routes_fontes.router, dependencies=login)
    app.include_router(routes_prospectiva.router)
    app.include_router(routes_conversa.router)
    app.include_router(routes_auth.router)
    # Por último: o build do frontend na mesma origem (só se a pasta existir).
    dist = settings.iris_frontend_dist
    if dist is not None and (dist / "index.html").is_file():
        app.mount("/", FrontendEstatico(dist), name="frontend")
    return app
