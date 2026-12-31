"""Conversor: `AnaliseProspectiva` → `ResultadoDeInvestigacao` (frontend/src/types/investigacao.ts).

Este módulo produz exatamente o formato que a interface consome, em camelCase. O que o motor ainda
não preenche e as escolhas de mapeamento estão em prospective_engine/README.md. Em resumo:

- cada citação conferida vira uma `Evidencia` (o trecho literal em `evidencia`), e cada afirmação
  aponta para as suas evidências; a fonte só entra se alguma evidência a usa;
- plausibilidade em palavras, nunca `estimativa`; a confiança da análise (geral) é a menor entre os
  cenários; a qualidade da evidência e a confiança de cada cenário vão para `limitacoes` do cenário;
- o que se calcula sobre a análise (`calculo.py`) entra aqui, na conversão: papel das forças,
  tensões de cada futuro, lado dos atores, veredito das opções e conferências do método;
- campo opcional só aparece quando há o que dizer: uma análise antiga sai sem os novos;
- `blocos`, `tendencias`, `mecanismos`, `condicoes` e `consequencias` vêm vazios.
"""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import urlsplit

from prospective_engine import calculo, datas
from prospective_engine.dossie import cobre
from prospective_engine.esquema import (
    ARQUETIPO_DO_PAPEL,
    Acontecimento,
    Afirmacao,
    AnaliseProspectiva,
    CenarioProspectivo,
    Citacao,
    LeituraRival,
)
from shared.geografia import REGIOES, paises

CAMPOS_OBRIGATORIOS = frozenset(
    {
        "id",
        "pergunta",
        "natureza",
        "horizonte",
        "escopo",
        "dimensoes",
        "profundidade",
        "origem",
        "atualizadoEm",
        "versao",
        "avisoDeContexto",
        "sintese",
        "principalIncerteza",
        "metodos",
        "premissas",
        "incertezas",
        "atores",
        "blocos",
        "relacoes",
        "variaveis",
        "cenarios",
        "horizontes",
        "linhaDoTempo",
        "sinais",
        "evidencias",
        "limitacoes",
        "fontes",
        "revisoes",
    }
)

PAPEIS = ("A", "B", "C")
# As etapas do motor que usam um modelo, na ordem em que rodam, com o nome para quem lê.
ETAPAS = {
    "estrutura": "estrutura",
    "cenarios": "cenários",
    "plano": "cenários",
    "narrativas": "textos",
    "desdobramentos": "opções e relações",
    "rival": "segunda leitura",
    "comparacao": "comparação",
}
ORDEM_DA_CONFIANCA = {"baixa": 0, "moderada": 1, "alta": 2}
SEM_IMPLICACAO = "Sem implicação específica descrita neste cenário."
SEM_DIRECAO = "Não descrita neste cenário."

# O que a conferência tirou da resposta do modelo, em palavras (códigos de `validacao.py`).
# `tipo_corrigido` fica de fora: nada saiu, o futuro que veio como fato virou inferência.
MOTIVOS_DO_DESCARTE = {
    "citacao_invalida": "Citações que não estavam na fonte",
    "citacao_emprestada": "Citações que falavam de outro assunto",
    "fato_sem_citacao": "Fatos sem citação conferida",
    "evidencia_sem_citacao": "Evidências sem citação conferida",
    "probabilidade_numerica": "Textos com probabilidade em número",
    "forca_invalida": "Forças incompletas",
    "influencia_invalida": "Influências incompletas ou repetidas",
    "sinal_sem_prazo": "Sinais sem prazo próprio",
    "sinal_invalido": "Sinais incompletos",
    "marco_fora_do_horizonte": "Marcos fora do horizonte",
    "acontecimento_invalido": "Acontecimentos sem fonte conferida",
    "data_sem_conferencia": "Acontecimentos com data que a fonte não confirma",
    "precedente_invalido": "Precedentes sem fonte, ano ou diferenças",
    "precedente_do_proprio_caso": "Precedentes que eram o próprio caso",
    "futuro_do_rival_invalido": "Futuros da segunda leitura sem citação a favor e contra",
    "referencia_sem_conferencia": "Leituras teóricas com referência não conferida",
}
OUTROS_DESCARTES = "Itens incompletos, repetidos ou fora do formato"

