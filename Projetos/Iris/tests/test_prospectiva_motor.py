"""Motor prospectivo pelo ClienteLLM (TokenGuard, cache, Monitor), com SDK falso: nada real."""

from __future__ import annotations

import json
from dataclasses import replace
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from test_prospectiva_validacao import (
    NOTICIA,
    cenario_bruto,
    cenarios_brutos,
    dossie,
    estrutura_bruta,
)

from optimizer.cache import CacheEmMemoria
from optimizer.monitor import MonitorEmMemoria
from optimizer.token_guard import OrcamentoExcedido
from prospective_engine.dossie import Dossie
from prospective_engine.esquema import textos_com_probabilidade
from prospective_engine.motor import SEM_NUMERO, MotorProspectivo, _limitacoes_da_base
from prospective_engine.validacao import ErroDeAnalise
from shared.llm.erros import LLMUnavailableError
from shared.llm.provedores import ClienteLLM, criar_provedor


def _resposta(texto, modelo, entrada=8000, saida=2000, raciocinio=0):
    return SimpleNamespace(
        model=modelo,
        choices=[SimpleNamespace(message=SimpleNamespace(content=texto))],
        usage=SimpleNamespace(
            prompt_tokens=entrada,
            completion_tokens=saida,
            prompt_cache_hit_tokens=0,
            prompt_cache_miss_tokens=entrada,
            completion_tokens_details=SimpleNamespace(reasoning_tokens=raciocinio),
        ),
    )


def sdk_em_sequencia(*textos):
    """Devolve os textos na ordem; o modelo da resposta é o pedido."""
    chamadas: list[dict] = []
    fila = list(textos)

    def create(**pedido):
        chamadas.append(pedido)
        return _resposta(fila.pop(0), pedido["model"], raciocinio=3000)

    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    sdk.chamadas = chamadas
    return sdk


ESTRUTURA = json.dumps(estrutura_bruta())
CENARIOS = json.dumps(cenarios_brutos())


def motor(sdk, make_settings, *, cache=None, teto_usd=1.0, rival=False, **ajustes):
    settings = make_settings(deepseek_api_key="proxy-injected", **ajustes)
    cliente = ClienteLLM(
        criar_provedor(settings, sdk=sdk),
        settings=settings,
        cache=cache if cache is not None else CacheEmMemoria(),
        monitor=MonitorEmMemoria(),
    )
    return MotorProspectivo(cliente, teto_usd=teto_usd, rival=rival)


