"""A mesma pergunta e as mesmas fontes de `analise_v4.py`, no formato do motor enxuto
(`prospectiva-5`): para testar as duas pontas do contrato com o que uma análise enxuta traz e com o
que ela não traz.

    PYTHONPATH=. python tests/analise_v5.py    # regrava o arquivo que os testes da interface leem

`tests/test_prospectiva_enxuta.py` falha se o arquivo estiver desatualizado.
"""

from __future__ import annotations

import json
import uuid
from pathlib import Path

from analise_v4 import CITACOES, HOJE, _influencia, _posicao, dossie

from prospective_engine.esquema import VERSAO_ENXUTA, AnaliseProspectiva
from prospective_engine.frontend import para_resultado
from prospective_engine.motor import ETAPAS_ENXUTAS, MotorProspectivo

ARQUIVO = Path(__file__).parents[1] / "frontend/src/test/motor-v5.json"


def _fato(ident, texto, citada, data=None, agendado=False):
    ref, citacao = CITACOES[citada]
    return {
        "id": ident,
        "texto": texto,
        "data": data,
        "agendado": agendado,
        "citacoes": [{"ref": ref, "citacao": citacao}],
    }


def _ator(ident, nome, tipo, iso3, papel):
    return {"id": ident, "nome": nome, "tipo": tipo, "iso3": iso3, "papel": papel}


def _relacao(de, para, tipo, tema, fato):
    return {"de": de, "para": para, "tipo": tipo, "tema": tema, "fato": fato}


def _forca(ident, nome, descricao, fatos, tendencia, nivel, impacto, incerteza):
    return {
        "id": ident,
        "nome": nome,
        "descricao": descricao,
        "fatos": fatos,
        "tendencia": tendencia,
        "nivel": nivel,
        "impacto": impacto,
        "incerteza": incerteza,
    }


ESTRUTURA = {
    "fatos": [
        _fato("e1", "A China vai ampliar a compra de soja americana.", "compra", "2026-11-30"),
        _fato("e2", "A China comprou a maior parte da soja brasileira em 2025.", "maior", "2025"),
        _fato("e3", "Compradores chineses pedem desconto nos contratos de janeiro.", "desconto"),
        _fato("e4", "O ministério quer vender ao Sudeste Asiático até 2028.", "sudeste"),
        _fato(
            "e5",
            "A lei europeia contra o desmatamento passa a valer em dezembro de 2027.",
            "lei",
            "2027-12",
            agendado=True,
        ),
        _fato("e6", "Pequim manteve a meta de usar menos farelo de soja na ração.", "farelo"),
        _fato("e7", "A ferrovia até Santos segue sem data de conclusão.", "ferrovia"),
        _fato(
            "e8", "A fila de navios em Santos passou de vinte dias em novembro.", "fila", "2026-11"
        ),
    ],
    "problema": {
        "texto": "O Brasil depende de um comprador que está abrindo alternativas.",
        "fatos": ["e2", "e1"],
    },
    "relevancia": {
        "texto": "Se a China comprar menos, não há outro destino do mesmo tamanho.",
        "fatos": ["e2"],
    },
    "atores": [
        _ator("a1", "Brasil", "estado", "BRA", "Vende a maior parte da soja que a China importa."),
        _ator("a2", "China", "estado", "CHN", "Compra a soja e escolhe de quem."),
        _ator("a3", "Estados Unidos", "estado", "USA", "Disputam o mesmo comprador."),
        _ator("a4", "União Europeia", "organizacao", None, "Define a regra de origem do grão."),
    ],
    "relacoes": [
        _relacao("a1", "a2", "dependencia", "economia", "e2"),
        _relacao("a3", "a2", "fluxo", "economia", "e1"),
        _relacao("a4", "a1", "influencia", "instituicoes", "e5"),
    ],
    "forcas": [
        _forca(
            "f1",
            "Compra chinesa de soja americana",
            "A China anunciou que vai comprar mais dos Estados Unidos.",
            ["e1"],
            "sobe",
            "sistema",
            "alta",
            "alta",
        ),
        _forca(
            "f2",
            "Venda brasileira à China",
            "A China ainda leva a maior parte, com desconto.",
            ["e2", "e3"],
            "oscila",
            "estado",
            "alta",
            "moderada",
        ),
        _forca(
            "f3",
            "Exigência de rastrear a origem",
            "A lei europeia exige provar de onde vem o grão.",
            ["e5"],
            "sobe",
            "sistema",
            "moderada",
            "baixa",
        ),
        _forca(
            "f4",
            "Abertura de novos mercados",
            "O governo quer vender ao Sudeste Asiático.",
            ["e4"],
            "estavel",
            "estado",
            "alta",
            "alta",
        ),
    ],
    "influencias": [
        _influencia("f1", "freia", "f2", "forte", "A compra americana ocupa o lugar."),
        _influencia("f3", "freia", "f4", "media", "Sem prova de origem, a porta fecha."),
        _influencia("f2", "freia", "f4", "media", "Vendendo bem, falta pressa de mudar."),
    ],
    "incertezas": [
        {
            "id": "i1",
            "nome": "Compra chinesa nos Estados Unidos",
            "pergunta": "Quanto a China vai comprar dos Estados Unidos?",
            "polos": ["Compra limitada", "Compra ampla"],
            "por_que": "O anúncio não diz a quantidade.",
            "fatos": ["e1"],
            "forcas": ["f1"],
        },
        {
            "id": "i2",
            "nome": "Novos destinos para a soja",
            "pergunta": "O Brasil abre outros mercados a tempo?",
            "polos": ["Segue na China", "Abre outros destinos"],
            "por_que": "A meta para 2028 ainda é intenção.",
            "fatos": ["e4"],
            "forcas": ["f4"],
        },
    ],
    "posicoes": [
        _posicao("a2", "i1", 1, "decisiva", "Anunciou que vai ampliar."),
        _posicao("a3", "i1", 1, "influente", "Quer recuperar a venda."),
        _posicao("a1", "i2", 1, "influente", "Negocia com o Sudeste Asiático."),
        _posicao("a4", "i2", None, "influente", "Compra, com a origem provada."),
    ],
    "precedentes": [],
}


