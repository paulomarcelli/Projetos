"""Conferência da resposta do modelo, etapa por etapa: o modelo pode errar, a análise não.

Regras (o que não passa é descartado e contado em `descartes`, ou vira `ErroDeAnalise` quando
falta o essencial):
- citação: `ref` precisa existir no dossiê (T ou G; sinal não se cita) e o texto citado precisa
  estar no item (`evidencia_no_texto`: ignora acento, caixa, aspas e espaços). Citação ruim sai;
- afirmação: tipo `fato`, `inferencia` ou `hipotese`; fato sem citação conferida sai; texto com
  probabilidade em número sai;
- futuro não é fato: marco da linha do tempo e implicação marcados como fato viram inferência;
- evidência a favor ou contra um cenário só com citação conferida;
- ids do modelo viram ids canônicos (a1, f1, i1, s1) e as referências são traduzidas; referência
  a id que não existe sai;
- cenários: A, B e C, uma vez cada, com nome, ideia, narrativa, plausibilidade e confiança em
  palavras, e com posições diferentes nas incertezas (`_logicas_diferentes`). Qualquer falha aqui
  é `ErroDeAnalise` (a resposta não vai para o cache);
- sinal a observar: precisa de prazo próprio dentro do horizonte e do que mostraria que ele não
  ocorreu; sem isso sai. Cenário sem sinal que o separe dos outros dois vira limitação escrita
  (não se paga outra chamada por isso);
- leitura teórica: uma por teoria, com o que ela deixa de fora e sem referência bibliográfica (o
  modelo inventa autor e ano). Menos de duas não é comparação: saem todas;
- precedente: fato com citação conferida, ano no texto da fonte e anterior ao horizonte, com
  semelhanças e diferenças;
- premissa-chave ou nível de análise que faltam não derrubam nada: o campo fica vazio.

Qualidade da evidência por regra (não é opinião do modelo nem probabilidade), pelos VEÍCULOS
distintos com citação conferida a favor do cenário (três matérias do mesmo jornal são um veículo):
alta com 3 ou mais E a busca achou evidência suficiente; moderada com 2 ou mais; baixa no resto.
Com evidência insuficiente, a confiança da análise fica limitada a "baixa".
"""

from __future__ import annotations

import json
import re
from collections import Counter
from dataclasses import dataclass, field
from itertools import combinations

from pydantic import ValidationError

from graphrag.normalizacao import evidencia_no_texto
from prospective_engine.dossie import Dossie, veiculo_normalizado
from prospective_engine.esquema import (
    MAX_PRECEDENTES,
    MAX_RELACOES_DA_ANALISE,
    Afirmacao,
    Ator,
    CenarioProspectivo,
    Citacao,
    EstadoDaRelacao,
    Forca,
    FuturoDoRival,
    Implicacao,
    Incerteza,
    LeituraRival,
    LeituraTeorica,
    Marco,
    Precedente,
    PremissaChave,
    RelacaoProspectiva,
    SinalAObservar,
)
from shared.esquemas import Avaliacao, sem_probabilidade_numerica
from shared.geografia import iso3_valido

TIPOS = ("fato", "inferencia", "hipotese")
TIPOS_DE_ATOR = ("estado", "organizacao", "instituicao", "grupo")
TENDENCIAS = ("sobe", "estavel", "cai", "oscila")
NIVEIS_DE_ANALISE = ("individuo", "estado", "sistema")
TEORIAS = ("realismo", "institucionalismo", "construtivismo")
# "(KEOHANE, 1984)", "Waltz (1979)": referência que ninguém conferiu. Só autor de RI com ano, para
# não confundir com "Acordo de Paris (2015)" ou "(OTAN, 1949)".
REFERENCIA_BIBLIOGRAFICA = re.compile(
    r"\b(?:Waltz|Morgenthau|Mearsheimer|Walt|Gilpin|Carr|Keohane|Nye|Krasner|Ikenberry|Axelrod"
    r"|Moravcsik|Wendt|Onuf|Finnemore|Sikkink|Katzenstein|Adler|Buzan|Bull)\b"
    r"[^.\n]{0,40}?(?<!\d)(?:1[89]|20)\d{2}(?!\d)",
    re.IGNORECASE,
)
ORDINAL = ("baixa", "moderada", "alta")
PLAUSIBILIDADE = ("baixa", "baixa a moderada", "moderada", "moderada a alta", "alta")
PAPEIS = ("A", "B", "C")
LIMITE_DE_ITENS = 12
AVISO_DE_CONFIANCA = " Confiança limitada a baixa: a base tem pouca evidência para esta pergunta."


