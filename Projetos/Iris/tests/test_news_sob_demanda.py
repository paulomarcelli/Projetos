"""Notícias sob demanda: tema → consulta → GDELT + RSS → as poucas mais aderentes. Sem rede."""

from __future__ import annotations

import json
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from email.utils import format_datetime
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.main import create_app
from daily_intelligence import sob_demanda
from daily_intelligence.sob_demanda import BuscadorDeNoticias, consulta_da_gdelt, entender
from daily_intelligence.tema import serve
from fontes_oficiais.leitores import Item
from fontes_oficiais.servico import Resultado

FIX = Path(__file__).parent / "fixtures"
GDELT = json.loads((FIX / "gdelt.json").read_text())


@pytest.fixture(autouse=True)
def sem_espera(monkeypatch):
    monkeypatch.setattr(sob_demanda, "INTERVALO_DA_GDELT", 0.0)


def _feed() -> bytes:
    def item(titulo: str, descricao: str, n: int, horas: int) -> str:
        data = format_datetime(datetime.now(UTC) - timedelta(hours=horas))
        return (
            f"<item><title>{titulo}</title><link>https://feed.example/{n}</link>"
            f"<description>{descricao}</description><pubDate>{data}</pubDate></item>"
        )

    itens = "".join(
        [
            item(
                "Rússia lança drones contra Kiev",
                "Ataque atinge a capital da Ucrânia durante a madrugada.",
                1,
                2,
            ),
            item("Ucrânia pede mais defesa aérea", "Zelensky fala com aliados da OTAN.", 2, 5),
            item("Receita de bolo de cenoura", "Com cobertura de chocolate.", 3, 1),
            item("Rússia e Ucrânia trocam prisioneiros", "Acordo mediado pela Turquia.", 4, 400),
            item("Mercosul e UE assinam acordo comercial", "Cúpula em Montevidéu.", 5, 3),
        ]
    )
    canal = f"<channel><title>x</title>{itens}</channel>"
    return f'<?xml version="1.0"?><rss version="2.0">{canal}</rss>'.encode()


def _transporte(pedidos: list[str], *, gdelt_status: list[int] | None = None):
    estados = list(gdelt_status or [])

    def responder(pedido: httpx.Request) -> httpx.Response:
        url = str(pedido.url)
        pedidos.append(url)
        if url.startswith("https://gdelt.example"):
            status = estados.pop(0) if estados else 200
            return httpx.Response(status, json=GDELT if status == 200 else None)
        if url.startswith("https://feed.example/rss"):
            return httpx.Response(
                200, content=_feed(), headers={"content-type": "application/rss+xml"}
            )
        return httpx.Response(404)

    return httpx.MockTransport(responder)


@pytest.fixture
def settings(make_settings):
    return make_settings(
        gdelt_base_url="https://gdelt.example/doc",
        rss_feeds=["https://feed.example/rss"],
        news_fetch_article_text=False,
    )


def buscador(settings, pedidos, **kw) -> BuscadorDeNoticias:
    return BuscadorDeNoticias(settings, httpx.Client(transport=_transporte(pedidos, **kw)))


# --- do tema para a consulta ------------------------------------------------------------------


def test_tema_vira_entidades_e_palavras():
    tema = entender("Guerra entre a Rússia e a Ucrânia")
    assert tema.entidades == ("russia", "ucrania") and tema.palavras == ("guerra",)
    assert consulta_da_gdelt(tema).startswith(
        "(Rússia OR Russia) (Ucrânia OR Ukraine) (guerra OR war)"
    )


def test_tema_em_ingles_e_siglas():
    tema = entender("NATO summit with the EU")
    assert tema.entidades == ("otan", "ue") and tema.palavras == ("cupula",)
    assert '"European Union"' in consulta_da_gdelt(tema)


def test_falsos_amigos_nao_viram_entidade():
    assert entender("Eu acho que o Brasil irá crescer").entidades == ("brasil",)  # nem UE, nem Irã
    assert entender("un acuerdo en Chile").entidades == ("chile",)  # "un" espanhol não é a ONU
    assert entender("sanções contra o Irã").entidades == ("ira",)


def test_palavra_com_acento_vai_com_acento_para_a_gdelt():
    assert "(sanções OR sanctions)" in consulta_da_gdelt(entender("sanções ao Irã"))


