"""Conversor da análise prospectiva para o `ResultadoDeInvestigacao` do frontend
(frontend/src/types/investigacao.ts)."""

from __future__ import annotations

import json
from datetime import datetime

import analise_v4
import pytest
from test_prospectiva_motor import CENARIOS, ESTRUTURA, motor, sdk_em_sequencia
from test_prospectiva_validacao import dossie

from prospective_engine.dossie import Dossie
from prospective_engine.esquema import AnaliseProspectiva, textos_com_probabilidade
from prospective_engine.frontend import CAMPOS_OBRIGATORIOS, para_resultado

TIPOS_EPISTEMICOS = {
    "fato",
    "evidencia",
    "inferencia",
    "hipotese",
    "cenario",
    "incerteza",
    "limitacao",
}
GRUPOS = {"brasil", "americas", "europa", "africa", "asia", "multilateral"}
REGIOES_DO_FRONT = {
    "america-norte",
    "america-sul",
    "europa",
    "eurasia",
    "mena",
    "africa",
    "asia-sul",
    "asia-pacifico",
}


@pytest.fixture
def analise(make_settings):
    return motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(dossie()).analise


@pytest.fixture
def resultado(analise):
    return para_resultado(analise)


def _afirmacoes(valor):
    """Todo objeto com cara de Afirmacao ({tipo, texto, evidencias?})."""
    if isinstance(valor, dict):
        if set(valor) <= {"tipo", "texto", "evidencias"} and {"tipo", "texto"} <= set(valor):
            yield valor
        for item in valor.values():
            yield from _afirmacoes(item)
    elif isinstance(valor, list):
        for item in valor:
            yield from _afirmacoes(item)


def test_tem_todos_os_campos_obrigatorios_e_e_json(resultado):
    assert set(resultado) >= CAMPOS_OBRIGATORIOS
    assert json.loads(json.dumps(resultado)) == resultado


def test_a_origem_diz_o_modelo_de_cada_etapa_em_portugues(analise):
    # do banco (JSONB), a ordem das chaves volta trocada
    trocada = analise.model_copy(update={"modelos": dict(reversed(analise.modelos.items()))})
    esperado = "modelos: deepseek-flash (estrutura), deepseek-v4-pro (cenários))"
    assert (
        esperado in para_resultado(analise)["origem"]
        and esperado in (para_resultado(trocada)["origem"])
    )
    com_rival = analise.model_copy(
        update={"modelos": {**analise.modelos, "comparacao": "m", "rival": "n"}}
    )
    assert "(cenários), n (segunda leitura), m (comparação))" in para_resultado(com_rival)["origem"]


def test_cenarios_com_papel_arquetipo_e_plausibilidade_em_palavras(resultado):
    cs = resultado["cenarios"]
    assert [c["id"] for c in cs] == ["A", "B", "C"]
    assert [c["arquetipo"] for c in cs] == ["Continuidade", "Transformação", "Ruptura"]
    for c in cs:
        assert "estimativa" not in c  # nunca probabilidade
        assert c["plausibilidade"]["nivel"] in {
            "baixa",
            "baixa a moderada",
            "moderada",
            "moderada a alta",
            "alta",
        }
        assert set(c["posicao"]) <= {i["id"] for i in resultado["incertezas"]}
        assert set(c["indicadores"]) <= {s["id"] for s in resultado["sinais"]}
        assert c["favoraveis"] and all(a["evidencias"] for a in c["favoraveis"])
        assert any("Qualidade da evidência" in t for t in c["limitacoes"])
        assert any("Confiança da análise" in t for t in c["limitacoes"])


def test_rastreabilidade_afirmacao_evidencia_fonte(resultado):
    evidencias = {e["id"]: e for e in resultado["evidencias"]}
    fontes = {f["id"] for f in resultado["fontes"]}
    usadas = set()
    for a in _afirmacoes(resultado):
        assert a["tipo"] in TIPOS_EPISTEMICOS
        for e in a.get("evidencias", []):
            assert e in evidencias
            usadas.add(e)
    assert usadas == set(evidencias)  # nenhuma evidência solta
    for e in evidencias.values():
        assert e["evidencia"]  # trecho literal
        assert set(e["fontes"]) <= fontes
    for f in resultado["fontes"]:
        assert f["conferencia"] == "conferido" and f["trecho"]


