"""As contas da análise (prospective_engine/calculo.py): cada resultado conferido à mão."""

from __future__ import annotations

import pytest
from test_prospectiva_esquema import _analise, cenario, hip

from prospective_engine import calculo
from prospective_engine.esquema import Forca, Incerteza, Influencia, Opcao, PosicaoDoAtor


def inf(de, para, forca="forte", sentido="reforca") -> Influencia:
    return Influencia(de=de, para=para, sentido=sentido, forca=forca, como="Porque sim.")


def pos(ator, polo, capacidade="influente", incerteza="i1") -> PosicaoDoAtor:
    return PosicaoDoAtor(
        ator=ator, incerteza=incerteza, polo=polo, capacidade=capacidade, por_que="Interesse."
    )


def opcao(a, b, c) -> Opcao:
    return Opcao(
        id="o1",
        nome="Diversificar",
        descricao="Abrir outros mercados.",
        cenarios={
            p: {"resultado": r, "por_que": "x"} for p, r in zip("ABC", (a, b, c), strict=True)
        },
    )


def forca(ident, impacto=None, incerteza=None) -> Forca:
    return Forca(
        id=ident,
        nome=f"Força {ident}",
        descricao=hip("Descrição."),
        por_que_importa="Importa.",
        impacto=impacto,
        incerteza=incerteza,
    )


def incerteza(ident, *forcas) -> Incerteza:
    return Incerteza(
        id=ident,
        nome=f"Incerteza {ident}",
        pergunta="E agora?",
        polos=("Um", "Outro"),
        por_que=hip("Não se sabe."),
        forcas=list(forcas),
    )


# ------------------------------------------------------------------ papel das forças

FORCAS = ["f1", "f2", "f3", "f4", "f5"]


def test_papel_de_cada_forca():
    """f1 empurra tudo; f2 e f4 empurram e são empurradas; f3 recebe de todas; f5 mal toca o
    resto."""
    papeis = calculo.papeis_das_forcas(
        FORCAS,
        [inf("f1", "f2"), inf("f1", "f4"), inf("f2", "f4"), inf("f4", "f2")]
        + [inf("f2", "f3"), inf("f4", "f3"), inf("f5", "f3", "fraca")],
    )
    assert papeis == {
        "f1": "motriz",
        "f2": "ligacao",
        "f3": "dependente",
        "f4": "ligacao",
        "f5": "autonoma",
    }


def test_influencia_indireta_conta():
    """f1 só age sobre f2, mas f2 age sobre quase todas: pela conta direta, f1 seria autônoma."""
    forcas = [*FORCAS, "f6"]
    pares = ["f1f2", "f2f3", "f2f4", "f2f5", "f3f4", "f3f5", "f4f5"]
    ligacoes = [inf(p[:2], p[2:]) for p in pares]
    direta = [[0.0] * 6 for _ in forcas]
    for x in ligacoes:
        direta[forcas.index(x.de)][forcas.index(x.para)] = 1.0
    assert calculo._classificar(direta)[0] == "autonoma"
    assert calculo.papeis_das_forcas(forcas, ligacoes)["f1"] == "motriz"


def test_papel_que_depende_do_peso_nao_e_dito():
    """f2 move três com força fraca e é movida por uma forte: motriz ou ligação, conforme o peso."""
    ligacoes = [
        inf("f1", "f2", "forte"),
        inf("f2", "f3", "fraca"),
        inf("f2", "f4", "fraca"),
        inf("f2", "f5", "fraca"),
        inf("f1", "f5", "forte"),
    ]
    por_escala = set()
    for escala in calculo.ESCALAS:
        m = [[0.0] * 5 for _ in FORCAS]
        for x in ligacoes:
            m[FORCAS.index(x.de)][FORCAS.index(x.para)] = float(escala[calculo.FORCA[x.forca]])
        por_escala.add(calculo._classificar(calculo._influencia_total(m))[1])
    assert len(por_escala) > 1  # o caso é mesmo instável
    assert "f2" not in calculo.papeis_das_forcas(FORCAS, ligacoes)


@pytest.mark.parametrize(
    ("forcas", "ligacoes"),
    [
        (FORCAS[:3], [("f1", "f2"), ("f2", "f3"), ("f1", "f3"), ("f3", "f1")]),  # poucas forças
        (FORCAS, [("f1", "f2"), ("f2", "f3")]),  # poucas influências
        (FORCAS, []),
    ],
)
def test_com_pouca_coisa_nao_ha_papel(forcas, ligacoes):
    assert calculo.papeis_das_forcas(forcas, [inf(*x) for x in ligacoes]) == {}


