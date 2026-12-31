"""Motor enxuto (prospectiva-5): três passos, cada coisa escrita uma vez, com SDK falso."""

from __future__ import annotations

import json
import threading
from types import SimpleNamespace

import analise_v4
import analise_v5
import pytest
from test_prospectiva_motor import _resposta
from test_prospectiva_motor import motor as motor_de_hoje
from test_prospectiva_validacao import NOTICIA, RETALIACAO, SANCAO, SOJA, dossie

from optimizer.cache import CacheEmMemoria
from prospective_engine import enxuta
from prospective_engine.complemento import mensagens
from prospective_engine.esquema import textos_com_probabilidade
from prospective_engine.frontend import para_resultado
from prospective_engine.servico import ETAPA_NA_CONVERSA
from prospective_engine.validacao import ErroDeAnalise
from shared.llm.erros import LLMUnavailableError


def fato(ident, texto, *citadas, **extra):
    citacoes = [{"ref": r, "citacao": c} for r, c in citadas]
    return {"id": ident, "texto": texto, "citacoes": citacoes} | extra


def estrutura_bruta(**extra) -> dict:
    return {
        "problema": {"texto": "O Brasil sancionou quem mais compra dele.", "fatos": ["e1"]},
        "relevancia": {"texto": "Sem a China, a soja perde o destino.", "fatos": ["e3"]},
        "fatos": [
            fato("e1", "O Brasil impôs sanções à China.", SANCAO, data="2026-12"),
            fato("e2", "A China anunciou retaliação comercial.", RETALIACAO, data=None),
            fato("e3", "Exportadores temem perder o mercado chinês.", SOJA),
        ],
        "atores": [
            {"id": "a1", "nome": "Brasil", "tipo": "estado", "iso3": "BRA", "papel": "Sanciona."},
            {"id": "a2", "nome": "China", "tipo": "estado", "iso3": "CHN", "papel": "Retalia."},
        ],
        "relacoes": [
            {"de": "a1", "para": "a2", "tipo": "conflito", "tema": "economia", "fato": "e1"}
        ],
        "forcas": [
            {
                "id": f"f{n}",
                "nome": nome,
                "descricao": "O que se vê hoje.",
                "fatos": fatos,
                "tendencia": "sobe",
                "nivel": "estado",
                "impacto": "alta",
                "incerteza": "moderada",
            }
            for n, (nome, fatos) in enumerate(
                [("Sanções", ["e1"]), ("Retaliação", ["e2"]), ("Venda", ["e3"]), ("Frete", [])], 1
            )
        ],
        "influencias": [
            {"de": a, "para": b, "sentido": s, "forca": "forte", "como": "Uma puxa a outra."}
            for a, s, b in [
                ("f1", "reforca", "f2"),
                ("f2", "freia", "f3"),
                ("f1", "freia", "f3"),
                ("f4", "freia", "f3"),
            ]
        ],
        "incertezas": [
            {
                "id": "i1",
                "nome": "Rumo da retaliação",
                "pergunta": "A retaliação passa do anúncio?",
                "polos": ["Fica no anúncio", "Vira tarifa"],
                "por_que": "Até aqui só houve anúncio.",
                "fatos": ["e2"],
                "forcas": ["f2"],
            },
            {
                "id": "i2",
                "nome": "Destino da soja",
                "pergunta": "A soja acha outro comprador?",
                "polos": ["Segue na China", "Muda de destino"],
                "por_que": "Os exportadores já temem a perda.",
                "fatos": ["e3"],
                "forcas": ["f3"],
            },
        ],
        "posicoes": [
            {
                "ator": "a2",
                "incerteza": "i1",
                "polo": 1,
                "capacidade": "decisiva",
                "por_que": "Quer resposta.",
            }
        ],
    } | extra


def futuro(papel, posicao, a_favor, contra, **extra) -> dict:
    return {
        "papel": papel,
        "nome": f"Futuro {papel} da soja",
        "ideia": f"A ideia do futuro {papel}.",
        "posicao": posicao,
        "premissa_chave": {"texto": f"Premissa de {papel}.", "se_cair": "O caso muda de rumo."},
        "plausibilidade": {"nivel": "moderada", "justificativa": "Combina com os fatos."},
        "a_favor": a_favor,
        "contra": contra,
        "passos": [
            {"ano": 2027, "texto": "Primeiro passo."},
            {"ano": 2030, "texto": "Como o caso termina."},
        ],
        "forcas": {"f1": "sobe", "f2": "cai", "f3": "estavel", "f4": "estavel"},
    } | extra