def test_fato_sempre_aponta_para_evidencia(resultado):
    fatos = [a for a in _afirmacoes(resultado) if a["tipo"] == "fato"]
    assert fatos and all(a.get("evidencias") for a in fatos)


def test_atores_com_grupo_e_implicacao_por_cenario(resultado):
    for a in resultado["atores"]:
        assert a["grupo"] in GRUPOS
        assert set(a["implicacoes"]) == {"A", "B", "C"}
    brasil = next(a for a in resultado["atores"] if a.get("iso") == "BRA")
    assert brasil["grupo"] == "brasil" and brasil["isoNum"] == "076"


def test_variaveis_sinais_linha_do_tempo_e_horizonte(resultado, analise):
    assert [v["id"] for v in resultado["variaveis"]] == [f.id for f in analise.forcas]
    for v in resultado["variaveis"]:
        assert set(v["direcao"]) == {"A", "B", "C"}
    assert resultado["horizontes"] == [
        {"id": "h1", "nome": "Horizonte da análise", "inicio": 2027, "fim": 2030}
    ]
    for t in resultado["linhaDoTempo"]:
        assert t["categoria"] in {"inferido", "projetado"} and len(t["cenarios"]) == 1
    assert resultado["principalIncerteza"] == resultado["incertezas"][0]["id"]
    assert resultado["blocos"] == [] and resultado["relacoes"] == []


def test_limitacoes_viram_afirmacoes_do_tipo_limitacao(resultado, analise):
    assert [a["tipo"] for a in resultado["limitacoes"]] == ["limitacao"] * len(analise.limitacoes)
    assert resultado["avisoDeContexto"]["tipo"] == "limitacao"


def test_nada_sai_com_probabilidade_em_numero(resultado):
    assert textos_com_probabilidade(resultado) == []


def test_evidencia_insuficiente_vira_resultado_sem_cenarios(make_settings):
    vazio = Dossie(delimitacao=dossie().delimitacao)
    a = motor(sdk_em_sequencia(), make_settings).gerar(vazio).analise
    r = para_resultado(a)
    assert set(r) >= CAMPOS_OBRIGATORIOS
    assert r["cenarios"] == [] and r["principalIncerteza"] == ""
    assert "não tem evidência" in r["sintese"]
    assert r["limitacoes"] and r["evidencias"] == [] and r["fontes"] == []


def _com(analise, **mudancas):
    delimitacao = analise.delimitacao.model_copy(update=mudancas)
    return para_resultado(analise.model_copy(update={"delimitacao": delimitacao}))


@pytest.mark.parametrize(
    ("mudancas", "esperado"),
    [
        ({"regiao": [], "atores": []}, ""),  # quem diz "não delimitado" é a tela
        ({"regiao": [], "atores": ["Brasil"]}, "atores: Brasil"),
        (
            {"regiao": ["africa", "mena"], "atores": []},
            "África Subsaariana; Oriente Médio e Norte da África",
        ),
        ({"regiao": ["europa"], "atores": ["Alemanha"]}, "Europa · atores: Alemanha"),
        (  # o texto da pessoa vale mais que o nome da região
            {"regiao": ["europa"], "recorte": "Leste Europeu", "atores": []},
            "Leste Europeu",
        ),
        (
            {"regiao": [], "recorte": "Amazônia", "atores": ["Brasil"]},
            "Amazônia · atores: Brasil",
        ),
    ],
)
def test_escopo_so_diz_o_que_foi_delimitado(analise, mudancas, esperado):
    assert _com(analise, **mudancas)["escopo"] == esperado


