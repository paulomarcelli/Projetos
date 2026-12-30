"""Grafo temporal com PostgreSQL de verdade (LLM falso): migração 0005, PDF e notícia no grafo,
extração incremental, relações que sobrevivem à retenção, mudanças no tempo e consultas."""

from __future__ import annotations

import hashlib
import os
import uuid

import pytest
from alembic import command
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from test_base_db import cfg_alembic

URL = os.environ.get("IRIS_TEST_DATABASE_URL")

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not URL, reason="defina IRIS_TEST_DATABASE_URL para rodar os testes com banco"
    ),
]

LIMPAR = (
    "DELETE FROM documents; TRUNCATE news_articles, sources, optimizer_cache, graph_entities, "
    "graph_communities CASCADE"
)


@pytest.fixture
def banco():
    command.upgrade(cfg_alembic(), "head")
    eng = create_engine(URL)
    with eng.begin() as conn:
        conn.execute(text(LIMPAR))
    yield eng
    with eng.begin() as conn:
        conn.execute(text(LIMPAR))
    eng.dispose()


@pytest.fixture
def fabrica(banco):
    return sessionmaker(bind=banco, expire_on_commit=False)


TEXTO = "Brasil e China\n\nO Brasil e a China assinaram um acordo de cooperação."


def _noticia_com_relacao_antiga(conn) -> tuple[uuid.UUID, int]:
    """Notícia, trecho e uma relação no formato da Fase 2 (esquema 0004)."""
    artigo = uuid.uuid4()
    conn.execute(
        text(
            "INSERT INTO news_articles (id, url, canonical_url, title, outlet, origin, excerpt, "
            "published_at, index_status, graph_status) VALUES (:i, 'https://x.example/a', "
            "'https://x.example/a', 'Brasil e China', 'x.example', 'rss', 'Acordo.', "
            "'2026-11-20T10:00:00Z', 'done', 'done')"
        ),
        {"i": artigo},
    )
    conn.execute(
        text(
            "INSERT INTO sources (id, kind, news_article_id, title, url, publisher, authors, "
            "published_at, date_precision, countries, regions, themes, credibility, "
            "index_status) VALUES (:i, 'noticia', :i, 'Brasil e China', 'https://x.example/a', "
            "'x.example', '[]', '2026-11-20T10:00:00Z', 'dia', '{}', '{}', '{}', "
            "'nao_avaliada', 'done')"
        ),
        {"i": artigo},
    )
    chunk = conn.execute(
        text(
            "INSERT INTO source_chunks (source_id, level, ordinal, text, start_char, end_char, "
            "text_sha256, splitter_version, countries) VALUES (:i, 'original', 0, :t, 0, :f, :h, "
            "'rcts-1', '{}') RETURNING id"
        ),
        {"i": artigo, "t": TEXTO, "f": len(TEXTO), "h": hashlib.sha256(TEXTO.encode()).hexdigest()},
    ).scalar_one()
    for nome in ("Brasil", "China"):
        conn.execute(
            text(
                "INSERT INTO graph_entities (name, normalized_name, kind, aliases, mention_count) "
                "VALUES (:n, lower(:n), 'pais', '[]', 1)"
            ),
            {"n": nome},
        )
    conn.execute(
        text(
            "INSERT INTO graph_relations (source_id, target_id, kind, evidence, chunk_id, "
            "article_id, extractor) SELECT a.id, b.id, 'coopera_com', 'assinaram um acordo', :c, "
            ":i, 'antigo/grafo-1' FROM graph_entities a, graph_entities b "
            "WHERE a.name='Brasil' AND b.name='China'"
        ),
        {"c": chunk, "i": artigo},
    )
    return artigo, chunk