class ErroDeAnalise(ValueError):
    """A resposta do modelo não serve (JSON quebrado ou faltando o essencial). A mensagem não
    traz texto de fonte nem da resposta."""


# ------------------------------------------------------------------ apoio


def _json(bruto: str) -> dict:
    texto = str(bruto or "")
    inicio, fim = texto.find("{"), texto.rfind("}")
    if not texto.lstrip().startswith("{") and 0 <= inicio < fim:
        texto = texto[inicio : fim + 1]  # JSON entre cercas de código ou com frase antes
    try:
        dados = json.loads(texto)
    except (TypeError, ValueError):
        raise ErroDeAnalise("a resposta do modelo não é JSON válido") from None
    if not isinstance(dados, dict):
        raise ErroDeAnalise("a resposta do modelo não tem o formato combinado")
    return dados


def _lista(valor) -> list:
    return valor[:LIMITE_DE_ITENS] if isinstance(valor, list) else []


class _Conferidor:
    def __init__(self, dossie: Dossie) -> None:
        self.dossie = dossie
        self.descartes: Counter = Counter()

    def texto(self, valor, *, limite: int = 4000) -> str | None:
        texto = str(valor).strip() if isinstance(valor, str | int | float) else ""
        if not texto:
            return None
        if not sem_probabilidade_numerica(texto):
            self.descartes["probabilidade_numerica"] += 1
            return None
        return texto[:limite]

    def citacoes(self, valor) -> list[Citacao]:
        saida: list[Citacao] = []
        for c in _lista(valor):
            item = self.dossie.item(str(c.get("ref", ""))) if isinstance(c, dict) else None
            citado = str(c.get("citacao") or "").strip() if isinstance(c, dict) else ""
            if item is None or not evidencia_no_texto(citado, item.texto):
                self.descartes["citacao_invalida"] += 1
                continue
            saida.append(
                Citacao(
                    ref=item.ref, fonte_id=item.fonte_id, chunk_id=item.chunk_id, citacao=citado
                )
            )
        return saida

    def afirmacao(self, valor, *, futuro: bool = False) -> Afirmacao | None:
        if not isinstance(valor, dict) or valor.get("tipo") not in TIPOS:
            self.descartes["afirmacao_invalida"] += 1
            return None
        texto = self.texto(valor.get("texto"))
        if texto is None:
            if sem_probabilidade_numerica(str(valor.get("texto") or "")):
                self.descartes["afirmacao_invalida"] += 1  # vazia (probabilidade já contou)
            return None
        citacoes = self.citacoes(valor.get("citacoes"))
        tipo = valor["tipo"]
        if tipo == "fato" and futuro:
            tipo = "inferencia"
            self.descartes["tipo_corrigido"] += 1
        if tipo == "fato" and not citacoes:
            self.descartes["fato_sem_citacao"] += 1
            return None
        return Afirmacao(texto=texto, tipo=tipo, citacoes=citacoes)

    def afirmacoes(self, valor) -> list[Afirmacao]:
        return [a for a in (self.afirmacao(v) for v in _lista(valor)) if a is not None]

    def evidencias(self, valor) -> list[Afirmacao]:
        saida = []
        for a in self.afirmacoes(valor):
            if not a.citacoes:
                self.descartes["evidencia_sem_citacao"] += 1
                continue
            saida.append(a)
        return saida


def _essencial(valor, nome: str, conferidor: _Conferidor) -> str:
    texto = conferidor.texto(valor)
    if texto is None:
        raise ErroDeAnalise(f"falta {nome} (vazio ou com probabilidade em número)")
    return texto


# ------------------------------------------------------------------ etapa 1: estrutura


