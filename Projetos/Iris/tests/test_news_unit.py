"""Coleta de notícias: URLs, limpeza, GDELT, RSS, extração do trecho e deduplicação. Sem rede."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path

import httpx
import pytest

from daily_intelligence import extracao
from daily_intelligence.deduplicacao import Deduplicador, texto_de_comparacao
from daily_intelligence.fontes import gdelt, rss
from daily_intelligence.fontes.gdelt import ErroDeFonte
from daily_intelligence.texto import cortar, sem_html
from daily_intelligence.urls import canonica, eh_http, veiculo

FIX = Path(__file__).parent / "fixtures"


def cliente(rotas: dict[str, httpx.Response] | None = None, *, erro: Exception | None = None):
    def responder(pedido: httpx.Request) -> httpx.Response:
        if erro is not None:
            raise erro
        for prefixo, resposta in (rotas or {}).items():
            if str(pedido.url).startswith(prefixo):
                return resposta
        return httpx.Response(404)

    return httpx.Client(transport=httpx.MockTransport(responder))


# ---------------------------------------------------------------- URLs e texto


@pytest.mark.parametrize(
    ("entrada", "esperado"),
    [
        (
            "http://WWW.Exemplo.org/a/b/?utm_source=x&b=2&a=1#topo",
            "https://exemplo.org/a/b?a=1&b=2",
        ),
        ("https://exemplo.org/", "https://exemplo.org/"),
        ("https://exemplo.org/x?fbclid=1&ref=home", "https://exemplo.org/x"),
        ("https://exemplo.org:8443/x", "https://exemplo.org:8443/x"),
    ],
)
def test_url_canonica(entrada, esperado):
    assert canonica(entrada) == esperado


def test_url_http_e_veiculo():
    assert eh_http("https://a.b/c") and not eh_http("ftp://a.b") and not eh_http("nada")
    assert veiculo("https://www.bbc.com/portuguese") == "bbc.com"


def test_sem_html_e_corte_em_frase():
    assert sem_html("<p>Olá&nbsp;<b>mundo</b></p>\n\n fim") == "Olá mundo fim"
    texto = "Primeira frase completa aqui. Segunda frase que passa do limite de tamanho."
    assert cortar(texto, 40) == "Primeira frase completa aqui."
    assert cortar("curto", 50) == "curto"
    assert cortar("palavra " * 20, 30).endswith("…")


# ---------------------------------------------------------------- GDELT


def test_gdelt_interpreta_artlist():
    dados = __import__("json").loads((FIX / "gdelt.json").read_text())
    noticias = gdelt.interpretar(dados, consulta="q")
    assert [n.veiculo for n in noticias] == ["reuters.com", "g1.globo.com"]  # sem ftp e sem título
    primeira = noticias[0]
    assert primeira.idioma == "en" and noticias[1].idioma == "pt"
    assert primeira.publicada_em == datetime(2026, 12, 4, 10, 15, tzinfo=UTC)
    assert primeira.origem == "gdelt" and primeira.feed == "q"


def test_gdelt_pede_a_janela_minima_e_trata_corpo_vazio():
    pedidos = []

    def responder(pedido):
        pedidos.append(pedido)
        return httpx.Response(200, content=b"")

    with httpx.Client(transport=httpx.MockTransport(responder)) as http:
        assert (
            gdelt.coletar(
                http, base_url="https://g/doc", consulta="x", janela_minutos=5, max_registros=10
            )
            == []
        )
    assert pedidos[0].url.params["timespan"] == "15min"
    assert pedidos[0].url.params["mode"] == "artlist"


def test_gdelt_fora_do_ar_vira_erro_de_fonte_sem_url():
    with cliente(erro=httpx.ConnectError("boom")) as http, pytest.raises(ErroDeFonte) as erro:
        gdelt.coletar(
            http, base_url="https://g/doc", consulta="x", janela_minutos=15, max_registros=1
        )
    assert "https://" not in str(erro.value)


# ---------------------------------------------------------------- RSS


def test_rss_interpreta_feed():
    noticias = rss.interpretar((FIX / "feed.xml").read_bytes(), feed="https://f/rss")
    assert len(noticias) == 1
    n = noticias[0]
    assert n.titulo == "ONU convoca reunião sobre crise no Sudão"
    assert n.resumo == "O Conselho de Segurança da ONU convocou uma reunião de emergência."
    assert n.idioma == "pt" and n.veiculo == "exemplo-noticias.org"
    assert n.publicada_em == datetime(2026, 12, 4, 9, 0, tzinfo=UTC)


def test_rss_tira_o_redirecionador_da_folha():
    """O link da matéria e o nome do veículo são os do jornal, não os do contador de cliques."""
    corpo = (
        "<rss version='2.0'><channel><item><title>Trump fala de Taiwan</title><link>"
        "https://redir.folha.com.br/redir/online/mundo/rss091/*https://www1.folha.uol.com.br/a.shtml"
        "</link></item></channel></rss>"
    )
    (noticia,) = rss.interpretar(corpo.encode(), feed="https://feeds.folha.uol.com.br/rss")
    assert noticia.url == "https://www1.folha.uol.com.br/a.shtml"
    assert noticia.veiculo == "folha.uol.com.br"


def test_rss_ilegivel_e_fora_do_ar():
    with pytest.raises(ErroDeFonte):
        rss.interpretar(b"<<< nada", feed="f")
    with cliente({"https://f": httpx.Response(503)}) as http, pytest.raises(ErroDeFonte):
        rss.coletar(http, "https://f/rss")


# ---------------------------------------------------------------- trecho da página


def test_trafilatura_tira_menu_e_rodape_e_respeita_limite():
    html = (FIX / "materia.html").read_text()
    trecho = extracao.trecho_da_pagina(html, limite=300)
    assert trecho and "Mercosul" in trecho
    assert "Assine" not in trecho and "cookies" not in trecho
    assert len(trecho) <= 301


def test_pagina_curta_ou_indisponivel_nao_vira_trecho():
    assert (
        extracao.trecho_da_pagina("<html><body><p>Aceite os cookies.</p></body></html>", limite=500)
        is None
    )
    with cliente({"https://m": httpx.Response(500)}) as http:
        assert extracao.baixar_trecho(http, "https://m/x", limite=500) is None


# ---------------------------------------------------------------- deduplicação


def test_deduplicacao_por_url_e_por_texto_parecido():
    d = Deduplicador()
    a = texto_de_comparacao("Brasil e UE retomam negociações do acordo Mercosul nesta quinta", None)
    b = texto_de_comparacao(
        "Brasil e UE retomam negociações do acordo Mercosul nesta quinta-feira", None
    )
    c = texto_de_comparacao("Terremoto atinge o Japão e deixa milhares sem energia", None)
    assert d.duplicata_de("u1", a) is None
    assert d.duplicata_de("u1", a) == "u1"  # mesma URL
    assert d.duplicata_de("u2", b) == "u1"  # republicação com título quase igual
    assert d.duplicata_de("u3", c) is None


def test_deduplicacao_conhece_as_recentes():
    d = Deduplicador()
    d.conhecer("antiga", "ONU convoca reunião de emergência sobre a crise no Sudão hoje")
    assert (
        d.duplicata_de("nova", "ONU convoca reunião de emergência sobre a crise no Sudão hoje")
        == "antiga"
    )


def test_cliente_http_da_coleta_monta_cabecalhos_validos(make_settings):
    from daily_intelligence.pipeline import AGENTE, cliente_http

    assert AGENTE.isascii()
    with cliente_http(make_settings()) as http:
        assert http.headers["user-agent"] == AGENTE


def test_tira_abertura_de_layout_do_trecho():
    corpo = (
        "<p>- Published " + "Child advocate says the resignation is a vindication. " * 6 + "</p>"
    )
    trecho = extracao.trecho_da_pagina(
        f"<html><body><article>{corpo}</article></body></html>", limite=2000
    )
    assert trecho and trecho.startswith("Child advocate")


# --- relevância para RI (antes de guardar) ---------------------------------------------------

from daily_intelligence.relevancia import avaliar  # noqa: E402


@pytest.mark.parametrize(
    "titulo",
    [
        "Brasil e UE retomam negociações do acordo com o Mercosul",
        "UN warns of famine in Sudan as fighting spreads",
        "Rússia ataca Kiev com drones durante a madrugada",
        "Chanceler recebe embaixador da China",
    ],
)
def test_relevancia_passa_noticias_de_ri(titulo):
    assert avaliar(titulo).passa(4)


@pytest.mark.parametrize(
    "titulo",
    [
        "Por que lifting facial atrai pacientes cada vez mais jovens",
        "Huang's Nvidia comeback sends troubling message to women, tech leaders say",
        "7 lições de Warren Buffett, que começou a investir aos 11 e se aposentou com US$ 144 bi",
        "Venda de ingressos da Copa do Mundo bate recorde",
    ],
)
def test_relevancia_barra_noticias_fora_de_tema(titulo):
    assert not avaliar(titulo).passa(4)


def test_siglas_so_contam_em_maiusculas():
    assert "oms" not in avaliar("People who travel more").sinais
    assert "oms" in avaliar("WHO declares health emergency").sinais
    assert "us" not in avaliar("Ele levou US$ 10 milhões").sinais  # moeda não é país
    assert "estados unidos" in avaliar("US imposes tariffs").sinais


def test_gentilicos_contam_o_pais_uma_vez_so():
    so_pais = avaliar("Israel").pontos
    assert avaliar("Israel e israelenses").pontos == so_pais
    assert avaliar("ataques contra igrejas palestinas").sinais == ("palestina",)


def test_titulo_vale_o_dobro_do_resumo():
    assert avaliar("Sanções").pontos == 4
    assert avaliar("Notícia", "Sanções").pontos == 2
    assert avaliar("Sanções", "sanções de novo").pontos == 4  # o mesmo sinal não conta duas vezes


# ---------------------------------------------------------------- robots.txt (revisão jurídica, M1)


def _materia_html() -> httpx.Response:
    return httpx.Response(
        200, headers={"content-type": "text/html"}, text=(FIX / "materia.html").read_text()
    )


def test_robots_que_proibe_impede_baixar_a_materia():
    extracao.esquecer_robots()
    proibe = httpx.Response(200, text="User-agent: *\nDisallow: /noticias/\n")
    with cliente(
        {"https://v.example/robots.txt": proibe, "https://v.example/noticias": _materia_html()}
    ) as http:
        assert extracao.baixar_trecho(http, "https://v.example/noticias/x", limite=400) is None


def test_robots_que_permite_ou_ausente_deixa_baixar():
    extracao.esquecer_robots()
    permite = httpx.Response(200, text="User-agent: *\nDisallow: /privado/\n")
    with cliente(
        {"https://a.example/robots.txt": permite, "https://a.example/n": _materia_html()}
    ) as http:
        assert extracao.baixar_trecho(http, "https://a.example/n/1", limite=400)
    # sem robots.txt (404): permitido
    with cliente({"https://b.example/n": _materia_html()}) as http:
        assert extracao.baixar_trecho(http, "https://b.example/n/1", limite=400)


def test_robots_inacessivel_ou_bloqueado_nao_baixa():
    extracao.esquecer_robots()
    with cliente(
        {
            "https://c.example/robots.txt": httpx.Response(403),
            "https://c.example/n": _materia_html(),
        }
    ) as http:
        assert extracao.baixar_trecho(http, "https://c.example/n/1", limite=400) is None
    with cliente(erro=httpx.ConnectError("caiu")) as http:
        assert extracao.baixar_trecho(http, "https://d.example/n/1", limite=400) is None


def test_jornais_de_fabrica_sem_repeticao(make_settings):
    feeds = make_settings().rss_feeds
    assert len(feeds) == len(set(feeds)) >= 25
    assert all(f.startswith("https://") for f in feeds)


def test_padroes_do_coletor_guardam_pouco_e_nao_baixam_a_materia():
    from shared.config import Settings

    s = Settings(_env_file=None)
    assert s.news_fetch_article_text is False
    assert 300 <= s.news_excerpt_chars <= 500
    with pytest.raises(ValueError):
        Settings(_env_file=None, news_excerpt_chars=1500)


@pytest.mark.parametrize(
    "destino",
    [
        "http://127.0.0.1:8000/health",
        "http://localhost/health",
        "http://169.254.169.254/latest/meta-data/",  # metadados da nuvem
        "http://10.0.0.5/",
        "http://[::1]/",
        "http://[::ffff:10.0.0.5]/",
        "ftp://site.example/x",
    ],
)
def test_noticia_nao_leva_o_servidor_a_endereco_interno(make_settings, monkeypatch, destino):
    """O endereço vem de um feed, ou de um desvio do site: nunca pode apontar para dentro."""
    from daily_intelligence import pipeline

    visitados = []

    def rede(pedido):
        visitados.append(pedido.url.host)
        return httpx.Response(302, headers={"location": destino})

    def resolver(host, *_):
        nomes = {"localhost": "127.0.0.1", "site.example": "93.184.215.14"}
        return [(0, 0, 0, "", (nomes.get(host, host), 0))]

    monkeypatch.setattr(extracao.socket, "getaddrinfo", resolver)
    with pipeline.cliente_http(make_settings()) as http:
        http._transport, http._mounts = httpx.MockTransport(rede), {}
        for url in (destino, "https://site.example/materia"):
            with pytest.raises(httpx.HTTPError):
                http.get(url)
    assert set(visitados) <= {"site.example"}


def test_materia_enorme_nao_enche_a_memoria():
    lidos = []

    def corpo():
        for _ in range(200):
            lidos.append(1)
            yield b"<p>x</p>" * 8192  # 64 KiB por vez, 12,8 MiB no total

    def rede(pedido):
        if pedido.url.path == "/robots.txt":
            return httpx.Response(404)
        return httpx.Response(200, headers={"content-type": "text/html"}, content=corpo())

    extracao.esquecer_robots()
    with httpx.Client(transport=httpx.MockTransport(rede)) as http:
        assert extracao.baixar_trecho(http, "https://grande.example/x", limite=400) is None
    assert len(lidos) < 100
