"""Endpoints das notícias em tempo real, da busca (RAG híbrido), das perguntas e do grafo.

Com IRIS_EXIGIR_LOGIN, todos pedem sessão. Dois geram custo no provedor de IA: `POST /news/ask`, que
reserva no orçamento de quem pergunta, e `POST /news/collect`, só para o administrador
(`X-Iris-Admin`), porque a extração de relações não é de nenhuma conta.
"""

from __future__ import annotations

import asyncio
import json
import logging
import uuid
from collections.abc import AsyncIterator, Iterator
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session, aliased

from backend.api.routes_fontes import fontes_dep
from daily_intelligence import retencao
from daily_intelligence.pipeline import Coletor, cliente_http
from daily_intelligence.servicos import embeddings_ou_nada, extrator_ou_nada
from daily_intelligence.sob_demanda import BuscadorDeNoticias, TipoDeNoticia
from database.models import GraphCommunity, GraphEntity, GraphRelation, NewsArticle
from database.session import get_session
from graphrag import consulta as grafo_consulta
from graphrag.normalizacao import normalizar
from ingestion import errors
from ingestion.errors import ErroDocumento
from ingestion.schemas import ErroResposta
from optimizer.precos import custo_para_orcamento
from optimizer.token_guard import OrcamentoExcedido
from rag import busca, resposta
from rag.modelos_locais import reranqueador_ou_nada
from shared.config import Settings
from shared.llm.erros import (
    LLMAuthenticationError,
    LLMError,
    LLMRateLimitError,
    LLMUnavailableError,
    traduzir_erro,
)
from shared.llm.langchain import criar_chat
from shared.llm.provedores import SAIDA_PADRAO

logger = logging.getLogger(__name__)

router = APIRouter(tags=["notícias"])
ERROS: dict[int | str, dict] = {c: {"model": ErroResposta} for c in (404, 422, 500, 503)}


def llm_nao_configurado() -> ErroDocumento:
    return ErroDocumento(
        503,
        "llm_not_configured",
        "Configure o provedor de LLM (LLM_PROVIDER e DEEPSEEK_API_KEY, OPENAI_API_KEY ou "
        "CATALYSTS_API_KEY) para usar perguntas com IA.",
    )


def erro_do_llm(erro: LLMError) -> ErroDocumento:
    """Erro do provedor de IA em resposta HTTP, só com a mensagem fixa já traduzida."""
    if isinstance(erro, LLMAuthenticationError):
        return ErroDocumento(502, "llm_auth_failed", str(erro))
    if isinstance(erro, LLMRateLimitError):
        return ErroDocumento(429, "llm_rate_limited", str(erro))
    if isinstance(erro, LLMUnavailableError):
        return ErroDocumento(503, "llm_unavailable", str(erro))
    return ErroDocumento(502, "llm_error", str(erro))


def sessao_dep(request: Request) -> Iterator[Session]:
    if request.app.state.session_factory is None:
        raise errors.banco_nao_configurado()
    yield from get_session(request)


def settings_dep(request: Request) -> Settings:
    return request.app.state.settings


SessaoDep = Annotated[Session, Depends(sessao_dep)]
SettingsDep = Annotated[Settings, Depends(settings_dep)]


# ---------------------------------------------------------------- esquemas de resposta


class Noticia(BaseModel):
    id: uuid.UUID
    titulo: str
    veiculo: str
    url: str
    publicada_em: datetime | None
    coletada_em: datetime
    idioma: str | None
    origem: str
    trecho: str | None
    indexacao: str
    grafo: str

    @classmethod
    def de(cls, a: NewsArticle) -> Noticia:
        return cls(
            id=a.id,
            titulo=a.title,
            veiculo=a.outlet,
            url=a.url,
            publicada_em=a.published_at,
            coletada_em=a.collected_at,
            idioma=a.language,
            origem=a.origin,
            trecho=a.excerpt,
            indexacao=a.index_status,
            grafo=a.graph_status,
        )


class ListaDeNoticias(BaseModel):
    itens: list[Noticia]
    total: int


class TrechoEncontrado(BaseModel):
    chunk_id: int
    article_id: uuid.UUID
    texto: str
    titulo: str
    veiculo: str
    url: str
    publicada_em: datetime | None
    pontuacao: float
    buscas: list[str]


class ResultadoDaBusca(BaseModel):
    modo: str = Field(description="'hibrida' (vetorial + lexical) ou 'lexical' (sem chave de IA).")
    itens: list[TrechoEncontrado]