@dataclass
class Estrutura:
    sintese: str
    problema: Afirmacao | None = None
    relevancia: Afirmacao | None = None
    conjuntura: list[Afirmacao] = field(default_factory=list)
    atores: list[Ator] = field(default_factory=list)
    forcas: list[Forca] = field(default_factory=list)
    incertezas: list[Incerteza] = field(default_factory=list)
    ids_atores: dict[str, str] = field(default_factory=dict)
    ids_forcas: dict[str, str] = field(default_factory=dict)
    ids_incertezas: dict[str, str] = field(default_factory=dict)
    descartes: Counter = field(default_factory=Counter)

    @property
    def ids(self) -> dict[str, str]:
        return self.ids_atores | self.ids_forcas | self.ids_incertezas

    def para_prompt(self) -> str:
        """A estrutura (ids canônicos, sem ids internos de fonte) para a etapa dos cenários."""

        def af(a: Afirmacao | None):
            if a is None:
                return None
            return {
                "texto": a.texto,
                "tipo": a.tipo,
                "citacoes": [{"ref": c.ref, "citacao": c.citacao} for c in a.citacoes],
            }

        dados = {
            "sintese": self.sintese,
            "problema": af(self.problema),
            "conjuntura": [af(a) for a in self.conjuntura],
            "atores": [
                {"id": a.id, "nome": a.nome, "tipo": a.tipo, "iso3": a.iso3, "papel": a.papel}
                for a in self.atores
            ],
            "forcas": [
                {"id": f.id, "nome": f.nome, "descricao": af(f.descricao), "tendencia": f.tendencia}
                for f in self.forcas
            ],
            "incertezas": [
                {"id": i.id, "nome": i.nome, "pergunta": i.pergunta, "polos": list(i.polos)}
                for i in self.incertezas
            ],
        }
        return json.dumps(dados, ensure_ascii=False)


def _registrar_id(mapa: dict[str, str], bruto, prefixo: str) -> str:
    """Id canônico (a1, f1, i1, s1). Estrutura: só o canônico, porque a etapa 2 recebe a estrutura
    já com ele. Sinais: o id que o modelo deu na mesma resposta aponta para o canônico (sem
    misturar os dois no mesmo mapa, para "s2" do modelo não colidir com o "s2" canônico)."""
    canonico = f"{prefixo}{len(set(mapa.values())) + 1}"
    mapa[str(bruto) if bruto is not None else canonico] = canonico
    return canonico


def interpretar_estrutura(bruto: str, dossie: Dossie) -> Estrutura:
    dados = _json(bruto)
    cf = _Conferidor(dossie)
    e = Estrutura(sintese=_essencial(dados.get("sintese"), "a síntese", cf))
    e.problema = cf.afirmacao(dados.get("problema")) if dados.get("problema") else None
    e.relevancia = cf.afirmacao(dados.get("relevancia")) if dados.get("relevancia") else None
    e.conjuntura = cf.afirmacoes(dados.get("conjuntura"))

    for item in _lista(dados.get("atores")):
        nome = cf.texto(item.get("nome"), limite=300) if isinstance(item, dict) else None
        papel = cf.texto(item.get("papel")) if isinstance(item, dict) else None
        if not (nome and papel and item.get("tipo") in TIPOS_DE_ATOR):
            cf.descartes["ator_invalido"] += 1
            continue
        iso3 = str(item.get("iso3") or "").strip().upper()
        e.atores.append(
            Ator(
                id=_registrar_id(e.ids_atores, None, "a"),
                nome=nome,
                tipo=item["tipo"],
                iso3=iso3 if iso3_valido(iso3) else None,
                papel=papel,
                interesses=cf.afirmacoes(item.get("interesses")),
            )
        )

    for item in _lista(dados.get("forcas")):
        if not isinstance(item, dict):
            cf.descartes["forca_invalida"] += 1
            continue
        nome = cf.texto(item.get("nome"), limite=300)
        descricao = cf.afirmacao(item.get("descricao"))
        importa = cf.texto(item.get("por_que_importa"))
        if not (nome and descricao and importa):
            cf.descartes["forca_invalida"] += 1
            continue
        tendencia = item.get("tendencia")
        e.forcas.append(
            Forca(
                id=_registrar_id(e.ids_forcas, None, "f"),
                nome=nome,
                descricao=descricao,
                por_que_importa=importa,
                tendencia=tendencia if tendencia in TENDENCIAS else None,
                nivel=item.get("nivel") if item.get("nivel") in NIVEIS_DE_ANALISE else None,
            )
        )

    for item in _lista(dados.get("incertezas"))[:3]:
        if not isinstance(item, dict):
            cf.descartes["incerteza_invalida"] += 1
            continue
        nome = cf.texto(item.get("nome"), limite=300)
        pergunta = cf.texto(item.get("pergunta"), limite=300)
        polos = [cf.texto(p, limite=300) for p in _lista(item.get("polos"))]
        por_que = cf.afirmacao(item.get("por_que"))
        if not (nome and pergunta and por_que and len(polos) == 2 and all(polos)):
            cf.descartes["incerteza_invalida"] += 1
            continue
        e.incertezas.append(
            Incerteza(
                id=_registrar_id(e.ids_incertezas, None, "i"),
                nome=nome,
                pergunta=pergunta,
                polos=(polos[0], polos[1]),
                por_que=por_que,
            )
        )
    if not e.incertezas:
        raise ErroDeAnalise("a estrutura não trouxe nenhuma incerteza crítica válida")
    e.descartes = Counter({k: v for k, v in cf.descartes.items() if v})
    return e


