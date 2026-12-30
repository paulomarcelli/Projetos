# ruff: noqa: E501  (amostras de HTML)
"""Fontes de RI: leitores com amostras dos sites, serviço com rede falsa e as rotas."""

from __future__ import annotations

import json
import threading
import time
from datetime import UTC, datetime

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.api import routes_fontes
from backend.main import create_app
from daily_intelligence import extracao
from daily_intelligence.fontes.gdelt import ErroDeFonte
from fontes_oficiais import leitores, servico
from fontes_oficiais.catalogo import FONTES
from fontes_oficiais.servico import Fontes

FEED = """<?xml version="1.0"?><rss version="2.0"><channel><title>x</title>
<item><title>New sanctions package</title><link>https://exemplo.org/a?utm_source=x</link>
<pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate><description>&lt;p&gt;Texto&lt;/p&gt;</description></item>
<item><title>Repetida</title><link>https://exemplo.org/a</link></item>
<item><title>Eleições na Bolívia</title><link>https://exemplo.org/b</link></item>
<item><title>Link estranho</title><link>javascript:alert(1)</link></item></channel></rss>"""
PAGINAS = {
    "itamaraty": """<article><div>NOTA Nº 395</div><h2 class="titulo"><a href="https://www.gov.br/x">
      Inundações no Paraguai</a></h2><span class="data"> 20/12/2026 </span></article>""",
    "china": """<div class="list_box"><div><a href="./lxjzh/202612/t1.html">Regular Press Conference on
      December 25, 2026</a><div>December 25, 2026</div></div></div>""",
    "seae": """<div class="card"><h3 class="h5 card-title"><a href=/eeas/pakistan_en>Pakistan: Statement</a>
      </h3><div class="card-footer">24.12.2026</div></div>""",
    "cij": """<div class="views-row"><a href="/f/1-en.pdf">Press release No. 2026/26</a>
      <time datetime="2026-10-29T12:00:00Z">29 October 2026</time>
      <div class="views-field views-field-title"><p>Election of Members</p></div></div>""",
    "argentina": """<div class="masonry-item"><a href="/es/actualidad/noticias/x"><span property="dc:date"
      content="2026-12-18T00:00:00-03:00">Viernes</span><div class="views-field views-field-title-1">
      Bienal de Venecia</div></a></div>""",
}
ESPERADO = {
    "itamaraty": ("Inundações no Paraguai", "https://www.gov.br/x", "2026-12-20"),
    "china": (
        "Regular Press Conference on December 25, 2026",
        "https://www.fmprc.gov.cn/eng/xw/fyrbt/lxjzh/202612/t1.html",
        "2026-12-25",
    ),
    "seae": ("Pakistan: Statement", "https://www.eeas.europa.eu/eeas/pakistan_en", "2026-12-24"),
    "cij": ("Election of Members", "https://www.icj-cij.org/f/1-en.pdf", "2026-10-29"),
    "argentina": (
        "Bienal de Venecia",
        "https://www.cancilleria.gob.ar/es/actualidad/noticias/x",
        "2026-12-18",
    ),
}


@pytest.fixture(autouse=True)
def sem_regras_guardadas():
    extracao.esquecer_robots()
    yield
    extracao.esquecer_robots()


def montar(responder, robots="User-agent: *\nAllow: /"):
    pedidos: list[httpx.Request] = []
    esperas: list[float] = []

    def atender(pedido: httpx.Request) -> httpx.Response:
        if pedido.url.path == "/robots.txt":
            return robots(pedido) if callable(robots) else httpx.Response(200, text=robots)
        pedidos.append(pedido)
        return responder(pedido)

    http = httpx.Client(transport=httpx.MockTransport(atender))
    return Fontes(http, dormir=esperas.append), pedidos, esperas


def feed(_):
    return httpx.Response(200, text=FEED)


@pytest.mark.parametrize("fonte", PAGINAS)
def test_paginas_viram_o_mesmo_formato(fonte):
    titulo, url, dia = ESPERADO[fonte]
    (item,) = leitores.ler_pagina(FONTES[fonte], PAGINAS[fonte].encode())
    assert (" ".join(item.titulo.split()), item.url) == (titulo, url)
    assert item.publicado_em.date().isoformat() == dia