def test_tema_fora_do_vocabulario_usa_as_proprias_palavras():
    tema = entender("Qual o futuro da lagosta no litoral?")
    assert tema.livres == ("lagosta", "litoral")
    assert consulta_da_gdelt(tema).startswith("lagosta litoral")
    assert entender("e o que?").vazio and consulta_da_gdelt(entender("e o que?")) is None


def test_tema_sem_pais_pede_o_assunto_nas_duas_linguas():
    tema = entender("aquecimento global e o futuro da Amazônia")
    assert tema.palavras == ("clima", "amazonia") and tema.entidades == ()
    consulta = consulta_da_gdelt(tema)
    assert consulta.startswith('(clima OR climate) (Amazônia OR "Amazon rainforest")')


@pytest.mark.parametrize(
    ("pergunta", "entidades", "palavras", "livres"),
    [
        # o caso visto ao vivo em 30/12/2026: a soja sumia e entravam cinco notícias sobre Cuba
        (
            "Para onde vai a venda de soja brasileira à China até 2032? China",
            ("brasil", "china"),
            ("comercio", "soja"),
            (),
        ),
        ("Qual o futuro do programa nuclear do Irã? Irã", ("ira",), ("nuclear",), ()),
        (
            "O que pode mudar com as eleições na Argentina em 2027?",
            ("argentina",),
            ("eleicoes",),
            (),
        ),
        ("Como pode evoluir a crise em Cuba nos próximos cinco anos?", ("cuba",), (), ()),
        ("Como podem evoluir as relações sino-brasileiras até 2030?", ("china", "brasil"), (), ()),
        (
            "Como a exportação de fertilizantes da Rússia para o Brasil pode mudar?",
            ("russia", "brasil"),
            ("comercio",),
            ("fertilizantes",),
        ),
        (
            "What will happen to trade between the United States and China by 2030?",
            ("estados unidos", "china"),
            ("comercio",),
            (),
        ),
        (
            "¿Cómo puede evolucionar la migración venezolana hasta 2030?",
            ("venezuela",),
            ("migracao",),
            (),
        ),
        (
            "A guerra comercial entre Estados Unidos e União Europeia vai piorar?",
            ("estados unidos", "ue"),
            ("tarifas",),
            (),
        ),
    ],
)
def test_a_pergunta_guarda_os_atores_e_o_assunto(pergunta, entidades, palavras, livres):
    tema = entender(pergunta)
    assert (tema.entidades, tema.palavras, tema.livres) == (entidades, palavras, livres)


def test_consulta_leva_os_dois_primeiros_atores_e_o_assunto_mais_preciso():
    """Uma palavra só em português corta tudo na GDELT (ela busca na tradução inglesa), e quatro
    países de uma vez não deixam sobrar matéria."""
    soja = consulta_da_gdelt(entender("Para onde vai a venda de soja brasileira à China?"))
    assert soja.startswith("(Brasil OR Brazil) China (soja OR soybean OR soybeans) (sourcelang")
    litio = consulta_da_gdelt(
        entender("O lítio da Bolívia e do Chile vai ser disputado por China e Estados Unidos?")
    )
    assert litio.startswith("(Bolívia OR Bolivia) Chile (lítio OR lithium) (sourcelang")
    sem_traducao = consulta_da_gdelt(entender("A lagosta do Brasil e o mercado da França"))
    assert "lagosta" not in sem_traducao and "(Brasil OR Brazil) (França OR France)" in sem_traducao


# --- busca ------------------------------------------------------------------------------------


def test_busca_traz_poucas_noticias_aderentes(settings):
    pedidos: list[str] = []
    contexto = buscador(settings, pedidos).buscar("guerra entre Rússia e Ucrânia", limite=5)
    titulos = [n.titulo for n in contexto.noticias]
    # do feed: só o que cita as duas partes; a receita e a notícia de 400 h atrás ficam de fora
    assert "Rússia lança drones contra Kiev" in titulos
    assert "Receita de bolo de cenoura" not in titulos
    assert "Rússia e Ucrânia trocam prisioneiros" not in titulos
    assert "Ucrânia pede mais defesa aérea" not in titulos  # não cita a Rússia
    assert titulos[0] == "Rússia lança drones contra Kiev"  # mais aderente primeiro
    assert len(contexto.noticias) <= 5 and contexto.falhas_de_fonte == ()
    gdelt = next(p for p in pedidos if "gdelt" in p)
    assert "sort=hybridrel" in gdelt and "timespan=4320min" in gdelt


