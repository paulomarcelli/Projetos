"""Base documental única: registra PDFs e notícias como fontes e indexa os trechos de forma
incremental.

Níveis da base (ver shared/esquemas.NivelDaBase):
- original: trechos literais da página do PDF ou do título+trecho da matéria, com posição exata.
  O banco impede alterá-los (gatilho da migração 0004). Mudou a fonte ou o pipeline, os trechos
  são conciliados: o que tem o mesmo texto na mesma posição mantém o id (o grafo aponta para ele);
  o resto é apagado ou inserido.
- sintetico: reservado para textos derivados (resumo, tradução) com `derived_from` e `generator`.
- semantico: vetores em `chunk_embeddings` (e, depois, entidades e relações do grafo).

Incremental (nada é refeito à toa):
1. `content_sha256` (hash do texto original inteiro) + `pipeline_version` iguais aos gravados e
   trechos presentes → os trechos ficam como estão.
2. Vetor existe para (trecho, modelo) → não é recalculado.
3. Outro trecho com o MESMO texto (mesmo `text_sha256`) já tem vetor desse modelo → o vetor é
   copiado (cache), sem passar pelo modelo.

Texto de fonte externa é dado, nunca instrução: aqui ele só é cortado, medido e vetorizado.
"""

from __future__ import annotations

import logging
import uuid
from collections import Counter
from dataclasses import dataclass, field
from datetime import UTC, datetime

from langchain_core.embeddings import Embeddings
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from database.models import (
    AcervoItem,
    AcervoPart,
    ChunkEmbedding,
    Document,
    DocumentPage,
    DocumentStatus,
    EtapaStatus,
    NewsArticle,
    Source,
    SourceChunk,
    SourceKind,
)
from optimizer.cache import hash_do_conteudo
from rag.segmentacao import VERSAO as VERSAO_DO_SEGMENTADOR
from rag.segmentacao import segmentar, texto_da_materia
from rag.temas import detectar_temas
from rag.tokenizacao import VERSAO as VERSAO_DO_TOKENIZADOR
from rag.tokenizacao import tokenizar_documentos
from shared.geografia import detectar_paises, regioes_de

logger = logging.getLogger(__name__)

# Muda quando segmentação, tokenização ou extração de metadados mudam (força reindexar trechos).
VERSAO_DO_PIPELINE = f"base-1/{VERSAO_DO_SEGMENTADOR}/{VERSAO_DO_TOKENIZADOR}"
VERSAO_DOS_VETORES = "vetores-1"  # muda se o texto enviado ao modelo de embedding mudar


class DimensaoIncompativel(ValueError):
    pass


@dataclass
class ResultadoDaIndexacao:
    fonte_id: uuid.UUID
    trechos: list[SourceChunk] = field(default_factory=list)
    trechos_recriados: bool = False
    trechos_apagados: int = 0  # o grafo desses trechos precisa ser extraído de novo
    vetores_calculados: int = 0
    vetores_do_cache: int = 0
    vetores_existentes: int = 0


# ---------------------------------------------------------------- registro


def _idioma_curto(idioma: str | None) -> str | None:
    """'pt-BR' → 'pt'; 'Portuguese' (GDELT) → 'pt'. Desconhecido fica como veio."""
    if not idioma:
        return None
    nomes = {"portuguese": "pt", "english": "en", "spanish": "es"}
    valor = idioma.strip()
    return nomes.get(valor.casefold(), valor.split("-")[0].casefold()[:35])


def registrar_noticia(sessao: Session, artigo: NewsArticle) -> Source:
    """Cria (ou atualiza os metadados de) a fonte da matéria. Mesmo id da matéria."""
    fonte = sessao.get(Source, artigo.id)
    if fonte is None:
        fonte = Source(
            id=artigo.id,
            kind=SourceKind.NOTICIA.value,
            news_article_id=artigo.id,
            index_status=EtapaStatus.PENDENTE.value,
            authors=[],
            countries=[],
            regions=[],
            themes=[],
        )
        sessao.add(fonte)
    fonte.title = artigo.title
    fonte.url = artigo.url
    fonte.publisher = artigo.outlet
    fonte.published_at = artigo.published_at
    fonte.date_precision = "dia" if artigo.published_at else None
    fonte.language = _idioma_curto(artigo.language)
    sessao.flush()
    return fonte


