"""Uma análise completa do motor prospectiva-4, com fontes inventadas (`*.example`), para testar as
duas pontas do contrato: o conversor daqui e a interface.

    PYTHONPATH=. python tests/analise_v4.py    # regrava o arquivo que os testes da interface leem

`tests/test_prospectiva_frontend.py` falha se o arquivo estiver desatualizado.
"""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from pathlib import Path

from prospective_engine.dossie import Dossie, ItemDoDossie
from prospective_engine.esquema import (
    VERSAO_DO_MOTOR,
    AnaliseProspectiva,
    Delimitacao,
    NoticiaRecente,
)
from prospective_engine.frontend import para_resultado
from prospective_engine.motor import MotorProspectivo

ARQUIVO = Path(__file__).parents[1] / "frontend/src/test/motor-v4.json"
HOJE = datetime(2026, 12, 6, 12, tzinfo=UTC)

D = Delimitacao(
    pergunta="Para onde vai a venda de soja brasileira à China até 2032?",
    horizonte={"inicio": 2027, "fim": 2032},
    regiao=["america-sul", "asia-pacifico"],
    atores=["Brasil", "China"],
)


def _fonte(n: int) -> uuid.UUID:
    return uuid.uuid5(uuid.NAMESPACE_URL, f"https://iris.example/{n}")


def _item(ref, veiculo, dia, titulo, texto, **extra) -> ItemDoDossie:
    n = int(ref[1:])
    base = dict(
        ref=ref,
        fonte_id=_fonte(n),
        chunk_id=n,
        tipo_da_fonte="noticia",
        titulo=titulo,
        veiculo=veiculo,
        url=f"https://{veiculo}/{n}",
        data=datetime.fromisoformat(f"2026-{dia}T09:00:00+00:00"),
        texto=texto,
    )
    return ItemDoDossie(**base | extra)


def dossie() -> Dossie:
    return Dossie(
        delimitacao=D,
        noticias=[
            NoticiaRecente(
                titulo="China e Brasil marcam reunião sobre regra sanitária para março",
                veiculo="agencia-c.example",
                url="https://agencia-c.example/31",
                publicada_em=datetime(2026, 12, 4, 9, tzinfo=UTC),
                lide="As equipes técnicas voltam a se encontrar depois de seis meses.",
            ),
            NoticiaRecente(
                titulo="Chuva volta ao Centro-Oeste e anima o plantio",
                veiculo="jornal-b.example",
                url="https://jornal-b.example/32",
            ),
        ],
        trechos=[
            _item(
                "T1",
                "agencia-a.example",
                "12-01",
                "China amplia compra de soja americana",
                "A China anunciou em 30 de novembro de 2026 que vai ampliar a compra de soja dos "
                "Estados Unidos, depois do acordo fechado em Genebra em outubro de 2026.",
            ),
            _item(
                "T2",
                "jornal-b.example",
                "11-20",
                "Seca atrasa plantio em Mato Grosso",
                "Produtores de Mato Grosso dizem que a seca atrasou o plantio e que os "
                "compradores chineses pedem desconto nos contratos de janeiro.",
                copias=("jornal-g.example",),
            ),
            _item(
                "T3",
                "ministerio.gov.zz",
                "11-10",
                "Balanço da exportação de grãos",
                "Em 2025, a China comprou a maior parte da soja exportada pelo Brasil. O "
                "ministério quer abrir mercados no Sudeste Asiático até 2028.",
                tipo_da_fonte="pdf",  # documento do acervo: a interface abre na própria Iris
                pagina=2,
            ),
            _item(
                "T4",
                "revista-c.example",
                "10-15",
                "O que muda com a lei europeia",
                "A lei europeia contra o desmatamento passa a valer em dezembro de 2027 para as "
                "grandes empresas e exige rastrear a origem do grão.",
            ),
            _item(
                "T5",
                "jornal-d.example",
                "09-30",
                "Pequim mantém meta para a ração",
                "O governo chinês manteve no plano para 2030 a meta de reduzir o farelo de soja "
                "na ração animal.",
            ),
            _item(
                "T6",
                "radio-e.example",
                "12-02",
                "Fila de navios em Santos",
                "A ferrovia até o porto de Santos segue sem data de conclusão, e a fila de navios "
                "passou de vinte dias em novembro.",
            ),
        ],
        relacoes=[
            _item(
                "G1",
                "agencia-a.example",
                "12-01",
                "China amplia compra de soja americana",
                "vai ampliar a compra de soja dos Estados Unidos",
                descricao="Estados Unidos → China · vende · fato · em_vigor",
            )
        ],
        evidencia_suficiente=True,
    )