# GrupoRegional do frontend: brasil | americas | europa | africa | asia | multilateral (atores sem
# país).
GRUPO_DA_REGIAO = {
    "africa": "africa",
    "america-norte": "americas",
    "america-sul": "americas",
    "europa": "europa",
    "eurasia": "europa",
    "mena": "asia",
    "asia-sul": "asia",
    "asia-pacifico": "asia",
}

METODO_ESTRUTURAL = {
    "nome": "Análise estrutural (MICMAC)",
    "finalidade": "Medir influência e dependência entre variáveis.",
    "aplicacao": "nao-aplicado",
    "como": "Não aplicada: exigiria uma matriz de variáveis preenchida por especialistas.",
}
METODOS = [
    {
        "nome": "Análise de atores",
        "finalidade": "Identificar quem pode mudar o sistema.",
        "aplicacao": "aplicado",
        "como": "Atores identificados nos trechos da base, com o papel de cada um no caso.",
    },
    {
        "nome": "Incertezas críticas",
        "finalidade": "Achar os fatores de alto impacto cuja evolução é incerta.",
        "aplicacao": "parcial",
        "como": "Duas ou três incertezas escolhidas pelo modelo a partir das fontes, sem matriz "
        "formal de impacto × incerteza nem consulta a especialistas.",
    },
    {
        "nome": "Construção de cenários",
        "finalidade": "Gerar futuros alternativos coerentes a partir das incertezas.",
        "aplicacao": "aplicado",
        "como": "Três cenários de papel fixo (continuidade, transformação, ruptura), com a posição "
        "de cada um nos polos das incertezas.",
    },
    {
        "nome": "Análise de tendências",
        "finalidade": "Separar continuidades de mudanças.",
        "aplicacao": "parcial",
        "como": "Forças e tendências descritas a partir das fontes da base, sem séries históricas.",
    },
    {
        "nome": "Indicadores prospectivos",
        "finalidade": "Definir sinais observáveis que reforçam ou enfraquecem cada cenário.",
        "aplicacao": "aplicado",
        "como": "Sinais com onde acompanhar e prazo próprio, ligados às forças.",
    },
    METODO_ESTRUTURAL,
    {
        "nome": "Backcasting",
        "finalidade": "Traçar caminhos de um futuro desejado até o presente.",
        "aplicacao": "nao-aplicado",
        "como": "Não aplicado: a análise é exploratória, sem futuro de referência.",
    },
]


METODO_DAS_LEITURAS = {
    "nome": "Leitura por teorias de RI",
    "finalidade": "Comparar o que cada lente destaca no caso e o que deixa de fora.",
    "aplicacao": "parcial",
    "como": "O modelo lê o caso por realismo, institucionalismo liberal e construtivismo. São "
    "interpretações, sem revisão de especialista nem consulta às obras.",
}
METODO_DOS_PRECEDENTES = {
    "nome": "Precedentes históricos",
    "finalidade": "Comparar com casos passados, com semelhanças e diferenças.",
    "aplicacao": "parcial",
    "como": "Só casos documentados na base, com citação conferida; sem busca sistemática de casos.",
}