# ------------------------------------------------------------------ etapa 2: cenários


@dataclass
class Cenarios:
    premissas_comuns: list[Afirmacao] = field(default_factory=list)
    sinais: list[SinalAObservar] = field(default_factory=list)
    cenarios: list[CenarioProspectivo] = field(default_factory=list)
    limitacoes: list[str] = field(default_factory=list)
    relacoes: list[RelacaoProspectiva] = field(default_factory=list)
    leituras_teoricas: list[LeituraTeorica] = field(default_factory=list)
    precedentes: list[Precedente] = field(default_factory=list)
    descartes: Counter = field(default_factory=Counter)


def qualidade_das_evidencias(
    afirmacoes: list[Afirmacao], dossie: Dossie, *, suficiente: bool
) -> Avaliacao:
    fontes, veiculos = set(), set()
    for c in (c for a in afirmacoes for c in a.citacoes):
        fonte = c.fonte_id or c.ref
        item = dossie.item(c.ref)
        fontes.add(fonte)
        # Sem veículo registrado (um PDF do acervo, por exemplo), a fonte conta por si.
        veiculos.add((veiculo_normalizado(item.veiculo) if item else "") or fonte)
    n = len(veiculos)
    if n >= 3 and suficiente:
        nivel = "alta"
    elif n >= 2:
        nivel = "moderada"
    else:
        nivel = "baixa"
    busca = "achou" if suficiente else "não achou"
    plural = "veículo distinto sustenta" if n == 1 else "veículos distintos sustentam"
    textos = f"{len(fontes)} {'texto' if len(fontes) == 1 else 'textos'}"
    return Avaliacao(
        nivel=nivel,
        justificativa=(
            f"{n} {plural} o cenário com citação conferida ({textos}); a busca {busca} evidência "
            "suficiente para a pergunta."
        ),
    )


def _referencias(valores, mapa: dict[str, str], cf: _Conferidor) -> list[str]:
    saida = []
    for v in _lista(valores):
        alvo = mapa.get(str(v))
        if alvo is None:
            cf.descartes["referencia_inexistente"] += 1
        elif alvo not in saida:
            saida.append(alvo)
    return saida


def _papeis(valores) -> list[str]:
    return [p for p in PAPEIS if p in _lista(valores)]


def _avaliacao(valor, niveis, nome: str, cf: _Conferidor) -> dict:
    if not isinstance(valor, dict) or valor.get("nivel") not in niveis:
        raise ErroDeAnalise(f"{nome} fora dos níveis em palavras")
    return {
        "nivel": valor["nivel"],
        "justificativa": _essencial(valor.get("justificativa"), nome, cf),
    }


def _logicas_diferentes(cenarios: list[CenarioProspectivo], incertezas: list[Incerteza]) -> None:
    """Cenários com nomes diferentes e a mesma posição em todas as incertezas são o mesmo futuro.
    Com uma incerteza só há dois polos para três papéis: aí basta A e C ficarem em lados
    diferentes."""
    logica = {c.papel: tuple(c.posicao.get(i.id) for i in incertezas) for c in cenarios}
    pares = combinations(PAPEIS, 2) if len(incertezas) > 1 else [("A", "C")]
    iguais = [f"{x} e {y}" for x, y in pares if logica[x] == logica[y]]
    if iguais:
        raise ErroDeAnalise(
            f"cenários com a mesma posição em todas as incertezas: {'; '.join(iguais)}"
        )