@pytest.mark.parametrize(
    ("texto", "dia"),
    [("18 December 2026", 18), ("December 9, 2026", 9), ("07.12.2026", 7), ("31/02/2026", None),
     ("12 Foo 2026", None), ("", None)],
)  # fmt: skip
def test_datas(texto, dia):
    achada = leitores.data_do_texto(texto)
    assert (achada and achada.day) == dia


def test_catalogo_sem_repetir_e_com_leitor():
    enderecos = [f.url for f in FONTES.values()]
    assert len(set(enderecos)) == len(enderecos)
    conhecidos = {*leitores.DE_TEXTO, *leitores.DE_JSON, "banco_mundial", "comtrade"}
    assert all(f.leitor in conhecidos and f.url.startswith("https://") for f in FONTES.values())


def test_feed_sem_repetir_sem_link_perigoso_e_com_memoria():
    fontes, pedidos, _ = montar(feed)
    itens = fontes.itens("onu-news")
    assert [i.titulo for i in itens] == ["New sanctions package", "Eleições na Bolívia"]
    assert itens[0].resumo == "Texto"
    assert itens[0].publicado_em == datetime(2026, 12, 25, 10, tzinfo=UTC)
    assert [i.titulo for i in fontes.itens("onu-news", q="ELEICOES bolivia")] == [
        "Eleições na Bolívia"
    ]
    assert len(pedidos) == 1


@pytest.mark.parametrize(
    "robots", ["User-agent: *\nDisallow: /", lambda _: httpx.Response(403, text="desafio")]
)
def test_site_que_recusa_nao_e_aberto(robots):
    fontes, pedidos, _ = montar(feed, robots)
    with pytest.raises(ErroDeFonte, match="não permite"):
        fontes.itens("onu-news")
    assert pedidos == []


def test_queda_de_rede_nao_vira_proibicao():
    caiu = [True]

    def robots(pedido):
        if caiu.pop() if caiu else False:
            raise httpx.ConnectError("caiu", request=pedido)
        return httpx.Response(404)

    fontes, _, _ = montar(feed, robots)
    with pytest.raises(ErroDeFonte, match="fora do ar"):
        fontes.itens("onu-news")
    assert fontes.itens("onu-news")


def test_respeita_o_intervalo_que_o_site_pede():
    fontes, _, esperas = montar(
        lambda p: httpx.Response(200, json={"pages": [], "p": str(p.url)}),
        "User-agent: *\nCrawl-delay: 10",
    )
    for q in ("a", "b"):
        assert fontes.itens("otan", q=q) == []
    assert len(esperas) == 1 and 9 < esperas[0] <= 10


def test_resposta_grande_demais(monkeypatch):
    monkeypatch.setattr(servico, "MAX_BYTES", 100)
    fontes, _, _ = montar(feed)
    with pytest.raises(ErroDeFonte, match="grande demais"):
        fontes.itens("onu-news")


@pytest.mark.parametrize("corpo", ["{}", "[]", '{"pages": [1]}', "<html>"])
def test_formato_novo_vira_aviso(corpo):
    fontes, _, _ = montar(lambda _: httpx.Response(200, text=corpo))
    with pytest.raises(ErroDeFonte):
        fontes.itens("otan")


def test_pagina_vazia_nao_passa_como_sucesso():
    fontes, _, _ = montar(lambda _: httpx.Response(200, text="<html><p>oi</p></html>"))
    with pytest.raises(ErroDeFonte, match="pode ter mudado"):
        fontes.itens("itamaraty")


def test_otan_so_le_os_campos_da_noticia():
    segredo = {"backendApiKey": "CHAVE-DO-SITE"}
    pagina = {"title": "T", "link": "/en/n?x=1", "pageDate": "18 December 2026", "c": segredo}
    fontes, _, _ = montar(lambda _: httpx.Response(200, json={"pages": [pagina], "c": segredo}))
    (item,) = fontes.itens("otan")
    assert item.url == "https://www.nato.int/en/n"
    assert "CHAVE" not in item.model_dump_json()


def test_busca_em_varias_mostra_quem_falhou():
    def responder(pedido):
        return httpx.Response(500) if "iaea" in pedido.url.host else feed(pedido)

    fontes, _, _ = montar(responder)
    achado = fontes.buscar("sanctions", fontes=["onu-news", "aiea"])
    assert [i.titulo for i in achado.itens] == ["New sanctions package"]
    assert achado.falhas == {"aiea": "o site respondeu 500"}


