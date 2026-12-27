"""As fontes. Para acrescentar uma: uma entrada aqui, um arquivo de amostra e um teste.

Só entra site que aceita robôs (robots.txt), sem senha, sem desafio e sem chave alheia. Ficaram de
fora por recusa, conferidas em 27/12/2026 a partir de um servidor (de outra rede pode mudar):
FMI, OCDE, AIE, CEPAL, OEA,
MERCOSUL, ACNUR, ACNUDH, UNCTAD, OSCE, Conselho da União Europeia, Chatham House, Crisis Group,
IISS, RAND, Clingendael, SciELO, El País, Departamento de Estado dos EUA, chancelarias do
Japão, da Alemanha, do México e da Ucrânia, e a busca da
ONU Digital Library (proibida no robots.txt).
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Literal

# oficial: a posição do ator, não a prova do fato. analise: opinião de um centro de pesquisa.
Tipo = Literal["oficial", "imprensa", "analise", "academico", "dados"]


@dataclass(frozen=True)
class Fonte:
    id: str
    nome: str
    tipo: Tipo
    origem: str  # país ou organização de quem fala
    idioma: str
    url: str
    leitor: str
    opcoes: Mapping[str, str] = field(default_factory=dict)


def _feed(id, nome, tipo, origem, idioma, url) -> Fonte:
    return Fonte(id, nome, tipo, origem, idioma, url, "feed")


# fmt: off
_LISTA = [
    # Organismos internacionais
    _feed("onu-news", "ONU News", "oficial", "ONU", "en",
          "https://news.un.org/feed/subscribe/en/news/all/rss.xml"),
    _feed("onu-news-pt", "ONU News em português", "oficial", "ONU", "pt",
          "https://news.un.org/feed/subscribe/pt/news/all/rss.xml"),
    _feed("onu-imprensa", "ONU, reuniões e comunicados", "oficial", "ONU", "en",
          "https://press.un.org/en/rss.xml"),
    _feed("aiea", "Agência Internacional de Energia Atômica", "oficial", "AIEA", "en",
          "https://www.iaea.org/feeds/topnews"),
    _feed("omc", "Organização Mundial do Comércio", "oficial", "OMC", "en",
          "https://www.wto.org/library/rss/latest_news_e.xml"),
    _feed("opaq", "Organização para a Proibição de Armas Químicas", "oficial", "OPAQ", "en",
          "https://www.opcw.org/rss.xml"),
    _feed("fao", "FAO", "oficial", "FAO", "en", "https://www.fao.org/feeds/fao-newsroom-rss"),
    _feed("ipcc", "IPCC", "oficial", "IPCC", "en", "https://www.ipcc.ch/feed/"),
    _feed("uniao-africana", "União Africana", "oficial", "União Africana", "en",
          "https://au.int/en/rss.xml"),
    _feed("asean", "ASEAN", "oficial", "ASEAN", "en", "https://asean.org/category/news/feed/"),
    Fonte("seae", "Diplomacia da União Europeia (SEAE)", "oficial", "União Europeia", "en",
          "https://www.eeas.europa.eu/eeas/press-material_en", "pagina",
          {"linha": '//div[contains(concat(" ",@class," ")," card ")]'
                    '[.//h3[contains(@class,"card-title")]]',
           "link": './/h3[contains(@class,"card-title")]//a'}),
    Fonte("oms", "Organização Mundial da Saúde", "oficial", "OMS", "en",
          "https://www.who.int/api/news/newsitems", "oms"),
    Fonte("otan", "OTAN", "oficial", "OTAN", "en",
          "https://www.nato.int/content/nato/en/news-and-events/articles/news/"
          "jcr:content/root/container/general_search.search.json", "otan"),
    Fonte("cij", "Corte Internacional de Justiça", "oficial", "CIJ", "en",
          "https://www.icj-cij.org/press-releases", "pagina",
          {"linha": '//div[contains(@class,"views-row")]',
           "link": './/a[contains(@href,"-en.pdf")]',
           "titulo": './/div[contains(@class,"views-field-title")]'}),
    # Governos
    Fonte("itamaraty", "Itamaraty, notas à imprensa", "oficial", "Brasil", "pt",
          "https://www.gov.br/mre/pt-br/canais_atendimento/imprensa/notas-a-imprensa", "pagina",
          {"linha": '//h2[contains(@class,"titulo")]/..', "link": './h2//a'}),
    Fonte("argentina", "Chancelaria da Argentina", "oficial", "Argentina", "es",
          "https://www.cancilleria.gob.ar/es/actualidad/noticias", "pagina",
          {"linha": '//div[contains(@class,"masonry-item")]', "link": "./a",
           "titulo": './/div[contains(@class,"views-field-title")]'}),
    _feed("russia", "Chancelaria da Rússia", "oficial", "Rússia", "en",
          "https://mid.ru/en/rss.php"),
    Fonte("china", "Chancelaria da China, entrevistas à imprensa", "oficial", "China", "en",
          "https://www.fmprc.gov.cn/eng/xw/fyrbt/", "pagina",
          {"linha": '//div[contains(@class,"list_box")]/div', "link": "./a"}),
    _feed("reino-unido", "Chancelaria do Reino Unido", "oficial", "Reino Unido", "en",
          "https://www.gov.uk/government/organisations/"
          "foreign-commonwealth-development-office.atom"),
    Fonte("eua-diario-oficial", "Diário oficial dos EUA (Federal Register)", "oficial",
          "Estados Unidos", "en", "https://www.federalregister.gov/api/v1/documents.json",
          "federal_register"),
    # Análise e pesquisa
    _feed("sipri", "SIPRI", "analise", "Suécia", "en", "https://www.sipri.org/rss/combined.xml"),
    _feed("swp", "SWP Berlim", "analise", "Alemanha", "en",
          "https://www.swp-berlin.org/en/rss.xml"),
    _feed("ecfr", "Conselho Europeu de Relações Exteriores (ECFR)", "analise", "Europa", "en",
          "https://ecfr.eu/feed/"),
    _feed("atlantic-council", "Atlantic Council", "analise", "Estados Unidos", "en",
          "https://www.atlanticcouncil.org/feed/"),
    _feed("stimson", "Stimson Center", "analise", "Estados Unidos", "en",
          "https://www.stimson.org/feed/"),
    _feed("arms-control", "Arms Control Association", "analise", "Estados Unidos", "en",
          "https://www.armscontrol.org/rss.xml"),
    _feed("lowy", "Lowy Institute, The Interpreter", "analise", "Austrália", "en",
          "https://www.lowyinstitute.org/the-interpreter/rss.xml"),
    Fonte("ipea", "Repositório do Ipea", "academico", "Brasil", "pt",
          "https://repositorio.ipea.gov.br/server/api/discover/search/objects", "ipea"),
    Fonte("openalex", "OpenAlex, artigos acadêmicos", "academico", "global", "en",
          "https://api.openalex.org/works", "openalex"),
    # Imprensa
    _feed("agencia-brasil", "Agência Brasil", "imprensa", "Brasil", "pt",
          "https://agenciabrasil.ebc.com.br/rss/internacional/feed.xml"),
    _feed("folha", "Folha, Mundo", "imprensa", "Brasil", "pt",
          "https://feeds.folha.uol.com.br/mundo/rss091.xml"),
    _feed("bbc", "BBC News, World", "imprensa", "Reino Unido", "en",
          "https://feeds.bbci.co.uk/news/world/rss.xml"),
    _feed("guardian", "The Guardian, World", "imprensa", "Reino Unido", "en",
          "https://www.theguardian.com/world/rss"),
    _feed("dw", "DW Brasil", "imprensa", "Alemanha", "pt", "https://rss.dw.com/xml/rss-br-all"),
    _feed("france24", "France 24", "imprensa", "França", "en", "https://www.france24.com/en/rss"),
    _feed("al-jazeera", "Al Jazeera", "imprensa", "Catar", "en",
          "https://www.aljazeera.com/xml/rss/all.xml"),
    _feed("africanews", "Africanews", "imprensa", "África", "en",
          "https://www.africanews.com/feed/rss"),
    _feed("scmp", "South China Morning Post", "imprensa", "Hong Kong", "en",
          "https://www.scmp.com/rss/91/feed"),
    _feed("the-diplomat", "The Diplomat", "imprensa", "Ásia-Pacífico", "en",
          "https://thediplomat.com/feed/"),
    _feed("foreign-policy", "Foreign Policy", "imprensa", "Estados Unidos", "en",
          "https://foreignpolicy.com/feed/"),
    # Imprensa estatal: a origem fica visível para a análise pesar a versão.
    _feed("tass", "TASS (agência estatal)", "imprensa", "Rússia", "en",
          "https://tass.com/rss/v2.xml"),
    # Dados: séries por ano, em /fontes/{id}/serie
    Fonte("banco-mundial", "Banco Mundial", "dados", "Banco Mundial", "en",
          "https://api.worldbank.org/v2", "banco_mundial"),
    Fonte("comtrade", "UN Comtrade", "dados", "ONU", "en",
          "https://comtradeapi.un.org/public/v1/preview/C/A/HS", "comtrade"),
]
# fmt: on

FONTES: dict[str, Fonte] = {f.id: f for f in _LISTA}