def test_gera_analise_com_flash_na_estrutura_e_pro_pensando_nos_cenarios(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    g = motor(sdk, make_settings).gerar(dossie())
    a = g.analise

    estrutura, cenarios = sdk.chamadas
    assert estrutura["model"] == "deepseek-flash"
    assert estrutura["extra_body"] == {"thinking": {"type": "disabled"}}
    assert estrutura["response_format"] == {"type": "json_object"}
    assert cenarios["model"] == "deepseek-v4-pro"
    assert cenarios["extra_body"] == {"thinking": {"type": "enabled"}}
    assert '"a1"' in cenarios["messages"][-1]["content"]  # a estrutura vai para a etapa 2

    assert a.estado == "pronta" and a.evidencia_suficiente
    assert [c.papel for c in a.cenarios] == ["A", "B", "C"]
    assert a.modelos == {"estrutura": "deepseek-flash", "cenarios": "deepseek-v4-pro"}
    assert a.descartes["evidencia_sem_citacao"] == 3
    assert {f.titulo for f in a.fontes} == {"Notícia T1", "Notícia T2", "Notícia T3"}
    assert textos_com_probabilidade(a.model_dump(mode="json")) == []
    assert [c.etapa for c in g.chamadas] == ["estrutura", "cenarios"]
    assert all(c.custo_usd > 0 and not c.de_cache for c in g.chamadas)
    assert g.custo_usd == pytest.approx(sum(c.custo_usd for c in g.chamadas))


def test_dossie_sem_evidencia_nao_chama_o_modelo(make_settings):
    sdk = sdk_em_sequencia()
    vazio = Dossie(delimitacao=dossie().delimitacao)
    g = motor(sdk, make_settings).gerar(vazio)
    assert sdk.chamadas == [] and g.custo_usd == 0
    assert g.analise.estado == "evidencia_insuficiente" and not g.analise.cenarios
    assert "não tem evidência" in g.analise.sintese
    assert g.analise.limitacoes


def test_material_de_menos_para_argumento_contra_nao_chama_o_modelo(make_settings):
    """Reteste da Sabrina (R3): com um item citável só, nenhum cenário tem argumento a favor E um
    contra distinto (A3); em vez de 2 tentativas pagas e `falhou`, sai `evidencia_insuficiente`."""
    base = dossie()
    um = Dossie(delimitacao=base.delimitacao, trechos=base.trechos[:1], relacoes=[])
    assert um.relevantes == 1
    sdk = sdk_em_sequencia()
    g = motor(sdk, make_settings).gerar(um)
    assert sdk.chamadas == [] and g.custo_usd == 0
    assert g.analise.estado == "evidencia_insuficiente" and not g.analise.cenarios
    assert "argumento contra" in " ".join(g.analise.limitacoes)


def test_evidencia_fina_vira_limitacao_e_confianca_baixa(make_settings):
    g = motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(dossie(False))
    a = g.analise
    assert a.estado == "pronta" and not a.evidencia_suficiente
    assert "exploratória" in a.limitacoes[0]
    assert {c.confianca_da_analise.nivel for c in a.cenarios} == {"baixa"}


def _mudado(base, **por_ref):
    """O mesmo dossiê com campos trocados em alguns trechos."""
    return [replace(t, **por_ref.get(t.ref, {})) for t in base.trechos]


@pytest.mark.parametrize(
    ("trechos", "sem_ator", "motivo"),
    [
        (lambda b: b.trechos[:1], (), "a base só tem uma fonte sobre a pergunta"),
        (
            lambda b: _mudado(b, T2={"veiculo": "veiculo1.example"}, T3={"veiculo": ""}),
            (),
            "as fontes da base sobre a pergunta não são de dois veículos diferentes",
        ),
        (lambda b: b.trechos, ("Índia",), "a base não fala de todos os atores da pergunta"),
        (lambda b: b.trechos, (), "a busca achou poucos trechos sobre a pergunta"),
        (lambda b: [], (), "nenhum trecho da base trata da pergunta"),
    ],
)
def test_a_analise_exploratoria_diz_o_que_falta_na_base(trechos, sem_ator, motivo):
    """Antes o motivo era sempre "duas fontes", mesmo com três fontes na linha de baixo."""
    base = dossie(False)
    base.trechos, base.atores_sem_evidencia = trechos(base), sem_ator
    assert base.o_que_falta() == motivo
    assert _limitacoes_da_base(base)[0] == (
        f"Análise exploratória: {motivo}. As conclusões se apoiam em pouca evidência."
    )


def test_com_evidencia_suficiente_nada_falta():
    assert dossie().o_que_falta() == ""


def test_limites_do_caso_vem_antes_da_regra_geral(make_settings):
    """A tela mostra os dois primeiros à vista: a base usada e o primeiro limite do próprio caso."""
    a = motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(dossie()).analise
    assert a.limitacoes[0].startswith("Base usada: ")
    assert a.limitacoes[-1] == SEM_NUMERO and a.limitacoes.count(SEM_NUMERO) == 1
    assert len(a.limitacoes) > 2


def test_periodo_da_base_num_dia_so_nao_repete_a_data():
    um, dois = datetime(2026, 12, 1, tzinfo=UTC), datetime(2026, 12, 3, tzinfo=UTC)
    base = dossie()

    def periodo(*datas):
        trechos = [replace(t, data=d) for t, d in zip(base.trechos, datas, strict=False)]
        limites = _limitacoes_da_base(replace(base, trechos=trechos, relacoes=[]))
        return next(x for x in limites if x.startswith("Base usada"))

    assert "publicadas em 01/12/2026." in periodo(um, um)
    assert "publicada em 01/12/2026." in periodo(um)
    assert "publicadas entre 01/12/2026 e 03/12/2026." in periodo(um, dois)
    assert "publicada" not in periodo(None, None)


def test_anexo_que_ficou_de_fora_vem_primeiro_nos_limites():
    fora = (("Nota do porto", "sem_trecho"), ("Relatório", "nao_lido"), ("", "fora_da_base"))
    limites = _limitacoes_da_base(replace(dossie(), anexos_fora=fora))
    assert limites[:3] == [
        "O documento anexado “Nota do porto” não entrou: a busca não achou nele nada sobre a "
        "pergunta.",
        "O documento anexado “Relatório” ainda não tinha sido lido e não entrou. Crie a análise de "
        "novo daqui a pouco para incluí-lo.",
        "Um documento anexado não está na base e não entrou.",
    ]


def test_cenarios_invalidos_tentam_de_novo_uma_vez(make_settings):
    ruim = json.dumps(cenarios_brutos(cenario_bruto("A"), cenario_bruto("B")))
    sdk = sdk_em_sequencia(ESTRUTURA, ruim, CENARIOS)
    g = motor(sdk, make_settings).gerar(dossie())
    assert len(sdk.chamadas) == 3 and g.analise.estado == "pronta"
    assert [c.etapa for c in g.chamadas] == ["estrutura", "cenarios", "cenarios"]


def test_cenarios_invalidos_duas_vezes_e_erro_e_nada_ruim_no_cache(make_settings):
    ruim = json.dumps(cenarios_brutos(cenario_bruto("A"), cenario_bruto("B")))
    cache = CacheEmMemoria()
    sdk = sdk_em_sequencia(ESTRUTURA, ruim, ruim, CENARIOS)
    m = motor(sdk, make_settings, cache=cache)
    with pytest.raises(ErroDeAnalise):
        m.gerar(dossie())
    g = m.gerar(dossie())  # a estrutura vem do cache; os cenários ruins não ficaram nele
    assert len(sdk.chamadas) == 4
    assert [c.de_cache for c in g.chamadas] == [True, False]


def test_mesma_analise_vem_do_cache_sem_custo(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    m = motor(sdk, make_settings)
    m.gerar(dossie())
    g = m.gerar(dossie())
    assert len(sdk.chamadas) == 2
    assert all(c.de_cache for c in g.chamadas) and g.custo_usd == 0


def test_json_entre_cercas_de_codigo_e_aceito(make_settings):
    sdk = sdk_em_sequencia(f"```json\n{ESTRUTURA}\n```", f"Aqui está:\n```\n{CENARIOS}\n```")
    assert motor(sdk, make_settings).gerar(dossie()).analise.estado == "pronta"


def test_teto_por_analise_para_antes_de_chamar(make_settings):
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    with pytest.raises(OrcamentoExcedido, match="teto"):
        motor(sdk, make_settings, teto_usd=0.0001).gerar(dossie())
    assert sdk.chamadas == []


def test_estimativa_antes_de_chamar(make_settings):
    sdk = sdk_em_sequencia()
    e = motor(sdk, make_settings).estimar(dossie())
    assert e.entrada_estrutura > 0 and e.entrada_cenarios > e.entrada_estrutura
    assert 0 < e.custo_provavel_usd <= e.custo_maximo_usd
    assert sdk.chamadas == []


def test_resposta_com_probabilidade_escondida_nao_passa(make_settings):
    ruim = cenarios_brutos()
    ruim["cenarios"][2]["ideia"] = "Ruptura com 1 em 4 de chance."
    sdk = sdk_em_sequencia(ESTRUTURA, json.dumps(ruim), json.dumps(ruim))
    with pytest.raises(ErroDeAnalise):
        motor(sdk, make_settings).gerar(dossie())


def test_erro_leva_as_chamadas_ja_pagas(make_settings):
    ruim = json.dumps(cenarios_brutos(cenario_bruto("A"), cenario_bruto("B")))
    sdk = sdk_em_sequencia(ESTRUTURA, ruim, ruim)
    with pytest.raises(ErroDeAnalise) as erro:
        motor(sdk, make_settings).gerar(dossie())
    assert [c.etapa for c in erro.value.chamadas] == ["estrutura", "cenarios", "cenarios"]
    assert sum(c.custo_usd for c in erro.value.chamadas) > 0


def test_ator_sem_evidencia_vira_limitacao(make_settings):
    from dataclasses import replace

    d = replace(dossie(False), atores_sem_evidencia=("Taiwan",))
    a = motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(d).analise
    assert any("A base não menciona: Taiwan" in t for t in a.limitacoes)


def test_tentativa_recusada_conta_o_custo_real_e_guarda_o_motivo(make_settings):
    ruim = json.dumps(cenarios_brutos(cenario_bruto("A"), cenario_bruto("B")))
    sdk = sdk_em_sequencia(ESTRUTURA, ruim, ruim)
    with pytest.raises(ErroDeAnalise) as erro:
        motor(sdk, make_settings).gerar(dossie())
    recusadas = [c for c in erro.value.chamadas if not c.valida]
    assert len(recusadas) == 2
    for c in recusadas:
        # tokens reais da resposta (o SDK falso devolve 8000 de entrada e 2000 de saída)
        assert (c.tokens_entrada, c.tokens_saida, c.tokens_raciocinio) == (8000, 2000, 3000)
        assert c.modelo == "deepseek-v4-pro" and 0 < c.custo_usd < 0.05
    assert erro.value.respostas_invalidas == [ruim, ruim]
    assert "C" in str(erro.value)  # o motivo: falta o cenário C


def test_avisa_o_inicio_de_cada_etapa(make_settings):
    etapas = []
    motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(
        dossie(), ao_iniciar_etapa=etapas.append
    )
    assert etapas == ["estrutura", "cenarios"]


def test_noticias_que_chegam_depois_entram_antes_do_modelo_ler(make_settings):
    """O serviço busca as notícias enquanto lê a base, e o motor as pede quando precisa delas."""
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    a = motor(sdk, make_settings).gerar(dossie(), noticias=lambda: ([NOTICIA], "")).analise
    assert all("Patrulhas novas" in c["messages"][-1]["content"] for c in sdk.chamadas)
    assert [n.titulo for n in a.noticias_recentes] == ["Patrulhas novas"]


def test_sem_evidencia_nao_espera_pelas_noticias(make_settings):
    vazio = Dossie(delimitacao=dossie().delimitacao)
    g = motor(sdk_em_sequencia(), make_settings).gerar(vazio, noticias=lambda: pytest.fail("pediu"))
    assert g.analise.estado == "evidencia_insuficiente"


def test_aviso_que_falha_nao_derruba_a_geracao(make_settings):
    def quebra(_):
        raise RuntimeError("fila fechada")

    g = motor(sdk_em_sequencia(ESTRUTURA, CENARIOS), make_settings).gerar(
        dossie(), ao_iniciar_etapa=quebra
    )
    assert g.analise.estado == "pronta"


def test_a_nova_tentativa_diz_por_que_a_anterior_foi_recusada(make_settings):
    iguais = json.dumps(cenarios_brutos(*(cenario_bruto(p, posicao={"i1": 0}) for p in "ABC")))
    sdk = sdk_em_sequencia(ESTRUTURA, iguais, CENARIOS)
    g = motor(sdk, make_settings).gerar(dossie())
    assert g.analise.estado == "pronta"
    primeira, segunda = (c["messages"][-1]["content"] for c in sdk.chamadas[1:])
    assert "recusada" not in primeira
    assert "A resposta anterior foi recusada: cenários com a mesma posição" in segunda


def _saida_dos_cenarios(sdk):
    return [c["max_tokens"] for c in sdk.chamadas if c["model"] == "deepseek-v4-pro"]


def test_cenarios_tem_folga_na_saida_e_o_teto_menor_volta_ao_minimo(make_settings):
    """A primeira análise de verdade usou 29.460 dos 32.000: por pouco o JSON não veio cortado."""
    for teto, saida in ((0.25, 48_000), (0.15, 32_000)):
        sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
        motor(sdk, make_settings, teto_usd=teto).gerar(dossie())
        assert _saida_dos_cenarios(sdk) == [saida]
    sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
    with pytest.raises(OrcamentoExcedido, match="cenarios: .* teto da análise"):
        motor(sdk, make_settings, teto_usd=0.10).gerar(dossie())
    assert _saida_dos_cenarios(sdk) == []


def test_limite_de_saida_configurado_antes_continua_valendo(make_settings):
    """Quem já tem `LLM_MAX_OUTPUT_TOKENS_RACIOCINIO=32000` no .env não perde a análise."""
    from shared.llm.provedores import guarda_padrao

    assert make_settings().llm_max_output_tokens_raciocinio == 48_000
    for limite, esperado in ((32_000, 32_000), (40_000, 32_000), (64_000, 48_000)):
        sdk = sdk_em_sequencia(ESTRUTURA, CENARIOS)
        settings = make_settings(
            deepseek_api_key="proxy-injected", llm_max_output_tokens_raciocinio=limite
        )
        cliente = ClienteLLM(
            criar_provedor(settings, sdk=sdk),
            settings=settings,
            guarda=guarda_padrao(settings),
            monitor=MonitorEmMemoria(),
        )
        MotorProspectivo(cliente).gerar(dossie())
        assert _saida_dos_cenarios(sdk) == [esperado]


def test_estimativa_usa_o_que_a_analise_de_verdade_custou(make_settings):
    """30/12/2026: US$ 0,0661 no pico, com 6.786 tokens de entrada nos cenários."""
    e = motor(sdk_em_sequencia(), make_settings, teto_usd=0.25).estimar(dossie())
    assert 0.11 < e.custo_provavel_usd < 0.14
    assert e.custo_maximo_usd <= 0.25


def test_resposta_cortada_pede_textos_mais_curtos(make_settings):
    cortada = _resposta(CENARIOS[:500], "deepseek-v4-pro", raciocinio=3000)
    cortada.choices[0].finish_reason = "length"
    fila = [_resposta(ESTRUTURA, "deepseek-flash"), cortada, _resposta(CENARIOS, "deepseek-v4-pro")]
    chamadas = []

    def create(**pedido):
        chamadas.append(pedido)
        return fila.pop(0)

    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    assert motor(sdk, make_settings).gerar(dossie()).analise.estado == "pronta"
    nova = chamadas[2]["messages"][-1]["content"]
    assert "passou do tamanho máximo e veio cortada" in nova and "mais curtos" in nova


def test_resposta_que_se_perdeu_entra_na_conta_da_analise(make_settings):
    import httpx
    import openai

    def create(**pedido):
        if pedido["model"] == "deepseek-flash":
            return _resposta(ESTRUTURA, pedido["model"])
        raise openai.APITimeoutError(request=httpx.Request("POST", "https://x.test"))

    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    with pytest.raises(LLMUnavailableError) as erro:
        motor(sdk, make_settings).gerar(dossie())
    estrutura, perdida = erro.value.chamadas
    assert (perdida.etapa, perdida.valida, perdida.tokens_saida) == ("cenarios", False, 48_000)
    assert perdida.custo_usd > 0.19 > estrutura.custo_usd > 0


def test_nova_tentativa_dos_cenarios_tambem_respeita_o_teto(make_settings, monkeypatch):
    """Uma resposta cara e inválida não abre caminho para outra que passaria do teto da análise."""
    # fora do pico o preço cai pela metade, e a segunda caberia: o teste não pode depender da hora
    monkeypatch.setattr("optimizer.precos.em_horario_de_pico", lambda momento: True)

    def create(**pedido):
        chamadas.append(pedido["model"])
        if len(chamadas) == 1:
            return _resposta(ESTRUTURA, pedido["model"])
        return _resposta("{", pedido["model"], entrada=20_000, saida=32_000)

    chamadas: list[str] = []
    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    m = motor(sdk, make_settings, teto_usd=0.25)
    with pytest.raises(ErroDeAnalise):
        m.gerar(dossie())
    assert chamadas == ["deepseek-flash", "deepseek-v4-pro"]
    assert m.cliente.monitor.resumo()["custo_usd"] <= 0.25