def test_limite_e_deduplicacao(settings):
    contexto = buscador(settings, []).buscar("acordo Mercosul e União Europeia", limite=2)
    assert len(contexto.noticias) == 2
    urls = [n.url for n in contexto.noticias]
    assert len(set(urls)) == 2


def test_cache_evita_buscar_de_novo(settings):
    pedidos: list[str] = []
    b = buscador(settings, pedidos)
    primeiro = b.buscar("Rússia e Ucrânia")
    feitos = len(pedidos)
    segundo = b.buscar("Ucrânia e Rússia")  # mesmo tema, outra ordem
    assert segundo.do_cache and not primeiro.do_cache
    assert len(pedidos) == feitos and segundo.noticias == primeiro.noticias


def test_sem_cache_quando_desligado(make_settings):
    s = make_settings(
        gdelt_base_url="https://gdelt.example/doc",
        rss_feeds=["https://feed.example/rss"],
        news_fetch_article_text=False,
        news_context_cache_minutes=0,
    )
    b = buscador(s, [])
    b.buscar("Rússia e Ucrânia")
    assert not b.buscar("Rússia e Ucrânia").do_cache


def test_gdelt_com_limite_tenta_mais_uma_vez(settings):
    pedidos: list[str] = []
    contexto = buscador(settings, pedidos, gdelt_status=[429]).buscar("Mercosul")
    assert sum("gdelt" in p for p in pedidos) == 2 and contexto.falhas_de_fonte == ()


def test_gdelt_fora_do_ar_nao_derruba_a_busca(settings):
    pedidos: list[str] = []
    contexto = buscador(settings, pedidos, gdelt_status=[500]).buscar("Rússia e Ucrânia")
    assert contexto.falhas_de_fonte == ("gdelt: GDELT indisponível (HTTPStatusError)",)
    assert contexto.noticias  # os feeds seguraram
    assert sum("gdelt" in p for p in pedidos) == 1  # 500 não é limite: sem nova tentativa


def test_tema_vazio_nao_busca_nada(settings):
    pedidos: list[str] = []
    contexto = buscador(settings, pedidos).buscar("e o que?")
    assert contexto.noticias == () and contexto.consulta is None and pedidos == []


# --- a espera pela GDELT ----------------------------------------------------------------------


def _gdelt_lenta(settings, segundos: float, **kw):
    """Um buscador em que só a GDELT demora."""
    rapido = _transporte([], **kw)

    def responder(pedido: httpx.Request) -> httpx.Response:
        if "gdelt" in str(pedido.url):
            time.sleep(segundos)
        return rapido.handle_request(pedido)

    return BuscadorDeNoticias(settings, httpx.Client(transport=httpx.MockTransport(responder)))


def test_os_feeds_nao_esperam_a_gdelt(settings):
    settings = settings.model_copy(update={"gdelt_deadline_seconds": 5.0})
    b = _gdelt_lenta(settings, 0.4)
    quando = {}
    original = b._rss
    inicio = time.monotonic()

    def rss_marcado(tema):
        saida = original(tema)
        quando["rss"] = time.monotonic() - inicio
        return saida

    b._rss = rss_marcado
    contexto = b.buscar("acordo entre Mercosul e União Europeia", limite=20)
    assert quando["rss"] < 0.3 and time.monotonic() - inicio < 0.9
    assert {n.origem for n in contexto.noticias} == {"gdelt", "rss"}  # nada se perde
    assert contexto.falhas_de_fonte == ()


def test_gdelt_que_passa_do_prazo_vira_falha_e_a_busca_segue(settings):
    settings = settings.model_copy(update={"gdelt_deadline_seconds": 0.2})
    b = _gdelt_lenta(settings, 0.8)
    inicio = time.monotonic()
    contexto = b.buscar("Rússia e Ucrânia")
    assert time.monotonic() - inicio < 0.6
    assert contexto.falhas_de_fonte == ("gdelt: sem resposta no prazo da busca",)
    assert contexto.noticias and all(n.origem == "rss" for n in contexto.noticias)