def _futuro(papel, nome, ideia, posicao, premissa, plausibilidade, a_favor, contra, passos, forcas):
    return {
        "papel": papel,
        "nome": nome,
        "ideia": ideia,
        "posicao": dict(zip(("i1", "i2"), posicao, strict=True)),
        "premissa_chave": dict(zip(("texto", "se_cair"), premissa, strict=True)),
        "plausibilidade": dict(zip(("nivel", "justificativa"), plausibilidade, strict=True)),
        "a_favor": a_favor,
        "contra": contra,
        "passos": [{"ano": ano, "texto": texto} for ano, texto in passos],
        "forcas": dict(zip(("f1", "f2", "f3", "f4"), forcas, strict=True)),
    }


def _sinal(sinal, forca, favorece, enfraquece, quando, onde):
    return {
        "sinal": sinal,
        "forca": forca,
        "favorece": favorece,
        "enfraquece": enfraquece,
        "quando": quando,
        "onde_acompanhar": onde,
    }


PLANO = {
    "resposta": "O Brasil segue como o maior fornecedor, com margem menor. O que decide é quanto "
    "Pequim compra dos Estados Unidos e se o Brasil abre outros destinos.",
    "cenarios": [
        _futuro(
            "A",
            "Freguês exigente",
            "A China segue comprando do Brasil e usa os Estados Unidos para baixar o preço.",
            (0, 0),
            ("A compra americana não passa do anunciado.", "O futuro B ou o C ganha força."),
            ("moderada a alta", "É o que já se vê nos contratos de janeiro."),
            ["e2", "e3"],
            ["e1"],
            [
                (2027, "Contratos de janeiro saem com desconto maior."),
                (2029, "A ferrovia continua sem data, e a fila volta a cada safra."),
                (2032, "A China ainda é a maior compradora, e a margem encolheu."),
            ],
            ("estavel", "sobe", "sobe", "estavel"),
        ),
        _futuro(
            "B",
            "Vários balcões",
            "A China compra mais dos Estados Unidos, e o Brasil responde com novos destinos.",
            (1, 1),
            ("Os acordos sanitários saem até 2028.", "Sem eles, a perda vira o futuro C."),
            ("moderada", "Há intenção oficial, sem contrato."),
            ["e4", "e1"],
            ["e7"],
            [
                (2027, "A compra americana passa do anunciado."),
                (2028, "O Brasil assina o primeiro acordo no Sudeste Asiático."),
                (2032, "Metade do ganho vem de fora da China."),
            ],
            ("sobe", "cai", "sobe", "sobe"),
        ),
        _futuro(
            "C",
            "Porto cheio, navio vazio",
            "A China troca de fornecedor, e o Brasil não tem para quem vender o que sobra.",
            (1, 0),
            ("Os Estados Unidos entregam o que prometeram.", "A China volta a procurar o Brasil."),
            ("baixa a moderada", "Exige que três coisas deem errado ao mesmo tempo."),
            ["e1", "e8"],
            ["e2"],
            [
                (2028, "A venda à China cai forte depois do contrato longo com os americanos."),
                (2029, "Parte da safra fica sem comprador no porto."),
                (2032, "O produtor planta menos soja, e o preço da terra cai."),
            ],
            ("sobe", "cai", "sobe", "cai"),
        ),
    ],
    "sinais": [
        _sinal(
            "A China fecha 2027 com compra americana acima da média",
            "f1",
            ["B", "C"],
            ["A"],
            "Janeiro de 2028",
            "Alfândega chinesa",
        ),
        _sinal(
            "O Brasil assina um acordo sanitário no Sudeste Asiático",
            "f4",
            ["B"],
            ["C"],
            "Até dezembro de 2028",
            "Ministério da Agricultura",
        ),
        _sinal(
            "Os contratos de janeiro saem com desconto e volume cheio",
            "f2",
            ["A"],
            ["C"],
            "Janeiro de 2027",
            "Associação dos exportadores",
        ),
        _sinal(
            "A China assina contrato de cinco anos com exportadores americanos",
            "f1",
            ["C"],
            ["A"],
            "Até junho de 2028",
            "Ministério do Comércio da China",
        ),
    ],
    "limitacoes": ["As fontes cobrem só três meses."],
}

