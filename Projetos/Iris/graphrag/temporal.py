"""Consultas ao grafo temporal (Fase 3).

- `vizinhanca`: com quem uma entidade se relaciona num período, por tipo, com a última afirmação;
- `evolucao`: a linha do tempo de um par (todas as afirmações, na ordem da data do documento) e as
  mudanças detectadas (graphrag/mudancas.py);
- `sinais`: sinais fracos de um período: relações que aparecem pela primeira vez e mudanças;
- `aceleracoes`: pares de que a base passou a falar bem mais que o normal (graphrag/ritmo.py);
- `evidencias_para_busca`: afirmações do grafo para juntar aos trechos da busca híbrida;
- `relacoes_entre_paises`: saída para o mapa (`shared.esquemas.RelacaoEntrePaises`, ISO alfa-3).

"No período" = a fonte afirmou dentro dele (data do documento) OU a vigência dita no texto cruza o
período. Sem período, vale tudo. Afirmação sem data nenhuma só aparece quando não há período.

Para o mapa, por (par, tipo), com regra escrita e sem número de probabilidade:
- entram só fato e anúncio (intenção e especulação não são relação presente), e o par sai se a
  afirmação mais recente diz que a relação foi encerrada;
- intensidade: a mais frequente entre as afirmações (empate: a mais recente);
- confiança: alta com duas fontes ou mais e algum fato; moderada com duas fontes ou com um fato
  de confiança alta; baixa no resto;
- direção: bidirecional se o predicado é simétrico ou se as afirmações vão nos dois sentidos.
A plausibilidade não aparece aqui: é medida de cenário, não de relação.
"""

from __future__ import annotations

import uuid
from collections import Counter, defaultdict
from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta

from sqlalchemy import Date as DataSQL
from sqlalchemy import and_, cast, exists, func, or_, select
from sqlalchemy.orm import Session, aliased

from database.models import GraphEntity, GraphRelation, GraphRelationChange, Source, SourceChunk
from graphrag import ritmo
from graphrag.consulta import entidades_na_pergunta
from graphrag.normalizacao import normalizar
from graphrag.predicados import PREDICADOS, em_frase
from shared.esquemas import RelacaoEntrePaises
from shared.geografia import paises

PRESENTES = {"fato", "anuncio"}
LIMITE_DO_MAPA = 5000


@dataclass(frozen=True)
class EntidadeDoGrafo:
    id: int
    nome: str
    tipo: str
    iso3: str | None


@dataclass(frozen=True)
class AfirmacaoComFonte:
    id: int
    origem: EntidadeDoGrafo
    destino: EntidadeDoGrafo
    predicado: str
    tipo: str | None
    assercao: str | None
    vigencia: str | None
    valida_de: date | None
    valida_ate: date | None
    intensidade: str | None
    confianca: str | None
    evidencia: str
    fonte_id: uuid.UUID | None  # None: a fonte saiu da base (retenção); o retrato fica
    tipo_da_fonte: str | None
    titulo: str | None
    veiculo: str | None
    url: str | None
    data: datetime | None
    precisao_da_data: str | None
    chunk_id: int | None
    chave_da_fonte: str  # identifica a fonte mesmo depois que ela sai da base


@dataclass
class Vizinho:
    entidade: EntidadeDoGrafo
    tipos: list[str]
    afirmacoes: list[AfirmacaoComFonte]
    fontes_distintas: int

    @property
    def ultima(self) -> AfirmacaoComFonte:
        return self.afirmacoes[0]


@dataclass(frozen=True)
class MudancaComAfirmacoes:
    tipo: str
    tipo_do_mapa: str
    data: datetime
    antes: AfirmacaoComFonte
    depois: AfirmacaoComFonte


@dataclass
class Evolucao:
    afirmacoes: list[AfirmacaoComFonte] = field(default_factory=list)
    mudancas: list[MudancaComAfirmacoes] = field(default_factory=list)


@dataclass(frozen=True)
class RelacaoNova:
    tipo: str
    afirmacao: AfirmacaoComFonte


@dataclass(frozen=True)
class Aceleracao:
    """Um par de que a base passou a falar mais do que vinha falando."""

    a: EntidadeDoGrafo
    b: EntidadeDoGrafo
    dias_recentes: int  # dias com notícia do par nos últimos `ritmo.DIAS_RECENTES`
    dias_antes: int  # nos `ritmo.DIAS_DE_COMPARACAO` anteriores
    afirmacoes: list[AfirmacaoComFonte]  # as recentes, da mais nova para a mais antiga