def test_migracao_0005_preenche_o_retrato_e_volta(banco):
    cfg = cfg_alembic()
    command.downgrade(cfg, "0004")
    try:
        with banco.begin() as conn:
            artigo, chunk = _noticia_com_relacao_antiga(conn)
        command.upgrade(cfg, "0005")
        with banco.connect() as conn:
            linha = conn.execute(
                text(
                    "SELECT doc_source_id, chunk_sha256, map_type, claim_type, doc_kind, "
                    "doc_title, doc_url, doc_publisher, doc_date_precision, assertion "
                    "FROM graph_relations"
                )
            ).one()
        assert linha.doc_source_id == artigo
        assert linha.chunk_sha256 == hashlib.sha256(TEXTO.encode()).hexdigest()
        assert (linha.map_type, linha.claim_type) == ("cooperacao", "afirmacao_de_fonte")
        assert (linha.doc_kind, linha.doc_title, linha.doc_publisher) == (
            "noticia",
            "Brasil e China",
            "x.example",
        )
        assert linha.doc_date_precision == "dia" and linha.assertion is None  # não inventa

        # A matéria sai (retenção): a relação fica, com o retrato da fonte.
        with banco.begin() as conn:
            conn.execute(text("DELETE FROM news_articles WHERE id = :i"), {"i": artigo})
            sobra = conn.execute(
                text("SELECT chunk_id, doc_source_id, article_id, doc_title FROM graph_relations")
            ).one()
        assert tuple(sobra) == (None, None, None, "Brasil e China")

        # Volta para 0004: a relação sem trecho não cabe no esquema antigo e sai; o resto fica.
        command.downgrade(cfg, "0004")
        with banco.connect() as conn:
            assert conn.execute(text("SELECT count(*) FROM graph_relations")).scalar_one() == 0
            assert conn.execute(text("SELECT count(*) FROM graph_entities")).scalar_one() == 2
    finally:
        command.upgrade(cfg, "head")


def test_fks_set_null_do_grafo_sao_conferidas_no_commit(banco):
    """Apagar uma matéria chega à mesma relação por três caminhos SET NULL (matéria, fonte e
    trecho). Conferidas na hora, a ordem dos gatilhos decidia se a retenção falhava."""
    with banco.connect() as conn:
        linhas = conn.execute(
            text(
                "SELECT conname, condeferrable, condeferred FROM pg_constraint "
                "WHERE conrelid = 'graph_relations'::regclass AND confdeltype = 'n'"
            )
        ).all()
    assert {n for n, *_ in linhas} == {
        "fk_graph_relations_article_id_news_articles",
        "fk_graph_relations_chunk_id_source_chunks",
        "fk_graph_relations_doc_source_id_sources",
    }
    assert all(adiavel and adiada for _, adiavel, adiada in linhas)


def test_migracao_0005_ida_e_volta_com_relacao_intacta(banco):
    cfg = cfg_alembic()
    command.downgrade(cfg, "0004")
    try:
        with banco.begin() as conn:
            artigo, chunk = _noticia_com_relacao_antiga(conn)
        command.upgrade(cfg, "0005")
        command.downgrade(cfg, "0004")
        with banco.connect() as conn:
            volta = conn.execute(
                text("SELECT chunk_id, article_id, kind, evidence FROM graph_relations")
            ).one()
        assert tuple(volta) == (chunk, artigo, "coopera_com", "assinaram um acordo")
    finally:
        command.upgrade(cfg, "head")


# ------------------------------------------------------------------ extração incremental

from datetime import UTC, date, datetime, timedelta  # noqa: E402

from sqlalchemy import func, select  # noqa: E402
from test_base_db import PAGINAS, documento_id  # noqa: E402,F401

import rag.base as base  # noqa: E402
from database.models import (  # noqa: E402
    DocumentPage,
    GraphEntity,
    GraphExtraction,
    GraphRelation,
    NewsArticle,
    Source,
    SourceChunk,
)
from graphrag import temporal_bd  # noqa: E402
from graphrag.extracao_temporal import ErroDeExtracao, interpretar  # noqa: E402
from optimizer.token_guard import OrcamentoExcedido  # noqa: E402

REGRAS = [  # (palavras no trecho, entidades, relação)
    (
        ("Brasil", "Argentina"),
        ["Brasil", "Argentina"],
        ("Brasil", "Argentina", "negocia_com", "O Brasil e a Argentina negociam tarifas"),
    ),
    (
        ("Argentina", "Chile"),
        ["Argentina", "Chile"],
        ("Argentina", "Chile", "firma_acordo_com", "La Argentina y Chile firmaron un acuerdo"),
    ),
    (
        ("Brasil", "China"),
        ["Brasil", "China"],
        ("Brasil", "China", "coopera_com", "O Brasil e a China assinaram um acordo"),
    ),
    (
        ("Brasil", "China"),
        ["Brasil", "China"],
        ("Brasil", "China", "sanciona", "O Brasil impôs sanções à China"),
    ),
]