def test_pedido_atrasado_nao_segura_o_proximo(settings):
    """A trava guarda só a vez; o pedido em si corre fora dela."""
    settings = settings.model_copy(update={"gdelt_deadline_seconds": 0.2})
    b = _gdelt_lenta(settings, 0.8)
    b.buscar("Rússia e Ucrânia")
    assert b._trava_da_gdelt.acquire(timeout=0.05)
    b._trava_da_gdelt.release()


def test_pedidos_a_gdelt_saem_um_a_cada_intervalo(settings, monkeypatch):
    monkeypatch.setattr(sob_demanda, "INTERVALO_DA_GDELT", 0.3)
    saidas: list[float] = []

    def responder(pedido: httpx.Request) -> httpx.Response:
        if "gdelt" in str(pedido.url):
            saidas.append(time.monotonic())
            return httpx.Response(200, json=GDELT)
        return httpx.Response(404)

    b = BuscadorDeNoticias(settings, httpx.Client(transport=httpx.MockTransport(responder)))
    with ThreadPoolExecutor(3) as grupo:
        list(grupo.map(b.buscar, ["Rússia e Ucrânia", "Brasil e China", "Israel e Irã"]))
    saidas.sort()
    assert len(saidas) == 3
    assert all(b - a >= 0.28 for a, b in zip(saidas, saidas[1:], strict=False))


def test_depois_do_prazo_nao_ha_segunda_tentativa(settings, monkeypatch):
    settings = settings.model_copy(update={"gdelt_deadline_seconds": 0.2})
    monkeypatch.setattr(sob_demanda, "INTERVALO_DA_GDELT", 0.4)
    pedidos: list[str] = []
    contexto = buscador(settings, pedidos, gdelt_status=[429, 429]).buscar("Rússia e Ucrânia")
    time.sleep(0.5)
    assert sum("gdelt" in p for p in pedidos) == 1
    assert contexto.falhas_de_fonte == ("gdelt: GDELT indisponível (HTTPStatusError)",)


# --- muitos jornais ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("pergunta", "titulo", "resumo"),
    [
        (  # o Brasil e a China reagem; a matéria é do ataque a Cuba
            "Futuro do comércio entre Brasil e China",
            "Brasil, China, Rússia e outros países reagem ao ataque dos EUA contra Cuba",
            "O ataque provocou condenações do Brasil à China.",
        ),
        (  # as tarifas só aparecem no pé do resumo
            "Como ficam as tarifas dos Estados Unidos sobre produtos brasileiros até 2028?",
            "Governo Lula condena ataque dos EUA a Cuba",
            "Nota oficial do governo. Das tarifas às instalações militares: veja a cronologia.",
        ),
        (  # o Irã é citado de passagem numa matéria da Coreia do Norte
            "Qual o futuro do programa nuclear do Irã?",
            "North Korean leader vows to expand nuclear arsenal",
            "Kim condemned US airstrikes, following military actions in Venezuela and Iran.",
        ),
        (  # a China com a Ásia não é a China com a Coreia do Norte
            "O que a aproximação entre Coreia do Norte e China muda para o Leste Asiático?",
            "China and Central Asia Discuss Afghanistan",
            "Afghanistan was a key agenda item at the China-Central Asia meeting.",
        ),
        (  # retrospectiva: o título não diz assunto nenhum
            "Como a mudança do clima pode afetar a Amazônia até 2035?",
            "12 gráficos para entender como foi o ano",
            "Os dados do clima, do esporte e a menor taxa de desmatamento da Amazônia.",
        ),
    ],
)
def test_materia_que_so_cita_o_tema_de_passagem_fica_de_fora(pergunta, titulo, resumo):
    assert not serve(entender(pergunta), titulo, resumo)