def test_o_objetivo_chega_a_tela(analise, resultado):
    assert "objetivo" not in resultado  # sem resposta, o campo não vai
    assert _com(analise, objetivo="Preparar uma nota.")["objetivo"] == "Preparar uma nota."


def test_analise_gravada_antes_destes_campos_continua_abrindo(analise):
    antiga = analise.model_dump(mode="json")
    for campo in ("recorte", "objetivo"):
        del antiga["delimitacao"][campo]
    assert para_resultado(AnaliseProspectiva.model_validate(antiga))["id"] == str(analise.id)


def test_o_instante_da_analise_vai_inteiro(analise, resultado):
    """Só a data em UTC mostrava um dia na tela e outro no policy brief, perto da meia-noite."""
    assert datetime.fromisoformat(resultado["atualizadoEm"]) == analise.gerada_em
    assert resultado["revisoes"][0]["data"] == analise.gerada_em.date().isoformat()


def test_regioes_do_front_sao_as_mesmas_do_backend():
    from shared.geografia import REGIOES

    assert set(REGIOES) == REGIOES_DO_FRONT


def test_f3_interpretacao_e_por_afirmacao_e_vazia_no_fato(analise):
    """F3 (Sofia): o fato não copia texto para `interpretacao`; e a evidência não herda a
    interpretação da primeira afirmação que citou o mesmo trecho."""
    from prospective_engine.esquema import AnaliseProspectiva

    r = para_resultado(analise)
    por_id = {e["id"]: e for e in r["evidencias"]}
    assert all(e["interpretacao"] != "Registrado na fonte." for e in por_id.values())

    # duas afirmações (um fato e uma inferência) citando o MESMO trecho
    bruto = analise.model_dump(mode="json")
    c = bruto["conjuntura"][0]["citacoes"][0]
    bruto["conjuntura"] = [
        {"tipo": "fato", "texto": "Fato registrado.", "citacoes": [c]},
        {"tipo": "inferencia", "texto": "Leitura do analista.", "citacoes": [c]},
    ] + bruto["conjuntura"][1:]
    r = para_resultado(AnaliseProspectiva.model_validate(bruto))
    por_id = {e["id"]: e for e in r["evidencias"]}
    fato, inferencia = r["diagnostico"]["situacao"][:2]
    ev_fato = por_id[fato["evidencias"][0]]
    ev_inf = por_id[inferencia["evidencias"][0]]
    assert ev_fato["interpretacao"] == "" and ev_fato["afirmacao"] == "Fato registrado."
    assert ev_inf["interpretacao"] == "Leitura do analista."
    assert ev_inf["afirmacao"] == "Leitura do analista."
    assert ev_fato["evidencia"] == ev_inf["evidencia"]


def test_relacoes_hoje_a_b_c_no_formato_do_mapa(make_settings):
    """Fase 7: `relacoes` (Relacao em src/types/relacao.ts) alimenta o mapa nos cenários
    (relacoesDosCenarios): de/para são ids de atores com `iso`, cenários A, B e C, evidências
    que existem em `evidencias` e apontam para fontes."""
    from test_prospectiva_validacao import cenarios_brutos, rel_bruta

    sdk = sdk_em_sequencia(ESTRUTURA, json.dumps(cenarios_brutos(relacoes=[rel_bruta()])))
    r = para_resultado(motor(sdk, make_settings).gerar(dossie()).analise)
    (rel,) = r["relacoes"]
    atores = {a["id"]: a for a in r["atores"]}
    assert atores[rel["de"]]["iso"] == "BRA" and atores[rel["para"]]["iso"] == "CHN"
    assert rel["tipo"] == "conflito" and rel["tema"] == "economia" and rel["mecanismo"]
    assert set(rel["cenarios"]) == {"A", "B", "C"}
    assert rel["cenarios"]["C"] == {
        "mudanca": "transformada",
        "tipo": "competicao",
        "texto": "Vira disputa.",
    }
    ids = {e["id"]: e for e in r["evidencias"]}
    (ev,) = rel["presente"]["evidencias"]
    assert ids[ev]["fontes"]  # "Hoje" com fonte
    assert {"id", "de", "para", "tipo", "tema", "presente", "mecanismo", "cenarios"} <= set(rel)