class ExtratorFalso:
    """Responde como o modelo responderia a cada trecho e passa pelo validador de verdade."""

    nome = "falso/grafo-temporal-1"

    def __init__(self, falhar_com=None, orcamento_em=None):
        self.chamadas: list[str] = []
        self.falhar_com = falhar_com
        self.orcamento_em = orcamento_em

    def estimar_entrada(self, *, titulo, trecho, data_do_documento, precisao_da_data=None):
        return 1000

    def extrair(self, *, titulo, trecho, data_do_documento, precisao_da_data=None):
        if self.orcamento_em is not None and len(self.chamadas) >= self.orcamento_em:
            raise OrcamentoExcedido("extracao: orçamento")
        self.chamadas.append(trecho)
        if self.falhar_com and self.falhar_com in trecho:
            raise ErroDeExtracao("a resposta do modelo não é JSON válido")
        entidades, relacoes = {}, []
        for palavras, nomes, (o, d, p, ev) in REGRAS:
            if all(w in trecho for w in palavras) and ev in trecho:
                entidades.update({n: {"nome": n, "tipo": "pais"} for n in nomes})
                relacoes.append(
                    {
                        "origem": o,
                        "destino": d,
                        "predicado": p,
                        "assercao": "fato",
                        "vigencia": "em_vigor",
                        "intensidade": "moderada",
                        "confianca": "alta",
                        "evidencia": ev,
                    }
                )
        bruto = json.dumps({"entidades": list(entidades.values()), "relacoes": relacoes})
        return interpretar(bruto, trecho)


import json  # noqa: E402


def _noticia(fabrica, *, titulo="Brasil e China", excerpt=None, publicada=None) -> uuid.UUID:
    with fabrica() as s:
        a = NewsArticle(
            url=f"https://n.example/{uuid.uuid4()}",
            canonical_url=f"https://n.example/{uuid.uuid4()}",
            title=titulo,
            outlet="n.example",
            origin="rss",
            excerpt=excerpt or "O Brasil e a China assinaram um acordo de cooperação.",
            published_at=publicada or datetime(2026, 11, 20, tzinfo=UTC),
            graph_status="pending",
        )
        s.add(a)
        s.flush()
        base.indexar_fonte(s, base.registrar_noticia(s, a), None, modelo="x", dimensao=768)
        s.commit()
        return a.id


def test_pdf_e_noticia_entram_no_grafo_temporal(documento_id, fabrica):  # noqa: F811
    artigo = _noticia(fabrica)
    ext = ExtratorFalso()
    rel = temporal_bd.extrair_pendentes(fabrica, ext)
    assert rel.trechos == 3 and rel.falhas == 0 and rel.relacoes_novas == 3

    with fabrica() as s:
        relacoes = s.scalars(select(GraphRelation).order_by(GraphRelation.id)).all()
        por_tipo = {r.doc_kind: r for r in relacoes}
        pdf, noticia = por_tipo["pdf"], por_tipo["noticia"]
        assert pdf.doc_source_id == documento_id and pdf.article_id is None
        assert (pdf.doc_title, pdf.doc_date_precision) == ("Relatório Mercosul", "ano")
        assert noticia.article_id == artigo and noticia.doc_date_precision == "dia"
        for r in relacoes:
            assert r.map_type == "cooperacao" and r.claim_type == "afirmacao_de_fonte"
            assert (r.assertion, r.validity, r.confidence) == ("fato", "em_vigor", "alta")
            trecho = s.get(SourceChunk, r.chunk_id)
            assert r.chunk_sha256 == trecho.text_sha256 and r.evidence in trecho.text
        isos = dict(s.execute(select(GraphEntity.name, GraphEntity.iso3)).all())
        assert isos == {"Brasil": "BRA", "Argentina": "ARG", "Chile": "CHL", "China": "CHN"}
        assert s.get(NewsArticle, artigo).graph_status == "done"
        feitos = s.scalars(select(GraphExtraction)).all()
        assert len(feitos) == 3 and {f.status for f in feitos} == {"done"}

    # Nada novo: nada volta ao modelo.
    outra = ExtratorFalso()
    assert temporal_bd.extrair_pendentes(fabrica, outra).trechos == 0 and not outra.chamadas


