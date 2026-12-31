"""Dossiê: a base de evidência de uma análise, montada SEM modelo de linguagem.

- T1..Tn: trechos da busca híbrida (`rag.busca.recuperar`) para a pergunta e os atores;
- G1..Gm: afirmações do grafo temporal (`graphrag.temporal.evidencias_para_busca`) e as dos
  sinais do período;
- S1..Sk: sinais fracos (relações que aparecem pela primeira vez e mudanças nos últimos
  `DIAS_DE_SINAIS` dias) que tocam as entidades do dossiê. Sinal não se cita: aponta para G.

Cópia não é confirmação: a mesma matéria em outro veículo não ocupa outro trecho (fica só o nome do
veículo em `copias`) e não conta como outra voz (`vozes.py`).

O modelo só pode citar T e G, e a citação é conferida contra `texto` do item. Texto de fonte é dado:
sem invisíveis, com as marcas de delimitação neutralizadas e cortado em `MAX_CARACTERES`.
"""

from __future__ import annotations

import re
import unicodedata
import uuid
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from daily_intelligence.relevancia import ORGANIZACOES, REGIOES, atores_em
from database.models import Document, Source
from graphrag import temporal
from graphrag.normalizacao import APELIDOS, nomeia, normalizar
from prospective_engine.esquema import Delimitacao, FonteCitada, NoticiaRecente
from prospective_engine.vozes import agrupar, quase_iguais, sequencias
from rag import busca
from rag.pergunta import nucleo
from shared.geografia import detectar_paises

MAX_CARACTERES = 1500
MAX_TRECHOS = 16
MAX_POR_FONTE = 2  # uma fonte só se repete mais que isso depois que as outras falaram
MINIMO_DE_TRECHOS = 4  # com menos que isso, entram os trechos que quase passaram na busca
MAX_RELACOES = 24
MAX_SINAIS = 8
DIAS_DE_SINAIS = 120
_MARCAS = re.compile(
    r"<\s*/?\s*(?:dossie|trecho|relacao|sinal|noticia_recente)\b[^>]*>", re.IGNORECASE
)


def limpar(texto: str | None) -> str:
    """Tira controles e invisíveis (categoria Unicode C, exceto quebra de linha e tabulação) e as
    marcas de delimitação do dossiê que a fonte trouxer."""
    limpo = "".join(
        c for c in texto or "" if c in "\n\t" or not unicodedata.category(c).startswith("C")
    )
    return _MARCAS.sub("[marca removida]", limpo)


def _atributo(valor: str | None) -> str:
    return limpar(valor).replace('"', "'").replace("\n", " ")[:200]


@dataclass(frozen=True)
class ItemDoDossie:
    ref: str
    fonte_id: uuid.UUID | None
    chunk_id: int | None
    tipo_da_fonte: str | None
    titulo: str
    veiculo: str
    url: str | None
    data: datetime | None
    texto: str  # trecho (T) ou evidência literal da relação (G): o que a citação precisa conter
    relevante: bool = True
    descricao: str | None = None  # só G: "Brasil → China · sanciona · fato · em_vigor"
    copias: tuple[str, ...] = ()  # só T: outros veículos com o mesmo texto
    pagina: int | None = None  # documento do acervo: a página de onde o texto saiu
    anexado: bool = False  # só T: de um documento que a pessoa anexou à pergunta

    @property
    def fonte(self) -> str:
        """Título e veículo; um documento enviado por alguém não tem veículo."""
        veiculo = _atributo(self.veiculo)
        return _atributo(self.titulo) + (f" ({veiculo})" if veiculo else "")


@dataclass(frozen=True)
class SinalDoDossie:
    ref: str
    texto: str
    data: datetime | None
    refs: tuple[str, ...]  # afirmações (G) que mostram o sinal