class Pergunta(BaseModel):
    pergunta: str = Field(min_length=3, max_length=500)
    k: int = Field(default=8, ge=1, le=20)


class FonteDaResposta(BaseModel):
    numero: int
    article_id: uuid.UUID | None = Field(
        description="None quando a matéria já saiu da base e a fonte veio do retrato do grafo."
    )
    titulo: str
    veiculo: str
    url: str
    publicada_em: datetime | None


class RelacaoDaResposta(BaseModel):
    origem: str
    tipo: str
    destino: str
    evidencia: str
    url: str


class RespostaComFontes(BaseModel):
    resposta: str
    fontes: list[FonteDaResposta]
    citadas: list[int]
    relacoes: list[RelacaoDaResposta]
    entidades: list[str]
    citacoes_invalidas_removidas: int
    modo_da_busca: str


class Entidade(BaseModel):
    id: int
    nome: str
    tipo: str
    descricao: str | None
    mencoes: int


class RelacaoDaEntidade(BaseModel):
    origem: str
    tipo: str
    destino: str
    evidencia: str
    article_id: uuid.UUID | None = Field(
        description="Matéria de origem; None para PDF ou para notícia que já saiu da base."
    )
    fonte_id: uuid.UUID | None = None
    tipo_da_fonte: str | None = None
    titulo: str
    veiculo: str
    url: str
    data: datetime | None = None
    assercao: str | None = None
    vigencia: str | None = None


class EntidadeDetalhe(Entidade):
    apelidos: list[str]
    relacoes: list[RelacaoDaEntidade]


class Comunidade(BaseModel):
    id: int
    titulo: str | None
    resumo: str | None
    membros: list[str]


# ---------------------------------------------------------------- notícias


def _data_efetiva():
    return func.coalesce(NewsArticle.published_at, NewsArticle.collected_at)


@router.get("/news", response_model=ListaDeNoticias, responses=ERROS)
def listar(
    sessao: SessaoDep,
    limite: Annotated[int, Query(ge=1, le=100)] = 30,
    deslocamento: Annotated[int, Query(ge=0)] = 0,
    veiculo: Annotated[str | None, Query(max_length=255)] = None,
    desde: datetime | None = None,
) -> ListaDeNoticias:
    filtro = select(NewsArticle)
    if veiculo:
        filtro = filtro.where(NewsArticle.outlet == veiculo.lower())
    if desde:
        filtro = filtro.where(_data_efetiva() >= desde)
    total = sessao.scalar(select(func.count()).select_from(filtro.subquery())) or 0
    itens = sessao.scalars(
        filtro.order_by(_data_efetiva().desc(), NewsArticle.id).limit(limite).offset(deslocamento)
    ).all()
    return ListaDeNoticias(itens=[Noticia.de(a) for a in itens], total=total)


def momento_utc(momento: datetime | None) -> datetime | None:
    """Data sem fuso vale como UTC (o banco guarda com fuso, e as duas não se comparam)."""
    if momento is not None and momento.tzinfo is None:
        return momento.replace(tzinfo=UTC)
    return momento