def test_pais_ja_gravado_com_outro_nome_nao_se_repete(documento_id, fabrica):  # noqa: F811
    """O código diz qual é o país: a linha antiga ("Brasil (república)") é usada, e a leitura mostra
    o nome de hoje, igual ao do mapa."""
    from sqlalchemy import select

    from database.models import GraphEntity
    from graphrag import temporal, temporal_bd

    with fabrica() as s, s.begin():
        s.add(
            GraphEntity(
                name="Brasil (república)",
                normalized_name="brasil republica",
                kind="pais",
                iso3="BRA",
                aliases=[],
            )
        )
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        brasil = s.scalars(select(GraphEntity).where(GraphEntity.iso3 == "BRA")).all()
        assert [b.name for b in brasil] == ["Brasil (república)"] and brasil[0].mention_count > 0
        assert temporal._entidade(brasil[0]).nome == "Brasil"


def test_paises_da_pergunta_valem_por_gentilico_e_nao_por_verbo(fabrica):
    from database.models import GraphEntity
    from graphrag.consulta import entidades_na_pergunta

    linhas = [("Irã", "ira", "pais", "IRN"), ("Brasil", "brasil", "pais", "BRA")]
    linhas += [("OTAN", "otan", "bloco", None), ("União Europeia", "uniao europeia", "bloco", None)]
    with fabrica() as s, s.begin():
        s.add_all(
            GraphEntity(name=n, normalized_name=chave, kind=tipo, iso3=iso3, aliases=[])
            for n, chave, tipo, iso3 in linhas
        )
    with fabrica() as s:
        pergunta = "Eu acho que a indústria brasileira irá crescer; e a Otan?"
        assert {e.name for e in entidades_na_pergunta(s, pergunta)} == {"Brasil", "OTAN"}
        assert [e.name for e in entidades_na_pergunta(s, "O programa do Irã")] == ["Irã"]


def test_trecho_alterado_extrai_de_novo_e_a_relacao_paga_fica(documento_id, fabrica, monkeypatch):  # noqa: F811
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        antes = {r.id for r in s.scalars(select(GraphRelation))}

        from rag.segmentacao import segmentar as original

        monkeypatch.setattr(base, "segmentar", lambda t: original(t, tamanho=60, sobreposicao=0))
        r = base.indexar_fonte(
            s, s.get(Source, documento_id), None, modelo="x", dimensao=768, forcar=True
        )
        s.commit()
        assert r.trechos_apagados
    ext = ExtratorFalso()
    rel = temporal_bd.extrair_pendentes(fabrica, ext)
    assert rel.trechos == len(ext.chamadas) > 0
    with fabrica() as s:
        depois = {r.id: r for r in s.scalars(select(GraphRelation))}
        assert antes <= set(depois)  # nenhuma relação paga sumiu
        # a mesma citação achada de novo é a mesma afirmação: volta a apontar para o trecho
        # atual em vez de ficar órfã e duplicar (revisão da Sabrina, Fase 3, item 5)
        religadas = [r for r in depois.values() if r.id in antes and r.chunk_id is not None]
        assert religadas and len(depois) == len(antes)
        for r in religadas:
            assert r.evidence in s.get(SourceChunk, r.chunk_id).text


def test_retencao_nao_apaga_o_grafo_pago(fabrica, make_settings):
    from daily_intelligence import retencao

    artigo = _noticia(fabrica)
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        s.get(NewsArticle, artigo).collected_at = datetime.now(UTC) - timedelta(days=400)
        s.commit()
        resultado = retencao.aplicar(s, make_settings())
        s.commit()
        s.expire_all()
        assert resultado.materias_apagadas == 1 and s.get(Source, artigo) is None
        r = s.scalar(select(GraphRelation))
        assert (r.chunk_id, r.doc_source_id, r.article_id) == (None, None, None)
        assert r.doc_title == "Brasil e China" and r.doc_date.date() == date(2026, 11, 20)
        assert {e.name for e in s.scalars(select(GraphEntity))} == {"Brasil", "China"}


def test_falha_num_trecho_nao_para_a_rodada_e_volta_na_proxima(documento_id, fabrica):  # noqa: F811
    _noticia(fabrica)
    rel = temporal_bd.extrair_pendentes(fabrica, ExtratorFalso(falhar_com="Chile"))
    assert (rel.trechos, rel.falhas) == (3, 1)
    with fabrica() as s:
        falhas = s.scalars(select(GraphExtraction).where(GraphExtraction.status == "failed")).all()
        assert len(falhas) == 1 and falhas[0].error_code == "ErroDeExtracao"
    ext = ExtratorFalso()
    rel = temporal_bd.extrair_pendentes(fabrica, ext)
    assert rel.trechos == 1 and rel.falhas == 0 and "Chile" in ext.chamadas[0]