def plano_bruto(**extra) -> dict:
    return {
        "resposta": "A escalada tende a ficar no anúncio. O que decide é a tarifa chinesa.",
        "cenarios": [
            futuro("A", {"i1": 0, "i2": 0}, ["e2"], ["e1"]),
            futuro("B", {"i1": 0, "i2": 1}, ["e3"], ["e2"]),
            futuro("C", {"i1": 1, "i2": 1}, ["e1", "e3"], ["e2"]),
        ],
        "sinais": [
            {
                "sinal": f"Sinal {n}",
                "forca": "f1",
                "favorece": [papel],
                "enfraquece": [],
                "quando": "até junho de 2028",
                "onde_acompanhar": "Diário Oficial",
            }
            for n, papel in enumerate("ABC", 1)
        ],
        "limitacoes": ["Faltam dados de preço."],
    } | extra


def narrativas_brutas(**extra) -> dict:
    return {
        p: {
            "narrativa": f"O texto corrido do futuro {p}.",
            "muda": [
                {"ator": "a1", "texto": f"O Brasil em {p}."},
                {"ator": "a2", "texto": f"A China em {p}."},
            ],
        }
        for p in "ABC"
    } | extra


def desdobramentos_brutos(**extra) -> dict:
    prova = {"resultado": "funciona", "por_que": "Cabe neste futuro."}
    return {
        "relacoes": [
            {"id": "r1"} | {p: {"mudanca": "mantida", "texto": f"Em {p}."} for p in "ABC"}
        ],
        "opcoes": [
            {
                "nome": "Abrir mercados",
                "descricao": "Vender a outros países.",
                "quem": "a1",
                "A": prova,
                "B": prova,
                "C": {"resultado": "falha", "por_que": "Chega tarde."},
            }
        ],
        "leituras": [
            {"teoria": t, "leitura": f"Pelo {t}.", "cenario": None, "deixa_de_fora": "O resto."}
            for t in ("realismo", "institucionalismo", "construtivismo")
        ],
        "curinga": {
            "evento": "Uma praga atinge a lavoura",
            "como": "O clima ajuda.",
            "primeiro_sinal": "Alerta sanitário.",
            "o_que_mudaria": "Falta grão para todos.",
        },
    } | extra


PASSOS = {
    "estrutura": estrutura_bruta,
    "plano": plano_bruto,
    "narrativas": narrativas_brutas,
    "desdobramentos": desdobramentos_brutos,
}


def sdk_por_passo(ao_chamar=None, **respostas):
    """Responde conforme o passo pedido (dois deles correm ao mesmo tempo). `respostas` troca a de
    um passo: um texto, uma lista (uma por tentativa) ou uma exceção."""
    chamadas: list[dict] = []
    passos: list[str] = []

    def create(**pedido):
        sistema = pedido["messages"][0]["content"]
        passo = next(p for p, s in enxuta.SISTEMAS.items() if s == sistema)
        chamadas.append(pedido)
        passos.append(passo)
        if ao_chamar:
            ao_chamar(passo)
        r = respostas.get(passo, PASSOS[passo])
        r = r.pop(0) if isinstance(r, list) else r
        r = r() if callable(r) else r
        if isinstance(r, Exception):
            raise r
        return _resposta(r if isinstance(r, str) else json.dumps(r), pedido["model"], saida=900)

    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    sdk.chamadas, sdk.passos = chamadas, passos
    return sdk


def motor(sdk, make_settings, **k):
    return motor_de_hoje(sdk, make_settings, prospective_lean=True, **k)


# ------------------------------------------------------------------ os três passos


