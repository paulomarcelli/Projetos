"""Busca híbrida na base única: BM25 + vetorial (pgvector, cosseno), fusão RRF, rerank local,
filtros e recuperação adaptativa.

Contrato
--------
`buscar(sessao, pergunta, *, embeddings, filtros, reranqueador, k, ...) -> list[Resultado]`
    Os k melhores trechos originais (PDF e notícia), já filtrados, fundidos e reranqueados, com no
    máximo `max_por_fonte` trechos por fonte quando pedido (diversidade).
`recuperar(...) -> Recuperacao`
    Adaptativa: reranqueia uma janela de `JANELA_RERANK` candidatos da fusão (mais uma janela só se
    a relevância chega ao fim dela, ou se nela não há `MIN_EVIDENCIAS`) e devolve `k_inicial`
    trechos; k só dobra (até `k_maximo`) enquanto há trecho relevante, dentro do limite por fonte,
    que não coube. `suficiente` diz se há `MIN_EVIDENCIAS` trechos relevantes de fontes distintas:
    quando é falso, quem responde deve dizer que a base é fina para a pergunta, em vez de completar.
    `proximos` são os que quase passaram, para quem prefere evidência fraca a nenhuma (o dossiê).
`Filtros(...)`
    Período, países (ISO alfa-3; nomes também são aceitos e convertidos), regiões, temas, idiomas,
    tipo de fonte, credibilidade mínima e veículos. Valor inválido → `FiltroInvalido` (ValueError),
    com mensagem que diz o que é aceito.

Como funciona
-------------
0. Uma pergunta sobre o futuro vira o seu assunto (rag/pergunta.py): "Para onde vai…" e "até 2032"
   não estão em documento nenhum e só derrubam a nota.
1. Lexical: BM25 Okapi (rag/bm25.py) sobre `source_chunks.bm25_tokens` (lemas do spaCy). O índice
   fica em memória, por processo, e é refeito quando a assinatura da base muda (contagem, maior id
   e última indexação). A pergunta é tokenizada em pt, es e en (rag/tokenizacao.py).
2. Vetorial: `chunk_embeddings` do modelo em uso (e5-base, 768), distância de cosseno: uma lista
   geral e, quando a base tem mais de um idioma, uma por idioma, com vaga garantida no rerank. Sem
   elas, os textos no idioma da pergunta tomavam todas as vagas, e o documento em inglês que
   respondia não era nem lido.
3. RRF (Cormack et al., 2009): soma de 1 / (60 + posição) em cada lista; não depende de as notas
   estarem na mesma escala.
4. Rerank: cross-encoder mmarco (multilíngue) nos primeiros candidatos fundidos, em lotes, só até
   onde a recuperação adaptativa precisar. Ele lê o título da fonte junto do trecho.
5. Diversidade: no máximo `max_por_fonte` trechos de uma mesma fonte, enquanto houver outras.

O texto das fontes é dado, nunca instrução: aqui ele só é comparado e devolvido.
"""

from __future__ import annotations

import re
import threading
import uuid
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import UTC, datetime

from langchain_core.embeddings import Embeddings
from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from database.models import ChunkEmbedding, Source, SourceChunk, SourceKind
from rag.bm25 import IndiceBM25
from rag.pergunta import nucleo
from rag.segmentacao import texto_para_busca
from rag.temas import TEMAS
from rag.tokenizacao import VERSAO as VERSAO_DO_TOKENIZADOR
from rag.tokenizacao import tokenizar, tokens_da_pergunta
from shared.geografia import REGIOES, detectar_paises, normalizar_iso3

K_RRF = 60
# Nota do cross-encoder (logit) a partir da qual o trecho conta como evidência. Calibrada no
# conjunto tests/fixtures/recuperacao_pt_en_es.json: com 0, passam 31 de 38 trechos relevantes e
# 7 de 1330 distratores; nas perguntas sobre o futuro, 29 de 40 e 4 de 1053 (docs/BACKEND.md).
LIMIAR_RERANK = 0.0
# Quase passou: numa pergunta aberta ("Como o BRICS pode mudar a posição do Brasil?"), o documento
# do assunto fica logo abaixo de 0, e o que não tem relação, abaixo de -2,7 (docs/BACKEND.md).
LIMIAR_PROXIMO = -2.0
MIN_EVIDENCIAS = 2  # trechos relevantes, de pelo menos 2 fontes, para a evidência bastar
# Candidatos da fusão reranqueados de uma vez (~20 ms por par em CPU; ~0,3 s com textos longos).
JANELA_RERANK = 24
IDIOMAS_COM_VAGA = ("pt", "en", "es")  # os da interface e dos jornais; o resto divide uma lista
VAGAS_POR_IDIOMA = 3  # candidatos de cada idioma que sempre chegam ao rerank
ORDEM_DA_CREDIBILIDADE = {"baixa": 1, "media": 2, "alta": 3}
TIPOS = tuple(k.value for k in SourceKind)