def test_orcamento_esgotado_para_a_rodada_sem_marcar_falha(documento_id, fabrica):  # noqa: F811
    rel = temporal_bd.extrair_pendentes(fabrica, ExtratorFalso(orcamento_em=1))
    assert rel.trechos == 1 and rel.parou_por == "orcamento"
    with fabrica() as s:
        assert len(s.scalars(select(GraphExtraction)).all()) == 1


def test_estimativa_conta_so_o_que_falta(documento_id, fabrica):  # noqa: F811
    _noticia(fabrica)
    est = temporal_bd.estimar(fabrica, ExtratorFalso())
    assert est.trechos == 3 and est.tokens_entrada == 3000
    assert est.tokens_saida_maxima == 3 * temporal_bd.SAIDA_MAXIMA
    assert est.custo_maximo_usd > est.custo_provavel_usd > 0
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    assert temporal_bd.estimar(fabrica, ExtratorFalso()).trechos == 0


def test_relacao_antiga_sem_assercao_e_completada_nao_duplicada(fabrica):
    artigo = _noticia(fabrica)
    with fabrica() as s:
        trecho = s.scalar(select(SourceChunk).where(SourceChunk.source_id == artigo))
        ids = []
        for nome in ("Brasil", "China"):
            e = GraphEntity(
                name=nome, normalized_name=nome.lower(), kind="pais", aliases=[], mention_count=0
            )
            s.add(e)
            s.flush()
            ids.append(e.id)
        s.add(
            GraphRelation(
                source_id=ids[0],
                target_id=ids[1],
                kind="coopera_com",
                evidence="assinaram um acordo",
                chunk_id=trecho.id,
                chunk_sha256=trecho.text_sha256,
                extractor="antigo/grafo-1",
                doc_source_id=artigo,  # como a migração 0005 deixa o legado
            )
        )
        s.commit()
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        r = s.scalars(select(GraphRelation)).one()
        assert (r.assertion, r.map_type, r.extractor) == ("fato", "cooperacao", "antigo/grafo-1")
        assert r.doc_title == "Brasil e China"


def test_mudancas_no_tempo_seguem_a_data_do_documento(fabrica):
    from database.models import GraphRelationChange
    from graphrag import mudancas

    sancao = "O Brasil impôs sanções à China."
    _noticia(fabrica, publicada=datetime(2026, 11, 20, tzinfo=UTC))  # acordo
    _noticia(fabrica, excerpt=sancao, publicada=datetime(2026, 12, 1, tzinfo=UTC))
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso(), depois=mudancas.recalcular)
    with fabrica() as s:
        m = s.scalars(select(GraphRelationChange)).all()
        assert [(x.kind, x.map_type) for x in m] == [("inversao", "conflito")]
        assert s.get(GraphRelation, m[0].before_id).kind == "coopera_com"

    # Uma fonte de 2025 (sanção) extraída DEPOIS: entra antes na linha do tempo.
    _noticia(fabrica, excerpt=sancao, publicada=datetime(2025, 1, 10, tzinfo=UTC))
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso(), depois=mudancas.recalcular)
    with fabrica() as s:
        m = s.scalars(select(GraphRelationChange).order_by(GraphRelationChange.doc_date)).all()
        assert [(x.kind, x.doc_date.year) for x in m] == [("inversao", 2026), ("inversao", 2026)]
        assert s.scalar(select(func.count()).select_from(GraphRelation)) == 3  # nada sobrescrito


# ------------------------------------------------------------------ consultas

from graphrag import mudancas as mudancas_mod  # noqa: E402
from graphrag import temporal  # noqa: E402

D = lambda *a: datetime(*a, tzinfo=UTC)  # noqa: E731


@pytest.fixture
def grafo(documento_id, fabrica):  # noqa: F811
    """PDF de 2024 (Argentina–Chile, Brasil–Argentina) e duas notícias Brasil–China: acordo em
    20/11/2026 e sanção em 01/12/2026."""
    _noticia(fabrica, publicada=D(2026, 11, 20))
    _noticia(fabrica, excerpt="O Brasil impôs sanções à China.", publicada=D(2026, 12, 1))
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso(), depois=mudancas_mod.recalcular)
    with fabrica() as s:
        ids = dict(s.execute(select(GraphEntity.iso3, GraphEntity.id)).all())
    return ids