def registrar_documento(sessao: Session, documento: Document) -> Source | None:
    """Fonte de um PDF processado. Documento que não terminou (ou falhou) não entra."""
    if documento.status != DocumentStatus.COMPLETED.value:
        return None
    fonte = sessao.get(Source, documento.id)
    if fonte is None:
        fonte = Source(
            id=documento.id,
            kind=SourceKind.PDF.value,
            document_id=documento.id,
            index_status=EtapaStatus.PENDENTE.value,
            countries=[],
            regions=[],
            themes=[],
        )
        sessao.add(fonte)
    fonte.title = documento.title or documento.original_filename
    fonte.url = documento.source_url
    fonte.publisher = documento.journal or documento.publisher or documento.institution
    fonte.authors = list(documento.authors or [])
    if documento.publication_year:
        # Só o ano é conhecido: 1º de janeiro, com a precisão dita explicitamente.
        fonte.published_at = datetime(documento.publication_year, 1, 1, tzinfo=UTC)
        fonte.date_precision = "ano"
    else:
        fonte.published_at, fonte.date_precision = None, None
    fonte.language = _idioma_curto(documento.language)
    sessao.flush()
    return fonte


def _data_parcial(valor: str | None) -> tuple[datetime | None, str | None]:
    """'AAAA', 'AAAA-MM' ou 'AAAA-MM-DD' → (data, precisão), sem inventar o que falta."""
    if not valor:
        return None, None
    partes = [int(x) for x in valor.split("-")]
    precisao = {1: "ano", 2: "mes", 3: "dia"}[len(partes)]
    ano, mes, dia = (partes + [1, 1])[:3]
    return datetime(ano, mes, dia, tzinfo=UTC), precisao


def registrar_item_do_acervo(sessao: Session, item: AcervoItem) -> Source:
    """Fonte de um item do acervo (mesmo id do item). A data da fonte é a da publicação; a do
    fato fica no item."""
    fonte = sessao.get(Source, item.id)
    if fonte is None:
        fonte = Source(
            id=item.id,
            kind=SourceKind.ACERVO.value,
            acervo_item_id=item.id,
            index_status=EtapaStatus.PENDENTE.value,
            countries=[],
            regions=[],
            themes=[],
        )
        sessao.add(fonte)
    fonte.title = item.titulo
    fonte.url = item.origem
    fonte.publisher = item.veiculo
    fonte.authors = list(item.autores or [])
    fonte.published_at, fonte.date_precision = _data_parcial(item.data_publicacao or item.data_fato)
    fonte.language = _idioma_curto(item.idioma)
    sessao.flush()
    return fonte


# ---------------------------------------------------------------- texto original


def _partes_originais(sessao: Session, fonte: Source) -> list[tuple[int | None, str]]:
    """[(página, texto)] do nível original. Notícia: uma parte só (título + trecho guardado)."""
    if fonte.kind == SourceKind.NOTICIA.value:
        artigo = sessao.get(NewsArticle, fonte.news_article_id)
        return [(None, texto_da_materia(artigo.title, artigo.excerpt))] if artigo else []
    if fonte.kind == SourceKind.ACERVO.value:
        partes = sessao.scalars(
            select(AcervoPart)
            .where(AcervoPart.item_id == fonte.acervo_item_id)
            .order_by(AcervoPart.ordinal)
        )
        return [(p.page_number, p.text) for p in partes if p.text.strip()]
    paginas = sessao.scalars(
        select(DocumentPage)
        .where(DocumentPage.document_id == fonte.document_id, DocumentPage.has_text.is_(True))
        .order_by(DocumentPage.page_number)
    )
    return [(p.page_number, p.text) for p in paginas if p.text.strip()]