class FiltroInvalido(ValueError):
    """Valor de filtro fora do aceito. A mensagem é segura para devolver ao usuário."""


def _tupla(valores) -> tuple[str, ...]:
    if valores is None:
        return ()
    if isinstance(valores, str):
        valores = [valores]
    return tuple(dict.fromkeys(str(v).strip() for v in valores if str(v).strip()))


def _validar(valores, aceitos, nome: str) -> tuple[str, ...]:
    saida = tuple(v.casefold() for v in _tupla(valores))
    if fora := [v for v in saida if v not in aceitos]:
        lista = ", ".join(sorted(aceitos))
        raise FiltroInvalido(f"Valor desconhecido em {nome}: {fora[0][:40]!r}. Aceitos: {lista}.")
    return saida


@dataclass(frozen=True)
class Filtros:
    desde: datetime | None = None
    ate: datetime | None = None
    paises: tuple[str, ...] = ()
    regioes: tuple[str, ...] = ()
    temas: tuple[str, ...] = ()
    idiomas: tuple[str, ...] = ()
    tipos: tuple[str, ...] = ()
    credibilidade_minima: str | None = None
    veiculos: tuple[str, ...] = ()
    fontes: tuple[uuid.UUID, ...] = ()

    def __post_init__(self) -> None:
        definir = object.__setattr__
        # Data sem fuso é lida como UTC (o banco guarda tudo com fuso): misturar as duas não pode
        # virar erro 500 na comparação.
        for campo in ("desde", "ate"):
            valor = getattr(self, campo)
            if valor is not None and valor.tzinfo is None:
                definir(self, campo, valor.replace(tzinfo=UTC))
        if self.desde and self.ate and self.desde > self.ate:
            raise FiltroInvalido("O início do período ('desde') é depois do fim ('ate').")
        paises = []
        for p in _tupla(self.paises):
            try:
                paises.append(normalizar_iso3(p))
            except ValueError:
                achados = detectar_paises(p)  # nome ("Argentina", "Estados Unidos")
                if len(achados) == 1:
                    paises.append(achados[0])
                    continue
                raise FiltroInvalido(
                    f"País desconhecido: {p[:40]!r}. Use o código ISO alfa-3 (ex.: BRA, ARG)."
                ) from None
        definir(self, "paises", tuple(dict.fromkeys(paises)))
        definir(self, "regioes", _validar(self.regioes, REGIOES, "região"))
        definir(self, "temas", _validar(self.temas, TEMAS, "tema"))
        definir(self, "tipos", _validar(self.tipos, TIPOS, "tipo de fonte"))
        idiomas = tuple(i.casefold().split("-")[0] for i in _tupla(self.idiomas))
        if fora := [i for i in idiomas if not re.fullmatch(r"[a-z]{2,3}", i)]:
            raise FiltroInvalido(
                f"Idioma inválido: {fora[0][:20]!r}. Use o código ISO 639-1 (pt, en, es)."
            )
        definir(self, "idiomas", idiomas)
        cred = self.credibilidade_minima
        if cred is not None:
            cred = cred.strip().casefold()
            if cred not in ORDEM_DA_CREDIBILIDADE:
                raise FiltroInvalido(
                    f"Credibilidade mínima inválida. Aceitas: {', '.join(ORDEM_DA_CREDIBILIDADE)}."
                )
            definir(self, "credibilidade_minima", cred)
        definir(self, "veiculos", _tupla(self.veiculos))

    @property
    def vazio(self) -> bool:
        return not self.condicoes()

    def condicoes(self) -> list:
        """Condições SQL sobre `Source` (a consulta precisa ter `Source` no FROM)."""
        data = func.coalesce(Source.published_at, Source.created_at)
        c = []
        if self.desde is not None:
            c.append(data >= self.desde)
        if self.ate is not None:
            c.append(data <= self.ate)
        if self.paises:
            c.append(Source.countries.overlap(list(self.paises)))
        if self.regioes:
            c.append(Source.regions.overlap(list(self.regioes)))
        if self.temas:
            c.append(Source.themes.overlap(list(self.temas)))
        if self.idiomas:
            c.append(Source.language.in_(list(self.idiomas)))
        if self.tipos:
            c.append(Source.kind.in_(list(self.tipos)))
        if self.credibilidade_minima:
            minimo = ORDEM_DA_CREDIBILIDADE[self.credibilidade_minima]
            aceitas = [k for k, v in ORDEM_DA_CREDIBILIDADE.items() if v >= minimo]
            c.append(Source.credibility.in_(aceitas))
        if self.veiculos:
            c.append(Source.publisher.in_(list(self.veiculos)))
        if self.fontes:
            c.append(Source.id.in_(list(self.fontes)))
        return c