NARRATIVAS = {
    "A": {
        "narrativa": "A compra americana fica perto do anunciado e serve de argumento na mesa. "
        "Com isso, o Brasil vende mais, com desconto, e a pressa de buscar outros mercados some.",
        "muda": [
            {"ator": "a1", "texto": "O Brasil vende mais e ganha menos por tonelada."},
            {"ator": "a2", "texto": "A China paga menos sem trocar de fornecedor."},
        ],
    },
    "B": {
        "narrativa": "A venda à China cai, e o susto acelera acordos no Sudeste Asiático. Quem "
        "provou a origem do grão entra primeiro, e o Brasil termina com mais compradores.",
        "muda": [
            {"ator": "a1", "texto": "O Brasil troca um comprador grande por vários menores."},
            {"ator": "a3", "texto": "Os Estados Unidos recuperam a venda à China."},
        ],
    },
    "C": {
        "narrativa": "A compra americana vira contrato longo. Os acordos novos não saem, porque "
        "ninguém correu atrás deles, e a safra encontra o porto cheio.",
        "muda": [
            {"ator": "a1", "texto": "O Brasil perde renda no campo e planta menos."},
            {"ator": "a3", "texto": "Os Estados Unidos viram o fornecedor principal da China."},
        ],
    },
}


def _na_relacao(ident, **futuros):
    return {"id": ident} | {
        p: dict(zip(("mudanca", "texto", "tipo"), x, strict=False)) for p, x in futuros.items()
    }


def _opcao(nome, descricao, quem, **futuros):
    return {"nome": nome, "descricao": descricao, "quem": quem} | {
        p: dict(zip(("resultado", "por_que"), x, strict=True)) for p, x in futuros.items()
    }