def test_series():
    mundo = [{"page": 1}, [
        {"date": "2021", "value": 2.0, "indicator": {"value": "PIB"}},
        {"date": "2020", "value": None, "indicator": {"value": "PIB"}},
        {"date": "2019", "value": 1.0, "indicator": {"value": "PIB"}},
    ]]  # fmt: skip
    base = {"period": "2023", "partnerCode": 156}
    respostas = {
        "/v2/country/BRA/indicator/NY.X": mundo,
        "/files/v1/app/reference/Reporters.json": {
            "results": [{"reporterCode": 76, "reporterCodeIsoAlpha3": "BRA"}]
        },
        "/files/v1/app/reference/partnerAreas.json": {
            "results": [{"PartnerCode": 156, "PartnerDesc": "China"}]
        },
        "/public/v1/preview/C/A/HS": {
            "data": [base | {"primaryValue": 5.0}, base | {"primaryValue": 9.0}]
        },
    }
    fontes, _, _ = montar(lambda p: httpx.Response(200, text=json.dumps(respostas[p.url.path])))
    pontos = fontes.serie("banco-mundial", pais="bra", indicador="NY.X", de=2019, ate=2021)
    assert [(p.ano, p.valor) for p in pontos] == [(2019, 1.0), (2021, 2.0)]
    (ponto,) = fontes.serie("comtrade", pais="BRA", indicador="TOTAL", de=2023, ate=2023)
    assert (ponto.rotulo, ponto.valor) == ("China", 9.0)  # sem somar as aberturas
    with pytest.raises(ErroDeFonte, match="desconhecido"):
        fontes.serie("comtrade", pais="ZZZ", indicador="TOTAL", de=2023, ate=2023)


def test_rotas(make_settings, tmp_path):
    fontes, _, _ = montar(feed)
    app = create_app(make_settings(storage_dir=tmp_path))
    app.dependency_overrides[routes_fontes.fontes_dep] = lambda: fontes
    with TestClient(app) as c:
        assert len(c.get("/fontes").json()) == len(FONTES)
        assert {f["tipo"] for f in c.get("/fontes?tipo=dados").json()} == {"dados"}
        assert len(c.get("/fontes/onu-news/itens?limite=1").json()) == 1
        achado = c.get("/fontes/busca?q=sanctions&fonte=onu-news").json()
        assert achado["itens"][0]["fonte"] == "onu-news" and achado["falhas"] == {}
        r = c.get("/fontes/nao-existe/itens")
        assert (r.status_code, r.json()["code"]) == (404, "source_not_found")
        assert c.get("/fontes/busca?q=paz&fonte=nao-existe").status_code == 404
        r = c.get("/fontes/onu-news/serie?pais=BRA&indicador=X.Y")
        assert (r.status_code, r.json()["code"]) == (502, "source_unavailable")
        assert c.get("/fontes/banco-mundial/serie?pais=BRA&indicador=../x").status_code == 422


def test_rotas_pedem_login_quando_exigido(make_settings, tmp_path):
    app = create_app(make_settings(storage_dir=tmp_path, iris_exigir_login=True))
    with TestClient(app) as c:
        assert c.get("/fontes").status_code in (401, 503)


def test_busca_conjunta_nao_deixa_uma_fonte_tomar_a_lista():
    def responder(pedido):
        if "federalregister" not in pedido.url.host:
            return feed(pedido)
        muitos = [{"title": f"sanctions {n}", "html_url": f"https://x.org/{n}"} for n in range(50)]
        return httpx.Response(200, json={"results": muitos})

    fontes, _, _ = montar(responder)
    achado = fontes.buscar("sanctions", fontes=["eua-diario-oficial", "onu-news"])
    assert sum(i.fonte == "eua-diario-oficial" for i in achado.itens) == servico.MAX_POR_FONTE
    assert any(i.fonte == "onu-news" for i in achado.itens)


def test_recentes_filtra_o_tipo_e_nao_espera_a_fonte_lenta():
    solta = threading.Event()

    def responder(pedido):
        if "wto.org" in pedido.url.host:
            solta.wait(10)
        return feed(pedido)

    fontes, _, _ = montar(responder)
    try:
        inicio = time.monotonic()
        achado = fontes.recentes(("oficial",), prazo_s=1.5)
        assert time.monotonic() - inicio < 5
    finally:
        solta.set()
    assert achado.falhas["omc"] == "demorou demais"
    assert achado.itens and {FONTES[i.fonte].tipo for i in achado.itens} == {"oficial"}