@dataclass
class Dossie:
    delimitacao: Delimitacao
    trechos: list[ItemDoDossie] = field(default_factory=list)
    relacoes: list[ItemDoDossie] = field(default_factory=list)
    sinais: list[SinalDoDossie] = field(default_factory=list)
    evidencia_suficiente: bool = False
    modo_da_busca: str = ""
    # Atores da delimitação que nenhum trecho nem relação do dossiê menciona.
    atores_sem_evidencia: tuple[str, ...] = ()
    # Documentos anexados que não entraram: (título, "sem_trecho" | "nao_lido" | "fora_da_base").
    anexos_fora: tuple[tuple[str, str], ...] = ()
    # Contexto da semana (prospective_engine/noticias_recentes.py): marcado e NÃO citável.
    noticias: list[NoticiaRecente] = field(default_factory=list)
    # Por que não há notícia: "" (há, ou a busca está desligada) | "nada" | "sem_resposta".
    sem_noticias: str = ""

    @property
    def relevantes(self) -> int:
        return sum(i.relevante for i in self.trechos) + len(self.relacoes)

    @property
    def vazio(self) -> bool:
        return self.relevantes == 0

    def o_que_falta(self) -> str:
        """Por que a evidência não basta, para quem lê; "" quando basta. Regra em `montar`."""
        if self.evidencia_suficiente:
            return ""
        relevantes = [t for t in self.trechos if t.relevante]
        if not relevantes:
            return "nenhum trecho da base trata da pergunta"
        if len({t.fonte_id for t in relevantes}) < MINIMO_DE_VOZES:
            return "a base só tem uma fonte sobre a pergunta"
        if _vozes(relevantes) < MINIMO_DE_VOZES:
            return "as fontes da base sobre a pergunta não são de dois veículos diferentes"
        if self.atores_sem_evidencia:
            return "a base não fala de todos os atores da pergunta"
        return "a busca achou poucos trechos sobre a pergunta"

    def item(self, ref: str) -> ItemDoDossie | None:
        return next((i for i in self.trechos + self.relacoes if i.ref == ref), None)

    def fontes(self) -> list[FonteCitada]:
        vistas: dict[uuid.UUID, FonteCitada] = {}
        for i in self.trechos + self.relacoes:
            if i.fonte_id is not None and i.fonte_id not in vistas:
                vistas[i.fonte_id] = FonteCitada(
                    id=i.fonte_id,
                    tipo="pdf" if i.tipo_da_fonte == "pdf" else "noticia",
                    titulo=i.titulo or "(sem título)",
                    veiculo=i.veiculo or "",
                    url=i.url,
                    publicada_em=i.data,
                )
        return list(vistas.values())

    def receber(self, noticias: Callable[[], tuple[list[NoticiaRecente], str]] | None) -> None:
        """As notícias que estavam sendo buscadas em paralelo (`noticias_recentes.buscar_para`)."""
        if noticias is not None:
            self.noticias, self.sem_noticias = noticias()

    def texto(self) -> str:
        partes = ["<dossie>"]
        for t in self.trechos:
            copias = f' copiado_em="{_atributo(", ".join(t.copias))}"' if t.copias else ""
            anexado = ' anexado="sim"' if t.anexado else ""
            partes.append(
                f'<trecho id="{t.ref}" fonte="{t.fonte}" '
                f'data="{_data(t.data)}" tipo="{t.tipo_da_fonte or ""}"{anexado}{copias}>\n'
                f"{limpar(t.texto)[:MAX_CARACTERES]}\n</trecho>"
            )
        for g in self.relacoes:
            partes.append(
                f'<relacao id="{g.ref}" fonte="{g.fonte}" '
                f'data="{_data(g.data)}">\n{limpar(g.descricao)}\n'
                f'evidência: "{limpar(g.texto)[:MAX_CARACTERES]}"\n</relacao>'
            )
        for s in self.sinais:
            partes.append(f'<sinal id="{s.ref}" data="{_data(s.data)}">{limpar(s.texto)}</sinal>')
        for i, n in enumerate(self.noticias, start=1):
            lide = f"\n{limpar(n.lide)}" if n.lide else ""
            partes.append(
                f'<noticia_recente id="N{i}" marca="notícia recente" '
                f'quem_fala="{_QUEM_FALA[n.tipo]}" '
                f'veiculo="{_atributo(n.veiculo)}" data="{_data(n.publicada_em)}">\n'
                f"{limpar(n.titulo)}{lide}\n</noticia_recente>"
            )
        partes.append("</dossie>")
        return "\n".join(partes)


_QUEM_FALA = {
    "imprensa": "imprensa",
    "oficial": "posição oficial",
    "analise": "centro de análise",
}


def _data(momento: datetime | None) -> str:
    return momento.date().isoformat() if momento else "desconhecida"