@router.get(
    "/news/stream",
    responses=ERROS,
    response_class=StreamingResponse,
    summary="Novas notícias em tempo real (Server-Sent Events)",
)
async def tempo_real(
    request: Request,
    intervalo: Annotated[float, Query(ge=2, le=120)] = 10,
    desde: datetime | None = None,
) -> StreamingResponse:
    """Envia `event: noticia` a cada matéria nova (coletada depois de `desde` ou da conexão) e um
    comentário de batimento a cada `intervalo` segundos, para proxies não fecharem a conexão."""
    fabrica = request.app.state.session_factory
    if fabrica is None:
        raise errors.banco_nao_configurado()
    cursor = momento_utc(desde) or datetime.now(UTC)

    def novas(apos: datetime) -> list[NewsArticle]:
        with fabrica() as sessao:
            return list(
                sessao.scalars(
                    select(NewsArticle)
                    .where(NewsArticle.collected_at > apos)
                    .order_by(NewsArticle.collected_at)
                    .limit(100)
                )
            )

    async def eventos() -> AsyncIterator[str]:
        nonlocal cursor
        yield "retry: 5000\n\n"
        while not await request.is_disconnected():
            for artigo in await run_in_threadpool(novas, cursor):
                cursor = max(cursor, artigo.collected_at)
                dados = Noticia.de(artigo).model_dump_json()
                yield f"event: noticia\nid: {artigo.id}\ndata: {dados}\n\n"
            yield ": ok\n\n"
            await asyncio.sleep(intervalo)

    return StreamingResponse(
        eventos(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


class PedidoDeContexto(BaseModel):
    tema: str = Field(
        min_length=3, max_length=500, description="O tema da análise, em texto livre."
    )
    limite: int = Field(default=8, ge=1, le=15)
    horas: int = Field(default=72, ge=1, le=720, description="Só notícias destas últimas horas.")


class NoticiaDoTema(BaseModel):
    titulo: str
    veiculo: str
    url: str
    publicada_em: datetime | None
    idioma: str | None
    origem: str
    trecho: str | None
    origem_do_trecho: str | None
    aderencia: int
    tipo: TipoDeNoticia  # quem fala: imprensa, ator oficial ou centro de análise


class ContextoDeNoticias(BaseModel):
    entidades: list[str]
    palavras: list[str]
    consulta: str | None
    noticias: list[NoticiaDoTema]
    falhas_de_fonte: list[str]
    buscado_em: datetime
    do_cache: bool


def buscador_dep(request: Request) -> BuscadorDeNoticias:
    """Um buscador por aplicação: guarda o cache e respeita o limite de pedidos da GDELT."""
    buscador = getattr(request.app.state, "buscador_de_noticias", None)
    if buscador is None:
        settings = request.app.state.settings
        fontes = fontes_dep() if settings.news_context_use_fontes else None
        buscador = BuscadorDeNoticias(settings, cliente_http(settings), fontes=fontes)
        request.app.state.buscador_de_noticias = buscador
    return buscador


@router.post(
    "/news/context",
    response_model=ContextoDeNoticias,
    responses=ERROS,
    summary="Notícias recentes sobre o tema de uma análise (sob demanda)",
)
def contexto_do_tema(
    corpo: PedidoDeContexto,
    buscador: Annotated[BuscadorDeNoticias, Depends(buscador_dep)],
) -> ContextoDeNoticias:
    """Busca na GDELT, nos feeds RSS e nas fontes oficiais só o pouco que fala do tema.
    Não usa banco nem LLM: é o contexto recente que a análise junta com o RAG dos documentos."""
    c = buscador.buscar(corpo.tema, limite=corpo.limite, horas=corpo.horas)
    return ContextoDeNoticias(
        entidades=list(c.tema.entidades),
        palavras=list(c.tema.palavras),
        consulta=c.consulta,
        noticias=[
            NoticiaDoTema(**{k: v for k, v in n.__dict__.items() if k != "pontos"})
            for n in c.noticias
        ],
        falhas_de_fonte=list(c.falhas_de_fonte),
        buscado_em=c.buscado_em,
        do_cache=c.do_cache,
    )


class TamanhoDaTabela(BaseModel):
    linhas: int
    bytes: int


class Estatisticas(BaseModel):
    """Quanto as notícias ocupam: para acompanhar o crescimento e os limites de retenção."""

    tabelas: dict[str, TamanhoDaTabela]
    bytes_total: int
    trechos_com_vetor: int
    materia_mais_antiga: datetime | None
    dimensao_dos_vetores: int
    relevancia_minima: int
    dias_com_vetor: int
    dias_de_retencao: int


@router.get("/news/stats", response_model=Estatisticas, responses=ERROS)
def estatisticas(sessao: SessaoDep, settings: SettingsDep) -> Estatisticas:
    return Estatisticas(
        **retencao.estatisticas(sessao),
        dimensao_dos_vetores=settings.embedding_dim,
        relevancia_minima=settings.news_relevance_min,
        dias_com_vetor=settings.news_embedding_retention_days,
        dias_de_retencao=settings.news_retention_days,
    )


@router.get("/news/search", response_model=ResultadoDaBusca, responses=ERROS)
def pesquisar(
    sessao: SessaoDep,
    settings: SettingsDep,
    q: Annotated[str, Query(min_length=2, max_length=300)],
    k: Annotated[int, Query(ge=1, le=30)] = 10,
    desde: datetime | None = None,
) -> ResultadoDaBusca:
    embeddings = embeddings_ou_nada(settings)
    resultados = busca.buscar(
        sessao,
        q,
        embeddings=embeddings,
        k=k,
        filtros=busca.Filtros(desde=desde, tipos=("noticia",)),
        reranqueador=reranqueador_ou_nada(settings),
    )
    return ResultadoDaBusca(
        modo="hibrida" if embeddings is not None else "lexical",
        itens=[
            TrechoEncontrado(
                chunk_id=r.chunk_id,
                article_id=r.article_id,
                texto=r.texto,
                titulo=r.titulo,
                veiculo=r.veiculo,
                url=r.url,
                publicada_em=r.publicada_em,
                pontuacao=r.pontuacao,
                buscas=r.origens,
            )
            for r in resultados
        ],
    )


# B6 da revisão: o máximo de uma pergunta, que se reserva no orçamento antes de chamar o modelo.
# Até 20 trechos (~30 mil tokens de entrada, sem acerto de cache) e a saída padrão, no pior preço
# da tabela (o modelo de raciocínio no pico): cerca de US$ 0,048.
RESERVA_DA_PERGUNTA_USD = round(custo_para_orcamento("", "", 0, 30_000, SAIDA_PADRAO), 4)


@router.post("/news/ask", response_model=RespostaComFontes, responses=ERROS)
def perguntar(
    request: Request, sessao: SessaoDep, settings: SettingsDep, corpo: Pergunta
) -> RespostaComFontes:
    """Gasta crédito: reserva `RESERVA_DA_PERGUNTA_USD` no orçamento do usuário (o da sessão; ver
    `backend.auth.identidade`), do IP e global; sem espaço, 429 `budget_exceeded`."""
    from backend.api.routes_conversa import identidade, ip_de, monitor_de, orcamento_de

    usuario = identidade(request)  # antes de tudo: com IRIS_EXIGIR_LOGIN, 401 sem sessão
    if not settings.llm_configured:
        raise llm_nao_configurado()
    fabrica = request.app.state.session_factory
    if fabrica is None:
        raise errors.banco_nao_configurado()
    orcamento = orcamento_de(settings, fabrica)
    try:
        reserva = orcamento.reservar(
            usuario, RESERVA_DA_PERGUNTA_USD, origem="news", ip=ip_de(request)
        )
    except OrcamentoExcedido as erro:
        raise ErroDocumento(429, "budget_exceeded", str(erro)) from None
    try:
        return _responder(
            sessao, settings, corpo, monitor_de(fabrica, usuario, "news", ip_de(request))
        )
    finally:
        try:
            orcamento.liberar(reserva)
        except Exception as erro:  # a reserva vence sozinha
            logger.warning("Não deu para liberar a reserva (%s)", type(erro).__name__)


def _responder(sessao, settings: Settings, corpo: Pergunta, monitor) -> RespostaComFontes:
    embeddings = embeddings_ou_nada(settings)
    # Adaptativa: poucos trechos primeiro (menos tokens no prompt); mais só se faltar evidência.
    resultados = busca.recuperar(
        sessao,
        corpo.pergunta,
        embeddings=embeddings,
        reranqueador=reranqueador_ou_nada(settings),
        filtros=busca.Filtros(tipos=("noticia",)),
        k_inicial=min(settings.rag_k_inicial, corpo.k),
        k_maximo=corpo.k,
        max_por_fonte=settings.rag_max_por_fonte,
    ).resultados
    contexto = grafo_consulta.contexto(
        sessao, corpo.pergunta, chunk_ids=[r.chunk_id for r in resultados]
    )
    try:
        r = resposta.responder(
            corpo.pergunta, resultados, contexto, criar_chat(settings, monitor=monitor)
        )
    except OrcamentoExcedido:
        raise ErroDocumento(
            429, "token_budget_exceeded", "O limite de tokens da IA para este processo acabou."
        ) from None
    except Exception as erro:  # erro do SDK pela LangChain: a mensagem original pode ter a chave
        traduzido = traduzir_erro(erro, "provedor de IA", "LLM_MODEL_RESPOSTA")
        logger.warning("Pergunta falhou no provedor de IA (%s)", type(traduzido).__name__)
        raise erro_do_llm(traduzido) from None
    return RespostaComFontes(
        resposta=r.texto,
        fontes=[
            FonteDaResposta(
                numero=f.numero,
                article_id=f.article_id,
                titulo=f.titulo,
                veiculo=f.veiculo,
                url=f.url,
                publicada_em=f.publicada_em,
            )
            for f in r.fontes
        ],
        citadas=r.citadas,
        relacoes=[
            RelacaoDaResposta(
                origem=x.origem, tipo=x.tipo, destino=x.destino, evidencia=x.evidencia, url=x.url
            )
            for x in contexto.relacoes
        ],
        entidades=contexto.entidades,
        citacoes_invalidas_removidas=r.citacoes_invalidas,
        modo_da_busca="hibrida" if embeddings is not None else "lexical",
    )


@router.post(
    "/news/collect",
    responses=ERROS | {403: ERROS[422]},
    summary="Faz uma rodada de coleta agora (só administrador)",
)
def coletar_agora(
    request: Request,
    settings: SettingsDep,
    x_iris_admin: Annotated[str | None, Header(max_length=200)] = None,
) -> dict:
    from backend.api.routes_conversa import admin_dep

    fabrica = request.app.state.session_factory
    if fabrica is None:
        raise errors.banco_nao_configurado()
    if not admin_dep(request, x_iris_admin):
        raise ErroDocumento(403, "forbidden", "Só um administrador manda coletar notícias.")
    coletor = Coletor(
        settings,
        fabrica,
        embeddings=embeddings_ou_nada(settings),
        extrator=extrator_ou_nada(settings, fabrica),
    )
    relatorio = coletor.executar()
    return json.loads(json.dumps(relatorio.__dict__))


# ---------------------------------------------------------------- grafo


@router.get("/graph/entities", response_model=list[Entidade], responses=ERROS)
def entidades(
    sessao: SessaoDep,
    q: Annotated[str | None, Query(max_length=100)] = None,
    tipo: Annotated[str | None, Query(max_length=30)] = None,
    limite: Annotated[int, Query(ge=1, le=100)] = 30,
) -> list[Entidade]:
    filtro = select(GraphEntity)
    if q:
        filtro = filtro.where(GraphEntity.normalized_name.contains(normalizar(q)))
    if tipo:
        filtro = filtro.where(GraphEntity.kind == tipo)
    linhas = sessao.scalars(
        filtro.order_by(GraphEntity.mention_count.desc(), GraphEntity.id).limit(limite)
    )
    return [
        Entidade(
            id=e.id, nome=e.name, tipo=e.kind, descricao=e.description, mencoes=e.mention_count
        )
        for e in linhas
    ]


@router.get("/graph/entities/{entidade_id}", response_model=EntidadeDetalhe, responses=ERROS)
def entidade(sessao: SessaoDep, entidade_id: int) -> EntidadeDetalhe:
    e = sessao.get(GraphEntity, entidade_id)
    if e is None:
        raise errors.nao_encontrado()
    origem, destino = aliased(GraphEntity), aliased(GraphEntity)
    # Sem juntar news_articles: PDF e notícia apagada pela retenção também aparecem (retrato).
    linhas = sessao.execute(
        select(GraphRelation, origem.name, destino.name)
        .join(origem, origem.id == GraphRelation.source_id)
        .join(destino, destino.id == GraphRelation.target_id)
        .where((GraphRelation.source_id == e.id) | (GraphRelation.target_id == e.id))
        .order_by(GraphRelation.doc_date.desc().nulls_last(), GraphRelation.id.desc())
        .limit(100)
    ).all()
    return EntidadeDetalhe(
        id=e.id,
        nome=e.name,
        tipo=e.kind,
        descricao=e.description,
        mencoes=e.mention_count,
        apelidos=e.aliases or [],
        relacoes=[
            RelacaoDaEntidade(
                origem=o,
                tipo=r.kind,
                destino=d,
                evidencia=r.evidence,
                article_id=r.article_id,
                fonte_id=r.doc_source_id,
                tipo_da_fonte=r.doc_kind,
                titulo=r.doc_title or "",
                veiculo=r.doc_publisher or "",
                url=r.doc_url or "",
                data=r.doc_date,
                assercao=r.assertion,
                vigencia=r.validity,
            )
            for r, o, d in linhas
        ],
    )


@router.get("/graph/communities", response_model=list[Comunidade], responses=ERROS)
def comunidades(sessao: SessaoDep) -> list[Comunidade]:
    todas = sessao.scalars(select(GraphCommunity).order_by(GraphCommunity.id)).all()
    ids = {i for c in todas for i in c.member_ids}
    nomes = (
        dict(
            sessao.execute(
                select(GraphEntity.id, GraphEntity.name).where(GraphEntity.id.in_(ids))
            ).all()
        )
        if ids
        else {}
    )
    return [
        Comunidade(
            id=c.id,
            titulo=c.title,
            resumo=c.summary,
            membros=[nomes[i] for i in c.member_ids if i in nomes],
        )
        for c in todas
    ]