def _recriar_trechos(sessao: Session, fonte: Source, partes) -> tuple[list[SourceChunk], int]:
    """Concilia os trechos originais com o texto atual, sem trocar ids à toa.

    Trecho com o mesmo texto na mesma posição (página, início, fim) é mantido: o id não muda e as
    menções e relações do grafo (que apontam para ele, com CASCADE) e o vetor continuam valendo. Só
    os campos derivados (tokens, países, versões, ordem) são atualizados, o que o gatilho de
    imutabilidade permite. Trecho que não existe mais é apagado; trecho novo é inserido.
    Devolve os trechos e quantos foram apagados (as menções do grafo saem junto, em cascata; as
    relações ficam, com o retrato da fonte).
    """
    antigos = {
        (t.page_number, t.start_char, t.end_char, t.text_sha256): t
        for t in sessao.scalars(
            select(SourceChunk).where(
                SourceChunk.source_id == fonte.id, SourceChunk.level == "original"
            )
        )
    }
    desejados: list[tuple[int | None, object]] = [
        (pagina, t) for pagina, texto in partes for t in segmentar(texto)
    ]
    mantidos = {
        chave: antigos[chave]
        for chave in ((pg, t.inicio, t.fim, t.sha256) for pg, t in desejados)
        if chave in antigos
    }
    sobras = [t.id for chave, t in antigos.items() if chave not in mantidos]
    if sobras:
        sessao.execute(delete(SourceChunk).where(SourceChunk.id.in_(sobras)))
    # A ordem pode mudar: ordinais provisórios negativos evitam colidir com a restrição única.
    for i, t in enumerate(mantidos.values()):
        t.ordinal = -(i + 1)
    sessao.flush()

    linhas: list[SourceChunk] = []
    for ordem, (pagina, t) in enumerate(desejados):
        linha = mantidos.get((pagina, t.inicio, t.fim, t.sha256))
        if linha is None:
            linha = SourceChunk(
                source_id=fonte.id,
                level="original",
                page_number=pagina,
                text=t.texto,
                start_char=t.inicio,
                end_char=t.fim,
                text_sha256=t.sha256,
            )
            sessao.add(linha)
        linha.ordinal = ordem
        linha.splitter_version = VERSAO_DO_SEGMENTADOR
        linha.language = fonte.language
        linha.countries = detectar_paises(t.texto)
        linhas.append(linha)
    for linha, tokens in zip(
        linhas, tokenizar_documentos([(c.text, c.language) for c in linhas]), strict=True
    ):
        linha.bm25_tokens = tokens
        linha.tokenizer_version = VERSAO_DO_TOKENIZADOR
    sessao.flush()
    return linhas, len(sobras)


def _metadados_da_fonte(fonte: Source, trechos: list[SourceChunk]) -> None:
    contagem = Counter(p for t in trechos for p in t.countries)
    for p in detectar_paises(fonte.title):  # o título pesa mais
        contagem[p] += 3
    fonte.countries = [p for p, _ in contagem.most_common()]
    fonte.regions = regioes_de(fonte.countries)
    fonte.themes = detectar_temas(" ".join([fonte.title, *(t.text for t in trechos)]))


# ---------------------------------------------------------------- vetores