def test_vizinhanca_de_uma_entidade_num_periodo(grafo, fabrica):
    with fabrica() as s:
        todos = temporal.vizinhanca(s, grafo["BRA"])
        assert {v.entidade.iso3: sorted(v.tipos) for v in todos} == {
            "CHN": ["conflito", "cooperacao"],
            "ARG": ["cooperacao"],
        }
        china = next(v for v in todos if v.entidade.iso3 == "CHN")
        assert china.fontes_distintas == 2 and china.ultima.predicado == "sanciona"
        recente = temporal.vizinhanca(s, grafo["BRA"], desde=D(2026, 11, 25))
        assert [(v.entidade.iso3, v.tipos) for v in recente] == [("CHN", ["conflito"])]
        with pytest.raises(ValueError):
            temporal.vizinhanca(s, grafo["BRA"], desde=D(2026, 12, 2), ate=D(2026, 12, 1))


def test_evolucao_de_uma_relacao_no_tempo(grafo, fabrica):
    with fabrica() as s:
        ev = temporal.evolucao(s, grafo["BRA"], grafo["CHN"])
        assert [(a.predicado, a.data.date().isoformat()) for a in ev.afirmacoes] == [
            ("coopera_com", "2026-11-20"),
            ("sanciona", "2026-12-01"),
        ]
        assert [(m.tipo, m.antes.predicado, m.depois.predicado) for m in ev.mudancas] == [
            ("inversao", "coopera_com", "sanciona")
        ]
        a = ev.afirmacoes[0]
        assert a.titulo == "Brasil e China" and a.tipo_da_fonte == "noticia" and a.evidencia
        assert temporal.evolucao(s, grafo["CHN"], grafo["BRA"]).afirmacoes == ev.afirmacoes


def test_sinais_fracos_relacoes_novas_e_que_mudaram(grafo, fabrica):
    with fabrica() as s:
        sinais = temporal.sinais(s, desde=D(2026, 11, 25))
        assert [(n.tipo, n.afirmacao.predicado) for n in sinais.novas] == [("conflito", "sanciona")]
        assert [(m.tipo, m.depois.predicado) for m in sinais.mudancas] == [("inversao", "sanciona")]
        tudo = temporal.sinais(s, desde=D(2000, 1, 1))
        assert {n.tipo for n in tudo.novas} == {"cooperacao", "conflito"}


@pytest.fixture
def base_cheia(fabrica):
    """Uma base com meses de notícias: trinta pares no ritmo de sempre, um que disparou no último
    mês (Irã e Catar) e um que apareceu ontem (Brasil e Angola)."""
    hoje = D(2026, 12, 6, 12)
    nomes = [f"País {n:02}" for n in range(31)] + ["Irã", "Catar", "Brasil", "Angola"]
    with fabrica.begin() as s:
        entidades = {
            n: GraphEntity(name=n, normalized_name=n.lower(), kind="pais", aliases=[])
            for n in nomes
        }
        s.add_all(entidades.values())
        s.flush()
        ids = {n: e.id for n, e in entidades.items()}

        def materia(a, b, dias, vez=0):
            texto = f"{a} e {b} se reúnem, {dias} dias atrás, {vez}."
            s.add(
                GraphRelation(
                    source_id=ids[a],
                    target_id=ids[b],
                    kind="coopera_com",
                    map_type="cooperacao",
                    evidence=texto,
                    chunk_sha256="0" * 64,
                    extractor="falso",
                    doc_title=texto,
                    doc_date=hoje - timedelta(days=dias),
                )
            )

        for n in range(30):  # a cada dez dias, seis meses seguidos
            for dias in range(n % 10, 180, 10):
                materia(nomes[n], nomes[n + 1], dias)
        for dias in (0, 2, 3, 5, 8, 11, 15, 21):
            materia("Irã", "Catar", dias)
        materia("Catar", "Irã", 90)  # no outro sentido é o mesmo par
        for vez in range(12):  # doze matérias no mesmo dia continuam sendo um dia
            materia("Brasil", "Angola", 1, vez)
    return ids, hoje


def test_aceleracao_aponta_so_o_par_que_disparou(base_cheia, fabrica):
    ids, hoje = base_cheia
    with fabrica() as s:
        (x,) = temporal.aceleracoes(s, hoje=hoje)
        assert {x.a.nome, x.b.nome} == {"Irã", "Catar"}
        assert (x.dias_recentes, x.dias_antes) == (8, 1)
        assert len(x.afirmacoes) == 3 and x.afirmacoes[0].data == hoje  # a mais nova primeiro
        assert temporal.aceleracoes(s, hoje=hoje, entidades={ids["Irã"]}) == [x]
        assert temporal.aceleracoes(s, hoje=hoje, entidades={ids["Brasil"]}) == []
        assert temporal.aceleracoes(s, hoje=hoje, entidades=set()) == []
        # antes de subir, o par não era sinal
        assert temporal.aceleracoes(s, hoje=hoje - timedelta(days=40)) == []