def test_tres_passos_e_so_o_plano_pensa(make_settings):
    sdk = sdk_por_passo()
    g = motor(sdk, make_settings, prospective_effort="low").gerar(dossie())
    por_passo = dict(zip(sdk.passos, sdk.chamadas, strict=True))
    assert sdk.passos[:2] == ["estrutura", "plano"]
    assert sorted(sdk.passos[2:]) == ["desdobramentos", "narrativas"]
    assert {p: c["model"] for p, c in por_passo.items()} == {
        "estrutura": "deepseek-flash",
        "plano": "deepseek-v4-pro",
        "narrativas": "deepseek-flash",
        "desdobramentos": "deepseek-flash",
    }
    pensam = [p for p, c in por_passo.items() if c["extra_body"]["thinking"]["type"] == "enabled"]
    assert pensam == ["plano"] and por_passo["plano"]["reasoning_effort"] == "low"
    a = g.analise
    assert a.estado == "pronta" and a.versao_do_motor == "prospectiva-5"
    assert set(a.modelos) == set(PASSOS)
    assert g.custo_usd == pytest.approx(sum(c.custo_usd for c in g.chamadas)) and g.custo_usd > 0
    assert {c.etapa for c in g.chamadas} == set(PASSOS)
    assert textos_com_probabilidade(a.model_dump(mode="json")) == []
    assert not a.descartes


def test_a_analise_junta_o_que_cada_passo_escreveu(make_settings):
    a = motor(sdk_por_passo(), make_settings).gerar(dossie()).analise
    assert a.sintese.startswith("A escalada tende a ficar no anúncio.")
    assert [f.texto for f in a.conjuntura][0] == "O Brasil impôs sanções à China."
    assert [(x.data, x.texto) for x in a.acontecimentos] == [
        ("2026-12", "O Brasil impôs sanções à China.")
    ]
    b = a.cenarios[1]
    assert (b.nome, b.narrativa) == ("Futuro B da soja", "O texto corrido do futuro B.")
    assert [(i.texto, i.atores, i.tipo) for i in b.implicacoes] == [
        ("O Brasil em B.", ["a1"], "hipotese"),
        ("A China em B.", ["a2"], "hipotese"),
    ]
    assert [(m.ano, m.tipo) for m in b.linha_do_tempo] == [(2027, "hipotese"), (2030, "hipotese")]
    assert b.premissa_chave.se_cair == "O caso muda de rumo."
    assert b.estado_das_forcas["f2"] == "cai" and b.sinais == ["s2"]
    (r,) = a.relacoes
    assert (r.de, r.para, r.hoje.tipo) == ("a1", "a2", "fato")
    assert r.cenarios["C"].texto == "Em C." and r.mecanismo is None
    assert a.opcoes[0].cenarios["C"].resultado == "falha"
    assert len(a.leituras_teoricas) == 3 and a.curinga
    assert "Faltam dados de preço." in a.limitacoes


def test_o_que_aponta_para_um_fato_leva_a_citacao_dele(make_settings):
    a = motor(sdk_por_passo(), make_settings).gerar(dossie()).analise
    sancoes, _, _, frete = a.forcas
    assert (sancoes.descricao.tipo, sancoes.descricao.citacoes[0].ref) == ("inferencia", "T1")
    assert (frete.descricao.tipo, frete.descricao.citacoes) == ("hipotese", [])
    assert a.incertezas[0].por_que.citacoes[0].ref == "T2"
    assert a.problema.citacoes[0].ref == "T1"
    assert a.cenarios[0].evidencias_contra[0].citacoes[0].ref == "T1"
    assert {f.titulo for f in a.fontes} == {"Notícia T1", "Notícia T2", "Notícia T3"}


def test_a_confianca_sai_da_base_e_nao_do_modelo(make_settings):
    a = motor(sdk_por_passo(), make_settings).gerar(dossie()).analise
    assert [c.confianca_da_analise.nivel for c in a.cenarios] == ["baixa", "baixa", "moderada"]
    fina = motor(sdk_por_passo(), make_settings).gerar(dossie(False)).analise
    assert {c.confianca_da_analise.nivel for c in fina.cenarios} == {"baixa"}
    assert fina.cenarios[2].confianca_da_analise.justificativa == (
        "A busca achou poucos trechos sobre a pergunta, e isso limita a análise inteira."
    )


# ------------------------------------------------------------------ o modelo erra


def test_o_fato_que_passa_do_pedido_nao_leva_embora_quem_aponta_para_ele(make_settings):
    """O pedido fala em até doze fatos. Cortar o 13º derrubaria a prova contra do cenário C."""
    fatos = estrutura_bruta()["fatos"]
    fatos += [
        fatos[2] | {"id": f"e{n}", "texto": f"Exportadores temem a perda {n}."}
        for n in range(4, 15)
    ]
    plano = plano_bruto()
    plano["cenarios"][2]["contra"] = ["e14"]
    sdk = sdk_por_passo(estrutura=json.dumps(estrutura_bruta(fatos=fatos)), plano=json.dumps(plano))
    a = motor(sdk, make_settings).gerar(dossie()).analise
    assert len(a.conjuntura) == 14 and not a.descartes
    assert a.cenarios[2].evidencias_contra[0].texto == "Exportadores temem a perda 14."