DESDOBRAMENTOS = {
    "relacoes": [
        _na_relacao(
            "r1",
            A=("mantida", "A China compra, com desconto."),
            B=("enfraquecida", "O Brasil depende menos da China."),
            C=("transformada", "A China escolhe outro fornecedor.", "competicao"),
        ),
        _na_relacao(
            "r2",
            A=("mantida", "A compra fica perto do anunciado."),
            B=("reforcada", "A compra passa do anunciado."),
            C=("reforcada", "A compra vira contrato longo."),
        ),
        _na_relacao(
            "r3",
            A=("mantida", "A regra vale, e o Brasil se adapta devagar."),
            B=("reforcada", "A prova de origem abre portas."),
            C=("enfraquecida", "O grão sem prova fica de fora."),
        ),
    ],
    "opcoes": [
        _opcao(
            "Rastrear a origem do grão",
            "Provar de onde vem a soja antes de a lei europeia valer.",
            "a1",
            A=("funciona", "Abre a Europa e melhora o preço."),
            B=("funciona", "É a entrada nos mercados novos."),
            C=("ajuste", "Ajuda se o porto der conta."),
        ),
        _opcao(
            "Fechar acordos no Sudeste Asiático",
            "Negociar regra sanitária com dois países por ano.",
            "a1",
            A=("ajuste", "Só com pressa que o caso não cria."),
            B=("funciona", "É o que sustenta este futuro."),
            C=("falha", "Chega tarde para a safra cheia."),
        ),
        _opcao(
            "Guardar a safra em armazém próprio",
            "Segurar a venda até o preço voltar.",
            "a1",
            A=("ajuste", "Só com armazém pago pelo produtor."),
            B=("falha", "O preço não volta."),
            C=("falha", "Falta comprador, e não preço."),
        ),
    ],
    "leituras": [
        {
            "teoria": "realismo",
            "leitura": "A China não aceita depender de um só fornecedor de comida.",
            "cenario": "C",
            "deixa_de_fora": "O peso das empresas na escolha do vendedor.",
        },
        {
            "teoria": "institucionalismo",
            "leitura": "Regra sanitária e regra de origem abrem ou fecham mercados.",
            "cenario": "B",
            "deixa_de_fora": "A disputa entre China e Estados Unidos.",
        },
        {
            "teoria": "construtivismo",
            "leitura": "O Brasil se vê como celeiro do mundo e demora a mudar de papel.",
            "cenario": None,
            "deixa_de_fora": "O preço de cada safra.",
        },
    ],
    "curinga": {
        "evento": "Uma praga nova atinge as lavouras do Centro-Oeste",
        "como": "Um fungo resistente se espalha em duas safras.",
        "primeiro_sinal": "Alerta sanitário em mais de um estado.",
        "o_que_mudaria": "Falta grão, e a disputa passa a ser por quem o Brasil atende primeiro.",
    },
}

RESPOSTAS = {
    "estrutura": ESTRUTURA,
    "plano": PLANO,
    "narrativas": NARRATIVAS,
    "desdobramentos": DESDOBRAMENTOS,
}


class _SemModelo(MotorProspectivo):
    """O motor de verdade, com as quatro respostas prontas no lugar das chamadas."""

    modelos = {e: "modelo-de-teste" for e in ETAPAS_ENXUTAS}

    def __init__(self) -> None:
        self.rival, self.enxuta = False, True
        self.teto_usd, self.versao = 0.0, VERSAO_ENXUTA

    def _etapa(self, etapa, _mensagens, interpretar, _caixa):
        return interpretar(json.dumps(RESPOSTAS[etapa]))


def analise() -> AnaliseProspectiva:
    ident = uuid.uuid5(uuid.NAMESPACE_URL, "https://iris.example/analise-v5")
    return _SemModelo().gerar(dossie(), id=ident, hoje=HOJE).analise


def texto_para_a_interface() -> str:
    return json.dumps(para_resultado(analise()), ensure_ascii=False, indent=1) + "\n"


if __name__ == "__main__":
    ARQUIVO.write_text(texto_para_a_interface(), "utf-8")
    print(ARQUIVO)