def test_sinais_dos_atores_aparecem_mesmo_com_a_base_cheia(base_cheia, fabrica):
    """Antes, o limite pegava as relações mais antigas da base inteira: a do Brasil, de ontem,
    nunca chegava ao motor."""
    ids, hoje = base_cheia
    desde = hoje - timedelta(days=200)
    with fabrica() as s:
        do_brasil = temporal.sinais(s, desde=desde, entidades={ids["Brasil"]}, limite=5)
        assert {n.afirmacao.destino.nome for n in do_brasil.novas} == {"Angola"}
        ultimas = temporal.sinais(s, desde=desde, limite=1)  # cortou: fica a mais recente
        assert [n.afirmacao.origem.nome for n in ultimas.novas] == ["Brasil"]
        assert temporal.sinais(s, desde=desde, entidades=set()).novas == []


def test_evidencias_do_grafo_para_a_busca(grafo, fabrica, documento_id):  # noqa: F811
    with fabrica() as s:
        pela_pergunta = temporal.evidencias_para_busca(s, "Como estão Brasil e China?", [])
        assert {a.predicado for a in pela_pergunta} == {"coopera_com", "sanciona"}
        trechos = [
            t.id
            for t in s.scalars(select(SourceChunk).where(SourceChunk.source_id == documento_id))
        ]
        pelos_trechos = temporal.evidencias_para_busca(s, "litio", trechos)
        assert {a.predicado for a in pelos_trechos} == {"negocia_com", "firma_acordo_com"}
        no_periodo = temporal.evidencias_para_busca(s, "Brasil e China", [], desde=D(2026, 11, 25))
        assert [a.predicado for a in no_periodo] == ["sanciona"]


def test_relacoes_entre_paises_para_o_mapa(grafo, fabrica):
    from shared.esquemas import RelacaoEntrePaises

    with fabrica() as s:
        rel = temporal.relacoes_entre_paises(s)
        assert all(isinstance(r, RelacaoEntrePaises) for r in rel)
        chave = {(r.origem, r.destino, r.tipo): r for r in rel}
        assert set(chave) == {
            ("ARG", "BRA", "cooperacao"),
            ("ARG", "CHL", "cooperacao"),
            ("BRA", "CHN", "cooperacao"),
            ("BRA", "CHN", "conflito"),
        }
        assert chave[("BRA", "CHN", "conflito")].direcao == "origem_para_destino"
        assert chave[("BRA", "CHN", "cooperacao")].direcao == "bidirecional"
        conflito = chave[("BRA", "CHN", "conflito")]
        assert (conflito.intensidade, conflito.confianca, conflito.cenario) == (
            "moderada",
            "moderada",
            "presente",
        )
        assert conflito.evidencias and all(e.startswith("rel:") for e in conflito.evidencias)
        assert not hasattr(conflito, "plausibilidade")
        assert conflito.descricao == "Brasil sanciona China (1 fonte)."
        assert chave[("BRA", "CHN", "cooperacao")].descricao.startswith("Brasil e China cooperam (")
        recentes = temporal.relacoes_entre_paises(s, desde=D(2026, 11, 25))
        assert [(r.origem, r.destino, r.tipo) for r in recentes] == [("BRA", "CHN", "conflito")]


def test_relacao_tirada_de_um_documento_abre_na_pagina_da_citacao(grafo, documento_id, fabrica):  # noqa: F811
    """A mesma página que o leitor mostra: a citação tem de estar no texto dela."""
    with fabrica() as s:
        rel = {(r.origem, r.destino): r for r in temporal.relacoes_entre_paises(s)}
        (fonte,) = rel[("ARG", "CHL")].fontes
        assert fonte.documento == str(documento_id)
        pagina = s.scalar(
            select(DocumentPage.text).where(
                DocumentPage.document_id == documento_id, DocumentPage.page_number == fonte.pagina
            )
        )
        assert fonte.citacao in " ".join(pagina.split())
        assert all(f.documento is None for f in rel[("BRA", "CHN")].fontes)  # só notícias