def _prazo_proprio(quando: str, inicio: int, fim: int) -> bool:
    """O prazo cita um ano do horizonte e não é o horizonte inteiro ("2027-2030")."""
    anos = {int(a) for a in re.findall(r"(?<!\d)\d{4}(?!\d)", quando)}
    inteiro = inicio != fim and {inicio, fim} <= anos
    return not inteiro and any(inicio - 1 <= a <= fim for a in anos)


def cenarios_sem_sinal_proprio(sinais: list[SinalAObservar]) -> list[str]:
    """Os papéis que nenhum sinal separa dos outros dois: o efeito dele (favorece, enfraquece ou
    nenhum) é sempre o mesmo de algum outro cenário."""

    def efeito(s: SinalAObservar, p: str) -> tuple[bool, bool]:
        return p in s.favorece, p in s.enfraquece

    return [
        p
        for p in PAPEIS
        if not any(all(efeito(s, p) != efeito(s, q) for q in PAPEIS if q != p) for s in sinais)
    ]


def _premissa_chave(valor, cf: _Conferidor) -> PremissaChave | None:
    if not isinstance(valor, dict):
        return None
    texto, se_cair = cf.texto(valor.get("texto")), cf.texto(valor.get("se_cair"))
    if not (texto and se_cair):
        cf.descartes["premissa_chave_invalida"] += 1
        return None
    return PremissaChave(texto=texto, se_cair=se_cair)


def _leituras(valor, estrutura: Estrutura, cf: _Conferidor) -> list[LeituraTeorica]:
    saida: dict[str, LeituraTeorica] = {}
    for item in _lista(valor):
        teoria = item.get("teoria") if isinstance(item, dict) else None
        if teoria not in TEORIAS or teoria in saida:
            cf.descartes["leitura_invalida"] += 1
            continue
        leitura, fora = cf.texto(item.get("leitura")), cf.texto(item.get("deixa_de_fora"))
        if not (leitura and fora):
            cf.descartes["leitura_invalida"] += 1
            continue
        if REFERENCIA_BIBLIOGRAFICA.search(f"{leitura}\n{fora}"):
            cf.descartes["referencia_sem_conferencia"] += 1
            continue
        saida[teoria] = LeituraTeorica(
            teoria=teoria,
            leitura=leitura,
            incertezas=_referencias(item.get("incertezas"), estrutura.ids_incertezas, cf),
            cenario=item.get("cenario") if item.get("cenario") in PAPEIS else None,
            deixa_de_fora=fora,
        )
    if len(saida) < 2:
        cf.descartes["leitura_invalida"] += len(saida)
        return []
    return [saida[t] for t in TEORIAS if t in saida]


def _precedentes(valor, dossie: Dossie, cf: _Conferidor) -> list[Precedente]:
    saida: list[Precedente] = []
    for item in _lista(valor):
        if not isinstance(item, dict) or len(saida) >= MAX_PRECEDENTES:
            cf.descartes["precedente_invalido"] += 1
            continue
        caso = cf.texto(item.get("caso"), limite=300)
        houve = cf.afirmacao(item.get("o_que_houve"))
        iguais, diferentes = cf.texto(item.get("semelhancas")), cf.texto(item.get("diferencas"))
        ano = item.get("ano")
        no_texto = (
            houve is not None
            and type(ano) is int
            and any(
                re.search(rf"(?<!\d){ano}(?!\d)", dossie.item(c.ref).texto) for c in houve.citacoes
            )
        )
        if (
            not (caso and iguais and diferentes and no_texto)
            or houve.tipo != "fato"
            or not 1000 <= ano < dossie.delimitacao.horizonte.inicio
        ):
            cf.descartes["precedente_invalido"] += 1
            continue
        saida.append(
            Precedente(
                caso=caso,
                ano=ano,
                o_que_houve=houve,
                semelhancas=iguais,
                diferencas=diferentes,
                cenarios=_papeis(item.get("cenarios")),
            )
        )
    return saida