def test_descartes_e_nao_ocorreu_chegam_a_tela(analise):
    r = para_resultado(
        analise.model_copy(
            update={
                "descartes": {
                    "ator_invalido": 1,
                    "relacao_invalida": 2,
                    "sinal_sem_prazo": 1,
                    "citacao_invalida": 3,
                    "tipo_corrigido": 9,
                    "forca_invalida": 5,
                    "influencia_invalida": 4,
                    "acontecimento_invalido": 2,
                    "citacao_emprestada": 2,
                    "precedente_do_proprio_caso": 1,
                }
            }
        )
    )
    assert r["descartes"] == [
        {"motivo": "Citações que não estavam na fonte", "quantidade": 3},
        {"motivo": "Citações que falavam de outro assunto", "quantidade": 2},
        {"motivo": "Forças incompletas", "quantidade": 5},
        {"motivo": "Influências incompletas ou repetidas", "quantidade": 4},
        {"motivo": "Sinais sem prazo próprio", "quantidade": 1},
        {"motivo": "Acontecimentos sem fonte conferida", "quantidade": 2},
        {"motivo": "Precedentes que eram o próprio caso", "quantidade": 1},
        {"motivo": "Itens incompletos, repetidos ou fora do formato", "quantidade": 3},
    ]
    assert r["sinais"][0]["naoOcorreu"] == "O semestre termina sem tarifa publicada."


def test_o_metodo_nao_fala_em_dossie():
    """Quem lê não sabe que o material foi entregue ao modelo com esse nome."""
    from prospective_engine import frontend

    metodos = [v for k, v in vars(frontend).items() if k.startswith("METODO")]
    assert len(metodos) > 5
    assert "dossi" not in json.dumps(metodos, ensure_ascii=False).lower()


def test_analise_antiga_sem_nao_ocorreu_continua_abrindo(analise):
    from prospective_engine.esquema import AnaliseProspectiva

    bruto = analise.model_dump(mode="json") | {"versao_do_motor": "prospectiva-1"}
    for s in bruto["sinais"]:
        del s["nao_ocorreu"]
    r = para_resultado(AnaliseProspectiva.model_validate(bruto))
    assert "naoOcorreu" not in r["sinais"][0]
    assert "prospectiva-1" in r["revisoes"][0]["texto"]


def test_teoria_precedente_premissa_e_nivel_chegam_a_tela(analise):
    from prospective_engine.esquema import AnaliseProspectiva

    bruto = analise.model_dump(mode="json")
    bruto["forcas"][0]["nivel"] = "sistema"
    bruto["cenarios"][0]["premissa_chave"] = {"texto": "Pequim compra.", "se_cair": "Cai o A."}
    lente = {"leitura": "Poder.", "incertezas": ["i1"], "deixa_de_fora": "Normas."}
    bruto["leituras_teoricas"] = [
        lente | {"teoria": "realismo", "cenario": "C"},
        lente | {"teoria": "construtivismo"},
    ]
    bruto["precedentes"] = [
        {
            "caso": "Sanção anterior",
            "ano": 2019,
            "o_que_houve": bruto["conjuntura"][0],
            "semelhancas": "Mesmo instrumento.",
            "diferencas": "Outro parceiro.",
            "cenarios": ["C"],
        }
    ]
    r = para_resultado(AnaliseProspectiva.model_validate(bruto))
    assert r["variaveis"][0]["nivel"] == "sistema"
    assert r["cenarios"][0]["premissaChave"] == {"texto": "Pequim compra.", "seCair": "Cai o A."}
    assert "premissaChave" not in r["cenarios"][1]
    assert r["leiturasTeoricas"][0]["cenario"] == "C"
    assert "cenario" not in r["leiturasTeoricas"][1]
    (p,) = r["precedentes"]
    ids = {e["id"]: e for e in r["evidencias"]}
    assert ids[p["oQueHouve"]["evidencias"][0]]["fontes"]  # o precedente abre a fonte
    nomes = [m["nome"] for m in r["metodos"]]
    assert "Leitura por teorias de RI" in nomes and "Precedentes históricos" in nomes