@pytest.mark.parametrize(
    ("pergunta", "titulo", "resumo"),
    [
        (
            "O que a aproximação entre Coreia do Norte e China muda para o Leste Asiático?",
            "Kim visits Beijing as North Korea and China pledge closer ties",
            None,
        ),
        (  # outro país no título, mas o assunto é o da pergunta
            "Como a guerra entre Rússia e Ucrânia pode evoluir até 2030?",
            "Rússia e Ucrânia trocam prisioneiros com mediação da Turquia",
            None,
        ),
        (
            "O que acontece com a OTAN se os Estados Unidos reduzirem as tropas na Europa?",
            "US to withdraw troops from Europe",
            "The announcement worries allies.",
        ),
        (
            "Como a mudança do clima pode afetar a Amazônia até 2035?",
            "Desmatamento na Amazônia cai ao menor nível",
            "O dado ajuda a meta do clima.",
        ),
    ],
)
def test_materia_do_tema_continua_entrando(pergunta, titulo, resumo):
    assert serve(entender(pergunta), titulo, resumo)


def _de_um_feed(titulos: list[str]) -> bytes:
    data = format_datetime(datetime.now(UTC) - timedelta(hours=2))
    itens = "".join(
        f"<item><title>{t}</title><link>https://jornal{n}.example/{n}</link>"
        f"<pubDate>{data}</pubDate><description>{t}.</description></item>"
        for n, t in enumerate(titulos)
    )
    return f"<rss version='2.0'><channel>{itens}</channel></rss>".encode()


def test_a_mesma_historia_em_varios_jornais_entra_uma_vez(make_settings):
    titulos = [
        "Número de mortos em Gaza desde o início da guerra chega a 75 mil",
        "Mortes em Gaza chegam a 75 mil desde início da guerra com Israel, diz Hamas",
        "Número de mortos na Faixa de Gaza chega a 75 mil desde o início da guerra",
        "Guerra em Gaza: Israel e Hamas voltam a negociar no Cairo",
    ]
    settings = make_settings(rss_feeds=["https://feed.example/rss"], gdelt_enabled=False)
    http = httpx.Client(
        transport=httpx.MockTransport(lambda _: httpx.Response(200, content=_de_um_feed(titulos)))
    )
    achadas = BuscadorDeNoticias(settings, http).buscar(
        "Quais os futuros possíveis para a Faixa de Gaza depois da guerra?"
    )
    assert len(achadas.noticias) == 2
    assert any("Cairo" in n.titulo for n in achadas.noticias)


def test_duas_analises_seguidas_leem_cada_jornal_uma_vez(settings):
    """Temas diferentes, os mesmos jornais: pedir de novo em seguida cansa o site e ele recusa."""
    pedidos: list[str] = []
    b = buscador(settings, pedidos)
    assert b.buscar("Rússia e Ucrânia").noticias
    b.buscar("acordo entre Mercosul e União Europeia")
    assert sum("feed.example" in p for p in pedidos) == 1


def test_feed_lento_vira_falha_e_a_busca_segue(make_settings):
    settings = make_settings(
        rss_feeds=["https://feed.example/rss", "https://lento.example/rss"],
        gdelt_enabled=False,
        news_feeds_deadline_seconds=0.2,
    )

    def responder(pedido: httpx.Request) -> httpx.Response:
        if "lento" in str(pedido.url):
            time.sleep(0.8)
        return httpx.Response(200, content=_feed())

    inicio = time.monotonic()
    http = httpx.Client(transport=httpx.MockTransport(responder))
    contexto = BuscadorDeNoticias(settings, http).buscar("Rússia e Ucrânia")
    assert time.monotonic() - inicio < 0.6
    assert contexto.noticias
    assert contexto.falhas_de_fonte == ("lento.example: sem resposta no prazo da busca",)


# --- as fontes oficiais e de análise (fontes_oficiais) ----------------------------------------


class FontesDeTeste:
    """No lugar de `fontes_oficiais.servico.Fontes`: devolve publicações prontas, sem rede."""

    def __init__(self, *itens, falhas=None, erro=None):
        self.itens, self.falhas, self.erro, self.tipos = list(itens), falhas or {}, erro, None

    def recentes(self, tipos):
        self.tipos = tuple(tipos)
        if self.erro:
            raise self.erro
        return Resultado(itens=self.itens, falhas=self.falhas)


def _publicacao(titulo, fonte="itamaraty", horas=5, resumo=None, n=1):
    quando = None if horas is None else datetime.now(UTC) - timedelta(hours=horas)
    url = f"https://{fonte}.example/{n}"
    return Item(fonte=fonte, titulo=titulo, url=url, publicado_em=quando, resumo=resumo)