def interpretar_cenarios(bruto: str, dossie: Dossie, estrutura: Estrutura) -> Cenarios:
    dados = _json(bruto)
    cf = _Conferidor(dossie)
    r = Cenarios(premissas_comuns=cf.afirmacoes(dados.get("premissas_comuns")))
    horizonte = dossie.delimitacao.horizonte

    ids_sinais: dict[str, str] = {}
    for item in _lista(dados.get("sinais")):
        campos = (
            {
                k: cf.texto(item.get(k), limite=300 if k != "leitura" else 4000)
                for k in ("sinal", "leitura", "onde_acompanhar", "quando", "nao_ocorreu")
            }
            if isinstance(item, dict)
            else {}
        )
        if not campos or not all(campos.values()):
            cf.descartes["sinal_invalido"] += 1
            continue
        if not _prazo_proprio(campos["quando"], horizonte.inicio, horizonte.fim):
            cf.descartes["sinal_sem_prazo"] += 1
            continue
        forca = estrutura.ids_forcas.get(str(item.get("forca")))
        r.sinais.append(
            SinalAObservar(
                id=_registrar_id(ids_sinais, item.get("id") or f"_sem_id_{len(r.sinais)}", "s"),
                forca=forca,
                favorece=_papeis(item.get("favorece")),
                enfraquece=_papeis(item.get("enfraquece")),
                **campos,
            )
        )

    brutos = [c for c in _lista(dados.get("cenarios")) if isinstance(c, dict)]
    if sorted(str(c.get("papel")) for c in brutos) != list(PAPEIS):
        raise ErroDeAnalise("os cenários precisam ser A, B e C, uma vez cada")

    for c in brutos:
        marcos = []
        for m in _lista(c.get("linha_do_tempo")):
            ano = m.get("ano") if isinstance(m, dict) else None
            texto = cf.texto(m.get("texto")) if isinstance(m, dict) else None
            if not isinstance(ano, int) or not (horizonte.inicio - 1 <= ano <= horizonte.fim):
                cf.descartes["marco_fora_do_horizonte"] += 1
                continue
            if texto is None:
                continue
            tipo = m.get("tipo") if m.get("tipo") in ("inferencia", "hipotese") else "inferencia"
            if m.get("tipo") != tipo:
                cf.descartes["tipo_corrigido"] += 1
            marcos.append(Marco(ano=ano, texto=texto, tipo=tipo))
        implicacoes = []
        for i in _lista(c.get("implicacoes")):
            texto = cf.texto(i.get("texto")) if isinstance(i, dict) else None
            if texto is None:
                continue
            tipo = i.get("tipo") if i.get("tipo") in ("inferencia", "hipotese") else "inferencia"
            if i.get("tipo") != tipo:
                cf.descartes["tipo_corrigido"] += 1
            atores = _referencias(i.get("atores"), estrutura.ids_atores, cf)
            implicacoes.append(Implicacao(texto=texto, tipo=tipo, atores=atores))
        posicao = {}
        for chave, polo in (c.get("posicao") or {}).items():
            alvo = estrutura.ids_incertezas.get(str(chave))
            if alvo is None or polo not in (0, 1, None):
                cf.descartes["referencia_inexistente"] += 1
                continue
            posicao[alvo] = polo
        direcao = {}
        for chave, texto in (c.get("direcao_das_forcas") or {}).items():
            alvo = estrutura.ids_forcas.get(str(chave))
            texto = cf.texto(texto)
            if alvo is None or texto is None:
                cf.descartes["referencia_inexistente"] += 1
                continue
            direcao[alvo] = texto
        a_favor = cf.evidencias(c.get("evidencias_a_favor"))
        confianca = _avaliacao(c.get("confianca"), ORDINAL, "a confiança", cf)
        if not dossie.evidencia_suficiente and confianca["nivel"] != "baixa":
            confianca = {
                "nivel": "baixa",
                "justificativa": confianca["justificativa"] + AVISO_DE_CONFIANCA,
            }
        elif not dossie.evidencia_suficiente:
            confianca["justificativa"] += AVISO_DE_CONFIANCA
        try:
            cenario = CenarioProspectivo(
                papel=c["papel"],
                nome=_essencial(c.get("nome"), "o nome do cenário", cf)[:300],
                ideia=_essencial(c.get("ideia"), "a ideia do cenário", cf),
                narrativa=_essencial(c.get("narrativa"), "a narrativa", cf),
                premissas=cf.afirmacoes(c.get("premissas")),
                premissa_chave=_premissa_chave(c.get("premissa_chave"), cf),
                linha_do_tempo=marcos,
                sinais=_referencias(c.get("sinais"), ids_sinais, cf),
                implicacoes=implicacoes,
                evidencias_a_favor=a_favor,
                evidencias_contra=cf.evidencias(c.get("evidencias_contra")),
                gatilhos=[g for g in (cf.texto(x) for x in _lista(c.get("gatilhos"))) if g],
                posicao=posicao,
                direcao_das_forcas=direcao,
                plausibilidade=_avaliacao(
                    c.get("plausibilidade"), PLAUSIBILIDADE, "a plausibilidade", cf
                ),
                confianca_da_analise=confianca,
                qualidade_das_evidencias=qualidade_das_evidencias(
                    a_favor, dossie, suficiente=dossie.evidencia_suficiente
                ),
            )
        except ValidationError:
            raise ErroDeAnalise(f"o cenário {c['papel']} não passou na validação") from None
        if not cenario.evidencias_contra:
            # Regra da Iris: todo cenário traz o que pesa contra ele, com citação conferida.
            raise ErroDeAnalise(f"o cenário {c['papel']} não tem argumento contra conferido")
        r.cenarios.append(cenario)
    r.cenarios.sort(key=lambda x: x.papel)
    _logicas_diferentes(r.cenarios, estrutura.incertezas)
    r.relacoes = _relacoes(dados.get("relacoes"), estrutura, cf)
    r.leituras_teoricas = _leituras(dados.get("leituras_teoricas"), estrutura, cf)
    r.precedentes = _precedentes(dados.get("precedentes"), dossie, cf)
    r.limitacoes = [t for t in (cf.texto(x) for x in _lista(dados.get("limitacoes"))) if t]
    if sem_sinal := cenarios_sem_sinal_proprio(r.sinais):
        r.limitacoes.append(
            "Nenhum sinal a observar separa dos outros dois: "
            f"{', '.join(f'cenário {p}' for p in sem_sinal)}."
        )
    r.descartes = Counter({k: v for k, v in cf.descartes.items() if v})
    return r