@dataclass
class Resultado:
    chunk_id: int
    fonte_id: uuid.UUID
    tipo: str  # "pdf" | "noticia"
    texto: str
    titulo: str
    veiculo: str  # veículo, periódico ou editora ("" quando não se sabe)
    url: str | None
    publicada_em: datetime | None
    pagina: int | None = None
    idioma: str | None = None
    paises: list[str] = field(default_factory=list)
    inicio: int = 0
    fim: int = 0
    pontuacao: float = 0.0  # RRF
    origens: list[str] = field(default_factory=list)  # "lexical", "vetorial"
    nota_rerank: float | None = None

    @property
    def article_id(self) -> uuid.UUID:
        """Compatibilidade: antes da base única só havia notícias (id da fonte = id da matéria)."""
        return self.fonte_id

    @property
    def relevante(self) -> bool:
        if self.nota_rerank is not None:
            return self.nota_rerank >= LIMIAR_RERANK
        return "lexical" in self.origens  # sem rerank: a busca por palavras achou o trecho

    @property
    def proximo(self) -> bool:
        """Relevante ou quase."""
        return self.relevante or (
            self.nota_rerank is not None and self.nota_rerank >= LIMIAR_PROXIMO
        )


@dataclass
class Recuperacao:
    resultados: list[Resultado]
    k_usado: int
    expansoes: int
    suficiente: bool
    modo: str  # "hibrida+rerank", "hibrida", "lexical+rerank", "lexical"
    reranqueados: int = 0
    proximos: list[Resultado] = field(default_factory=list)  # quase passaram, da maior nota

    @property
    def fontes_distintas(self) -> int:
        return len({r.fonte_id for r in self.resultados})


def fundir_rrf(
    listas: dict[str, Sequence[int]], *, k: int = K_RRF
) -> list[tuple[int, float, list[str]]]:
    """Recebe {nome_da_busca: [ids em ordem]} e devolve [(id, pontuação, buscas)] em ordem."""
    pontos: dict[int, float] = {}
    vindas: dict[int, list[str]] = {}
    for nome, ids in listas.items():
        for posicao, ident in enumerate(ids, start=1):
            pontos[ident] = pontos.get(ident, 0.0) + 1.0 / (k + posicao)
            vindas.setdefault(ident, []).append(nome)
    ordem = sorted(pontos, key=lambda i: (-pontos[i], i))
    return [(i, pontos[i], vindas[i]) for i in ordem]


def garantir_vagas(ordem: list, grupos: Sequence[Sequence], *, janela: int, vagas: int) -> list:
    """A mesma ordem, com os `vagas` primeiros de cada grupo dentro da janela: quem falta entra no
    fim dela, no lugar dos últimos que não têm vaga garantida."""
    dentro, fora = list(ordem[:janela]), list(ordem[janela:])
    garantidos = {i for grupo in grupos for i in grupo[:vagas]}
    faltam = [i for i in fora if i in garantidos]
    sobram = [i for i in reversed(dentro) if i not in garantidos][: len(faltam)]
    if not faltam or len(sobram) < len(faltam):
        return list(ordem)
    return (
        [i for i in dentro if i not in sobram]
        + faltam
        + sobram[::-1]
        + [i for i in fora if i not in garantidos]
    )


_TERMO = re.compile(r"\w+", re.UNICODE)


