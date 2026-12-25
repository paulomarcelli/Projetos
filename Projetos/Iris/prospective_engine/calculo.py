"""As contas da análise: que força move o sistema, onde um futuro se contradiz, para que lado os
atores puxam e que opção se sustenta nos três futuros.

Nada aqui chama modelo nem banco: entra uma `AnaliseProspectiva`, saem palavras (nunca nota nem
porcentagem). Nada é gravado: se a conta melhora, as análises guardadas melhoram junto. Análise
antiga, sem influências nem opções, sai vazia: a conta não inventa o que o motor da época não fez.

De onde vem cada conta:
- papel das forças: análise estrutural (MICMAC, Godet), influência direta e indireta, em cadeias de
  até três passos, com cada passo a mais pesando menos (como no DEMATEL);
- coerência de um futuro: balanço de impactos cruzados (CIB, Weimer-Jehle): o estado de cada força
  é comparado com o que as outras, no estado que têm naquele futuro, empurrariam;
- lado dos atores: quem quer o quê e com que capacidade (MACTOR, Godet, na forma mais simples);
- opções: teste de estresse em cada futuro (wind-tunnelling, UK Futures Toolkit);
- conferências: as regras que um bom conjunto de cenários cumpre (Schwartz; UK Futures Toolkit).

A força das influências e a capacidade dos atores vêm do modelo de linguagem, em três palavras. Por
isso cada conta é refeita com três escalas de peso (`ESCALAS`): o resultado só é dito quando as três
concordam. Se ele depende do peso escolhido, a Iris não diz nada.
"""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from typing import Literal

from prospective_engine.esquema import (
    AnaliseProspectiva,
    CenarioProspectivo,
    EstadoDaForca,
    Influencia,
    Opcao,
    PosicaoDoAtor,
)

PapelNoSistema = Literal["motriz", "ligacao", "dependente", "autonoma"]
Veredito = Literal["robusta", "ajustavel", "condicional", "aposta", "descartada"]

PAPEIS = ("A", "B", "C")
ESCALAS = ((1, 1, 1), (1, 2, 3), (1, 3, 9))
FORCA = {"fraca": 0, "media": 1, "forte": 2}
CAPACIDADE = {"limitada": 0, "influente": 1, "decisiva": 2}
DIRECAO = {"sobe": 1, "estavel": 0, "cai": -1}  # "oscila" não empurra para lado nenhum
PASSOS = 3
MINIMO_DE_FORCAS = 4
MINIMO_DE_INFLUENCIAS = 4


def _sinal(x: float) -> int:
    return (x > 1e-9) - (x < -1e-9)


def _unanime(valores: Iterable):
    """O valor em que todas as escalas concordam, ou None."""
    distintos = set(valores)
    return distintos.pop() if len(distintos) == 1 else None


# ------------------------------------------------------------------ o papel de cada força


def _influencia_total(direta: list[list[float]]) -> list[list[float]]:
    n = len(direta)
    escala = max(max(map(sum, direta)), max(sum(c) for c in zip(*direta, strict=True)))
    total, passo = [linha[:] for linha in direta], direta
    for _ in range(PASSOS - 1):
        passo = [
            [sum(passo[i][k] * direta[k][j] for k in range(n)) / escala for j in range(n)]
            for i in range(n)
        ]
        for i in range(n):
            for j in range(n):
                total[i][j] += passo[i][j]
    for i in range(n):
        total[i][i] = 0.0  # a volta sobre si mesma não é influência sobre as outras
    return total


def _classificar(total: list[list[float]]) -> list[PapelNoSistema]:
    move = [sum(linha) for linha in total]
    movida = [sum(coluna) for coluna in zip(*total, strict=True)]
    media = sum(move) / len(total)
    nomes = {
        (True, False): "motriz",
        (True, True): "ligacao",
        (False, True): "dependente",
        (False, False): "autonoma",
    }
    return [
        nomes[_sinal(a - media) >= 0, _sinal(b - media) >= 0]
        for a, b in zip(move, movida, strict=True)
    ]


def papeis_das_forcas(
    forcas: Sequence[str], influencias: Iterable[Influencia]
) -> dict[str, PapelNoSistema]:
    """motriz: move as outras e quase não é movida; ligação: move e é movida; dependente: é
    resultado das outras; autônoma: pesa pouco nas duas pontas. Força sem nenhuma ligação descrita
    fica de fora: a falta pode ser do modelo, e não do mundo."""
    lugar = {f: i for i, f in enumerate(forcas)}
    ligacoes = [x for x in influencias if x.de in lugar and x.para in lugar]
    if len(lugar) < MINIMO_DE_FORCAS or len(ligacoes) < MINIMO_DE_INFLUENCIAS:
        return {}
    leituras = []
    for escala in ESCALAS:
        direta = [[0.0] * len(lugar) for _ in lugar]
        for x in ligacoes:
            direta[lugar[x.de]][lugar[x.para]] = float(escala[FORCA[x.forca]])
        leituras.append(_classificar(_influencia_total(direta)))
    ligadas = {f for x in ligacoes for f in (x.de, x.para)}
    return {
        f: papel
        for f, i in lugar.items()
        if f in ligadas and (papel := _unanime(leitura[i] for leitura in leituras))
    }