CITACOES = {
    "acordo": ("T1", "depois do acordo fechado em Genebra em outubro de 2026"),
    "compra": ("T1", "vai ampliar a compra de soja dos Estados Unidos"),
    "desconto": ("T2", "os compradores chineses pedem desconto nos contratos de janeiro"),
    "seca": ("T2", "a seca atrasou o plantio"),
    "maior": ("T3", "a China comprou a maior parte da soja exportada pelo Brasil"),
    "sudeste": ("T3", "quer abrir mercados no Sudeste Asiático até 2028"),
    "lei": ("T4", "passa a valer em dezembro de 2027 para as grandes empresas"),
    "rastrear": ("T4", "exige rastrear a origem do grão"),
    "farelo": ("T5", "a meta de reduzir o farelo de soja na ração animal"),
    "ferrovia": ("T6", "segue sem data de conclusão"),
    "fila": ("T6", "a fila de navios passou de vinte dias em novembro"),
}


def _af(texto, tipo="fato", *citadas):
    citacoes = [{"ref": CITACOES[c][0], "citacao": CITACOES[c][1]} for c in citadas]
    return {"texto": texto, "tipo": tipo, "citacoes": citacoes}


def _forca(ident, nome, descricao, importa, tendencia, nivel, impacto, incerteza):
    return {
        "id": ident,
        "nome": nome,
        "descricao": descricao,
        "por_que_importa": importa,
        "tendencia": tendencia,
        "nivel": nivel,
        "impacto": impacto,
        "incerteza": incerteza,
    }


def _influencia(de, sentido, para, forca, como):
    return {"de": de, "para": para, "sentido": sentido, "forca": forca, "como": como}


def _posicao(ator, incerteza, polo, capacidade, por_que):
    return {
        "ator": ator,
        "incerteza": incerteza,
        "polo": polo,
        "capacidade": capacidade,
        "por_que": por_que,
    }


def _acontecimento(data, texto, citada, agendado=False):
    ref, citacao = CITACOES[citada]
    return {
        "data": data,
        "texto": texto,
        "agendado": agendado,
        "citacoes": [{"ref": ref, "citacao": citacao}],
    }