def _vetorizar(
    sessao: Session,
    trechos: list[SourceChunk],
    embeddings: Embeddings,
    *,
    modelo: str,
    dimensao: int,
    resultado: ResultadoDaIndexacao,
    anteriores: dict[str, list[float]] | None = None,
) -> None:
    from database.models import DIMENSAO_DOS_VETORES

    if dimensao != DIMENSAO_DOS_VETORES:
        raise DimensaoIncompativel(
            f"EMBEDDING_DIM={dimensao}, mas a coluna do banco tem {DIMENSAO_DOS_VETORES}."
        )
    ids = [t.id for t in trechos]
    ja_tem = set(
        sessao.scalars(
            select(ChunkEmbedding.chunk_id).where(
                ChunkEmbedding.chunk_id.in_(ids), ChunkEmbedding.model == modelo
            )
        )
    )
    faltam = [t for t in trechos if t.id not in ja_tem]
    resultado.vetores_existentes += len(trechos) - len(faltam)
    if not faltam:
        return

    # Cache: o mesmo texto já vetorizado por este modelo (em qualquer fonte) é reaproveitado.
    hashes = {t.text_sha256 for t in faltam}
    do_cache: dict[str, list[float]] = {h: v for h, v in (anteriores or {}).items() if h in hashes}
    for sha, vetor in sessao.execute(
        select(ChunkEmbedding.text_sha256, ChunkEmbedding.embedding).where(
            ChunkEmbedding.text_sha256.in_(hashes),
            ChunkEmbedding.model == modelo,
            ChunkEmbedding.pipeline_version == VERSAO_DOS_VETORES,
        )
    ):
        do_cache.setdefault(sha, list(vetor))

    calcular = [t for t in faltam if t.text_sha256 not in do_cache]
    textos_unicos = list(dict.fromkeys(t.text for t in calcular))
    novos = dict(zip(textos_unicos, embeddings.embed_documents(textos_unicos), strict=True))
    if any(len(v) != dimensao for v in novos.values()):
        raise DimensaoIncompativel("O modelo devolveu vetores de outra dimensão.")

    for t in faltam:
        if t.text_sha256 in do_cache:
            vetor = do_cache[t.text_sha256]
            resultado.vetores_do_cache += 1
        else:
            vetor = novos[t.text]
            resultado.vetores_calculados += 1
        sessao.add(
            ChunkEmbedding(
                chunk_id=t.id,
                model=modelo,
                dim=dimensao,
                embedding=vetor,
                text_sha256=t.text_sha256,
                pipeline_version=VERSAO_DOS_VETORES,
            )
        )
    sessao.flush()


# ---------------------------------------------------------------- indexação


def indexar_fonte(
    sessao: Session,
    fonte: Source,
    embeddings: Embeddings | None,
    *,
    modelo: str,
    dimensao: int,
    forcar: bool = False,
) -> ResultadoDaIndexacao:
    """Trechos (se o texto ou o pipeline mudaram) e vetores que faltam. Quem chama faz o commit.

    Sem `embeddings` (desligados), os trechos entram só no BM25 e a fonte fica `skipped`.
    """
    resultado = ResultadoDaIndexacao(fonte_id=fonte.id)
    partes = _partes_originais(sessao, fonte)
    sha = hash_do_conteudo([[p, t] for p, t in partes])
    trechos = list(
        sessao.scalars(
            select(SourceChunk)
            .where(SourceChunk.source_id == fonte.id, SourceChunk.level == "original")
            .order_by(SourceChunk.ordinal)
        )
    )
    mudou = (
        forcar
        or not trechos
        or fonte.content_sha256 != sha
        or fonte.pipeline_version != VERSAO_DO_PIPELINE
    )
    anteriores: dict[str, list[float]] = {}
    if mudou:
        # Os vetores dos trechos antigos somem em cascata: guardados antes, pelo hash do texto.
        if trechos and embeddings is not None:
            for h, vetor in sessao.execute(
                select(ChunkEmbedding.text_sha256, ChunkEmbedding.embedding).where(
                    ChunkEmbedding.chunk_id.in_([t.id for t in trechos]),
                    ChunkEmbedding.model == modelo,
                    ChunkEmbedding.pipeline_version == VERSAO_DOS_VETORES,
                )
            ):
                anteriores.setdefault(h, list(vetor))
        trechos, apagados = _recriar_trechos(sessao, fonte, partes)
        resultado.trechos_apagados = apagados
        if apagados and fonte.news_article_id is not None:
            # Revisão da Sabrina (I-2): menções perdidas em cascata; o grafo não está mais "done".
            sessao.execute(
                update(NewsArticle)
                .where(NewsArticle.id == fonte.news_article_id)
                .values(graph_status=EtapaStatus.PENDENTE.value)
            )
        fonte.content_sha256 = sha
        fonte.pipeline_version = VERSAO_DO_PIPELINE
        resultado.trechos_recriados = True
        _metadados_da_fonte(fonte, trechos)
    resultado.trechos = trechos

    if embeddings is not None and trechos:
        _vetorizar(
            sessao,
            trechos,
            embeddings,
            modelo=modelo,
            dimensao=dimensao,
            resultado=resultado,
            anteriores=anteriores,
        )
    fonte.index_status = (
        EtapaStatus.CONCLUIDA.value if embeddings is not None else EtapaStatus.IGNORADA.value
    )
    fonte.index_error = None
    fonte.indexed_at = datetime.now(UTC)
    sessao.flush()
    return resultado