# ------------------------------------------------------------------ a coerência de cada futuro


@dataclass(frozen=True)
class Tensao:
    """Neste futuro, a força está num estado que as outras não explicam."""

    forca: str
    estado: EstadoDaForca
    contra: tuple[str, ...]  # as que empurram para o outro lado
    para_cima: bool  # para onde elas empurram


@dataclass(frozen=True)
class Coerencia:
    conferidas: int  # forças que recebem algum empurrão neste futuro
    tensoes: tuple[Tensao, ...]


def coerencia(cenario: CenarioProspectivo, influencias: Iterable[Influencia]) -> Coerencia:
    estados = cenario.estado_das_forcas
    empurroes: dict[str, list[tuple[str, int, int]]] = {}
    for x in influencias:
        direcao = DIRECAO.get(estados.get(x.de, ""), 0)
        if direcao and x.para in estados:
            sentido = direcao if x.sentido == "reforca" else -direcao
            empurroes.setdefault(x.para, []).append((x.de, sentido, FORCA[x.forca]))
    tensoes = []
    for forca, recebidos in empurroes.items():
        estado = estados[forca]
        if estado == "oscila":
            continue
        saldo = _unanime(_sinal(sum(s * escala[f] for _, s, f in recebidos)) for escala in ESCALAS)
        if not saldo:  # equilibrado, ou depende do peso
            continue
        if estado == "estavel":
            # Parada sob um empurrão fraco é o normal; estranho é não se mexer com um forte (ou
            # dois), todos para o mesmo lado.
            sozinhos = all(s == saldo for _, s, _ in recebidos)
            tenso = sozinhos and sum(ESCALAS[1][f] for _, _, f in recebidos) >= 3
        else:
            tenso = saldo == -DIRECAO[estado]
        if tenso:
            contra = tuple(f for f, s, _ in recebidos if s == saldo)
            tensoes.append(Tensao(forca, estado, contra, saldo > 0))
    return Coerencia(len(empurroes), tuple(tensoes))


def _lista(nomes: Sequence[str]) -> str:
    citados = [f"“{n}”" for n in nomes]
    return citados[0] if len(citados) == 1 else f"{', '.join(citados[:-1])} e {citados[-1]}"


def frase_da_tensao(t: Tensao, nomes: dict[str, str]) -> str:
    verbo = {"sobe": "sobe", "cai": "cai", "estavel": "fica estável"}[t.estado]
    empurra = "empurre" if len(t.contra) == 1 else "empurrem"
    return (
        f"“{nomes[t.forca]}” {verbo} neste futuro, embora {_lista([nomes[f] for f in t.contra])} "
        f"{empurra} para {'cima' if t.para_cima else 'baixo'}."
    )


def tendencias_firmes(analise: AnaliseProspectiva) -> dict[str, EstadoDaForca]:
    """O que se move igual nos três futuros: os "elementos predeterminados" de Schwartz. É o que
    dá para planejar sem saber qual futuro vem."""
    if len(analise.cenarios) != 3:
        return {}
    saida = {}
    for f in analise.forcas:
        estado = _unanime(c.estado_das_forcas.get(f.id) for c in analise.cenarios)
        if estado and estado != "oscila":
            saida[f.id] = estado
    return saida


# ------------------------------------------------------------------ atores


@dataclass(frozen=True)
class Balanco:
    """Para que lado de uma incerteza pesam os atores. `lado` vazio: equilíbrio."""

    lado: Literal[0, 1] | None
    sem_lado: tuple[str, ...]  # têm capacidade decisiva e ainda não escolheram


def balancos(posicoes: Iterable[PosicaoDoAtor]) -> dict[str, Balanco]:
    """Só com dois atores ou mais de lado definido: um sozinho não faz balança."""
    por_incerteza: dict[str, list[PosicaoDoAtor]] = {}
    for p in posicoes:
        por_incerteza.setdefault(p.incerteza, []).append(p)
    saida = {}
    for incerteza, lista in por_incerteza.items():
        definidos = [p for p in lista if p.polo is not None]
        if len(definidos) < 2:
            continue
        saldo = _unanime(
            _sinal(sum((2 * p.polo - 1) * escala[CAPACIDADE[p.capacidade]] for p in definidos))
            for escala in ESCALAS
        )
        saida[incerteza] = Balanco(
            lado=None if not saldo else (1 if saldo > 0 else 0),
            sem_lado=tuple(p.ator for p in lista if p.polo is None and p.capacidade == "decisiva"),
        )
    return saida


# ------------------------------------------------------------------ opções