def test_analise_antiga_nao_ganha_metodo_nem_campo_novo(analise):
    from prospective_engine.esquema import AnaliseProspectiva

    bruto = analise.model_dump(mode="json") | {"versao_do_motor": "prospectiva-2"}
    del bruto["leituras_teoricas"], bruto["precedentes"]
    for c in bruto["cenarios"]:
        del c["premissa_chave"]
    for f in bruto["forcas"]:
        del f["nivel"]
    r = para_resultado(AnaliseProspectiva.model_validate(bruto))
    assert not {"leiturasTeoricas", "precedentes"} & set(r)
    assert "nivel" not in r["variaveis"][0]
    assert "Leitura por teorias de RI" not in [m["nome"] for m in r["metodos"]]


# ------------------------------------------------------------------ versão 4


@pytest.fixture(scope="module")
def v4():
    return para_resultado(analise_v4.analise())


def test_o_arquivo_que_a_interface_testa_esta_em_dia():
    """Os testes da interface abrem este JSON. Se o conversor mudou, regrave:
    PYTHONPATH=. python tests/analise_v4.py"""
    assert analise_v4.ARQUIVO.read_text("utf-8") == analise_v4.texto_para_a_interface()


def test_v4_nada_do_exemplo_se_perde_na_conferencia(v4):
    assert v4["descartes"] == [] and textos_com_probabilidade(v4) == []


def test_v4_forca_com_peso_papel_e_rumo_em_cada_futuro(v4):
    f = {x["id"]: x for x in v4["variaveis"]}
    assert (f["f1"]["influencia"], f["f1"]["incerteza"]) == ("alta", "alta")
    assert f["f1"]["papel"] == "motriz" and f["f2"]["papel"] == "dependente"
    assert f["f1"]["estados"] == {"A": "estavel", "B": "sobe", "C": "sobe"}
    assert [k for k, x in f.items() if x.get("firme")] == ["f3", "f4"]
    ligacoes = v4["relacoesEntreFatores"]
    assert len(ligacoes) == 6 and ligacoes[0] == {
        "de": "f1",
        "para": "f2",
        "sentido": "freia",
        "forca": "forte",
        "texto": "A compra americana ocupa o lugar.",
        "tipo": "inferencia",
    }


def test_v4_o_futuro_diz_o_que_precisa_explicar(v4):
    a, b, c = v4["cenarios"]
    assert [t["fator"] for t in a["tensoes"]] == ["f2", "f6"]
    assert "“Venda brasileira à China” sobe neste futuro, embora" in a["tensoes"][0]["texto"]
    assert b["tensoes"] == [] and c["tensoes"] == []  # conferidos, sem contradição


def test_v4_atores_em_cada_lado_da_incerteza(v4):
    compra, destinos = v4["incertezas"]
    assert compra["fatores"] == ["f1"] and compra["balanco"] == {"lado": 1, "semLado": []}
    assert compra["posicoes"][0] == {
        "ator": "a2",
        "polo": 1,
        "capacidade": "decisiva",
        "porQue": "Anunciou que vai ampliar.",
    }
    assert destinos["balanco"]["lado"] is None  # dois influentes, um de cada lado
    assert [p["polo"] for p in destinos["posicoes"]] == [1, 0, None]


def test_v4_opcoes_com_veredito_e_curinga(v4):
    assert [(o["nome"], o["veredito"]) for o in v4["opcoes"]] == [
        ("Fechar contratos longos com a China", "condicional"),
        ("Rastrear a origem do grão", "ajustavel"),
        ("Esperar o preço melhorar", "aposta"),
    ]
    assert v4["opcoes"][0]["cenarios"]["C"] == {
        "resultado": "falha",
        "porQue": "A China não assina.",
    }
    atores = {a["id"] for a in v4["atores"]}
    assert all(o["quem"] in atores for o in v4["opcoes"])
    assert set(v4["curinga"]) == {"evento", "como", "primeiroSinal", "oQueMudaria"}