def _com_fontes(settings, *itens, **kw):
    return BuscadorDeNoticias(
        settings, httpx.Client(transport=_transporte([])), fontes=FontesDeTeste(*itens, **kw)
    )


def test_citar_os_paises_de_passagem_nao_basta(settings):
    """Visto ao vivo em 30/12/2026: comércio Brasil e China trazia notas sobre um ataque a Cuba."""
    b = _com_fontes(
        settings,
        _publicacao(
            "Brasil condena ataque a Cuba",
            resumo="A China também se manifestou. " + "x " * 200 + "Havia comércio.",
            n=1,
        ),
        _publicacao("Tarifas da carne", resumo="A China reviu a cota do Brasil.", n=2),
        _publicacao("Ministros do Brasil e da China se reúnem em Pequim", n=3),
    )
    contexto = b.buscar("comércio entre Brasil e China", limite=10)
    titulos = {n.titulo for n in contexto.noticias if n.tipo == "oficial"}
    # fala do assunto (tarifas é comércio) ou o título é sobre os dois países
    assert titulos == {"Tarifas da carne", "Ministros do Brasil e da China se reúnem em Pequim"}


CUBA = [
    _publicacao(
        "US defends attack on Cuba after fierce criticism from China and Russia",
        "onu-news",
        resumo="Brazil also condemned the strike.",
        n=1,
    ),
    _publicacao(
        "Ataque a Cuba: Brasil, Rússia, China e França se unem para criticar EUA na ONU",
        "onu-news",
        n=2,
    ),
    _publicacao(
        "Em carta conjunta, Brasil, Canadá e México defendem soberania cubana",
        "onu-news",
        resumo="A China e o Irã também assinaram.",
        n=3,
    ),
]


def _titulos_oficiais(settings, tema: str, *itens) -> list[str]:
    contexto = _com_fontes(settings, *itens).buscar(tema, limite=20)
    return sorted(n.titulo for n in contexto.noticias if n.tipo != "imprensa")


def test_com_assunto_na_pergunta_so_entra_quem_fala_dele(settings):
    """O caso da soja, de ponta a ponta: nada de Cuba, e a soja em qualquer das três línguas."""
    soja = [
        _publicacao("China buys more Brazilian soybeans", "onu-news", n=11),
        _publicacao("Safra recorde de soja", resumo="A China é o destino do Brasil.", n=12),
        _publicacao("China compra más soja de Brasil", "argentina", n=13),
        _publicacao("Brasil e China ampliam comércio", "onu-news", n=14),
    ]
    outros = [
        _publicacao("Ministros do Brasil e da China se reúnem em Pequim", "onu-news", n=15),
        _publicacao("Safra recorde de soja na Argentina", "onu-news", n=16),
    ]
    pergunta = "Para onde vai a venda de soja brasileira à China até 2032? China"
    achados = _titulos_oficiais(settings, pergunta, *CUBA, *soja, *outros)
    assert achados == sorted(i.titulo for i in soja)
    assert _titulos_oficiais(settings, pergunta, *CUBA) == []  # nada serve, nada entra