def veredito(opcao: Opcao) -> Veredito:
    """robusta: funciona nos três futuros; ajustável: nos três, com mudanças; condicional: falha em
    um; aposta: só se sustenta em um; descartada: em nenhum."""
    resultados = [opcao.cenarios[p].resultado for p in PAPEIS]
    falhas = resultados.count("falha")
    if falhas:
        return ("condicional", "aposta", "descartada")[falhas - 1]
    return "ajustavel" if "ajuste" in resultados else "robusta"


# ------------------------------------------------------------------ conferências do método


@dataclass(frozen=True)
class Conferencia:
    texto: str
    ok: bool


def _critica(analise: AnaliseProspectiva) -> list[Conferencia]:
    """As incertezas críticas saem de forças que pesam na resposta e cuja evolução é incerta?"""
    forcas = {f.id: f for f in analise.forcas if f.impacto and f.incerteza}
    ligadas = [i for i in analise.incertezas if any(f in forcas for f in i.forcas)]
    if not ligadas:
        return []

    def pesa(ident: str) -> bool:
        f = forcas.get(ident)
        return (
            f is not None
            and "alta" in (f.impacto, f.incerteza)
            and "baixa"
            not in (
                f.impacto,
                f.incerteza,
            )
        )

    saida = [
        Conferencia(
            f"A incerteza “{i.nome}” não sai de uma força de alto impacto e evolução incerta.",
            False,
        )
        for i in ligadas
        if not any(pesa(f) for f in i.forcas)
    ]
    cobertas = {f for i in analise.incertezas for f in i.forcas}
    soltas = [
        f.nome
        for f in forcas.values()
        if f.impacto == f.incerteza == "alta" and f.id not in cobertas
    ]
    if soltas:
        tem = (
            "tem alto impacto e evolução incerta"
            if len(soltas) == 1
            else ("têm alto impacto e evolução incerta")
        )
        saida.append(
            Conferencia(f"{_lista(soltas)} {tem}, e nenhuma incerteza crítica trata disso.", False)
        )
    return saida or [
        Conferencia(
            "As incertezas críticas saem de forças que pesam na resposta e têm rumo incerto.", True
        )
    ]


def _eixos(analise: AnaliseProspectiva) -> list[Conferencia]:
    """Os dois eixos precisam ser independentes: senão, dois dos quatro futuros não existem."""
    if len(analise.incertezas) < 2 or not analise.influencias:
        return []
    um, outro = (set(i.forcas) for i in analise.incertezas[:2])
    if not um or not outro:
        return []
    nomes = {f.id: f.nome for f in analise.forcas}
    if comuns := um & outro:
        texto = f"Os dois eixos saem da mesma força: {_lista([nomes[f] for f in sorted(comuns)])}."
        return [Conferencia(f"{texto} Mexer em um mexe no outro.", False)]
    for x in analise.influencias:
        if x.forca != "fraca" and {x.de, x.para} & um and {x.de, x.para} & outro:
            return [
                Conferencia(
                    f"Os dois eixos se tocam: “{nomes[x.de]}” age sobre “{nomes[x.para]}”. Mexer "
                    "em um mexe no outro.",
                    False,
                )
            ]
    return [Conferencia("Os dois eixos são independentes: um não decide o outro.", True)]


def _coerentes(analise: AnaliseProspectiva) -> list[Conferencia]:
    contas = {c.papel: coerencia(c, analise.influencias) for c in analise.cenarios}
    if not any(x.conferidas for x in contas.values()):
        return []
    tensos = [p for p, x in contas.items() if x.tensoes]
    if not tensos:
        return [
            Conferencia("Nenhum dos três futuros contradiz as influências entre as forças.", True)
        ]
    quais = " e ".join(filter(None, [", ".join(tensos[:-1]), tensos[-1]]))
    plural = "Os futuros" if len(tensos) > 1 else "O futuro"
    verbo = "vão" if len(tensos) > 1 else "vai"
    return [
        Conferencia(
            f"{plural} {quais} {verbo} contra parte das influências entre as forças. A página do "
            "futuro diz onde.",
            False,
        )
    ]


def _testadas(analise: AnaliseProspectiva) -> list[Conferencia]:
    if len(analise.opcoes) < 2:
        return []
    if all(veredito(o) == "robusta" for o in analise.opcoes):
        return [
            Conferencia(
                "Todas as opções funcionam nos três futuros: o teste não separou nenhuma. Leia "
                "com cuidado.",
                False,
            )
        ]
    return [Conferencia("O teste separou as opções: nem todas aguentam os três futuros.", True)]


def conferencias(analise: AnaliseProspectiva) -> list[Conferencia]:
    """O que a Iris conferiu sozinha no conjunto dos cenários. Só entra o que deu para conferir."""
    return [
        *_critica(analise),
        *_eixos(analise),
        *_coerentes(analise),
        *_testadas(analise),
    ]