def _descricao(a: temporal.AfirmacaoComFonte) -> str:
    detalhes = " · ".join(x for x in (a.predicado, a.assercao, a.vigencia) if x)
    return f"{a.origem.nome} → {a.destino.nome} · {detalhes}"


def _de_afirmacao(
    ref: str, a: temporal.AfirmacaoComFonte, pagina: int | None = None
) -> ItemDoDossie:
    return ItemDoDossie(
        ref=ref,
        fonte_id=a.fonte_id,
        chunk_id=a.chunk_id,
        tipo_da_fonte=a.tipo_da_fonte,
        titulo=a.titulo or "",
        veiculo=a.veiculo or "",
        url=a.url,
        data=a.data,
        texto=a.evidencia,
        descricao=_descricao(a),
        pagina=pagina,
    )


def _variantes(ator: str) -> set[str]:
    """O nome, a forma canônica e os apelidos que levam a ela (OTAN/NATO, ONU/UN...)."""
    canonico = normalizar(ator)
    return {ator, canonico} | {k for k, v in APELIDOS.items() if v == canonico}


def cobre(ator: str, texto: str) -> bool:
    """O texto menciona o ator: se é um país, por qualquer nome ou gentílico dele (pt, en, es); se
    não, pelo nome ou apelido, como palavra inteira. Organização e região valem também no nome que
    as outras línguas usam ("Mercosur", "IMF", "Middle East")."""
    paises = detectar_paises(ator)
    if paises:
        return not set(paises).isdisjoint(detectar_paises(texto))
    if any(nomeia(v, texto) for v in _variantes(ator)):
        return True
    conhecidos = set(atores_em(ator, governantes=False)) & {*ORGANIZACOES, *REGIOES}
    return bool(conhecidos) and not conhecidos.isdisjoint(atores_em(texto, governantes=False))


def _cobre_entidade(ator: str, e: temporal.EntidadeDoGrafo) -> bool:
    if e.iso3 and e.iso3 in set(detectar_paises(ator)):
        return True
    return normalizar(e.nome) == normalizar(ator) or cobre(ator, e.nome)


def _toca(atores: list[str], a: temporal.AfirmacaoComFonte) -> bool:
    return any(_cobre_entidade(x, e) for x in atores for e in (a.origem, a.destino))


MINIMO_DE_VOZES = 2
MAX_ACELERACOES = 3
# Sufixos de dois níveis comuns nas fontes (o resto do mundo usa um nível: .com, .de, .fr...).
_SUFIXOS_DUPLOS = {
    "co.uk",
    "org.uk",
    "ac.uk",
    "gov.uk",
    "com.br",
    "org.br",
    "gov.br",
    "net.br",
    "com.au",
    "net.au",
    "org.au",
    "co.jp",
    "co.kr",
    "co.in",
    "co.za",
    "com.ar",
    "com.mx",
    "com.cn",
    "co.nz",
    "com.tr",
    "com.sg",
    "com.hk",
    "co.il",
}


def veiculo_normalizado(bruto: str | None) -> str:
    """O veículo pelo domínio registrado, sem subdomínio nem sufixo: `bbc.co.uk` e `www.bbc.com`
    viram "bbc"; `g1.globo.com`, "globo". Nome sem ponto ("Reuters") vira minúsculo."""
    texto = (bruto or "").strip().casefold()
    texto = re.sub(r"^[a-z]+://", "", texto).split("/")[0].split(":")[0]
    partes = [p for p in texto.split(".") if p]
    if len(partes) < 2:
        return texto
    if len(partes) >= 3 and ".".join(partes[-2:]) in _SUFIXOS_DUPLOS:
        return partes[-3]
    return partes[-2]


def vozes_independentes(itens) -> int:
    """Quantas vozes há nos itens do dossiê: o mesmo veículo, a mesma agência ou o mesmo texto
    contam uma vez. Sem veículo (um PDF do acervo), a fonte conta por si."""
    return len(
        agrupar(
            itens,
            texto=lambda i: i.texto,
            veiculo=lambda i: veiculo_normalizado(i.veiculo),
            fonte=lambda i: i.fonte_id,
        )
    )


def _vozes(trechos: list[ItemDoDossie]) -> int:
    """As vozes que contam para a evidência bastar: só fonte de veículo conhecido."""
    return vozes_independentes(
        t for t in trechos if t.fonte_id is not None and veiculo_normalizado(t.veiculo)
    )