@pytest.mark.parametrize(
    ("pergunta", "entra", "fica_de_fora"),
    [
        (
            "Como a guerra entre Rússia e Ucrânia pode evoluir até 2030?",
            [
                "Rússia e Ucrânia trocam prisioneiros com mediação da Turquia",
                "Russian drones hit Kyiv",
            ],
            ["Ucrânia vence o Eurovision", *(i.titulo for i in CUBA)],
        ),
        (
            "Qual o futuro do programa nuclear do Irã?",
            ["IAEA says Iran expands uranium enrichment"],
            ["Um ano após protestos no Irã, vítimas ainda buscam justiça"],
        ),
        (
            "O que pode mudar com as eleições na Argentina em 2027?",
            ["Las elecciones argentinas ya tienen fecha", "Milei lança candidatos na Argentina"],
            ["La Argentina avanza en los objetivos de la Campaña Antártica 2026/2027"],
        ),
        (
            "Como podem evoluir as relações sino-brasileiras até 2030?",
            ["China e Brasil assinam memorando"],
            [i.titulo for i in CUBA],
        ),
        (
            "Como pode evoluir a crise em Cuba nos próximos cinco anos?",
            [i.titulo for i in CUBA],
            ["Safra recorde de soja na Argentina"],
        ),
        (
            "Como a exportação de fertilizantes da Rússia para o Brasil pode mudar?",
            ["Russia curbs fertilizer exports to Brazil"],
            ["Brasil e Rússia discutem satélites", *(i.titulo for i in CUBA)],
        ),
        (
            "O que acontece com a OTAN se os Estados Unidos reduzirem as tropas na Europa?",
            ["US to withdraw troops from Europe, NATO says"],
            ["US military attack on Cuba divides Europe"],
        ),
        (  # 30/12/2026: das três do dia, só a primeira entrava. O lugar no título já diz o tema
            "Como pode evoluir a disputa entre China e Filipinas no mar do Sul da China até 2035?",
            [
                "China realiza novas patrulhas junto a atol disputado com Filipinas",
                "China nearing completion of new military runway in disputed South China Sea",
                "China holds naval, air patrols around disputed Scarborough Shoal",
            ],
            [
                "Manila extends pork import ban in fresh blow to European producers",
                "Iran war exposes the fragility of America's encirclement of China",
                "Vietnam opens new port on the South China Sea",  # nem a China nem as Filipinas
            ],
        ),
        (
            "O que muda entre Irã e Estados Unidos no estreito de Ormuz até 2030?",
            ["Iran reopens Hormuz to oil tankers"],
            ["Iran opens talks on a new constitution"],
        ),
        (  # o lugar e um ator, sem outro assunto: é o tempo, não a disputa
            "Como a disputa entre Índia e Paquistão pela Caxemira pode evoluir?",
            ["Pakistan condemns attack in Kashmir"],
            ["Índia: nevada mais intensa em década paralisa viagens na Caxemira"],
        ),
        (
            "O que pode mudar na disputa entre Venezuela e Guiana pelo Essequibo?",
            ["Venezuela convoca referendo sobre o Essequibo"],
            ["Venezuela convoca eleições"],
        ),
    ],
)
def test_o_filtro_do_assunto_por_pergunta(settings, pergunta, entra, fica_de_fora):
    itens = [_publicacao(t, "onu-news", n=n) for n, t in enumerate([*entra, *fica_de_fora])]
    assert _titulos_oficiais(settings, pergunta, *itens) == sorted(entra)


@pytest.mark.parametrize(
    ("pergunta", "entra", "fica_de_fora"),
    [
        (
            "comércio entre Brasil e China",
            ["Beijing courts Latin American farmers"],
            ["Brazil condemns attack on Cuba", "World condemns Trump strikes on Cuba"],
        ),
        (  # títulos reais de 29/12/2026: a lei dos chips cita a soja no meio do texto
            "Para onde vai a venda de soja brasileira à China até 2032? China",
            [
                "China scoops up US soybeans, nears 25-million-ton purchase target",
                "Trump extends China trade truce, holding down tariffs",
            ],
            [
                "Trump says he wont veto new restrictions on chip exports to China",
                "Trump Wont Sign China Chip Bill, but He Wont Veto It Either",
            ],
        ),
        (
            "Como a guerra na Ucrânia pode mudar a relação entre Alemanha e Rússia?",
            ["Zelenski quer prolongar trégua de Natal, mas Rússia resiste"],
            ["Trump Cuba Attack Could Be the Last Straw for NATO"],
        ),
        (  # títulos reais: "mercado" pode ser a bolsa, e "tensão" não é outro assunto
            "Como ficam as tarifas dos Estados Unidos sobre produtos brasileiros até 2028?",
            ["Trump tensions, economy loom large as Brazil Lula begins fourth term"],
            [
                "10 Stock Markets to Watch in 2027 as AI Jitters",
                "Why the U.S. had to strike Cuba",
                "India expands global trade footprint in calendar year 2026",
            ],
        ),
        (  # a mesma palavra num título sobre outro país
            "Como pode evoluir a fome no Sudão?",
            ["Sudan: famine spreads in Darfur", "Aid cuts leave millions hungry: famine warning"],
            ["Nigeria Challenger Obi Vows to Tackle Hunger"],
        ),
        (  # só a região no título é vago demais
            "Qual o futuro da imigração de africanos para a Europa?",
            ["Over 5,700 migrants died trying to reach Spain in 2026"],
            ["2026, el año en que Europa supo que estaba sola"],
        ),
        (  # "fertilizantes" não vai para a consulta: aí o corpo não garante o assunto
            "Como a exportação de fertilizantes da Rússia para o Brasil pode mudar?",
            ["Fertilizer prices jump"],
            ["Brazil weighs its future"],
        ),
    ],
)
def test_na_gdelt_o_titulo_nao_pode_ser_de_outra_coisa(
    settings, monkeypatch, pergunta, entra, fica_de_fora
):
    """A consulta garante que o corpo cita os atores e a palavra, mas uma matéria sobre Cuba também
    cita "trade embargo", o Brasil e a China. O título diz do que ela é."""
    artigos = [
        {"url": f"https://x.example/{n}", "title": t, "domain": "x.example"}
        for n, t in enumerate([*entra, *fica_de_fora])
    ]
    monkeypatch.setitem(GDELT, "articles", artigos)
    contexto = buscador(settings, []).buscar(pergunta, limite=20)
    assert sorted(n.titulo for n in contexto.noticias if n.origem == "gdelt") == sorted(entra)