@dataclass
class Sinais:
    novas: list[RelacaoNova] = field(default_factory=list)
    mudancas: list[MudancaComAfirmacoes] = field(default_factory=list)


# ------------------------------------------------------------------ apoio


def _conferir_periodo(desde: datetime | None, ate: datetime | None) -> None:
    if desde and ate and desde > ate:
        raise ValueError("O início do período ('desde') é depois do fim ('ate').")


def _no_periodo(desde: datetime | None, ate: datetime | None):
    """Condição SQL: afirmada no período ou vigente nele."""
    if desde is None and ate is None:
        return None
    afirmada = [GraphRelation.doc_date.is_not(None)]
    vigente = [GraphRelation.valid_from.is_not(None)]
    if desde is not None:
        afirmada.append(GraphRelation.doc_date >= desde)
        vigente.append(
            or_(GraphRelation.valid_until.is_(None), GraphRelation.valid_until >= desde.date())
        )
    if ate is not None:
        afirmada.append(GraphRelation.doc_date <= ate)
        vigente.append(GraphRelation.valid_from <= ate.date())
    return or_(and_(*afirmada), and_(*vigente))


def _entidade(e: GraphEntity) -> EntidadeDoGrafo:
    pais = paises().get(e.iso3 or "") if e.kind == "pais" else None
    return EntidadeDoGrafo(id=e.id, nome=pais.nome_pt if pais else e.name, tipo=e.kind, iso3=e.iso3)


def _afirmacao(r: GraphRelation, o: GraphEntity, d: GraphEntity) -> AfirmacaoComFonte:
    return AfirmacaoComFonte(
        id=r.id,
        origem=_entidade(o),
        destino=_entidade(d),
        predicado=r.kind,
        tipo=r.map_type,
        assercao=r.assertion,
        vigencia=r.validity,
        valida_de=r.valid_from,
        valida_ate=r.valid_until,
        intensidade=r.intensity,
        confianca=r.confidence,
        evidencia=r.evidence,
        fonte_id=r.doc_source_id,
        tipo_da_fonte=r.doc_kind,
        titulo=r.doc_title,
        veiculo=r.doc_publisher,
        url=r.doc_url,
        data=r.doc_date,
        precisao_da_data=r.doc_date_precision,
        chunk_id=r.chunk_id,
        chave_da_fonte=str(r.doc_source_id or r.doc_url or r.doc_title or r.id),
    )


def _consultar(sessao: Session, *condicoes, limite: int | None = None):
    origem, destino = aliased(GraphEntity), aliased(GraphEntity)
    consulta = (
        select(GraphRelation, origem, destino)
        .join(origem, origem.id == GraphRelation.source_id)
        .join(destino, destino.id == GraphRelation.target_id)
        .where(*[c for c in condicoes if c is not None])
        .order_by(GraphRelation.doc_date.desc().nulls_last(), GraphRelation.id.desc())
    )
    if limite is not None:
        consulta = consulta.limit(limite)
    return [_afirmacao(r, o, d) for r, o, d in sessao.execute(consulta)]


def _por_ids(sessao: Session, ids: set[int]) -> dict[int, AfirmacaoComFonte]:
    if not ids:
        return {}
    return {a.id: a for a in _consultar(sessao, GraphRelation.id.in_(ids))}


def _mudancas(sessao: Session, *condicoes, limite: int | None = None) -> list[MudancaComAfirmacoes]:
    """Na ordem das datas. Com limite, ficam as mais recentes."""
    consulta = (
        select(GraphRelationChange)
        .where(*condicoes)
        .order_by(GraphRelationChange.doc_date.desc(), GraphRelationChange.id.desc())
    )
    if limite is not None:
        consulta = consulta.limit(limite)
    linhas = sessao.scalars(consulta).all()[::-1]
    afirmacoes = _por_ids(sessao, {m.before_id for m in linhas} | {m.after_id for m in linhas})
    return [
        MudancaComAfirmacoes(
            tipo=m.kind,
            tipo_do_mapa=m.map_type,
            data=m.doc_date,
            antes=afirmacoes[m.before_id],
            depois=afirmacoes[m.after_id],
        )
        for m in linhas
    ]