# ------------------------------------------------------------------ revisão da Sabrina (Fase 3)


def test_duas_assercoes_do_mesmo_par_no_mesmo_trecho_ficam(fabrica):
    texto = "O Brasil quer cooperar com a China. O Brasil coopera com a China desde 2020."
    artigo = _noticia(fabrica, excerpt=texto)

    def rel(assercao, vigencia, evidencia):
        return dict(
            origem="Brasil",
            destino="China",
            predicado="coopera_com",
            assercao=assercao,
            vigencia=vigencia,
            intensidade="moderada",
            confianca="alta",
            evidencia=evidencia,
        )

    bruto = json.dumps(
        {
            "entidades": [{"nome": "Brasil", "tipo": "pais"}, {"nome": "China", "tipo": "pais"}],
            "relacoes": [
                rel("intencao", "prevista", "O Brasil quer cooperar com a China"),
                rel("fato", "em_vigor", "O Brasil coopera com a China desde 2020"),
            ],
        }
    )
    with fabrica() as s:
        trecho = s.scalar(select(SourceChunk).where(SourceChunk.source_id == artigo))
        novas, _, _ = temporal_bd.salvar(s, trecho, interpretar(bruto, trecho.text), extrator="x/1")
        s.commit()
    assert novas == 2


def test_trecho_deslocado_na_reindexacao_mantem_o_vinculo(fabrica):
    artigo = _noticia(fabrica)
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        a = s.get(NewsArticle, artigo)
        a.excerpt = "Nota da redação.\n\n" + "a" * 3000 + "\n\n" + a.excerpt
        s.commit()
        base.indexar_fonte(s, base.registrar_noticia(s, a), None, modelo="x", dimensao=768)
        s.commit()
    temporal_bd.extrair_pendentes(fabrica, ExtratorFalso())
    with fabrica() as s:
        rels = s.scalars(select(GraphRelation)).all()
        assert rels and all(r.chunk_id is not None for r in rels)


def test_trecho_em_extracao_por_outro_processo_nao_e_pago_duas_vezes(fabrica):
    from sqlalchemy import text as sql

    artigo = _noticia(fabrica)
    with fabrica() as outro:
        trecho = outro.scalar(select(SourceChunk.id).where(SourceChunk.source_id == artigo))
        ext = ExtratorFalso()
        chave = f"grafo:{ext.nome}:{trecho}"
        outro.execute(sql("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": chave})
        rel = temporal_bd.extrair_pendentes(fabrica, ext)  # o "coletor" segura o trecho
        assert ext.chamadas == [] and rel.trechos == 0
    ext = ExtratorFalso()
    temporal_bd.extrair_pendentes(fabrica, ext)  # liberado: agora extrai
    assert len(ext.chamadas) == 1


def test_recalculo_concorrente_do_mesmo_par_nao_duplica(grafo, fabrica):
    import threading

    from graphrag import mudancas as mudancas_mod

    par = (grafo["BRA"], grafo["CHN"])
    erros = []

    def rodar():
        try:
            with fabrica() as s:
                mudancas_mod.recalcular(s, [par])
                s.commit()
        except Exception as e:  # pragma: no cover - só quando falha
            erros.append(e)

    fios = [threading.Thread(target=rodar) for _ in range(6)]
    for f in fios:
        f.start()
    for f in fios:
        f.join()
    assert erros == []


def test_so_com_atores_pula_trecho_com_menos_de_dois_atores(documento_id, fabrica):  # noqa: F811
    """Fase 7: o grafo só paga a extração de trechos que citam dois atores ou mais."""
    sozinho = _noticia(fabrica, titulo="Safra", excerpt="O Brasil anunciou o plano da safra.")
    todos = temporal_bd.estimar(fabrica, ExtratorFalso())
    filtrados = temporal_bd.estimar(fabrica, ExtratorFalso(), so_com_atores=True)
    assert todos.trechos - filtrados.trechos == 1
    rel = temporal_bd.extrair_pendentes(fabrica, ExtratorFalso(), so_com_atores=True)
    assert rel.trechos == filtrados.trechos
    with fabrica() as s:
        fonte = s.scalar(select(Source).where(Source.news_article_id == sozinho))
        extraidos = s.scalars(
            select(GraphExtraction.chunk_id)
            .join(SourceChunk, SourceChunk.id == GraphExtraction.chunk_id)
            .where(SourceChunk.source_id == fonte.id)
        ).all()
        assert extraidos == []