def termos(pergunta: str) -> list[str]:
    """Palavras da pergunta, só letras e números, sem repetição (no máximo 12)."""
    vistos: list[str] = []
    for p in _TERMO.findall(pergunta.casefold()):
        if len(p) > 2 and p not in vistos:
            vistos.append(p)
    return vistos[:12]


def diversificar(itens: list, k: int, max_por_fonte: int | None, *, fonte=None) -> list:
    """Os k primeiros, com no máximo `max_por_fonte` por fonte; se faltar, completa com o resto."""
    if not max_por_fonte:
        return itens[:k]
    chave = fonte or (lambda r: r.fonte_id)
    escolhidos, adiados, por_fonte = [], [], {}
    for r in itens:
        f = chave(r)
        if por_fonte.get(f, 0) < max_por_fonte:
            escolhidos.append(r)
            por_fonte[f] = por_fonte.get(f, 0) + 1
            if len(escolhidos) == k:
                return escolhidos
        else:
            adiados.append(r)
    return escolhidos + adiados[: k - len(escolhidos)]


# ---------------------------------------------------------------- índice BM25 em memória

_INDICES: dict[str, tuple[tuple, IndiceBM25]] = {}
_TRAVA = threading.Lock()


def _assinatura(sessao: Session) -> tuple:
    n, maior = sessao.execute(
        select(func.count(SourceChunk.id), func.max(SourceChunk.id)).where(
            SourceChunk.level == "original"
        )
    ).one()
    return (n, maior, sessao.scalar(select(func.max(Source.indexed_at))))


def indice_bm25(sessao: Session) -> IndiceBM25:
    """Índice do processo para este banco; refeito só quando a base muda."""
    chave = str(sessao.get_bind().url)
    assinatura = _assinatura(sessao)
    with _TRAVA:
        guardado = _INDICES.get(chave)
    if guardado and guardado[0] == assinatura:
        return guardado[1]
    linhas = sessao.execute(
        select(
            SourceChunk.id,
            SourceChunk.bm25_tokens,
            SourceChunk.tokenizer_version,
            SourceChunk.text,
            SourceChunk.language,
        ).where(SourceChunk.level == "original")
    ).all()
    # Trecho ainda sem tokens (notícia migrada que não passou pela indexação) é tokenizado aqui, só
    # em memória: continua achável até `python -m rag.indexar` rodar.
    indice = IndiceBM25.construir(
        (i, toks if toks is not None and versao == VERSAO_DO_TOKENIZADOR else tokenizar(txt, idi))
        for i, toks, versao, txt, idi in linhas
    )
    with _TRAVA:
        _INDICES[chave] = (assinatura, indice)
    return indice


# ---------------------------------------------------------------- busca


def _ids_permitidos(sessao: Session, filtros: Filtros) -> set[int] | None:
    condicoes = filtros.condicoes()
    if not condicoes:
        return None
    return set(
        sessao.scalars(
            select(SourceChunk.id)
            .join(Source, Source.id == SourceChunk.source_id)
            .where(SourceChunk.level == "original", *condicoes)
        )
    )


def _carregar(sessao: Session, ids: list[int]) -> dict[int, Resultado]:
    linhas = sessao.execute(
        select(SourceChunk, Source)
        .join(Source, Source.id == SourceChunk.source_id)
        .where(SourceChunk.id.in_(ids))
    ).all()
    return {
        c.id: Resultado(
            chunk_id=c.id,
            fonte_id=f.id,
            tipo=f.kind,
            texto=c.text,
            titulo=f.title,
            veiculo=f.publisher or "",
            url=f.url,
            publicada_em=f.published_at,
            pagina=c.page_number,
            idioma=c.language or f.language,
            paises=list(c.countries or []),
            inicio=c.start_char,
            fim=c.end_char,
        )
        for c, f in linhas
    }