def _sem_copias(resultados) -> list[tuple[busca.Resultado, tuple[str, ...]]]:
    """Os resultados sem a mesma matéria repetida em outra fonte, na ordem da busca, cada um com os
    veículos das cópias dele."""
    guardados: list[tuple] = []
    for r in resultados:
        conjunto = sequencias(r.texto)
        for outro, dele, copias in guardados:
            if outro.fonte_id != r.fonte_id and quase_iguais(conjunto, dele):
                if r.veiculo and r.veiculo not in copias:
                    copias.append(r.veiculo)
                break
        else:
            guardados.append((r, conjunto, []))
    return [(r, tuple(copias)) for r, _, copias in guardados]


def _dos_anexos(
    sessao: Session, documentos: list[uuid.UUID], consulta: str, **modelos
) -> tuple[list[busca.Resultado], tuple[tuple[str, str], ...]]:
    """Os trechos dos documentos anexados e os que ficaram de fora. Cada documento tem o seu lugar:
    a busca é feita dentro dele, e a nota baixa não o tira (a pessoa pediu que fosse lido)."""
    por_documento = MAX_TRECHOS // 2 // max(1, len(documentos))
    trechos: list[busca.Resultado] = []
    fora: list[tuple[str, str]] = []
    for ident in documentos:
        achados = busca.buscar(
            sessao, consulta, k=por_documento, filtros=busca.Filtros(fontes=(ident,)), **modelos
        )
        trechos += [r for r in achados if r.proximo] or achados[:2]
        if not achados:
            fora.append(_por_que_ficou_fora(sessao, ident))
    return trechos, tuple(fora)


def _por_que_ficou_fora(sessao: Session, ident: uuid.UUID) -> tuple[str, str]:
    """(título, motivo). Só documento aprovado e já dividido em trechos está na busca."""
    documento = sessao.get(Document, ident)
    if documento is None or documento.review_status != "aprovado":
        return "", "fora_da_base"  # apagado ou em revisão: o título não se mostra
    fonte = sessao.get(Source, ident)
    lido = fonte is not None and fonte.indexed_at is not None
    return documento.title or documento.original_filename, "sem_trecho" if lido else "nao_lido"


def da_busca(rec: busca.Recuperacao, atores: list[str]) -> list[busca.Resultado]:
    """Os trechos que a busca aprovou; se são poucos, também os que quase passaram. Com atores na
    delimitação, só vale trecho que menciona algum deles: a busca lexical casa palavras comuns
    ("futuro", "relação") e traria a base inteira para qualquer pergunta."""

    def serve(r: busca.Resultado) -> bool:
        return not atores or any(cobre(x, f"{r.titulo}\n{r.texto}") for x in atores)

    aprovados = [r for r in rec.resultados if r.relevante and serve(r)]
    faltam = max(0, MINIMO_DE_TRECHOS - len(aprovados))
    return aprovados + [r for r in rec.proximos if serve(r)][:faltam]