def test_v4_linha_do_tempo_com_fatos_e_compromissos(v4):
    evidencias = {e["id"]: e for e in v4["evidencias"]}
    fatos = [t for t in v4["linhaDoTempo"] if t["categoria"] == "observado"]
    assert [t["data"] for t in fatos] == ["2025", "out. 2026", "nov. 2026", "30 nov. 2026"]
    assert all(evidencias[e]["fontes"] for t in fatos for e in t["evidencias"])
    assert fatos[1]["atores"] == ["a2", "a3"]
    (marcado,) = [t for t in v4["linhaDoTempo"] if t.get("agendado")]
    assert (marcado["data"], marcado["categoria"]) == ("dez. 2027", "condicional")
    assert "cenarios" not in marcado  # vale para os três


def test_v4_fonte_do_acervo_leva_ao_documento_na_pagina(v4):
    do_acervo = [f for f in v4["fontes"] if "documento" in f]
    assert [(f["documento"], f["pagina"]) for f in do_acervo] == [(do_acervo[0]["id"], 2)]
    das_noticias = [f for f in v4["fontes"] if "documento" not in f]
    assert das_noticias and not any("pagina" in f for f in das_noticias)
    for e in v4["evidencias"]:
        assert e.get("pagina") == (2 if e["fontes"] == [do_acervo[0]["id"]] else None)


def test_v4_documento_oficial_e_fonte_primaria(v4):
    assert [f["veiculo"] for f in v4["fontes"] if f["natureza"] == "primaria"] == [
        "ministerio.gov.zz"
    ]


@pytest.mark.parametrize(
    ("url", "oficial"),
    [
        ("https://www.gov.br/mre/pt-br", True),
        ("https://www.state.gov/x", True),
        ("https://europa.eu/a", True),
        ("https://commission.europa.eu/a", True),
        ("https://www.un.org/en/", True),
        ("https://www.gob.mx/sre", True),
        ("https://governo.example/a", False),
        ("https://gov.jornal.com/a", False),
        ("https://falsogov.br/a", False),
        ("https://www.reuters.com/world/europa.eu", False),
        (None, False),
        ("", False),
    ],
)
def test_so_o_dominio_diz_que_a_fonte_e_oficial(url, oficial):
    from prospective_engine.frontend import _oficial

    assert _oficial(url) is oficial


def test_v4_so_diz_o_metodo_que_usou(v4, resultado):
    def nomes(r, *aplicacoes):
        return {m["nome"] for m in r["metodos"] if m["aplicacao"] in aplicacoes}

    novos = {
        "Análise estrutural (MICMAC)",
        "Coerência dos futuros (impactos cruzados)",
        "Jogo de atores (MACTOR)",
        "Teste das opções nos futuros (wind-tunnelling)",
        "Curinga",
    }
    assert novos <= nomes(v4, "aplicado", "parcial")
    assert not novos & nomes(
        resultado, "aplicado", "parcial"
    )  # a análise curta não traz nada disso
    assert "Análise estrutural (MICMAC)" in nomes(resultado, "nao-aplicado")


def test_v4_conferencias_do_metodo_com_o_que_nao_passou(v4, resultado):
    assert [c["ok"] for c in v4["conferencias"]] == [True, True, False, True]
    assert "futuro A" in v4["conferencias"][2]["texto"]
    assert "conferencias" not in resultado


def test_pais_africano_tem_grupo_proprio():
    from prospective_engine.frontend import GRUPO_DA_REGIAO

    assert GRUPO_DA_REGIAO["africa"] == "africa" and set(GRUPO_DA_REGIAO.values()) <= GRUPOS