def _relacoes(valor, estrutura: Estrutura, cf: _Conferidor) -> list[RelacaoProspectiva]:
    """Relações entre atores, hoje e em A/B/C (Fase 7). A inválida é descartada (conta em
    `relacao_invalida`) sem derrubar a análise; no máximo `MAX_RELACOES_DA_ANALISE`."""
    saida: list[RelacaoProspectiva] = []
    for bruta in _lista(valor):
        if len(saida) >= MAX_RELACOES_DA_ANALISE:
            cf.descartes["relacao_alem_do_limite"] += 1
            continue
        try:
            if not isinstance(bruta, dict) or not isinstance(bruta.get("cenarios"), dict):
                raise ValueError("relação sem cenários")
            de = estrutura.ids_atores.get(str(bruta.get("de")))
            para = estrutura.ids_atores.get(str(bruta.get("para")))
            if de is None or para is None:
                raise ValueError("ator que não está na estrutura")
            estados = {}
            for papel, e in bruta["cenarios"].items():
                if papel not in PAPEIS or not isinstance(e, dict):
                    continue
                texto = cf.texto(e.get("texto"), limite=300)
                if texto is None:
                    raise ValueError("estado sem texto")
                estados[papel] = EstadoDaRelacao(
                    mudanca=e.get("mudanca"), tipo=e.get("tipo") or None, texto=texto
                )
            hoje = bruta.get("hoje")
            saida.append(
                RelacaoProspectiva(
                    de=de,
                    para=para,
                    tipo=bruta.get("tipo"),
                    tema=bruta.get("tema"),
                    hoje=cf.afirmacao(hoje) if isinstance(hoje, dict) else None,
                    mecanismo=cf.texto(bruta.get("mecanismo"), limite=300) or "",
                    cenarios=estados,
                )
            )
        except (ValueError, ValidationError):
            cf.descartes["relacao_invalida"] += 1
    return saida


# ------------------------------------------------------------------ analista rival (opcional)