# ------------------------------------------------------------------ consultas


def vizinhanca(
    sessao: Session,
    entidade_id: int,
    *,
    desde: datetime | None = None,
    ate: datetime | None = None,
    limite: int = 500,
) -> list[Vizinho]:
    _conferir_periodo(desde, ate)
    afirmacoes = _consultar(
        sessao,
        or_(GraphRelation.source_id == entidade_id, GraphRelation.target_id == entidade_id),
        _no_periodo(desde, ate),
        limite=limite,
    )
    grupos: dict[int, list[AfirmacaoComFonte]] = defaultdict(list)
    for a in afirmacoes:
        outro = a.destino if a.origem.id == entidade_id else a.origem
        grupos[outro.id].append(a)
    vizinhos = []
    for lista in grupos.values():
        outro = lista[0].destino if lista[0].origem.id == entidade_id else lista[0].origem
        vizinhos.append(
            Vizinho(
                entidade=outro,
                tipos=sorted({a.tipo for a in lista if a.tipo}),
                afirmacoes=lista,
                fontes_distintas=len({a.chave_da_fonte for a in lista}),
            )
        )
    return sorted(vizinhos, key=lambda v: (-len(v.afirmacoes), v.entidade.nome))


def evolucao(sessao: Session, a: int, b: int) -> Evolucao:
    par = or_(
        and_(GraphRelation.source_id == a, GraphRelation.target_id == b),
        and_(GraphRelation.source_id == b, GraphRelation.target_id == a),
    )
    afirmacoes = _consultar(sessao, par)
    afirmacoes.sort(key=lambda x: (x.data is None, x.data or datetime.min, x.id))
    menor, maior = min(a, b), max(a, b)
    mudancas = _mudancas(
        sessao, GraphRelationChange.entity_a == menor, GraphRelationChange.entity_b == maior
    )
    return Evolucao(afirmacoes=afirmacoes, mudancas=mudancas)


def sinais(
    sessao: Session,
    *,
    desde: datetime,
    ate: datetime | None = None,
    entidades: set[int] | None = None,
    limite: int = 100,
) -> Sinais:
    """Relações cujo (par, tipo) aparece pela primeira vez no período, e mudanças do período, na
    ordem das datas. Com `entidades`, só o que toca alguma delas; passou do limite, ficam as mais
    recentes (antes ficavam as mais antigas da base inteira, e quem filtrava depois não achava
    nada).

    Tudo no banco, com limite: só as afirmações do período entram na consulta, e "primeira vez"
    é um NOT EXISTS de afirmação anterior do mesmo par e tipo (índice par + tipo + data, 0006).
    Antes, o grafo inteiro era lido a cada chamada (revisão da Sabrina, Fase 3)."""
    _conferir_periodo(desde, ate)
    anterior = aliased(GraphRelation)
    mesmo_par = or_(
        and_(
            anterior.source_id == GraphRelation.source_id,
            anterior.target_id == GraphRelation.target_id,
        ),
        and_(
            anterior.source_id == GraphRelation.target_id,
            anterior.target_id == GraphRelation.source_id,
        ),
    )
    ja_havia = (
        exists()
        .where(
            mesmo_par,
            anterior.map_type == GraphRelation.map_type,
            anterior.doc_date.is_not(None),
            or_(
                anterior.doc_date < GraphRelation.doc_date,
                and_(anterior.doc_date == GraphRelation.doc_date, anterior.id < GraphRelation.id),
            ),
        )
        .correlate(GraphRelation)
    )
    condicoes = [
        GraphRelation.doc_date.is_not(None),
        GraphRelation.map_type.is_not(None),
        GraphRelation.doc_date >= desde,
        ~ja_havia,
    ]
    if ate is not None:
        condicoes.append(GraphRelation.doc_date <= ate)
    if entidades is not None:
        condicoes.append(
            or_(GraphRelation.source_id.in_(entidades), GraphRelation.target_id.in_(entidades))
        )
    origem, destino = aliased(GraphEntity), aliased(GraphEntity)
    linhas = sessao.execute(
        select(GraphRelation, origem, destino)
        .join(origem, origem.id == GraphRelation.source_id)
        .join(destino, destino.id == GraphRelation.target_id)
        .where(*condicoes)
        .order_by(GraphRelation.doc_date.desc(), GraphRelation.id.desc())
        .limit(limite)
    ).all()
    novas = [RelacaoNova(tipo=r.map_type, afirmacao=_afirmacao(r, o, d)) for r, o, d in linhas]
    novas.sort(key=lambda n: (n.afirmacao.data, n.afirmacao.id))
    condicoes = [GraphRelationChange.doc_date >= desde]
    if ate is not None:
        condicoes.append(GraphRelationChange.doc_date <= ate)
    if entidades is not None:
        condicoes.append(
            or_(
                GraphRelationChange.entity_a.in_(entidades),
                GraphRelationChange.entity_b.in_(entidades),
            )
        )
    return Sinais(novas=novas, mudancas=_mudancas(sessao, *condicoes, limite=limite))