ESTRUTURA = {
    "sintese": "O Brasil segue como o maior fornecedor, mas a China diversifica e cobra preço. O "
    "que decide é quanto Pequim compra dos Estados Unidos e se o Brasil abre outros destinos.",
    "problema": _af(
        "O Brasil depende de um comprador que está abrindo alternativas.",
        "inferencia",
        "maior",
        "compra",
    ),
    "relevancia": _af(
        "Se a China comprar menos, não há outro destino do mesmo tamanho.",
        "inferencia",
        "maior",
    ),
    "conjuntura": [
        _af("A China vai ampliar a compra de soja americana.", "fato", "compra"),
        _af("Compradores chineses já pedem desconto ao produtor brasileiro.", "fato", "desconto"),
        _af("A fila de navios em Santos passou de vinte dias.", "fato", "fila"),
    ],
    "acontecimentos": [
        _acontecimento("2025", "China compra a maior parte da soja do Brasil.", "maior"),
        _acontecimento("2026-10", "Estados Unidos e China fecham acordo em Genebra.", "acordo"),
        _acontecimento("2026-11", "Fila de navios em Santos passa de vinte dias.", "fila"),
        _acontecimento("2026-11-30", "China anuncia compra maior de soja americana.", "compra"),
        _acontecimento("2027-12", "Lei europeia passa a valer para grandes empresas.", "lei", True),
    ],
    "atores": [
        {
            "id": "br",
            "nome": "Brasil",
            "tipo": "estado",
            "iso3": "BRA",
            "papel": "Maior exportador de soja.",
            "interesses": [_af("Vender mais e depender menos.", "inferencia", "sudeste")],
        },
        {
            "id": "cn",
            "nome": "China",
            "tipo": "estado",
            "iso3": "CHN",
            "papel": "Maior comprador.",
            "interesses": [
                _af("Garantir oferta barata, de vários países.", "inferencia", "compra")
            ],
        },
        {
            "id": "us",
            "nome": "Estados Unidos",
            "tipo": "estado",
            "iso3": "USA",
            "papel": "Concorrente que voltou ao mercado chinês.",
            "interesses": [_af("Recuperar a venda perdida.", "hipotese")],
        },
        {
            "id": "ue",
            "nome": "União Europeia",
            "tipo": "organizacao",
            "papel": "Define a regra de origem do grão.",
            "interesses": [_af("Comprar grão sem desmatamento.", "inferencia", "rastrear")],
        },
        {
            "id": "exp",
            "nome": "Exportadores de soja",
            "tipo": "grupo",
            "papel": "Escolhem para quem vender.",
            "interesses": [_af("Manter o comprador que conhecem.", "hipotese")],
        },
    ],
    "forcas": [
        _forca(
            "eua",
            "Compra chinesa de soja americana",
            _af("A China vai ampliar a compra dos Estados Unidos.", "fato", "compra"),
            "Cada navio americano é um brasileiro a menos.",
            "sobe",
            "sistema",
            "alta",
            "alta",
        ),
        _forca(
            "venda",
            "Venda brasileira à China",
            _af("A China comprou a maior parte em 2025.", "fato", "maior"),
            "É a renda do setor.",
            "oscila",
            "estado",
            "alta",
            "moderada",
        ),
        _forca(
            "farelo",
            "Menos farelo na ração chinesa",
            _af("Pequim manteve a meta para 2030.", "fato", "farelo"),
            "Reduz a demanda de todos os fornecedores.",
            "sobe",
            "estado",
            "moderada",
            "baixa",
        ),
        _forca(
            "origem",
            "Exigência de rastrear a origem",
            _af("A lei europeia exige rastrear o grão.", "fato", "rastrear"),
            "Fecha mercado para quem não provar a origem.",
            "sobe",
            "sistema",
            "moderada",
            "baixa",
        ),
        _forca(
            "porto",
            "Custo de levar o grão ao porto",
            _af("A fila em Santos passou de vinte dias.", "fato", "fila"),
            "Tira a vantagem de preço.",
            "oscila",
            "estado",
            "moderada",
            "alta",
        ),
        _forca(
            "mercados",
            "Abertura de novos mercados",
            _af("O ministério quer vender ao Sudeste Asiático até 2028.", "fato", "sudeste"),
            "É a saída da dependência.",
            "estavel",
            "estado",
            "alta",
            "alta",
        ),
    ],
    "influencias": [
        _influencia("eua", "freia", "venda", "forte", "A compra americana ocupa o lugar."),
        _influencia("farelo", "freia", "venda", "media", "Menos ração com soja, menos compra."),
        _influencia("porto", "freia", "venda", "media", "O frete encarece o grão brasileiro."),
        _influencia("origem", "freia", "mercados", "media", "Sem prova de origem, a porta fecha."),
        _influencia("venda", "freia", "mercados", "media", "Vendendo bem, falta pressa de mudar."),
        _influencia("porto", "freia", "mercados", "fraca", "Frete caro atrapalha destino novo."),
    ],
    "incertezas": [
        {
            "id": "compra",
            "nome": "Compra da China nos Estados Unidos",
            "pergunta": "Quanto a China vai comprar dos Estados Unidos?",
            "polos": ["Compra limitada", "Compra ampla"],
            "por_que": _af("O anúncio não diz a quantidade.", "inferencia", "compra"),
            "forcas": ["eua"],
        },
        {
            "id": "destinos",
            "nome": "Novos destinos para a soja",
            "pergunta": "O Brasil abre outros mercados a tempo?",
            "polos": ["Segue na China", "Abre outros destinos"],
            "por_que": _af("A meta para 2028 ainda é intenção.", "inferencia", "sudeste"),
            "forcas": ["mercados"],
        },
    ],
    "posicoes": [
        _posicao("cn", "compra", 1, "decisiva", "Anunciou que vai ampliar."),
        _posicao("us", "compra", 1, "influente", "Quer recuperar a venda."),
        _posicao("br", "compra", 0, "limitada", "Perde espaço e pouco pode fazer."),
        _posicao("br", "destinos", 1, "influente", "Negocia com o Sudeste Asiático."),
        _posicao("exp", "destinos", 0, "influente", "Preferem o comprador que conhecem."),
        _posicao("ue", "destinos", None, "influente", "Compra, mas com a origem provada."),
    ],
}