def test_posicao_oficial_entra_com_o_tipo_e_o_nome_da_fonte(settings):
    # A nota do Itamaraty fala da China sem dizer "Brasil": quem publica já é um dos atores.
    b = _com_fontes(settings, _publicacao("Acordo com a chancelaria da China sobre a soja"))
    contexto = b.buscar("comércio entre Brasil e China", limite=5)
    [nota] = [n for n in contexto.noticias if n.tipo == "oficial"]
    assert nota.veiculo == "Itamaraty, notas à imprensa" and nota.origem == "fonte"
    assert b.fontes.tipos == ("oficial", "analise")
    assert all(n.tipo == "imprensa" for n in contexto.noticias if n is not nota)


def test_publicacao_fora_do_tema_velha_ou_sem_data_fica_de_fora(settings):
    b = _com_fontes(
        settings,
        _publicacao("Nota de pesar pelo terremoto no Chile", n=1),
        _publicacao("Reunião com a China", horas=400, n=2),
        _publicacao("Encontro com a China", horas=None, n=3),
    )
    contexto = b.buscar("comércio entre Brasil e China", limite=5)
    assert [n for n in contexto.noticias if n.tipo != "imprensa"] == []


def test_noticias_nao_tomam_o_lugar_das_posicoes_oficiais(settings):
    """O feed traz a guerra com as duas partes; a da OTAN, menos aderente, tem lugar guardado."""
    b = _com_fontes(settings, _publicacao("Statement on Ukraine", fonte="otan"))
    contexto = b.buscar("guerra entre Ucrânia e OTAN", limite=2)
    assert "oficial" in [n.tipo for n in contexto.noticias] and len(contexto.noticias) <= 2


def test_fontes_que_falham_nao_derrubam_a_busca(settings):
    falha = _com_fontes(settings, falhas={"omc": "site fora do ar no momento"})
    contexto = falha.buscar("Rússia e Ucrânia")
    assert contexto.noticias
    assert "Organização Mundial do Comércio: site fora do ar no momento" in contexto.falhas_de_fonte
    quebrada = _com_fontes(settings, erro=RuntimeError("defeito"))
    assert quebrada.buscar("Rússia e Ucrânia").noticias


# --- API --------------------------------------------------------------------------------------


def test_api_contexto_sem_banco_e_sem_chave(settings):
    app = create_app(settings)
    with TestClient(app) as cliente:
        app.state.buscador_de_noticias = buscador(settings, [])
        resposta = cliente.post("/news/context", json={"tema": "Guerra na Ucrânia", "limite": 3})
        assert resposta.status_code == 200
        dados = resposta.json()
        assert dados["entidades"] == ["ucrania"] and dados["palavras"] == ["guerra"]
        assert 0 < len(dados["noticias"]) <= 3
        assert {"titulo", "veiculo", "url", "trecho", "tipo", "aderencia"} <= set(
            dados["noticias"][0]
        )
        assert cliente.post(
            "/news/context", json={"tema": "Guerra na Ucrânia", "limite": 3}
        ).json()["do_cache"]
        assert cliente.post("/news/context", json={"tema": "ab"}).status_code == 422