def aceleracoes(
    sessao: Session,
    *,
    hoje: datetime,
    entidades: set[int] | None = None,
    limite: int = 10,
    afirmacoes_por_par: int = 3,
) -> list[Aceleracao]:
    """Os pares cuja presença na base subiu no último mês mais do que a da base toda. O critério,
    e por que ele conta dias e não matérias, está em `graphrag/ritmo.py`."""
    corte = hoje - timedelta(days=ritmo.DIAS_RECENTES)
    inicio = corte - timedelta(days=ritmo.DIAS_DE_COMPARACAO)
    dia = cast(func.timezone("UTC", GraphRelation.doc_date), DataSQL)
    recente = GraphRelation.doc_date > corte
    pares = (
        select(
            func.least(GraphRelation.source_id, GraphRelation.target_id).label("a"),
            func.greatest(GraphRelation.source_id, GraphRelation.target_id).label("b"),
            func.count(dia.distinct()).filter(recente).label("recentes"),
            func.count(dia.distinct()).filter(~recente).label("antes"),
        )
        .where(GraphRelation.doc_date > inicio, GraphRelation.doc_date <= hoje)
        .group_by("a", "b")
        .cte("pares")
    )
    total = sessao.execute(select(func.sum(pares.c.recentes), func.sum(pares.c.antes))).one()
    condicoes = [pares.c.recentes >= ritmo.MINIMO_DE_DIAS, pares.c.antes > 0]
    if entidades is not None:
        condicoes.append(or_(pares.c.a.in_(entidades), pares.c.b.in_(entidades)))
    linhas = sessao.execute(select(pares).where(*condicoes).order_by("a", "b")).all()
    contagens = [ritmo.Contagem(x.recentes, x.antes) for x in linhas]
    base = ritmo.Contagem(int(total[0] or 0), int(total[1] or 0))
    saida = []
    for i in ritmo.acelerados(contagens, base)[:limite]:
        x = linhas[i]
        par = or_(
            and_(GraphRelation.source_id == x.a, GraphRelation.target_id == x.b),
            and_(GraphRelation.source_id == x.b, GraphRelation.target_id == x.a),
        )
        recentes = _consultar(
            sessao,
            par,
            recente,
            GraphRelation.doc_date <= hoje,
            limite=afirmacoes_por_par,
        )
        primeira = recentes[0]
        saida.append(
            Aceleracao(
                a=primeira.origem,
                b=primeira.destino,
                dias_recentes=x.recentes,
                dias_antes=x.antes,
                afirmacoes=recentes,
            )
        )
    return saida