def test_fato_sem_citacao_cai_e_o_que_aponta_para_ele_enfraquece(make_settings):
    fatos = estrutura_bruta()["fatos"]
    fatos[0]["citacoes"][0]["citacao"] = "frase que não está na fonte"
    bruta = estrutura_bruta(fatos=fatos)
    e = enxuta.interpretar_estrutura(json.dumps(bruta), dossie())
    assert [f.texto for f in e.fatos.values()] == [x["texto"] for x in fatos[1:]]
    assert e.forcas[0].descricao.tipo == "hipotese"  # apontava para o fato que caiu
    assert e.forcas[1].descricao.citacoes[0].ref == "T2"  # o id do modelo ainda acha o certo
    assert e.relacoes == [] and e.descartes["relacao_invalida"] == 1


def test_estrutura_sem_nenhum_fato_e_recusada(make_settings):
    ruim = estrutura_bruta(fatos=[fato("e1", "Solto."), "texto"])
    sdk = sdk_por_passo(estrutura=[ruim, estrutura_bruta()])
    a = motor(sdk, make_settings).gerar(dossie()).analise
    assert a.estado == "pronta" and sdk.passos[:2] == ["estrutura", "estrutura"]


def test_pais_junto_num_ator_vira_uma_relacao_para_cada(make_settings):
    bruta = estrutura_bruta()
    bruta["atores"][1] |= {"nome": "China e Rússia", "iso3": None}
    e = enxuta.interpretar_estrutura(json.dumps(bruta), dossie())
    assert [a.nome for a in e.atores] == ["Brasil", "China", "Rússia"]
    assert [(r.de, r.para) for r in e.relacoes] == [("a1", "a2"), ("a1", "a3")]


def test_o_mesmo_fato_nos_dois_lados_fica_so_contra(make_settings):
    plano = plano_bruto()
    plano["cenarios"][2] = futuro("C", {"i1": 1, "i2": 1}, ["e1", "e2"], ["e2"])
    a = motor(sdk_por_passo(plano=plano), make_settings).gerar(dossie()).analise
    c = a.cenarios[2]
    assert [x.texto for x in c.evidencias_a_favor] == ["O Brasil impôs sanções à China."]
    assert [x.texto for x in c.evidencias_contra] == ["A China anunciou retaliação comercial."]


def test_o_plano_pode_trazer_uma_prova_que_nao_estava_nos_fatos(make_settings):
    nova = {
        "texto": "O grafo mostra a sanção.",
        "tipo": "fato",
        "citacoes": [{"ref": "G1", "citacao": "impôs sanções à China"}],
    }
    plano = plano_bruto()
    plano["cenarios"][0]["contra"] = [nova]
    a = motor(sdk_por_passo(plano=plano), make_settings).gerar(dossie()).analise
    assert a.cenarios[0].evidencias_contra[0].citacoes[0].ref == "G1"


@pytest.mark.parametrize(
    ("estraga", "motivo"),
    [
        (lambda p: p["cenarios"][1].update(contra=["e9"]), "contra"),
        (lambda p: p["cenarios"][1].update(posicao={"i1": 0, "i2": 0}), "mesma posição"),
        (lambda p: p["cenarios"].pop(), "A, B e C"),
        (lambda p: p.update(resposta=""), "resposta"),
        (lambda p: p["cenarios"][0].update(plausibilidade={"nivel": "70%"}), "plausibilidade"),
    ],
)
def test_plano_sem_o_essencial_e_recusado_e_o_modelo_sabe_por_que(make_settings, estraga, motivo):
    ruim = plano_bruto()
    estraga(ruim)
    sdk = sdk_por_passo(plano=[ruim, plano_bruto()])
    a = motor(sdk, make_settings).gerar(dossie()).analise
    assert a.estado == "pronta"
    segunda = sdk.chamadas[2]["messages"][-1]["content"]
    assert "A resposta anterior foi recusada" in segunda and motivo in segunda
    with pytest.raises(ErroDeAnalise):
        motor(sdk_por_passo(plano=[ruim, ruim]), make_settings).gerar(dossie())


# ------------------------------------------------------------------ tempo