def montar(
    sessao: Session,
    delimitacao: Delimitacao,
    *,
    embeddings,
    reranqueador,
    hoje: datetime | None = None,
) -> Dossie:
    consulta = " ".join([nucleo(delimitacao.pergunta), *delimitacao.atores])[:300]
    rec = busca.recuperar(
        sessao,
        consulta,
        embeddings=embeddings,
        reranqueador=reranqueador,
        # tudo o que o rerank lê: abaixo saem os reprovados, os sem ator e as cópias
        k_inicial=busca.JANELA_RERANK,
        k_maximo=busca.JANELA_RERANK,
        max_por_fonte=MAX_POR_FONTE,
    )
    anexados, anexos_fora = _dos_anexos(
        sessao,
        delimitacao.documentos,
        consulta,
        embeddings=embeddings,
        reranqueador=reranqueador,
    )
    dos_anexos = {r.chunk_id for r in anexados}
    atores = list(delimitacao.atores)
    usados = anexados + [r for r in da_busca(rec, atores) if r.chunk_id not in dos_anexos]
    aprovados = {r.chunk_id for r in usados if r.relevante}
    trechos = [
        ItemDoDossie(
            ref=f"T{i}",
            fonte_id=r.fonte_id,
            chunk_id=r.chunk_id,
            tipo_da_fonte=r.tipo,
            titulo=r.titulo,
            veiculo=r.veiculo,
            url=r.url,
            data=r.publicada_em,
            texto=r.texto,
            relevante=r.proximo,
            copias=copias,
            pagina=r.pagina,
            anexado=r.chunk_id in dos_anexos,
        )
        for i, (r, copias) in enumerate(_sem_copias(usados)[:MAX_TRECHOS], start=1)
    ]

    afirmacoes = temporal.evidencias_para_busca(
        sessao, consulta, [r.chunk_id for r in usados], limite=MAX_RELACOES * 2
    )
    if atores:
        afirmacoes = [a for a in afirmacoes if _toca(atores, a)]
    afirmacoes = afirmacoes[:MAX_RELACOES]
    por_id = {a.id: a for a in afirmacoes}
    entidades = {
        e.id
        for a in afirmacoes
        for e in (a.origem, a.destino)
        if not atores or any(_cobre_entidade(x, e) for x in atores)
    }

    hoje = hoje or datetime.now(UTC)
    achados = temporal.sinais(
        sessao, desde=hoje - timedelta(days=DIAS_DE_SINAIS), ate=hoje, entidades=entidades
    )
    brutos: list[tuple[str, datetime | None, list[temporal.AfirmacaoComFonte]]] = []
    for n in achados.novas:
        a = n.afirmacao
        texto = f"relação nova ({n.tipo}) entre {a.origem.nome} e {a.destino.nome}"
        brutos.append((texto, a.data, [a]))
    for m in achados.mudancas:
        texto = (
            f"mudança ({m.tipo}) na relação entre {m.depois.origem.nome} e {m.depois.destino.nome}"
        )
        brutos.append((texto, m.data, [m.antes, m.depois]))
    brutos.sort(key=lambda b: b[1] or datetime.min.replace(tzinfo=UTC), reverse=True)
    # O que acelerou vem primeiro: passou por um teste, e não só por aparecer.
    subiram = temporal.aceleracoes(
        sessao, hoje=hoje, entidades=entidades, limite=MAX_ACELERACOES, afirmacoes_por_par=2
    )
    brutos[:0] = [
        (
            f"a base passou a falar mais da relação entre {x.a.nome} e {x.b.nome}: "
            f"{x.dias_recentes} dias com notícia no último mês, contra {x.dias_antes} nos cinco "
            "meses anteriores",
            x.afirmacoes[0].data,
            x.afirmacoes,
        )
        for x in subiram
    ]
    for _, _, lista in brutos[:MAX_SINAIS]:
        for a in lista:
            por_id.setdefault(a.id, a)

    ordem = sorted(por_id.values(), key=lambda a: (a.data is None, a.data or hoje, a.id))
    ordem = ordem[:MAX_RELACOES]
    ref_de = {a.id: f"G{i}" for i, a in enumerate(ordem, start=1)}
    paginas = temporal.paginas_dos_trechos(sessao, ordem)
    relacoes = [_de_afirmacao(ref_de[a.id], a, paginas.get(a.chunk_id)) for a in ordem]
    sinais = []
    for texto, data, lista in brutos[:MAX_SINAIS]:
        refs = tuple(ref_de[a.id] for a in lista if a.id in ref_de)
        if refs:
            ref = f"S{len(sinais) + 1}"
            sinais.append(SinalDoDossie(ref, f"{texto} (ver {', '.join(refs)})", data, refs))

    sem_evidencia = tuple(
        x
        for x in atores
        if not any(cobre(x, f"{t.titulo}\n{t.texto}") for t in trechos)
        and not any(_cobre_entidade(x, e) for a in por_id.values() for e in (a.origem, a.destino))
    )
    # M6 da revisão (regra aprovada pelo Paulo): "suficiente" exige pelo menos 2 veículos distintos
    # entre as fontes relevantes. Desde a versão 4 o que conta é a voz: domínio normalizado
    # (bbc.co.uk = bbc.com) e, também, nota de agência e matéria copiada contam uma vez.
    return Dossie(
        delimitacao=delimitacao,
        trechos=trechos,
        relacoes=relacoes,
        sinais=sinais,
        evidencia_suficiente=rec.suficiente
        and _vozes([t for t in trechos if t.chunk_id in aprovados]) >= MINIMO_DE_VOZES
        and not sem_evidencia,
        modo_da_busca=rec.modo,
        atores_sem_evidencia=sem_evidencia,
        anexos_fora=anexos_fora,
    )