def _fundidos(
    sessao: Session,
    pergunta: str,
    *,
    embeddings: Embeddings | None,
    filtros: Filtros,
    candidatos: int,
) -> list[Resultado]:
    """Candidatos das duas buscas, filtrados e fundidos por RRF, em ordem."""
    permitidos = _ids_permitidos(sessao, filtros)
    if permitidos is not None and not permitidos:
        return []
    listas: dict[str, list[int]] = {}
    achados = indice_bm25(sessao).buscar(
        tokens_da_pergunta(pergunta), k=candidatos, permitidos=permitidos
    )
    listas["lexical"] = [i for i, _ in achados]
    if embeddings is not None:
        vetor = embeddings.embed_query(pergunta)
        distancia = ChunkEmbedding.embedding.cosine_distance(vetor)
        ordem = (distancia, SourceChunk.id)
        do_trecho = func.coalesce(SourceChunk.language, Source.language)
        idioma = case((do_trecho.in_(IDIOMAS_COM_VAGA), do_trecho), else_="outros")
        comando = (
            select(
                SourceChunk.id,
                idioma.label("idioma"),
                func.row_number().over(order_by=ordem).label("geral"),
                func.row_number().over(partition_by=idioma, order_by=ordem).label("no_idioma"),
            )
            .join(ChunkEmbedding, ChunkEmbedding.chunk_id == SourceChunk.id)
            .join(Source, Source.id == SourceChunk.source_id)
            .where(SourceChunk.level == "original", *filtros.condicoes())
        )
        if nome := getattr(embeddings, "nome", None):
            comando = comando.where(ChunkEmbedding.model == nome)
        t = comando.subquery()
        linhas_v = sessao.execute(
            select(t.c.id, t.c.idioma, t.c.geral, t.c.no_idioma)
            .where(or_(t.c.geral <= candidatos, t.c.no_idioma <= candidatos))
            .order_by(t.c.geral)
        ).all()
        listas["vetorial"] = [i for i, _, geral, _ in linhas_v if geral <= candidatos]
        idiomas = sorted({x.idioma for x in linhas_v})
        if len(idiomas) > 1:
            for nome in idiomas:
                listas[f"vetorial:{nome}"] = [
                    i for i, este, _, n in linhas_v if este == nome and n <= candidatos
                ]
    fundidos = {i: (pontos, origens) for i, pontos, origens in fundir_rrf(listas)}
    if not fundidos:
        return []
    por_idioma = [ids for nome, ids in listas.items() if nome.startswith("vetorial:")]
    ids = garantir_vagas(list(fundidos), por_idioma, janela=JANELA_RERANK, vagas=VAGAS_POR_IDIOMA)[
        : 2 * candidatos
    ]
    linhas = _carregar(sessao, ids)
    itens = []
    for ident in ids:
        pontos, origens = fundidos[ident]
        r = linhas[ident]
        r.pontuacao = pontos
        r.origens = list(dict.fromkeys(o.partition(":")[0] for o in origens))
        itens.append(r)
    return itens


class _Ordenador:
    """Ordem final dos candidatos: reranqueia em lotes, só até onde for pedido."""

    def __init__(self, pergunta: str, itens: list[Resultado], reranqueador) -> None:
        self.pergunta, self.itens, self.reranqueador = pergunta, itens, reranqueador
        self.reranqueados = 0

    def ordem(self, ate: int) -> list[Resultado]:
        if self.reranqueador is None:
            return self.itens
        alvo = min(len(self.itens), ate)
        if alvo > self.reranqueados:
            novos = self.itens[self.reranqueados : alvo]
            notas = self.reranqueador.pontuar(
                self.pergunta, [texto_para_busca(r.titulo, r.texto) for r in novos]
            )
            for r, n in zip(novos, notas, strict=True):
                r.nota_rerank = float(n)
            self.reranqueados = alvo
        topo = sorted(
            self.itens[: self.reranqueados],
            key=lambda r: (-(r.nota_rerank or 0.0), -r.pontuacao, r.chunk_id),
        )
        return topo + self.itens[self.reranqueados :]


def _limitar_por_fonte(itens: list[Resultado], maximo: int | None) -> list[Resultado]:
    if not maximo:
        return itens
    contagem: dict[uuid.UUID, int] = {}
    saida = []
    for r in itens:
        if contagem.get(r.fonte_id, 0) < maximo:
            contagem[r.fonte_id] = contagem.get(r.fonte_id, 0) + 1
            saida.append(r)
    return saida


def _escolher(itens: list[Resultado], k: int, max_por_fonte: int | None) -> list[Resultado]:
    """Variedade primeiro: até `max_por_fonte` trechos bons de cada fonte. Depois, os outros bons
    das mesmas fontes e, por último, o que o rerank reprovou: se um documento só fala do assunto,
    os trechos dele valem mais que os de quem não fala. Sem rerank, vale a ordem da fusão."""
    bons = [r for r in itens if r.nota_rerank is None or r.relevante]
    resto = [r for r in itens if r.nota_rerank is not None and not r.relevante]
    return (diversificar(bons, k, max_por_fonte) + diversificar(resto, k, max_por_fonte))[:k]