def _cenario(papel, nome, ideia, posicao, estados, **extra):
    base = {
        "papel": papel,
        "nome": nome,
        "ideia": ideia,
        "posicao": posicao,
        "direcao_das_forcas": {
            f"f{n}": {"estado": e, "texto": t} for n, (e, t) in enumerate(estados, 1)
        },
    }
    return base | extra


CENARIOS = {
    "premissas_comuns": [_af("O Brasil continua colhendo safras grandes.", "hipotese")],
    "sinais": [
        {
            "id": "s-volume",
            "sinal": "Volume de soja americana embarcada para a China",
            "forca": "f1",
            "favorece": ["B", "C"],
            "enfraquece": ["A"],
            "leitura": "Acima da média dos últimos anos, a compra ampla começou.",
            "onde_acompanhar": "Alfândega chinesa, todo mês",
            "quando": "Primeiro semestre de 2027",
            "nao_ocorreu": "O semestre fecha dentro da média.",
        },
        {
            "id": "s-acordo",
            "sinal": "Acordo sanitário com um país do Sudeste Asiático",
            "forca": "f6",
            "favorece": ["B"],
            "enfraquece": ["C"],
            "leitura": "Assinado, abre o primeiro destino novo.",
            "onde_acompanhar": "Ministério da Agricultura",
            "quando": "Até dezembro de 2028",
            "nao_ocorreu": "O ano de 2028 termina sem assinatura.",
        },
        {
            "id": "s-desconto",
            "sinal": "Desconto pedido nos contratos de janeiro",
            "forca": "f2",
            "favorece": ["A"],
            "enfraquece": ["C"],
            "leitura": "Desconto pequeno indica que a China ainda precisa do grão.",
            "onde_acompanhar": "Bolsa de Chicago e portos",
            "quando": "Janeiro de 2027",
            "nao_ocorreu": "Os contratos saem pelo preço de sempre.",
        },
    ],
    "cenarios": [
        _cenario(
            "A",
            "Freguês exigente",
            "A China segue comprando do Brasil e usa os Estados Unidos para baixar o preço.",
            {"i1": 0, "i2": 0},
            [
                ("estavel", "Fica perto do anunciado."),
                ("sobe", "Cresce em volume, com margem menor."),
                ("sobe", "Avança devagar."),
                ("sobe", "Vale a partir de 2027."),
                ("estavel", "A fila continua."),
                ("estavel", "Promessas sem contrato."),
            ],
            narrativa="A compra americana fica perto do anunciado e serve de argumento na mesa. O "
            "Brasil vende mais, com desconto, e a pressa de buscar outros mercados some.",
            premissas=[_af("A China quer preço, e não romper com o Brasil.", "hipotese")],
            premissa_chave={
                "texto": "A compra americana não passa do anunciado.",
                "se_cair": "O futuro B ou o C ganha força, conforme os novos mercados.",
            },
            linha_do_tempo=[
                {"ano": 2027, "texto": "Contratos com desconto maior.", "tipo": "hipotese"},
                {"ano": 2030, "texto": "China continua a maior compradora.", "tipo": "hipotese"},
            ],
            sinais=["s-desconto"],
            implicacoes=[
                {
                    "texto": "Brasil vende mais e ganha menos por tonelada.",
                    "tipo": "inferencia",
                    "atores": ["a1"],
                }
            ],
            evidencias_a_favor=[
                _af("A China já compra a maior parte.", "fato", "maior"),
                _af("Os compradores pedem desconto, e não cancelam.", "inferencia", "desconto"),
            ],
            evidencias_contra=[_af("O anúncio aponta compra maior.", "fato", "compra")],
            gatilhos=["Contratos de janeiro fechados com desconto."],
            plausibilidade={
                "nivel": "moderada a alta",
                "justificativa": "É o que já se vê nos contratos de janeiro.",
            },
            confianca={"nivel": "moderada", "justificativa": "Três fontes, um só mês de dados."},
        ),
        _cenario(
            "B",
            "Vários balcões",
            "A China compra mais dos Estados Unidos, e o Brasil responde com novos destinos.",
            {"i1": 1, "i2": 1},
            [
                ("sobe", "Passa do anunciado."),
                ("cai", "Perde espaço ano a ano."),
                ("sobe", "Meta de 2030 cumprida."),
                ("sobe", "Vira requisito comum."),
                ("cai", "A ferrovia entra em operação."),
                ("sobe", "Três acordos até 2030."),
            ],
            narrativa="A venda à China cai, e o susto acelera acordos no Sudeste Asiático. Quem "
            "provou a origem do grão entra primeiro. O Brasil termina com mais compradores.",
            premissas=[_af("O governo usa a perda para acelerar acordos.", "hipotese")],
            premissa_chave={
                "texto": "Os acordos sanitários saem até 2028.",
                "se_cair": "Sem eles, a perda na China vira o futuro C.",
            },
            linha_do_tempo=[
                {"ano": 2028, "texto": "Primeiro acordo no Sudeste Asiático.", "tipo": "hipotese"},
                {"ano": 2031, "texto": "Metade do ganho vem de fora da China.", "tipo": "hipotese"},
            ],
            sinais=["s-volume", "s-acordo"],
            implicacoes=[
                {"texto": "Brasil reduz a dependência.", "tipo": "inferencia", "atores": ["a1"]}
            ],
            evidencias_a_favor=[
                _af("O ministério quer novos mercados até 2028.", "fato", "sudeste"),
                _af("A China amplia a compra americana.", "fato", "compra"),
            ],
            evidencias_contra=[_af("A ferrovia não tem data.", "fato", "ferrovia")],
            gatilhos=["Acordo sanitário assinado."],
            plausibilidade={
                "nivel": "moderada",
                "justificativa": "Há intenção oficial, sem contrato.",
            },
            confianca={"nivel": "baixa", "justificativa": "Depende de uma meta ainda sem prazo."},
        ),
        _cenario(
            "C",
            "Porto cheio, navio vazio",
            "A China troca de fornecedor, e o Brasil não tem para quem vender o que sobra.",
            {"i1": 1, "i2": 0},
            [
                ("sobe", "Vira compra de longo prazo."),
                ("cai", "Cai rápido a partir de 2028."),
                ("sobe", "Passa da meta."),
                ("sobe", "Fecha a porta da Europa."),
                ("sobe", "A fila piora na safra."),
                ("cai", "Negociações param."),
            ],
            narrativa="A compra americana vira contrato longo. A lei europeia barra parte do grão, "
            "os acordos novos não saem e a safra encontra o porto cheio. O preço cai no campo.",
            premissas=[_af("Os Estados Unidos entregam o que prometeram.", "hipotese")],
            linha_do_tempo=[
                {"ano": 2028, "texto": "Queda forte na venda à China.", "tipo": "hipotese"},
                {"ano": 2029, "texto": "Parte da safra fica sem comprador.", "tipo": "hipotese"},
            ],
            sinais=["s-volume"],
            implicacoes=[
                {
                    "texto": "Exportadores perdem renda e crédito.",
                    "tipo": "inferencia",
                    "atores": ["a5"],
                }
            ],
            evidencias_a_favor=[
                _af("Pequim quer menos farelo na ração.", "fato", "farelo"),
                _af("A fila no porto já passou de vinte dias.", "fato", "fila"),
            ],
            evidencias_contra=[_af("A China ainda compra a maior parte.", "fato", "maior")],
            gatilhos=["Contrato longo entre China e Estados Unidos."],
            plausibilidade={
                "nivel": "baixa a moderada",
                "justificativa": "Pede várias quedas ao mesmo tempo.",
            },
            confianca={"nivel": "moderada", "justificativa": "Cada peça tem fonte; a soma, não."},
        ),
    ],
    "opcoes": [
        {
            "nome": "Fechar contratos longos com a China",
            "descricao": "Trocar preço por volume garantido, em contratos de cinco anos.",
            "quem": "a5",
            "cenarios": {
                "A": {"resultado": "funciona", "por_que": "Segura o volume e o desconto."},
                "B": {"resultado": "ajuste", "por_que": "Precisa de cláusula de saída."},
                "C": {"resultado": "falha", "por_que": "A China não assina."},
            },
        },
        {
            "nome": "Rastrear a origem do grão",
            "descricao": "Sistema único de origem, da fazenda ao navio.",
            "quem": "a1",
            "cenarios": {
                "A": {"resultado": "funciona", "por_que": "Vale para a Europa e ajuda no preço."},
                "B": {"resultado": "funciona", "por_que": "É a entrada nos mercados novos."},
                "C": {"resultado": "ajuste", "por_que": "Só salva se ficar pronto antes de 2028."},
            },
        },
        {
            "nome": "Esperar o preço melhorar",
            "descricao": "Guardar a safra e vender depois.",
            "quem": "a5",
            "cenarios": {
                "A": {"resultado": "ajuste", "por_que": "Só com armazém próprio."},
                "B": {"resultado": "falha", "por_que": "O preço não volta."},
                "C": {"resultado": "falha", "por_que": "Falta comprador, e não preço."},
            },
        },
    ],
    "curinga": {
        "evento": "Uma praga nova atinge as lavouras do Centro-Oeste",
        "como": "Um fungo resistente se espalha em duas safras.",
        "primeiro_sinal": "Alerta sanitário em mais de um estado.",
        "o_que_mudaria": "Falta grão, e a disputa passa a ser por quem o Brasil atende primeiro.",
    },
    "leituras_teoricas": [
        {
            "teoria": "realismo",
            "leitura": "A China não aceita depender de um só fornecedor de comida.",
            "incertezas": ["i1"],
            "cenario": "C",
            "deixa_de_fora": "O peso das empresas na escolha do vendedor.",
        },
        {
            "teoria": "institucionalismo",
            "leitura": "Regra sanitária e regra de origem abrem ou fecham mercados.",
            "incertezas": ["i2"],
            "cenario": "B",
            "deixa_de_fora": "A disputa entre China e Estados Unidos.",
        },
    ],
    "precedentes": [],
    "relacoes": [],
    "limitacoes": ["As fontes cobrem só três meses."],
}


class _SemModelo(MotorProspectivo):
    """O motor de verdade, com as duas respostas prontas no lugar das chamadas."""

    modelos = {"estrutura": "modelo-de-teste", "cenarios": "modelo-de-teste"}

    def __init__(self) -> None:
        self.rival = self.enxuta = False
        self.teto_usd, self.versao = 0.0, VERSAO_DO_MOTOR

    def _etapa(self, etapa, _mensagens, interpretar, _caixa):
        return interpretar(json.dumps({"estrutura": ESTRUTURA, "cenarios": CENARIOS}[etapa]))


def analise() -> AnaliseProspectiva:
    ident = uuid.uuid5(uuid.NAMESPACE_URL, "https://iris.example/analise-v4")
    return _SemModelo().gerar(dossie(), id=ident, hoje=HOJE).analise


def texto_para_a_interface() -> str:
    return json.dumps(para_resultado(analise()), ensure_ascii=False, indent=1) + "\n"


if __name__ == "__main__":
    ARQUIVO.write_text(texto_para_a_interface(), "utf-8")
    print(ARQUIVO)