def test_forca_sem_ligacao_descrita_fica_sem_papel():
    ligacoes = [inf("f1", "f2"), inf("f1", "f3"), inf("f2", "f3"), inf("f3", "f4")]
    assert "f5" not in calculo.papeis_das_forcas(FORCAS, ligacoes)


# ------------------------------------------------------------------ coerência dos futuros


def _futuro(**estados):
    return cenario("A", direcao_das_forcas={}, estado_das_forcas=estados)


def test_futuro_coerente_e_futuro_com_tensao():
    influencias = [inf("f1", "f3"), inf("f2", "f3", "media", "freia")]
    ok = calculo.coerencia(_futuro(f1="sobe", f2="cai", f3="sobe"), influencias)
    assert ok.conferidas == 1 and ok.tensoes == ()
    tenso = calculo.coerencia(_futuro(f1="sobe", f2="cai", f3="cai"), influencias)
    (t,) = tenso.tensoes
    assert (t.forca, t.estado, t.contra, t.para_cima) == ("f3", "cai", ("f1", "f2"), True)


def test_empurroes_opostos_do_mesmo_peso_nao_fazem_tensao():
    influencias = [inf("f1", "f3"), inf("f2", "f3", "forte", "freia")]
    for estado in ("sobe", "estavel", "cai", "oscila"):
        conta = calculo.coerencia(_futuro(f1="sobe", f2="sobe", f3=estado), influencias)
        assert conta.conferidas == 1 and conta.tensoes == ()


def test_quando_o_saldo_depende_do_peso_nada_e_dito():
    """Uma influência forte para cima contra duas médias para baixo: 3 contra 4, ou 9 contra 6."""
    influencias = [
        inf("f1", "f4", "forte"),
        inf("f2", "f4", "media", "freia"),
        inf("f3", "f4", "media", "freia"),
    ]
    conta = calculo.coerencia(_futuro(f1="sobe", f2="sobe", f3="sobe", f4="cai"), influencias)
    assert conta.conferidas == 1 and conta.tensoes == ()


@pytest.mark.parametrize(
    ("ligacoes", "tenso"),
    [
        ([("f1", "f3", "forte")], True),
        ([("f1", "f3", "fraca")], False),
        ([("f1", "f3", "media"), ("f2", "f3", "fraca")], True),
    ],
)
def test_forca_estavel_so_estranha_sob_empurrao_firme(ligacoes, tenso):
    conta = calculo.coerencia(
        _futuro(f1="sobe", f2="sobe", f3="estavel"), [inf(*x) for x in ligacoes]
    )
    assert bool(conta.tensoes) is tenso


def test_sem_estado_ou_sem_influencia_nada_e_conferido():
    assert calculo.coerencia(_futuro(), [inf("f1", "f2")]).conferidas == 0
    assert calculo.coerencia(_futuro(f1="sobe", f2="cai"), []).conferidas == 0
    # quem está parado ou oscila não empurra ninguém
    assert calculo.coerencia(_futuro(f1="estavel", f2="cai"), [inf("f1", "f2")]).conferidas == 0
    assert calculo.coerencia(_futuro(f1="oscila", f2="cai"), [inf("f1", "f2")]).conferidas == 0


def test_a_tensao_vira_frase():
    nomes = {"f1": "Tarifas", "f2": "Seca", "f3": "Exportação"}
    t = calculo.Tensao("f3", "sobe", ("f1", "f2"), False)
    assert calculo.frase_da_tensao(t, nomes) == (
        "“Exportação” sobe neste futuro, embora “Tarifas” e “Seca” empurrem para baixo."
    )
    t = calculo.Tensao("f3", "estavel", ("f1",), True)
    assert calculo.frase_da_tensao(t, nomes) == (
        "“Exportação” fica estável neste futuro, embora “Tarifas” empurre para cima."
    )


def test_tendencia_firme_e_a_que_se_move_igual_nos_tres():
    estados = {"A": "sobe", "B": "sobe", "C": "sobe"}
    analise = _analise(
        forcas=[forca("f1"), forca("f2"), forca("f3"), forca("f4")],
        cenarios=[
            cenario(
                p,
                direcao_das_forcas={},
                estado_das_forcas={
                    "f1": e,  # igual nos três
                    "f2": "cai" if p == "C" else "sobe",
                    "f3": "oscila",
                    **({"f4": "sobe"} if p != "B" else {}),  # falta em um: não dá para dizer
                },
            )
            for p, e in estados.items()
        ],
    )
    assert calculo.tendencias_firmes(analise) == {"f1": "sobe"}
    assert calculo.tendencias_firmes(_analise()) == {}  # análise antiga