def evidencia_suficiente(resultados: list[Resultado]) -> bool:
    relevantes = [r for r in resultados if r.relevante]
    return len(relevantes) >= MIN_EVIDENCIAS and len({r.fonte_id for r in relevantes}) >= 2


def recuperar(
    sessao: Session,
    pergunta: str,
    *,
    embeddings: Embeddings | None,
    reranqueador=None,
    filtros: Filtros | None = None,
    k_inicial: int = 4,
    k_maximo: int = 16,
    max_por_fonte: int | None = 2,
    candidatos: int = 40,
) -> Recuperacao:
    """Recuperação adaptativa: poucos trechos primeiro; dobra só se faltar evidência."""
    if k_inicial < 1 or k_maximo < k_inicial:
        raise FiltroInvalido("k_inicial deve ser pelo menos 1 e k_maximo, pelo menos k_inicial.")
    pergunta = nucleo(pergunta)
    itens = _fundidos(
        sessao,
        pergunta,
        embeddings=embeddings,
        filtros=filtros or Filtros(),
        candidatos=max(candidatos, 2 * k_maximo),
    )
    modo = ("hibrida" if embeddings is not None else "lexical") + (
        "+rerank" if reranqueador is not None else ""
    )
    ordenador = _Ordenador(pergunta, itens, reranqueador)
    # 1) Rerank de uma janela fixa da fusão; outra janela só se a relevância chega ao fim dela ou se
    # ainda falta evidência: numa pergunta aberta, o trecho certo pode ser o 29º da fusão.
    janela, teto = max(JANELA_RERANK, k_inicial), max(JANELA_RERANK, 2 * k_maximo)
    ordem = ordenador.ordem(janela)
    while janela < teto and ordenador.reranqueados < len(itens):
        fim_da_janela = ordenador.itens[janela - JANELA_RERANK // 4 : janela]
        basta = sum(r.relevante for r in ordenador.itens[:janela]) >= MIN_EVIDENCIAS
        if basta and not any(r.relevante for r in fim_da_janela):
            break
        janela = min(janela + JANELA_RERANK, teto)
        ordem = ordenador.ordem(janela)
    # Só volta trecho que o rerank leu: sem nota, qualquer um achado por palavras parece servir.
    if reranqueador is not None:
        ordem = ordem[: ordenador.reranqueados]
    # 2) k começa pequeno e dobra só enquanto há evidência (dentro do limite por fonte) fora dele.
    evidencias = _limitar_por_fonte([r for r in ordem if r.relevante], max_por_fonte)
    k, expansoes = k_inicial, 0
    while True:
        resultados = _escolher(ordem, k, max_por_fonte)
        dentro = {r.chunk_id for r in resultados}
        falta = [r for r in evidencias if r.chunk_id not in dentro]
        if not falta or k >= k_maximo or len(resultados) < k:
            break
        k, expansoes = min(2 * k, k_maximo), expansoes + 1
    suficiente = evidencia_suficiente(resultados)
    return Recuperacao(
        resultados=resultados,
        k_usado=k,
        expansoes=expansoes,
        suficiente=suficiente,
        modo=modo,
        reranqueados=ordenador.reranqueados,
        proximos=[r for r in ordem if r.proximo and not r.relevante],
    )


def buscar(
    sessao: Session,
    pergunta: str,
    *,
    embeddings: Embeddings | None,
    k: int = 8,
    candidatos: int = 40,
    desde: datetime | None = None,
    veiculos: Sequence[str] | None = None,
    filtros: Filtros | None = None,
    reranqueador=None,
    max_por_fonte: int | None = None,
) -> list[Resultado]:
    """Os k melhores trechos, sem adaptação. `desde`/`veiculos` ficam por compatibilidade."""
    if filtros is None:
        filtros = Filtros(desde=desde, veiculos=tuple(veiculos or ()))
    pergunta = nucleo(pergunta)
    itens = _fundidos(
        sessao, pergunta, embeddings=embeddings, filtros=filtros, candidatos=max(candidatos, k)
    )
    ordem = _Ordenador(pergunta, itens, reranqueador).ordem(max(JANELA_RERANK, 2 * k))
    return diversificar(ordem, k, max_por_fonte)