def test_noticias_so_seguram_o_plano(make_settings):
    """A estrutura lê só o que se cita: não precisa esperar pelos jornais."""
    antes_das_noticias = []
    sdk = sdk_por_passo()

    def noticias():
        antes_das_noticias.extend(sdk.passos)
        return [NOTICIA], ""

    a = motor(sdk, make_settings).gerar(dossie(), noticias=noticias).analise
    textos = {
        p: c["messages"][-1]["content"] for p, c in zip(sdk.passos, sdk.chamadas, strict=True)
    }
    assert antes_das_noticias == ["estrutura"]
    assert "Patrulhas novas" not in textos["estrutura"] and "Patrulhas novas" in textos["plano"]
    assert [n.titulo for n in a.noticias_recentes] == ["Patrulhas novas"]


def test_as_duas_partes_da_escrita_correm_juntas(make_settings):
    juntas = threading.Barrier(2, timeout=5)

    def ao_chamar(passo):
        if passo in ("narrativas", "desdobramentos"):
            juntas.wait()  # em fila, a primeira esperaria até estourar

    a = motor(sdk_por_passo(ao_chamar), make_settings).gerar(dossie()).analise
    assert a.opcoes and a.cenarios[0].narrativa == "O texto corrido do futuro A."


def test_avisa_o_inicio_de_cada_passo(make_settings):
    avisos = []
    motor(sdk_por_passo(), make_settings).gerar(dossie(), ao_iniciar_etapa=avisos.append)
    assert avisos == ["estrutura", "plano", "escrita"]


# ------------------------------------------------------------------ o que se perde e o que se paga


@pytest.mark.parametrize("erro", ["nada de JSON", LLMUnavailableError("fora do ar")])
def test_sem_as_narrativas_a_analise_sai_com_o_plano(make_settings, erro):
    sdk = sdk_por_passo(narrativas=[erro, erro])
    a = motor(sdk, make_settings).gerar(dossie()).analise
    assert a.estado == "pronta" and a.cenarios[0].narrativa == a.cenarios[0].ideia
    assert a.opcoes and any("texto corrido" in x for x in a.limitacoes)


def test_sem_os_desdobramentos_o_mapa_de_hoje_fica(make_settings):
    sdk = sdk_por_passo(desdobramentos=["{}", "{}"])
    a = motor(sdk, make_settings).gerar(dossie()).analise
    assert a.cenarios[0].narrativa == "O texto corrido do futuro A."
    assert a.opcoes == [] and [r.cenarios for r in a.relacoes] == [{}]
    assert any("opções" in x for x in a.limitacoes)


def test_as_duas_partes_da_escrita_reservam_o_maximo_uma_da_outra(make_settings):
    """O teto vale para a soma, também quando duas chamadas correm ao mesmo tempo: sem a reserva, as
    duas veriam a mesma sobra e as duas sairiam."""
    folga = motor(sdk_por_passo(), make_settings).gerar(dossie())
    gasto = sum(c.custo_usd for c in folga.chamadas if c.etapa in ("estrutura", "plano"))
    esperando = threading.Event()

    def ao_chamar(passo):
        if passo in enxuta.ESCRITA:
            esperando.wait(0.3)  # a primeira ainda está em curso quando a segunda pede a vez

    sdk = sdk_por_passo(ao_chamar)
    m = motor(sdk, make_settings)
    m.saidas |= {"plano": (1000,), "narrativas": (4000,), "desdobramentos": (4000,)}
    m.teto_usd = gasto + 0.008  # cabe o máximo de uma, e não o das duas
    g = m.gerar(dossie())
    assert g.analise.estado == "pronta" and len(sdk.passos) == 3
    assert sum("teto da análise" in x for x in g.analise.limitacoes) == 1
    assert g.custo_usd <= m.teto_usd


def test_a_mesma_analise_vem_do_cache_sem_custo(make_settings):
    cache = CacheEmMemoria()
    motor(sdk_por_passo(), make_settings, cache=cache).gerar(dossie())
    sdk = sdk_por_passo()
    g = motor(sdk, make_settings, cache=cache).gerar(dossie())
    assert sdk.chamadas == [] and g.custo_usd == 0 and len(g.chamadas) == 4


def test_estimativa_dos_tres_passos(make_settings):
    m = motor(sdk_por_passo(), make_settings, teto_usd=0.25)
    e = m.estimar(dossie())
    assert 0 < e.custo_provavel_usd < e.custo_maximo_usd <= 0.25