def indexar_pendentes(
    sessao_factory,
    embeddings: Embeddings | None,
    *,
    modelo: str,
    dimensao: int,
    limite: int = 1000,
) -> dict[str, int]:
    """Registra documentos concluídos que ainda não são fonte e indexa as fontes pendentes (ou
    `skipped`, quando há embeddings). Uma transação por fonte: uma falha não derruba as outras."""
    contagem = {"registradas": 0, "indexadas": 0, "falhas": 0, "vetores": 0, "do_cache": 0}
    with sessao_factory() as sessao:
        sem_fonte = sessao.scalars(
            select(Document).where(
                Document.status == DocumentStatus.COMPLETED.value,
                ~select(Source.id).where(Source.id == Document.id).exists(),
            )
        ).all()
        for doc in sem_fonte:
            registrar_documento(sessao, doc)
            contagem["registradas"] += 1
        sessao.commit()
        estados = [EtapaStatus.PENDENTE.value, EtapaStatus.FALHOU.value]
        if embeddings is not None:
            estados.append(EtapaStatus.IGNORADA.value)
        ids = list(
            sessao.scalars(select(Source.id).where(Source.index_status.in_(estados)).limit(limite))
        )
    for ident in ids:
        with sessao_factory() as sessao:
            fonte = sessao.get(Source, ident)
            try:
                r = indexar_fonte(sessao, fonte, embeddings, modelo=modelo, dimensao=dimensao)
                sessao.commit()
                contagem["indexadas"] += 1
                contagem["vetores"] += r.vetores_calculados
                contagem["do_cache"] += r.vetores_do_cache
            except Exception as erro:  # modelo fora do ar, dimensão errada…: as outras seguem
                sessao.rollback()
                logger.warning("Indexação da fonte falhou (%s)", type(erro).__name__)
                fonte = sessao.get(Source, ident)
                fonte.index_status = EtapaStatus.FALHOU.value
                fonte.index_error = type(erro).__name__[:50]
                sessao.commit()
                contagem["falhas"] += 1
    return contagem


def indexar_documento(sessao_factory, settings, documento_id: uuid.UUID) -> None:
    """Registra e indexa um PDF recém-processado (tarefa em segundo plano do upload)."""
    from rag.modelos_locais import embeddings_locais_ou_nada

    with sessao_factory() as sessao:
        documento = sessao.get(Document, documento_id)
        if documento is None:
            return
        fonte = registrar_documento(sessao, documento)
        if fonte is None:
            return
        sessao.commit()
        try:
            indexar_fonte(
                sessao,
                fonte,
                embeddings_locais_ou_nada(settings),
                modelo=settings.embedding_model,
                dimensao=settings.embedding_dim,
            )
            sessao.commit()
        except Exception as erro:
            sessao.rollback()
            logger.warning("Indexação do PDF falhou (%s)", type(erro).__name__)
            fonte = sessao.get(Source, documento_id)
            if fonte is not None:
                fonte.index_status = EtapaStatus.FALHOU.value
                fonte.index_error = type(erro).__name__[:50]
                sessao.commit()