# ------------------------------------------------------------------ atores e opções


def test_balanca_dos_atores():
    b = calculo.balancos([pos("a1", 0, "decisiva"), pos("a2", 0), pos("a3", 1, "limitada")])["i1"]
    assert b.lado == 0 and b.sem_lado == ()
    igual = calculo.balancos([pos("a1", 0), pos("a2", 1), pos("a3", None, "decisiva")])["i1"]
    assert igual.lado is None and igual.sem_lado == ("a3",)
    # dois limitados contra um decisivo: depende do peso, então não há lado
    depende = calculo.balancos(
        [pos("a1", 0, "limitada"), pos("a2", 0, "limitada"), pos("a3", 1, "decisiva")]
    )["i1"]
    assert depende.lado is None
    assert calculo.balancos([pos("a1", 0), pos("a2", None)]) == {}  # um só não faz balança


@pytest.mark.parametrize(
    ("resultados", "esperado"),
    [
        (("funciona", "funciona", "funciona"), "robusta"),
        (("funciona", "ajuste", "funciona"), "ajustavel"),
        (("ajuste", "ajuste", "ajuste"), "ajustavel"),
        (("funciona", "ajuste", "falha"), "condicional"),
        (("falha", "funciona", "falha"), "aposta"),
        (("falha", "falha", "falha"), "descartada"),
    ],
)
def test_veredito_da_opcao(resultados, esperado):
    assert calculo.veredito(opcao(*resultados)) == esperado


# ------------------------------------------------------------------ conferências


def _textos(analise):
    return {c.texto: c.ok for c in calculo.conferencias(analise)}


def test_incerteza_que_sai_da_forca_certa_e_eixos_independentes():
    r = _textos(
        _analise(
            forcas=[forca("f1", "alta", "alta"), forca("f2", "alta", "moderada")],
            incertezas=[incerteza("i1", "f1"), incerteza("i2", "f2")],
            influencias=[inf("f1", "f2", "fraca")],
        )
    )
    assert r == {
        "As incertezas críticas saem de forças que pesam na resposta e têm rumo incerto.": True,
        "Os dois eixos são independentes: um não decide o outro.": True,
    }


def test_incerteza_que_sai_de_forca_previsivel_e_forca_critica_esquecida():
    r = _textos(
        _analise(
            forcas=[forca("f1", "alta", "baixa"), forca("f2", "alta", "alta")],
            incertezas=[incerteza("i1", "f1")],
        )
    )
    assert list(r.values()) == [False, False]
    assert "“Incerteza i1” não sai" in " ".join(r)
    assert "“Força f2” tem alto impacto" in " ".join(r)


def test_eixos_que_se_tocam():
    base = dict(incertezas=[incerteza("i1", "f1"), incerteza("i2", "f2")])
    forcas = [forca("f1"), forca("f2")]
    r = _textos(_analise(forcas=forcas, influencias=[inf("f1", "f2", "media")], **base))
    assert list(r.values()) == [False] and "“Força f1” age sobre “Força f2”" in list(r)[0]
    mesma = [incerteza("i1", "f1"), incerteza("i2", "f1", "f2")]
    r = _textos(_analise(forcas=forcas, influencias=[inf("f1", "f2")], incertezas=mesma))
    assert "saem da mesma força: “Força f1”" in list(r)[0]


def test_conferencia_aponta_os_futuros_com_tensao():
    def futuro(papel, f2):
        return cenario(papel, direcao_das_forcas={}, estado_das_forcas={"f1": "sobe", "f2": f2})

    base = dict(forcas=[forca("f1"), forca("f2")], influencias=[inf("f1", "f2")])
    r = _textos(
        _analise(cenarios=[futuro("A", "sobe"), futuro("B", "cai"), futuro("C", "cai")], **base)
    )
    assert list(r.values()) == [False] and list(r)[0].startswith("Os futuros B e C vão contra")
    r = _textos(_analise(cenarios=[futuro(p, "sobe") for p in "ABC"], **base))
    assert list(r.values()) == [True]


def test_teste_que_nao_separa_nenhuma_opcao_pede_cuidado():
    boa, ruim = opcao("funciona", "funciona", "funciona"), opcao("funciona", "falha", "ajuste")
    assert list(_textos(_analise(opcoes=[boa, boa])).values()) == [False]
    assert list(_textos(_analise(opcoes=[boa, ruim])).values()) == [True]
    assert _textos(_analise(opcoes=[boa])) == {}


def test_analise_antiga_nao_ganha_conferencia():
    assert calculo.conferencias(_analise()) == []