def evidencias_para_busca(
    sessao: Session,
    pergunta: str,
    chunk_ids: list[int],
    *,
    desde: datetime | None = None,
    ate: datetime | None = None,
    condicoes_da_fonte: list | None = None,
    limite: int = 20,
) -> list[AfirmacaoComFonte]:
    """Afirmações dos trechos achados pela busca e das entidades citadas na pergunta (com duas ou
    mais entidades citadas, só as relações entre elas), no mesmo período dos filtros.

    `condicoes_da_fonte`: condições SQL sobre `Source` (os filtros da busca: tipo, país, região,
    tema, idioma, credibilidade). Com elas, só entram afirmações de fontes que as cumprem; a
    afirmação cuja fonte já saiu da base (retenção) não tem como ser conferida e fica de fora."""
    _conferir_periodo(desde, ate)
    periodo = _no_periodo(desde, ate)
    if condicoes_da_fonte:
        periodo = and_(
            *[c for c in (periodo,) if c is not None],
            GraphRelation.doc_source_id.in_(select(Source.id).where(*condicoes_da_fonte)),
        )
    vistas: dict[int, AfirmacaoComFonte] = {}
    if chunk_ids:
        for a in _consultar(sessao, GraphRelation.chunk_id.in_(chunk_ids), periodo, limite=limite):
            vistas.setdefault(a.id, a)
    citadas = [e.id for e in entidades_na_pergunta(sessao, pergunta)]
    if citadas:
        if len(citadas) >= 2:
            condicao = and_(
                GraphRelation.source_id.in_(citadas), GraphRelation.target_id.in_(citadas)
            )
        else:
            condicao = or_(
                GraphRelation.source_id.in_(citadas), GraphRelation.target_id.in_(citadas)
            )
        for a in _consultar(sessao, condicao, periodo, limite=limite):
            vistas.setdefault(a.id, a)
    ordenadas = sorted(
        vistas.values(), key=lambda a: (a.data is None, -(a.data.timestamp() if a.data else 0))
    )
    return ordenadas[:limite]


def _intensidade(afirmacoes: list[AfirmacaoComFonte]) -> str:
    contagem = Counter(a.intensidade for a in afirmacoes if a.intensidade)
    if not contagem:
        return "baixa"
    maior = max(contagem.values())
    for a in afirmacoes:  # mais recente primeiro: desempata
        if a.intensidade and contagem[a.intensidade] == maior:
            return a.intensidade
    return "baixa"


def _vigentes(afirmacoes: list[AfirmacaoComFonte]) -> list[AfirmacaoComFonte]:
    """Tira o predicado cuja afirmação mais recente diz que acabou; os outros predicados do par
    ficam ("o acordo acabou" não encerra a cooperação que segue em vigor). Lista do mais recente
    para o mais antigo."""
    encerrados = set()
    vistos = set()
    for a in afirmacoes:
        if a.predicado not in vistos:
            vistos.add(a.predicado)
            if a.vigencia == "encerrada":
                encerrados.add(a.predicado)
    return [a for a in afirmacoes if a.predicado not in encerrados]


def _fontes_independentes(afirmacoes: list[AfirmacaoComFonte]) -> int:
    """Fontes distintas, sem contar duas vezes a mesma nota de agência: a mesma citação (sem
    acento, caixa e pontuação) em duas fontes é uma fonte só."""
    fontes = {a.chave_da_fonte for a in afirmacoes}
    textos = {normalizar(a.evidencia) for a in afirmacoes}
    return min(len(fontes), len(textos))


def _confianca(afirmacoes: list[AfirmacaoComFonte]) -> str:
    fontes = _fontes_independentes(afirmacoes)
    fatos = [a for a in afirmacoes if a.assercao == "fato"]
    if fontes >= 2 and fatos:
        return "alta"
    if fontes >= 2 or any(a.confianca == "alta" for a in fatos):
        return "moderada"
    return "baixa"


MAX_FONTES_POR_RELACAO = 10


def paginas_dos_trechos(sessao: Session, afirmacoes: Iterable[AfirmacaoComFonte]) -> dict[int, int]:
    """Trecho → página, só para o que veio de documento do acervo: a relação guarda o trecho, e a
    página dele é o que leva a pessoa ao lugar certo da leitura."""
    ids = {a.chunk_id for a in afirmacoes if a.tipo_da_fonte == "pdf" and a.chunk_id is not None}
    if not ids:
        return {}
    consulta = select(SourceChunk.id, SourceChunk.page_number).where(SourceChunk.id.in_(ids))
    return {ident: pagina for ident, pagina in sessao.execute(consulta) if pagina is not None}