# Trocam o método de mesmo nome quando a análise traz o que eles dizem.
METODOS_COM_DADOS = {
    "Análise de atores": {
        "nome": "Análise de atores",
        "finalidade": "Identificar quem pode mudar o sistema, com que interesses.",
        "aplicacao": "aplicado",
        "como": "Atores identificados nos trechos da base, cada interesse com tipo e citação.",
    },
    "Indicadores prospectivos": {
        "nome": "Indicadores prospectivos",
        "finalidade": "Definir sinais observáveis que reforçam ou enfraquecem cada cenário.",
        "aplicacao": "aplicado",
        "como": "Sinais com leitura, onde acompanhar, prazo e o que mostraria que não ocorreram, "
        "ligados às forças.",
    },
    "Incertezas críticas": {
        "nome": "Incertezas críticas",
        "finalidade": "Achar os fatores de alto impacto cuja evolução é incerta.",
        "aplicacao": "parcial",
        "como": "Cada força recebeu um impacto e uma incerteza, em palavras, e as incertezas "
        "críticas saem das que mais pesam e têm rumo incerto. A classificação é do modelo, sem "
        "consulta a especialistas.",
    },
    "Análise estrutural (MICMAC)": {
        "nome": "Análise estrutural (MICMAC)",
        "finalidade": "Ver quais forças movem o sistema e quais são resultado dele.",
        "aplicacao": "parcial",
        "como": "O modelo descreve as influências diretas; a Iris calcula as indiretas e o papel "
        "de cada força, e só diz o papel que não muda com o peso das influências. Sem "
        "especialistas para preencher a matriz.",
    },
}
METODO_DA_COERENCIA = {
    "nome": "Coerência dos futuros (impactos cruzados)",
    "finalidade": "Achar onde um futuro contradiz as influências entre as forças.",
    "aplicacao": "aplicado",
    "como": "Em cada futuro, a Iris compara o rumo de cada força com o que as outras empurrariam, "
    "e mostra as tensões que a narrativa precisa explicar.",
}
METODO_DOS_ATORES = {
    "nome": "Jogo de atores (MACTOR)",
    "finalidade": "Ver para que lado cada ator puxa e com que capacidade.",
    "aplicacao": "parcial",
    "como": "Lado e capacidade de cada ator em cada incerteza, em palavras, lidos das fontes. Sem "
    "a matriz completa de meios e objetivos.",
}
METODO_DAS_OPCOES = {
    "nome": "Teste das opções nos futuros (wind-tunnelling)",
    "finalidade": "Separar o que se sustenta em qualquer futuro do que é aposta.",
    "aplicacao": "aplicado",
    "como": "Cada opção foi posta à prova em A, B e C. O veredito sai por regra: robusta, robusta "
    "com ajustes, depende do futuro, aposta ou não se sustenta.",
}
METODO_DO_CURINGA = {
    "nome": "Curinga",
    "finalidade": "Lembrar o acontecimento pouco plausível que mudaria tudo.",
    "aplicacao": "parcial",
    "como": "Um acontecimento fora dos três futuros, com o primeiro sinal dele. É hipótese do "
    "modelo a partir das fontes.",
}


METODO_DA_SEGUNDA_LEITURA = {
    "nome": "Segunda leitura independente",
    "finalidade": "Mostrar onde outra leitura do mesmo material discorda, sem eleger vencedora.",
    "aplicacao": "parcial",
    "como": "Um segundo pedido ao modelo, com as mesmas fontes e sem ver a primeira análise; a "
    "comparação vem depois. Como é o mesmo modelo, os dois podem errar do mesmo jeito.",
}


def _grupo(tipo: str, iso3: str | None) -> str:
    if iso3 == "BRA":
        return "brasil"
    pais = paises().get(iso3 or "")
    if tipo == "estado" and pais and pais.regiao in GRUPO_DA_REGIAO:
        return GRUPO_DA_REGIAO[pais.regiao]
    return "multilateral"


# Domínios de governos e organismos internacionais: o documento é do próprio ator, e não o relato de
# outro. Só o domínio diz isso com segurança.
_OFICIAIS = re.compile(
    r"(?:^|\.)(?:gov|mil|gob|gouv|govt|go)(?:\.[a-z]{2})?$|(?:^|\.)gc\.ca$|(?:^|\.)admin\.ch$"
    r"|(?:^|\.)(?:europa\.eu|un\.org|nato\.int|who\.int|wto\.org|imf\.org|worldbank\.org|oecd\.org"
    r"|iaea\.org|icj-cij\.org|icc-cpi\.int|opec\.org|oas\.org|asean\.org|au\.int|mercosur\.int"
    r"|osce\.org|ilo\.org|fao\.org|unhcr\.org|unicef\.org|iom\.int|state\.gov|kremlin\.ru)$"
)


def _oficial(url: str | None) -> bool:
    return bool(_OFICIAIS.search((urlsplit(url or "").hostname or "").casefold()))