# ------------------------------------------------------------------ quem lê uma análise enxuta


@pytest.fixture(scope="module")
def tela():
    return para_resultado(analise_v5.analise())


def test_o_arquivo_da_analise_enxuta_que_a_interface_testa_esta_em_dia():
    """Se o conversor mudou, regrave: PYTHONPATH=. python tests/analise_v5.py"""
    assert analise_v5.ARQUIVO.read_text("utf-8") == analise_v5.texto_para_a_interface()


def test_nada_do_exemplo_enxuto_se_perde_na_conferencia(tela):
    assert tela["descartes"] == [] and textos_com_probabilidade(tela) == []


def test_a_tela_so_recebe_os_campos_que_a_analise_enxuta_tem(tela):
    """Campo vazio vira espaço na tela: o que o motor não escreveu não sai."""
    assert "None" not in json.dumps(tela, ensure_ascii=False)
    assert all("porQueImporta" not in v and v["estados"] for v in tela["variaveis"])
    assert all("leitura" not in s and "naoOcorreu" not in s for s in tela["sinais"])
    assert all("mecanismo" not in r and set(r["cenarios"]) == set("ABC") for r in tela["relacoes"])
    assert tela["cenarios"][0]["revisao"] == [
        "A China fecha 2027 com compra americana acima da média",
        "A China assina contrato de cinco anos com exportadores americanos",
    ]
    assert tela["diagnostico"]["problema"]["evidencias"]


def test_o_metodo_nao_diz_que_fez_o_que_a_analise_enxuta_nao_faz(tela):
    metodos = {m["nome"]: m["como"] for m in tela["metodos"]}
    assert "interesse" not in metodos["Análise de atores"]
    assert "leitura" not in metodos["Indicadores prospectivos"]
    assert "não ocorreram" not in metodos["Indicadores prospectivos"]
    de_hoje = {m["nome"]: m["como"] for m in para_resultado(analise_v4.analise())["metodos"]}
    assert "cada interesse" in de_hoje["Análise de atores"]
    assert "não ocorreram" in de_hoje["Indicadores prospectivos"]


def test_a_origem_diz_o_que_cada_modelo_fez(tela):
    assert (
        "prospectiva-5; modelos: modelo-de-teste (estrutura, cenários, textos, opções e relações)"
        in tela["origem"]
    )


def test_se_a_escrita_falha_a_tela_recebe_as_relacoes_de_hoje(make_settings):
    sdk = sdk_por_passo(desdobramentos=["{}", "{}"])
    tela = para_resultado(motor(sdk, make_settings).gerar(dossie()).analise)
    assert tela["relacoes"][0]["cenarios"] == {} and tela["relacoes"][0]["presente"]
    assert "opcoes" not in tela and "curinga" not in tela


def test_sem_o_problema_a_tela_ainda_recebe_os_fatos(make_settings):
    sdk = sdk_por_passo(estrutura=json.dumps(estrutura_bruta(relevancia=None)))
    tela = para_resultado(motor(sdk, make_settings).gerar(dossie()).analise)
    assert len(tela["diagnostico"]["situacao"]) == 3
    assert "relevancia" not in tela["diagnostico"] and tela["diagnostico"]["problema"]


def test_a_conversa_ve_a_analise_enxuta_sem_campo_vazio():
    analise = analise_v5.analise()
    _, usuario = mensagens(analise, "Que opção aguenta os três futuros?", "acao")
    dados = json.loads(usuario.split("<analise>\n")[1].split("\n</analise>")[0])
    a = dados["cenarios"][0]
    assert a["forcas"]["Venda brasileira à China"] == "sobe"
    assert "mecanismo" not in dados["relacoes"][0] and "leitura" not in dados["sinais"][0]
    assert dados["conjuntura"][0]["evidencias"] and "null" not in usuario


def test_as_etapas_do_motor_enxuto_tem_nome_na_conversa(make_settings):
    """A tela conhece quatro etapas. A escrita acontece dentro da última."""
    avisos = []
    motor(sdk_por_passo(), make_settings).gerar(dossie(), ao_iniciar_etapa=avisos.append)
    na_conversa = [ETAPA_NA_CONVERSA.get(a) for a in avisos]
    assert avisos == ["estrutura", "plano", "escrita"]
    assert na_conversa == ["atores", "cenarios", None]