def _fontes_da_relacao(
    lista: list[AfirmacaoComFonte], paginas: dict[int, int] | None = None
) -> list[dict]:
    """As fontes das afirmações, na ordem delas (mais recente primeiro), sem repetir a mesma
    citação da mesma fonte. Só o que está gravado: afirmação sem veículo, título, url nem data
    não vira fonte. Documento do acervo leva o id e a página, para abrir na própria Iris."""
    saida, vistas = [], set()
    for a in lista:
        if not (a.veiculo or a.titulo or a.url or a.data):
            continue
        chave = (a.chave_da_fonte, normalizar(a.evidencia))
        if chave in vistas:
            continue
        vistas.add(chave)
        data = ""
        if a.data is not None:
            data = str(a.data.year) if a.precisao_da_data == "ano" else a.data.date().isoformat()
        fonte = {"citacao": a.evidencia or None, "veiculo": a.veiculo or "", "data": data}
        if a.titulo:
            fonte["titulo"] = a.titulo
        if a.url:
            fonte["url"] = a.url
        if a.tipo_da_fonte == "pdf" and a.fonte_id is not None:
            fonte["documento"] = str(a.fonte_id)
            if pagina := (paginas or {}).get(a.chunk_id):
                fonte["pagina"] = pagina
        saida.append(fonte)
        if len(saida) == MAX_FONTES_POR_RELACAO:
            break
    return saida


def _descricao(lista: list[AfirmacaoComFonte]) -> str:
    """ "Brasil critica China (1 fonte)." O que só foi anunciado vem marcado."""
    assercoes: dict[str, set[str | None]] = defaultdict(set)
    for a in lista:
        p = PREDICADOS.get(a.predicado)
        pontas = [a.origem, a.destino]
        if p and p.simetrico:
            pontas.sort(key=lambda e: e.iso3 or "")
        frase = em_frase(a.predicado, *(e.nome for e in pontas))
        assercoes[frase].add(a.assercao)
    frases = [f + (", por anúncio" if v == {"anuncio"} else "") for f, v in assercoes.items()]
    n = _fontes_independentes(lista)
    return f"{'; '.join(frases)} ({n} {'fonte' if n == 1 else 'fontes'})."


def relacoes_entre_paises(
    sessao: Session,
    *,
    desde: datetime | None = None,
    ate: datetime | None = None,
    limite: int = LIMITE_DO_MAPA,
) -> list[RelacaoEntrePaises]:
    """Agrega as `limite` afirmações mais recentes entre países (rota pública: não lê o grafo
    inteiro)."""
    _conferir_periodo(desde, ate)
    origem, destino = aliased(GraphEntity), aliased(GraphEntity)
    linhas = sessao.execute(
        select(GraphRelation, origem, destino)
        .join(origem, origem.id == GraphRelation.source_id)
        .join(destino, destino.id == GraphRelation.target_id)
        .where(
            origem.iso3.is_not(None),
            destino.iso3.is_not(None),
            origem.iso3 != destino.iso3,
            GraphRelation.map_type.is_not(None),
            GraphRelation.assertion.in_(PRESENTES),
            *[c for c in [_no_periodo(desde, ate)] if c is not None],
        )
        .order_by(GraphRelation.doc_date.desc().nulls_last(), GraphRelation.id.desc())
        .limit(limite)
    ).all()
    grupos: dict[tuple[str, str, str], list[AfirmacaoComFonte]] = defaultdict(list)
    for r, o, d in linhas:
        a = _afirmacao(r, o, d)
        par = tuple(sorted((o.iso3, d.iso3)))
        grupos[(*par, r.map_type)].append(a)

    paginas = paginas_dos_trechos(sessao, (a for lista in grupos.values() for a in lista))
    saida = []
    for (iso_a, iso_b, tipo), lista in sorted(grupos.items()):
        lista = _vigentes(lista)
        if not lista:
            continue  # a afirmação mais recente de cada predicado diz que acabou
        sentidos = {(a.origem.iso3, a.destino.iso3) for a in lista}
        simetrica = all(
            PREDICADOS.get(a.predicado) and PREDICADOS[a.predicado].simetrico for a in lista
        )
        if simetrica or len(sentidos) > 1:
            de, para, direcao = iso_a, iso_b, "bidirecional"
        else:
            (de, para), direcao = next(iter(sentidos)), "origem_para_destino"
        saida.append(
            RelacaoEntrePaises(
                origem=de,
                destino=para,
                tipo=tipo,
                intensidade=_intensidade(lista),
                direcao=direcao,
                confianca=_confianca(lista),
                evidencias=[f"rel:{a.id}" for a in lista],
                cenario="presente",
                descricao=_descricao(lista),
                fontes=_fontes_da_relacao(lista, paginas),
            )
        )
    return saida