class _Conversor:
    def __init__(self, analise: AnaliseProspectiva) -> None:
        self.a = analise
        self.evidencias: dict[tuple[str, str, str], dict] = {}
        self.fontes_por_id = {str(f.id): f for f in analise.fontes}
        self.trecho_da_fonte: dict[str, Citacao] = {}
        self.papeis = calculo.papeis_das_forcas([f.id for f in analise.forcas], analise.influencias)
        self.firmes = calculo.tendencias_firmes(analise)
        self.balancos = calculo.balancos(analise.posicoes)

    # ---------------------------------------------------------------- afirmações e evidências

    def afirmacao(self, af: Afirmacao | None, onde: str = "") -> dict | None:
        if af is None:
            return None
        ids = []
        for c in af.citacoes:
            # F3: uma evidência por afirmação e trecho; a interpretação é a da afirmação (no fato,
            # vazia: o fato é o que a fonte registra, sem leitura do analista)
            chave = (c.ref, c.citacao, af.texto)
            if chave not in self.evidencias:
                fonte = str(c.fonte_id) if c.fonte_id else None
                fontes = [fonte] if fonte in self.fontes_por_id else []
                if fontes:
                    self.trecho_da_fonte.setdefault(fonte, c)
                self.evidencias[chave] = {
                    "id": f"e-{c.ref.lower()}-{len(self.evidencias) + 1}",
                    "afirmacao": af.texto,
                    "tipo": "evidencia",
                    "evidencia": c.citacao,
                    "fontes": fontes,
                    "interpretacao": "" if af.tipo == "fato" else af.texto,
                    "implicacao": onde,
                }
                if c.pagina is not None:
                    self.evidencias[chave]["pagina"] = c.pagina
            ids.append(self.evidencias[chave]["id"])
        saida: dict[str, Any] = {"tipo": af.tipo, "texto": af.texto}
        if ids:
            saida["evidencias"] = list(dict.fromkeys(ids))
        return saida

    def afirmacoes(self, lista: list[Afirmacao], onde: str = "") -> list[dict]:
        return [self.afirmacao(af, onde) for af in lista]

    # ---------------------------------------------------------------- partes

    def atores(self) -> list[dict]:
        saida = []
        for ator in self.a.atores:
            implicacoes = {}
            for papel in PAPEIS:
                c = self._cenario(papel)
                textos = [im.texto for im in (c.implicacoes if c else []) if ator.id in im.atores]
                implicacoes[papel] = " ".join(textos) or SEM_IMPLICACAO
            item: dict[str, Any] = {
                "id": ator.id,
                "nome": ator.nome,
                "curto": ator.nome if len(ator.nome) <= 24 else ator.nome[:23] + "…",
                "tipo": ator.tipo,
                "grupo": _grupo(ator.tipo, ator.iso3),
                "papel": ator.papel,
                "caracteristicas": self.afirmacoes(ator.interesses, f"Ator: {ator.nome}"),
                "implicacoes": implicacoes,
            }
            pais = paises().get(ator.iso3 or "")
            if pais:
                item["iso"] = pais.iso3
                item["isoNum"] = pais.numerico
            saida.append(item)
        return saida

    def _cenario(self, papel: str) -> CenarioProspectivo | None:
        return next((c for c in self.a.cenarios if c.papel == papel), None)

    def variaveis(self) -> list[dict]:
        saida = []
        for f in self.a.forcas:
            direcao = {}
            for papel in PAPEIS:
                c = self._cenario(papel)
                direcao[papel] = (c.direcao_das_forcas.get(f.id) if c else None) or SEM_DIRECAO
            item: dict[str, Any] = {
                "id": f.id,
                "nome": f.nome,
                **({"porQueImporta": f.por_que_importa} if f.por_que_importa else {}),
                "estadoAtual": self.afirmacao(f.descricao, f"Força: {f.nome}"),
                "direcao": direcao,
            }
            if f.tendencia:
                item["tendencia"] = f.tendencia
            if f.nivel:
                item["nivel"] = f.nivel
            if f.impacto:
                item["influencia"] = f.impacto  # na interface: o quanto pesa na resposta
            if f.incerteza:
                item["incerteza"] = f.incerteza
            if papel := self.papeis.get(f.id):
                item["papel"] = papel
            estados = {
                c.papel: c.estado_das_forcas[f.id]
                for c in self.a.cenarios
                if f.id in c.estado_das_forcas
            }
            if estados:
                item["estados"] = estados
            if f.id in self.firmes:
                item["firme"] = True
            saida.append(item)
        return saida

    def incertezas(self) -> list[dict]:
        saida = []
        for i in self.a.incertezas:
            item: dict[str, Any] = {
                "id": i.id,
                "nome": i.nome,
                "pergunta": i.pergunta,
                "polos": list(i.polos),
                "porQue": self.afirmacao(i.por_que, f"Incerteza: {i.nome}"),
            }
            if i.forcas:
                item["fatores"] = list(i.forcas)
            posicoes = [
                {
                    "ator": p.ator,
                    "polo": p.polo,
                    "capacidade": p.capacidade,
                    "porQue": p.por_que,
                }
                for p in self.a.posicoes
                if p.incerteza == i.id
            ]
            if posicoes:
                item["posicoes"] = posicoes
            if balanco := self.balancos.get(i.id):
                item["balanco"] = {"lado": balanco.lado, "semLado": list(balanco.sem_lado)}
            saida.append(item)
        return saida

    def coerencia(self, c: CenarioProspectivo) -> dict:
        """As tensões do futuro. Sem nada para conferir, o campo não sai: "coerente" seria chute."""
        conta = calculo.coerencia(c, self.a.influencias)
        if not conta.conferidas:
            return {}
        nomes = {f.id: f.nome for f in self.a.forcas}
        return {
            "tensoes": [
                {"fator": t.forca, "texto": calculo.frase_da_tensao(t, nomes)}
                for t in conta.tensoes
            ]
        }

    def opcoes(self) -> list[dict]:
        return [
            {
                "id": o.id,
                "nome": o.nome,
                "descricao": o.descricao,
                **({"quem": o.quem} if o.quem else {}),
                "veredito": calculo.veredito(o),
                "cenarios": {
                    p: {"resultado": x.resultado, "porQue": x.por_que}
                    for p, x in sorted(o.cenarios.items())
                },
            }
            for o in self.a.opcoes
        ]

    def acontecimento(self, n: int, x: Acontecimento) -> dict:
        """Fato com data conferida (`observado`) ou compromisso marcado (`agendado`), que vale para
        os três futuros."""
        fato = Afirmacao(texto=x.texto, tipo="fato", citacoes=x.citacoes)
        return {
            "id": f"t-f-{n}",
            "data": datas.rotulo(x.data),
            "ano": x.ano,
            "categoria": "condicional" if x.agendado else "observado",
            **({"agendado": True} if x.agendado else {}),
            "texto": x.texto,
            "atores": self.citados(x.texto),
            "evidencias": self.afirmacao(fato, "Acontecimento")["evidencias"],
        }

    def citados(self, texto: str) -> list[str]:
        """Os atores da análise que o texto nomeia."""
        return [a.id for a in self.a.atores if cobre(a.nome, texto)]

    def leituras(self) -> list[dict]:
        saida = []
        for x in self.a.leituras_teoricas:
            item: dict[str, Any] = {
                "teoria": x.teoria,
                "leitura": x.leitura,
                "incertezas": list(x.incertezas),
                "deixaDeFora": x.deixa_de_fora,
            }
            if x.cenario:
                item["cenario"] = x.cenario
            saida.append(item)
        return saida

    def precedentes(self) -> list[dict]:
        return [
            {
                "caso": p.caso,
                "ano": p.ano,
                "oQueHouve": self.afirmacao(p.o_que_houve, f"Precedente: {p.caso}"),
                "semelhancas": p.semelhancas,
                "diferencas": p.diferencas,
                "cenarios": list(p.cenarios),
            }
            for p in self.a.precedentes
        ]

    def cenario(self, c: CenarioProspectivo) -> dict:
        nome = f"Cenário {c.papel}"
        atores = list(dict.fromkeys(a for im in c.implicacoes for a in im.atores))
        revisao = [
            f"{s.sinal}: {s.leitura}" if s.leitura else s.sinal
            for s in self.a.sinais
            if c.papel in s.enfraquece
        ]
        return {
            "id": c.papel,
            "arquetipo": ARQUETIPO_DO_PAPEL[c.papel],
            "nome": c.nome,
            "ideia": c.ideia,
            "impacto": c.implicacoes[0].texto if c.implicacoes else c.ideia,
            "sintese": c.narrativa,
            "posicao": dict(c.posicao),
            "premissas": self.afirmacoes(c.premissas, f"{nome}: premissa"),
            **(
                {
                    "premissaChave": {
                        "texto": c.premissa_chave.texto,
                        "seCair": c.premissa_chave.se_cair,
                    }
                }
                if c.premissa_chave
                else {}
            ),
            "tendencias": [],
            "incertezas": [i for i, polo in c.posicao.items() if polo is not None],
            "atoresDecisivos": atores,
            "mecanismos": [],
            "gatilhos": list(c.gatilhos),
            "condicoes": [],
            "consequencias": [],
            "indicadores": list(c.sinais),
            "favoraveis": self.afirmacoes(c.evidencias_a_favor, f"{nome}: a favor"),
            "contrarias": self.afirmacoes(c.evidencias_contra, f"{nome}: contra"),
            "limitacoes": [
                f"Qualidade da evidência: {c.qualidade_das_evidencias.nivel}. "
                f"{c.qualidade_das_evidencias.justificativa}",
                f"Confiança da análise: {c.confianca_da_analise.nivel}. "
                f"{c.confianca_da_analise.justificativa}",
            ],
            "revisao": revisao,
            "plausibilidade": {
                "nivel": c.plausibilidade.nivel,
                "justificativa": c.plausibilidade.justificativa,
            },
            **self.coerencia(c),
        }

    def confianca(self) -> dict | None:
        if not self.a.cenarios:
            return None
        menor = min(self.a.cenarios, key=lambda c: ORDEM_DA_CONFIANCA[c.confianca_da_analise.nivel])
        return {
            "nivel": menor.confianca_da_analise.nivel,
            "justificativa": menor.confianca_da_analise.justificativa,
            "criterio": "A menor confiança entre os três cenários; fontes, cobertura e coerência.",
        }

    def diagnostico(self) -> dict | None:
        """O problema e a relevância saem só se vieram: os fatos valem sem eles."""
        if not (self.a.problema or self.a.relevancia or self.a.conjuntura):
            return None
        implicacoes = [
            {"tipo": im.tipo, "texto": f"Cenário {c.papel}: {im.texto}"}
            for c in self.a.cenarios
            for im in c.implicacoes
        ]
        return {
            "situacao": self.afirmacoes(self.a.conjuntura, "Conjuntura"),
            **{
                campo: self.afirmacao(af, onde)
                for campo, af, onde in (
                    ("problema", self.a.problema, "Problema estratégico"),
                    ("relevancia", self.a.relevancia, "Relevância"),
                )
                if af
            },
            "implicacoes": implicacoes,
        }

    def relacoes(self) -> list[dict]:
        """`Relacao` (src/types/relacao.ts): o mapa desenha A, B e C a partir daqui
        (relacoesDosCenarios), com as fontes de "hoje" pelas evidências."""
        saida = []
        for i, r in enumerate(self.a.relacoes, start=1):
            cenarios = {}
            for papel, e in r.cenarios.items():
                estado: dict[str, Any] = {"mudanca": e.mudanca, "texto": e.texto}
                if e.tipo and e.tipo != r.tipo:
                    estado["tipo"] = e.tipo
                cenarios[papel] = estado
            saida.append(
                {
                    "id": f"r{i}",
                    "de": r.de,
                    "para": r.para,
                    "tipo": r.tipo,
                    "tema": r.tema,
                    "presente": self.afirmacao(r.hoje, "Relação hoje"),
                    **({"mecanismo": r.mecanismo} if r.mecanismo else {}),
                    "cenarios": cenarios,
                }
            )
        return saida

    def metodos(self) -> list[dict]:
        """Os fixos e, quando a análise traz o que eles dizem, os outros. Uma análise antiga não
        pode dizer que aplicou o que o motor da época não fazia."""
        a = self.a
        feitos = set()
        if any(x.interesses for x in a.atores):
            feitos.add("Análise de atores")
        if any(s.leitura for s in a.sinais):
            feitos.add("Indicadores prospectivos")
        if any(f.impacto and f.incerteza for f in a.forcas):
            feitos.add("Incertezas críticas")
        if self.papeis:
            feitos.add("Análise estrutural (MICMAC)")
        fixos = [METODOS_COM_DADOS[m["nome"]] if m["nome"] in feitos else m for m in METODOS]
        conferiu = any(calculo.coerencia(c, a.influencias).conferidas for c in a.cenarios)
        extras = [
            (conferiu, METODO_DA_COERENCIA),
            (a.posicoes, METODO_DOS_ATORES),
            (a.opcoes, METODO_DAS_OPCOES),
            (a.curinga, METODO_DO_CURINGA),
            (a.leituras_teoricas, METODO_DAS_LEITURAS),
            (a.precedentes, METODO_DOS_PRECEDENTES),
            (a.leitura_rival, METODO_DA_SEGUNDA_LEITURA),
        ]
        # O que não foi aplicado fica por último: o que foi feito vem antes.
        todos = fixos + [m for tem, m in extras if tem]
        return sorted(todos, key=lambda m: m["aplicacao"] == "nao-aplicado")

    def leitura_rival(self, x: LeituraRival) -> dict:
        onde = "Segunda leitura"
        i = x.incerteza
        futuros = []
        for f in x.futuros:
            item: dict[str, Any] = {
                "id": f.id,
                "nome": f.nome,
                "ideia": f.ideia,
                "favoraveis": self.afirmacoes(f.evidencias_a_favor, f"{onde}: a favor"),
                "contrarias": self.afirmacoes(f.evidencias_contra, f"{onde}: contra"),
            }
            if f.parecido_com:
                item["parecidoCom"] = f.parecido_com
            if f.diferenca:
                item["diferenca"] = f.diferenca
            futuros.append(item)
        saida: dict[str, Any] = {
            "leitura": x.leitura,
            "incerteza": {
                "nome": i.nome,
                "pergunta": i.pergunta,
                "polos": list(i.polos),
                "porQue": self.afirmacao(i.por_que, f"{onde}: incerteza"),
            },
            "futuros": futuros,
            "comparada": x.comparada,
        }
        if x.incerteza_igual_a:
            saida["incertezaIgualA"] = x.incerteza_igual_a
        if x.diferenca_da_incerteza:
            saida["diferencaDaIncerteza"] = x.diferenca_da_incerteza
        return saida

    def descartes(self) -> list[dict]:
        """Os motivos com contagem, na ordem de `MOTIVOS_DO_DESCARTE`; o resto, somado no fim."""
        d = {k: n for k, n in self.a.descartes.items() if n > 0 and k != "tipo_corrigido"}
        saida = [
            {"motivo": t, "quantidade": d.pop(k)} for k, t in MOTIVOS_DO_DESCARTE.items() if k in d
        ]
        if d:
            saida.append({"motivo": OUTROS_DESCARTES, "quantidade": sum(d.values())})
        return saida

    def fontes(self) -> list[dict]:
        usadas = {f for e in self.evidencias.values() for f in e["fontes"]}
        saida = []
        for f in self.a.fontes:
            fid = str(f.id)
            if fid not in usadas:
                continue
            c = self.trecho_da_fonte[fid]
            item = {
                "id": fid,
                "titulo": f.titulo,
                "veiculo": f.veiculo,
                "data": f.publicada_em.date().isoformat() if f.publicada_em else "",
                "url": f.url or "",
                "natureza": "primaria" if _oficial(f.url) else "secundaria",
                "genero": (
                    "Documento oficial"
                    if _oficial(f.url)
                    else "Reportagem"
                    if f.tipo == "noticia"
                    else "Documento"
                ),
                "trecho": c.citacao,
                "conferencia": "conferido",
            }
            if f.tipo == "pdf":  # está no acervo: a pessoa lê o documento na própria Iris
                item["documento"] = fid
                if c.pagina is not None:
                    item["pagina"] = c.pagina
            saida.append(item)
        return saida

    # ---------------------------------------------------------------- tudo

    def resultado(self) -> dict:
        a, d = self.a, self.a.delimitacao
        regiao = d.recorte or "; ".join(REGIOES[r] for r in d.regiao)
        atores = f"atores: {', '.join(d.atores)}" if d.atores else ""
        feitas: dict[str, list[str]] = {}
        for etapa, nome in ETAPAS.items():
            if etapa in a.modelos:
                feitas.setdefault(a.modelos[etapa], []).append(nome)
        modelos = ", ".join(f"{m} ({', '.join(nomes)})" for m, nomes in feitas.items())

        # A ordem importa: as evidências são registradas ao converter as afirmações.
        saida: dict[str, Any] = {
            "id": str(a.id),
            "pergunta": d.pergunta,
            "natureza": "Exploratória",
            "horizonte": {"inicio": d.horizonte.inicio, "fim": d.horizonte.fim},
            "escopo": " · ".join(x for x in (regiao, atores) if x),
            **({"objetivo": d.objetivo} if d.objetivo else {}),
            "dimensoes": [],
            "profundidade": "Padrão",
            "origem": (
                f"Gerada pelo motor prospectivo da Iris ({a.versao_do_motor}; modelos: "
                f"{modelos or 'nenhum'}) "
                "a partir da base de documentos e notícias. As citações foram conferidas no texto "
                "da fonte."
            ),
            "atualizadoEm": a.gerada_em.isoformat(),
            "versao": 1,
            "avisoDeContexto": {
                "tipo": "limitacao",
                "texto": a.limitacoes[0] if a.limitacoes else a.sintese,
            },
            "sintese": a.sintese,
            "principalIncerteza": a.incertezas[0].id if a.incertezas else "",
            "metodos": self.metodos() if a.cenarios else [],
            "premissas": self.afirmacoes(a.premissas_comuns, "Premissa comum aos cenários"),
            "incertezas": self.incertezas(),
            "atores": self.atores(),
            "blocos": [],
            "relacoes": self.relacoes(),
            "variaveis": self.variaveis(),
            **(
                {
                    "relacoesEntreFatores": [
                        {
                            "de": x.de,
                            "para": x.para,
                            "sentido": x.sentido,
                            "forca": x.forca,
                            "texto": x.como,
                            "tipo": "inferencia",
                        }
                        for x in a.influencias
                    ]
                }
                if a.influencias
                else {}
            ),
            "cenarios": [self.cenario(c) for c in a.cenarios],
            **({"opcoes": self.opcoes()} if a.opcoes else {}),
            **(
                {
                    "curinga": {
                        "evento": a.curinga.evento,
                        "como": a.curinga.como,
                        "primeiroSinal": a.curinga.primeiro_sinal,
                        "oQueMudaria": a.curinga.o_que_mudaria,
                    }
                }
                if a.curinga
                else {}
            ),
            "horizontes": [
                {
                    "id": "h1",
                    "nome": "Horizonte da análise",
                    "inicio": d.horizonte.inicio,
                    "fim": d.horizonte.fim,
                }
            ],
            "linhaDoTempo": [
                *(self.acontecimento(n, x) for n, x in enumerate(a.acontecimentos, 1)),
                *(
                    {
                        "id": f"t-{c.papel.lower()}-{n}",
                        "data": str(m.ano),
                        "ano": m.ano,
                        "categoria": "inferido" if m.tipo == "inferencia" else "projetado",
                        "texto": m.texto,
                        "cenarios": [c.papel],
                        "atores": self.citados(m.texto),
                    }
                    for c in a.cenarios
                    for n, m in enumerate(c.linha_do_tempo, 1)
                ),
            ],
            "sinais": [
                {
                    "id": s.id,
                    "sinal": s.sinal,
                    "variavel": s.forca or "",
                    "favorece": list(s.favorece),
                    "enfraquece": list(s.enfraquece),
                    **({"leitura": s.leitura} if s.leitura else {}),
                    "ondeAcompanhar": s.onde_acompanhar,
                    "quando": s.quando,
                    **({"naoOcorreu": s.nao_ocorreu} if s.nao_ocorreu else {}),
                }
                for s in a.sinais
            ],
            **({"leiturasTeoricas": self.leituras()} if a.leituras_teoricas else {}),
            **({"precedentes": self.precedentes()} if a.precedentes else {}),
            **({"leituraRival": self.leitura_rival(a.leitura_rival)} if a.leitura_rival else {}),
            "limitacoes": [{"tipo": "limitacao", "texto": t} for t in a.limitacoes],
            "descartes": self.descartes(),
            "revisoes": [
                {
                    "data": a.gerada_em.date().isoformat(),
                    "texto": f"Gerada pelo motor ({a.versao_do_motor}).",
                }
            ],
        }
        if (diagnostico := self.diagnostico()) is not None:
            saida["diagnostico"] = diagnostico
        if (confianca := self.confianca()) is not None:
            saida["confianca"] = confianca
        if conferencias := calculo.conferencias(a):
            saida["conferencias"] = [{"texto": c.texto, "ok": c.ok} for c in conferencias]
        saida["evidencias"] = list(self.evidencias.values())
        saida["fontes"] = self.fontes()
        # Fase 7: contexto da semana, separado das fontes citadas (não é evidência).
        saida["noticiasRecentes"] = [
            {
                "titulo": n.titulo,
                "lide": n.lide or "",
                "veiculo": n.veiculo,
                "data": n.publicada_em.date().isoformat() if n.publicada_em else "",
                "url": n.url,
                "marca": n.marca,
                "tipo": n.tipo,
            }
            for n in a.noticias_recentes
        ]
        return saida


def para_resultado(analise: AnaliseProspectiva) -> dict:
    """A análise no formato `ResultadoDeInvestigacao` (dicionário pronto para JSON)."""
    return _Conversor(analise).resultado()