# A comparação mostra a diferença; quem julga é a pessoa.
ELEGE_VENCEDORA = re.compile(
    r"\bmais (?:corret|prováve|provave|convincente|sólid|precis|realista|plausíve|acertad)"
    r"|\bmelhor (?:leitura|análise|explicação)"
    r"|\b(?:primeira|segunda) leitura (?:acerta|erra|vence)",
    re.IGNORECASE,
)


def interpretar_rival(bruto: str, dossie: Dossie) -> tuple[LeituraRival, Counter]:
    dados = _json(bruto)
    cf = _Conferidor(dossie)
    leitura = _essencial(dados.get("leitura"), "a leitura", cf)
    i = dados.get("incerteza") if isinstance(dados.get("incerteza"), dict) else {}
    por_que = cf.evidencias([i.get("por_que")])
    polos = [cf.texto(p, limite=300) for p in _lista(i.get("polos"))]
    if len(polos) != 2 or not all(polos) or not por_que:
        raise ErroDeAnalise("a incerteza central precisa de dois polos e de citação conferida")
    futuros = []
    for f in _lista(dados.get("futuros")):
        f = f if isinstance(f, dict) else {}
        nome, ideia = cf.texto(f.get("nome"), limite=300), cf.texto(f.get("ideia"))
        a_favor = cf.evidencias(f.get("evidencias_a_favor"))
        contra = cf.evidencias(f.get("evidencias_contra"))
        if not (nome and ideia and a_favor and contra) or len(futuros) == 3:
            cf.descartes["futuro_do_rival_invalido"] += 1
            continue
        futuros.append(
            FuturoDoRival(
                id=f"r{len(futuros) + 1}",
                nome=nome,
                ideia=ideia,
                evidencias_a_favor=a_favor,
                evidencias_contra=contra,
            )
        )
    if not futuros:
        raise ErroDeAnalise("nenhum futuro tem citação conferida a favor e contra")
    rival = LeituraRival(
        leitura=leitura,
        incerteza=Incerteza(
            id="ri1",
            nome=_essencial(i.get("nome"), "o nome da incerteza", cf)[:300],
            pergunta=_essencial(i.get("pergunta"), "a pergunta da incerteza", cf)[:300],
            polos=(polos[0], polos[1]),
            por_que=por_que[0],
        ),
        futuros=futuros,
    )
    return rival, Counter({k: v for k, v in cf.descartes.items() if v})


def interpretar_comparacao(
    bruto: str, rival: LeituraRival, incertezas: list[Incerteza]
) -> LeituraRival:
    """A leitura rival com a comparação preenchida. Incompleta ou com vencedora, é recusada: não se
    completa por conta própria se dois futuros são ou não o mesmo."""
    dados = _json(bruto)

    def diferenca(valor) -> str:
        texto = str(valor or "").strip()[:4000]
        if not texto or not sem_probabilidade_numerica(texto):
            raise ErroDeAnalise("falta dizer a diferença, em palavras e sem probabilidade")
        if ELEGE_VENCEDORA.search(texto):
            raise ErroDeAnalise("a comparação não pode dizer qual leitura é melhor")
        return texto

    i = dados.get("incerteza")
    if not isinstance(i, dict) or i.get("igual_a") not in (None, *(x.id for x in incertezas)):
        raise ErroDeAnalise("a comparação da incerteza não aponta para uma incerteza da análise")
    itens = [f for f in _lista(dados.get("futuros")) if isinstance(f, dict)]
    por_id = {str(f.get("id")): f for f in itens}
    if len(itens) != len(por_id) or set(por_id) != {f.id for f in rival.futuros}:
        raise ErroDeAnalise("a comparação precisa de um item para cada futuro da segunda leitura")
    futuros = []
    for f in rival.futuros:
        par = por_id[f.id].get("parecido_com")
        if par not in (None, *PAPEIS):
            raise ErroDeAnalise("parecido_com precisa ser A, B, C ou null")
        futuros.append(
            f.model_copy(
                update={"parecido_com": par, "diferenca": diferenca(por_id[f.id].get("diferenca"))}
            )
        )
    return rival.model_copy(
        update={
            "comparada": True,
            "incerteza_igual_a": i.get("igual_a"),
            "diferenca_da_incerteza": diferenca(i.get("diferenca")),
            "futuros": futuros,
        }
    )
