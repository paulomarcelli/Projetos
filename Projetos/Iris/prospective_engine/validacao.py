"""Conferência da resposta do modelo, etapa por etapa: o modelo pode errar, a análise não.

Regras (o que não passa é descartado e contado em `descartes`, ou vira `ErroDeAnalise` quando
falta o essencial):
- citação: `ref` precisa existir no dossiê (T ou G; sinal não se cita) e o texto citado precisa
  estar no item (`evidencia_no_texto`: ignora acento, caixa, aspas e espaços). Citação ruim sai;
- afirmação: tipo `fato`, `inferencia` ou `hipotese`; fato sem citação conferida sai; texto com
  probabilidade em número sai. O modelo erra a forma mais que o conteúdo, e por isso forma errada
  não apaga a afirmação: texto solto vira inferência sem citação, e um tipo que não existe vira
  hipótese, o mais fraco dos três. Acento, caixa, sinônimo do nível ("média") e ano ou lista
  escritos em texto também não: recusar a etapa dos cenários por isso é pagá-la de novo;
- o que a frase diz ter vindo de notícia recente (que não se cita) não fica com a citação de um
  documento sobre outra coisa: é hipótese sem citação;
- fato sem prova que é parte de um item (a descrição da força, o porquê da incerteza, o problema)
  vira inferência, e a tela diz isso: tirá-lo levaria o item e tudo o que aponta para ele;
- palavra de dentro do motor ("dossiê") não chega a quem lê, a não ser que a pergunta ou uma fonte
  fale de um dossiê;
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
  semelhanças e diferenças. Acontecimento deste mesmo caso não é precedente dele;
- força: as incertezas saem delas. Sem nenhuma válida, a estrutura é recusada e a etapa barata
  tenta de novo, antes da cara;
- acontecimento com data: fato com citação conferida, e a data só vai até onde a fonte vai
  (`datas.conferir`): sem o dia no texto, fica o mês; sem o ano nem a data da publicação, sai. Já
  ocorreu ou está marcado: decide a data, não o modelo; compromisso vencido sem desfecho sai;
- influência entre forças, posição de ator, opção e curinga incompletos ou repetidos saem;
- premissa-chave, nível de análise, impacto ou incerteza que faltam não derrubam nada: o campo
  fica vazio.

Qualidade da evidência por regra (não é opinião do modelo nem probabilidade), pelas VOZES
independentes com citação conferida a favor do cenário (`vozes.py`: três matérias do mesmo jornal,
ou a mesma nota de agência em três jornais, são uma voz): alta com 3 ou mais E a busca achou
evidência suficiente; moderada com 2 ou mais; baixa no resto. Com evidência insuficiente, a
confiança da análise fica limitada a "baixa".
"""

from __future__ import annotations

import json
import re
from collections import Counter
from dataclasses import dataclass, field
from datetime import UTC, datetime
from itertools import combinations
from typing import get_args

from pydantic import ValidationError

from graphrag.normalizacao import evidencia_no_texto, normalizar
from prospective_engine import datas
from prospective_engine.dossie import Dossie, vozes_independentes
from prospective_engine.esquema import (
    MAX_OPCOES,
    MAX_PRECEDENTES,
    MAX_RELACOES_DA_ANALISE,
    Acontecimento,
    Afirmacao,
    Ator,
    CenarioProspectivo,
    Citacao,
    Curinga,
    EstadoDaRelacao,
    Forca,
    FuturoDoRival,
    Implicacao,
    Incerteza,
    Influencia,
    LeituraRival,
    LeituraTeorica,
    Marco,
    Opcao,
    PosicaoDoAtor,
    Precedente,
    PremissaChave,
    ProvaDaOpcao,
    RelacaoProspectiva,
    SinalAObservar,
    TipoDaRelacao,
)
from shared.esquemas import Avaliacao, Horizonte, sem_probabilidade_numerica
from shared.geografia import detectar_paises, iso3_valido, paises, so_paises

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
# O modelo às vezes concorda com o substantivo ("impacto alto") ou diz "média".
SINONIMOS_DO_ORDINAL = {
    "baixo": "baixa",
    "moderado": "moderada",
    "medio": "moderada",
    "media": "moderada",
    "alto": "alta",
}
SENTIDOS = ("reforca", "freia")
FORCAS_DA_INFLUENCIA = ("fraca", "media", "forte")
CAPACIDADES = ("decisiva", "influente", "limitada")
RESULTADOS = ("funciona", "ajuste", "falha")
TIPOS_DE_RELACAO = get_args(TipoDaRelacao)
PLAUSIBILIDADE = ("baixa", "baixa a moderada", "moderada", "moderada a alta", "alta")
PAPEIS = ("A", "B", "C")
LIMITE_DE_ITENS = 12
# "O dossiê é magro": quem lê a análise não sabe que o material foi entregue assim ao modelo.
DOSSIE = re.compile(r"\b(d)ossi[êe](s?)\b", re.IGNORECASE)
# "gira(m)", "ator(es)": o modelo hesitou no plural. Só depois de minúscula: "artigo 5(a)" fica.
PLURAL_NA_DUVIDA = re.compile(r"(?<=[a-zà-ü])\((?:m|s|es|is)\)")
# "As notícias de 30/12 indicam…", "Segundo a mesma notícia recente, …"
ABRE_COM_A_NOTICIA = re.compile(
    r"\W*(?:(?:segundo|conforme)\s+)?(?:(?:as?|umas?|outras?)\s+)?(?:mesmas?\s+)?not[íi]cias?\b",
    re.IGNORECASE,
)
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


def _lista(valor, limite: int = LIMITE_DE_ITENS) -> list:
    return valor[:limite] if isinstance(valor, list) else []


def _dicionario(valor) -> dict:
    return valor if isinstance(valor, dict) else {}


def _escolha(valor, opcoes) -> str | None:
    """A opção que o modelo escolheu, sem ligar para acento e caixa: "Estável", "média"."""
    dito = normalizar(str(valor or ""))
    return dito if dito in opcoes else None


def _nivel(valor, niveis=ORDINAL) -> str | None:
    palavras = normalizar(str(valor or "")).split()
    return _escolha(" ".join(SINONIMOS_DO_ORDINAL.get(p, p) for p in palavras), niveis)


def _varios(valor) -> list:
    """A lista, ou os itens de uma lista escrita em texto: "A, C", "A e C"."""
    if isinstance(valor, str):
        return [x for x in re.split(r"[,;]|\se\s", valor) if x.strip()]
    return _lista(valor)


def _ano(valor) -> int | None:
    achado = re.fullmatch(r"(\d{4})(?:-\d{2}){0,2}", str(valor).strip())
    return int(achado[1]) if achado else None


def _tipo_do_futuro(valor, cf: _Conferidor) -> str:
    """No futuro não há fato: vira inferência. O que não é um dos três tipos é hipótese."""
    dito = _escolha(valor, TIPOS)
    if dito in ("inferencia", "hipotese"):
        return dito
    cf.descartes["tipo_corrigido"] += 1
    return "inferencia" if dito == "fato" else "hipotese"


def _polo(valor) -> int | None:
    """0, 1 ou None; qualquer outra coisa é `ValueError`. Aceita "0" e "1" em texto."""
    if valor is None or valor == "null":
        return None
    if isinstance(valor, bool) or str(valor) not in ("0", "1"):
        raise ValueError("polo fora de 0, 1 ou null")
    return int(valor)


class _Conferidor:
    def __init__(self, dossie: Dossie) -> None:
        self.dossie = dossie
        self.descartes: Counter = Counter()
        # "dossier" em inglês, francês ou espanhol também conta: o modelo traduziria como "dossiê".
        itens = dossie.trechos + dossie.relacoes + dossie.noticias
        do_caso = [dossie.delimitacao.pergunta, dossie.delimitacao.objetivo or ""]
        do_caso += [f"{i.titulo} {getattr(i, 'texto', '')}" for i in itens]
        self._ha_dossie_no_caso = any("dossi" in texto.casefold() for texto in do_caso)

    def _legivel(self, texto: str) -> str:
        texto = PLURAL_NA_DUVIDA.sub("", texto)
        if self._ha_dossie_no_caso:
            return texto

        def material(m: re.Match) -> str:
            dito = "materiais reunidos" if m[2] else "material reunido"
            return dito.capitalize() if m[1] == "D" else dito

        return DOSSIE.sub(material, texto)

    def texto(self, valor, *, limite: int = 4000) -> str | None:
        texto = str(valor).strip() if isinstance(valor, str | int | float) else ""
        if not texto:
            return None
        if not sem_probabilidade_numerica(texto):
            self.descartes["probabilidade_numerica"] += 1
            return None
        return self._legivel(texto)[:limite]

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
                    ref=item.ref,
                    fonte_id=item.fonte_id,
                    chunk_id=item.chunk_id,
                    pagina=item.pagina,
                    citacao=citado,
                )
            )
        return saida

    def _emprestada(self, texto: str, citacoes: list[Citacao]) -> bool:
        """A frase diz que vem da notícia recente e cita um documento, que fala de outra coisa."""
        return bool(
            citacoes
            and self.dossie.noticias
            and ABRE_COM_A_NOTICIA.match(texto)
            and not any(self.dossie.item(c.ref).tipo_da_fonte == "noticia" for c in citacoes)
        )

    def afirmacao(self, valor, *, parte: bool = False) -> Afirmacao | None:
        """`parte`: a afirmação é um pedaço de outro item (a descrição da força, o porquê da
        incerteza). Fato sem prova ali vira inferência, porque tirá-lo levaria o item inteiro."""
        if isinstance(valor, str):
            valor, dito, tipo = {"texto": valor}, None, "inferencia"
        elif isinstance(valor, dict):
            dito = _escolha(valor.get("tipo"), TIPOS)
            tipo = dito or "hipotese"
        else:
            self.descartes["afirmacao_invalida"] += 1
            return None
        texto = self.texto(valor.get("texto"))
        if texto is None:
            if sem_probabilidade_numerica(str(valor.get("texto") or "")):
                self.descartes["afirmacao_invalida"] += 1  # vazia (probabilidade já contou)
            return None
        citacoes = self.citacoes(valor.get("citacoes"))
        if self._emprestada(texto, citacoes):
            self.descartes["citacao_emprestada"] += len(citacoes)
            citacoes, tipo = [], "hipotese"
        if tipo == "fato" and not citacoes:
            if not parte:
                self.descartes["fato_sem_citacao"] += 1
                return None
            tipo = "inferencia"
        if tipo != dito:
            self.descartes["tipo_corrigido"] += 1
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
    acontecimentos: list[Acontecimento] = field(default_factory=list)
    atores: list[Ator] = field(default_factory=list)
    forcas: list[Forca] = field(default_factory=list)
    influencias: list[Influencia] = field(default_factory=list)
    incertezas: list[Incerteza] = field(default_factory=list)
    posicoes: list[PosicaoDoAtor] = field(default_factory=list)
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
                {
                    "id": f.id,
                    "nome": f.nome,
                    "descricao": af(f.descricao),
                    "tendencia": f.tendencia,
                    "impacto": f.impacto,
                    "incerteza": f.incerteza,
                }
                for f in self.forcas
            ],
            # Sem o "como": o modelo precisa da ligação, e cada palavra aqui custa.
            "influencias": [
                f"{x.de} {'reforça' if x.sentido == 'reforca' else 'freia'} {x.para} ({x.forca})"
                for x in self.influencias
            ],
            "incertezas": [
                {
                    "id": i.id,
                    "nome": i.nome,
                    "pergunta": i.pergunta,
                    "polos": list(i.polos),
                    "forcas": i.forcas,
                }
                for i in self.incertezas
            ],
            "posicoes": [
                {
                    "ator": p.ator,
                    "incerteza": p.incerteza,
                    "polo": p.polo,
                    "capacidade": p.capacidade,
                }
                for p in self.posicoes
            ],
            "calendario": [
                {"data": a.data, "texto": a.texto} for a in self.acontecimentos if a.agendado
            ],
        }
        return json.dumps(dados, ensure_ascii=False)


def _depois_de_dois_pontos(texto: str) -> str:
    """ "Membros permanentes; ..." → "membros permanentes; ...". Sigla e nome próprio ficam."""
    primeira, _, resto = texto.partition(" ")
    if not primeira[1:].islower() or resto[:1].isupper() or detectar_paises(primeira):
        return texto
    return texto[0].lower() + texto[1:]


def _registrar_id(mapa: dict[str, str], bruto, prefixo: str) -> str:
    """Id canônico (a1, f1, i1, s1). Estrutura: só o canônico, porque a etapa 2 recebe a estrutura
    já com ele. Sinais: o id que o modelo deu na mesma resposta aponta para o canônico (sem
    misturar os dois no mesmo mapa, para "s2" do modelo não colidir com o "s2" canônico)."""
    canonico = f"{prefixo}{len(set(mapa.values())) + 1}"
    mapa[str(bruto) if bruto is not None else canonico] = canonico
    return canonico


def _influencias(valor, do_modelo: dict[str, str], cf: _Conferidor) -> list[Influencia]:
    saida: dict[tuple[str, str], Influencia] = {}
    for item in _lista(valor):
        item = _dicionario(item)
        de, para = do_modelo.get(str(item.get("de"))), do_modelo.get(str(item.get("para")))
        como = cf.texto(item.get("como"), limite=300)
        sentido = _escolha(item.get("sentido"), SENTIDOS)
        forca = _escolha(item.get("forca"), FORCAS_DA_INFLUENCIA)
        if not (de and para and como and sentido and forca) or de == para or (de, para) in saida:
            cf.descartes["influencia_invalida"] += 1
            continue
        saida[de, para] = Influencia(de=de, para=para, sentido=sentido, forca=forca, como=como)
    return list(saida.values())


def _posicoes(
    valor, atores: dict[str, list[str]], incertezas: dict[str, str], cf: _Conferidor
) -> list[PosicaoDoAtor]:
    saida: dict[tuple[str, str], PosicaoDoAtor] = {}
    itens = [_dicionario(item) for item in _lista(valor)]
    # sem ator conhecido, passa uma vez com None e conta como inválida
    for item, ator in ((i, a) for i in itens for a in atores.get(str(i.get("ator")), [None])):
        incerteza = incertezas.get(str(item.get("incerteza")))
        por_que = cf.texto(item.get("por_que"), limite=300)
        capacidade = _escolha(item.get("capacidade"), CAPACIDADES)
        try:
            polo = _polo(item.get("polo"))
        except ValueError:
            por_que = None
        if not (ator and incerteza and por_que and capacidade) or (ator, incerteza) in saida:
            cf.descartes["posicao_invalida"] += 1
            continue
        saida[ator, incerteza] = PosicaoDoAtor(
            ator=ator,
            incerteza=incerteza,
            polo=polo,
            capacidade=capacidade,
            por_que=por_que,
        )
    return list(saida.values())


def _acontecimentos(valor, dossie: Dossie, hoje: datetime, cf: _Conferidor) -> list[Acontecimento]:
    """Os que já ocorreram e os marcados, em ordem de data. Quem decide é a data conferida."""
    saida: dict[tuple[str, str], Acontecimento] = {}
    for item in _lista(valor):
        item = _dicionario(item)
        texto = cf.texto(item.get("texto"))
        citacoes = cf.citacoes(item.get("citacoes"))
        if texto is None or not citacoes:
            cf.descartes["acontecimento_invalido"] += 1
            continue
        if a := _acontecimento(item, texto, citacoes, dossie, hoje, cf):
            saida.setdefault((a.data, a.texto), a)
    return sorted(saida.values(), key=lambda a: a.data)


def _acontecimento(
    item: dict, texto: str, citacoes: list[Citacao], dossie: Dossie, hoje: datetime, cf: _Conferidor
) -> Acontecimento | None:
    """O fato com a data que a fonte confirma; sem ela, ou fora do horizonte, nada."""
    fontes = [dossie.item(c.ref) for c in citacoes]
    data = datas.conferir(item.get("data"), [(f.texto, f.data) for f in fontes])
    if data is None:
        cf.descartes["data_sem_conferencia"] += 1
        return None
    publicada = max((f.data for f in fontes if f.data), default=None)
    quando = datas.situar(data, publicada, hoje, agendado=item.get("agendado") is True)
    if quando is None or data.ano > dossie.delimitacao.horizonte.fim:
        cf.descartes["acontecimento_invalido"] += 1
        return None
    return Acontecimento(
        data=data.iso, texto=texto, agendado=quando == "agendado", citacoes=citacoes
    )


def _atores(valor, e: Estrutura, cf: _Conferidor) -> dict[str, list[str]]:
    """Preenche `e.atores`. Devolve o id que o modelo deu → os canônicos (mais de um quando ele
    juntou países num ator só)."""
    do_modelo: dict[str, list[str]] = {}
    atores = _lista(valor)
    paises_de_cada = [so_paises(str(_dicionario(a).get("nome") or "")) for a in atores]
    sozinhos = {codigos[0] for codigos in paises_de_cada if len(codigos) == 1}
    for item, codigos in zip(atores, paises_de_cada, strict=True):
        nome = cf.texto(item.get("nome"), limite=300) if isinstance(item, dict) else None
        papel = cf.texto(item.get("papel")) if isinstance(item, dict) else None
        tipo = _escolha(item.get("tipo"), TIPOS_DE_ATOR) if isinstance(item, dict) else None
        if not (nome and papel and tipo):
            cf.descartes["ator_invalido"] += 1
            continue
        if len(codigos) > 1:
            # "Reino Unido e França" num ator só não tem código, e os dois sumiriam do mapa.
            papel = f"{nome}: {_depois_de_dois_pontos(papel)}"
            tipo = "estado"
            separados = [(paises()[c].nome_pt, c) for c in codigos if c not in sozinhos]
        else:
            iso3 = str(item.get("iso3") or "").strip().upper()
            if not iso3_valido(iso3):
                iso3 = codigos[0] if codigos and tipo == "estado" else None
            separados = [(nome, iso3)]
        interesses = cf.afirmacoes(item.get("interesses"))
        ids = []
        for nome, iso3 in separados:
            ids.append(_registrar_id(e.ids_atores, None, "a"))
            e.atores.append(
                Ator(
                    id=ids[-1], nome=nome, tipo=tipo, iso3=iso3, papel=papel, interesses=interesses
                )
            )
        do_modelo.setdefault(str(item.get("id")), ids)
    return do_modelo


def _forcas(valor, e: Estrutura, cf: _Conferidor, *, exige_importancia: bool = True) -> dict:
    """Preenche `e.forcas`. Devolve o id que o modelo deu → o canônico."""
    do_modelo: dict[str, str] = {}
    for item in _lista(valor):
        if not isinstance(item, dict):
            cf.descartes["forca_invalida"] += 1
            continue
        nome = cf.texto(item.get("nome"), limite=300)
        descricao = cf.afirmacao(item.get("descricao"), parte=True)
        importa = cf.texto(item.get("por_que_importa"))
        if not (nome and descricao and (importa or not exige_importancia)):
            cf.descartes["forca_invalida"] += 1
            continue
        e.forcas.append(
            Forca(
                id=_registrar_id(e.ids_forcas, None, "f"),
                nome=nome,
                descricao=descricao,
                por_que_importa=importa,
                tendencia=_escolha(item.get("tendencia"), TENDENCIAS),
                nivel=_escolha(item.get("nivel"), NIVEIS_DE_ANALISE),
                impacto=_nivel(item.get("impacto")),
                incerteza=_nivel(item.get("incerteza")),
            )
        )
        do_modelo.setdefault(str(item.get("id")), e.forcas[-1].id)
    if not e.forcas:
        campos = "nome, descrição e por que importa" if exige_importancia else "nome e descrição"
        raise ErroDeAnalise(f"a estrutura não trouxe nenhuma força válida (com {campos})")
    return do_modelo


def _incertezas(valor, e: Estrutura, forcas: dict[str, str], cf: _Conferidor) -> dict[str, str]:
    """Preenche `e.incertezas`. Devolve o id que o modelo deu → o canônico."""
    do_modelo: dict[str, str] = {}
    for item in _lista(valor)[:3]:
        if not isinstance(item, dict):
            cf.descartes["incerteza_invalida"] += 1
            continue
        nome = cf.texto(item.get("nome"), limite=300)
        pergunta = cf.texto(item.get("pergunta"), limite=300)
        polos = [cf.texto(p, limite=300) for p in _lista(item.get("polos"))]
        por_que = cf.afirmacao(item.get("por_que"), parte=True)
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
                forcas=_referencias(item.get("forcas"), forcas, cf),
            )
        )
        do_modelo.setdefault(str(item.get("id")), e.incertezas[-1].id)
    if not e.incertezas:
        raise ErroDeAnalise("a estrutura não trouxe nenhuma incerteza crítica válida")
    return do_modelo


def interpretar_estrutura(bruto: str, dossie: Dossie, *, hoje: datetime | None = None) -> Estrutura:
    dados = _json(bruto)
    cf = _Conferidor(dossie)
    e = Estrutura(sintese=_essencial(dados.get("sintese"), "a síntese", cf))
    if dados.get("problema"):
        e.problema = cf.afirmacao(dados["problema"], parte=True)
    if dados.get("relevancia"):
        e.relevancia = cf.afirmacao(dados["relevancia"], parte=True)
    e.conjuntura = cf.afirmacoes(dados.get("conjuntura"))
    e.acontecimentos = _acontecimentos(
        dados.get("acontecimentos"), dossie, hoje or datetime.now(UTC), cf
    )
    # Nesta resposta, influências, incertezas e posições usam os ids que o modelo deu. Se um item
    # sai, os canônicos andam: por isso o mapa do modelo é outro, e só vale aqui.
    atores_do_modelo = _atores(dados.get("atores"), e, cf)
    forcas_do_modelo = _forcas(dados.get("forcas"), e, cf)
    incertezas_do_modelo = _incertezas(dados.get("incertezas"), e, forcas_do_modelo, cf)
    e.influencias = _influencias(dados.get("influencias"), forcas_do_modelo, cf)
    e.posicoes = _posicoes(dados.get("posicoes"), atores_do_modelo, incertezas_do_modelo, cf)
    e.descartes = Counter({k: v for k, v in cf.descartes.items() if v})
    return e


# ------------------------------------------------------------------ etapa 2: cenários


@dataclass
class Cenarios:
    sintese: str = ""  # só na análise enxuta, em que a resposta sai junto com os futuros
    premissas_comuns: list[Afirmacao] = field(default_factory=list)
    sinais: list[SinalAObservar] = field(default_factory=list)
    cenarios: list[CenarioProspectivo] = field(default_factory=list)
    limitacoes: list[str] = field(default_factory=list)
    relacoes: list[RelacaoProspectiva] = field(default_factory=list)
    leituras_teoricas: list[LeituraTeorica] = field(default_factory=list)
    precedentes: list[Precedente] = field(default_factory=list)
    opcoes: list[Opcao] = field(default_factory=list)
    curinga: Curinga | None = None
    descartes: Counter = field(default_factory=Counter)


def qualidade_das_evidencias(
    afirmacoes: list[Afirmacao], dossie: Dossie, *, suficiente: bool
) -> Avaliacao:
    refs = dict.fromkeys(c.ref for a in afirmacoes for c in a.citacoes)
    itens = [i for i in map(dossie.item, refs) if i is not None]
    fontes = {i.fonte_id or i.ref for i in itens}
    n = vozes_independentes(itens)
    if n >= 3 and suficiente:
        nivel = "alta"
    elif n >= 2:
        nivel = "moderada"
    else:
        nivel = "baixa"
    base = "a busca achou evidência suficiente para a pergunta"
    if not suficiente:
        base = dossie.o_que_falta() or "a busca não achou evidência suficiente para a pergunta"
    plural = "veículo independente sustenta" if n == 1 else "veículos independentes sustentam"
    textos = f"{len(fontes)} {'texto' if len(fontes) == 1 else 'textos'}"
    return Avaliacao(
        nivel=nivel,
        justificativa=(f"{n} {plural} o cenário com citação conferida ({textos}); {base}."),
    )


def _referencias(valores, mapa: dict[str, str], cf: _Conferidor) -> list[str]:
    saida = []
    for v in _varios(valores):
        alvo = mapa.get(str(v).strip())
        if alvo is None:
            cf.descartes["referencia_inexistente"] += 1
        elif alvo not in saida:
            saida.append(alvo)
    return saida


def _papeis(valores) -> list[str]:
    ditos = {str(v).strip().upper() for v in _varios(valores)}
    return [p for p in PAPEIS if p in ditos]


def _avaliacao(valor, niveis, nome: str, cf: _Conferidor) -> dict:
    nivel = _nivel(valor.get("nivel"), niveis) if isinstance(valor, dict) else None
    if nivel is None:
        raise ErroDeAnalise(f"{nome} fora dos níveis em palavras")
    return {
        "nivel": nivel,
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


def _aviso_sem_sinal(sinais: list[SinalAObservar]) -> list[str]:
    sem_sinal = cenarios_sem_sinal_proprio(sinais)
    if not sem_sinal:
        return []
    quais = ", ".join(f"cenário {p}" for p in sem_sinal)
    return [f"Nenhum sinal a observar separa dos outros dois: {quais}."]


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
        # "Institucionalismo liberal" é como o prompt a explica.
        dita = normalizar(str(item.get("teoria") or "")) if isinstance(item, dict) else ""
        teoria = next((t for t in TEORIAS if dita.startswith(t)), None)
        if teoria is None or teoria in saida:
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


def _do_proprio_caso(ano: int, texto: str, acontecimentos: list[Acontecimento]) -> bool:
    """O mesmo ano e quase as mesmas palavras de um acontecimento deste caso."""
    dito = _palavras(texto)
    for a in acontecimentos:
        outro = _palavras(a.texto)
        if a.data[:4] == str(ano) and len(dito & outro) >= 0.6 * min(len(dito), len(outro)):
            return True
    return False


def _precedentes(valor, dossie: Dossie, estrutura: Estrutura, cf: _Conferidor) -> list[Precedente]:
    saida: list[Precedente] = []
    for item in _lista(valor):
        if not isinstance(item, dict) or len(saida) >= MAX_PRECEDENTES:
            cf.descartes["precedente_invalido"] += 1
            continue
        caso = cf.texto(item.get("caso"), limite=300)
        houve = cf.afirmacao(item.get("o_que_houve"))
        iguais, diferentes = cf.texto(item.get("semelhancas")), cf.texto(item.get("diferencas"))
        ano = _ano(item.get("ano"))
        no_texto = (
            houve is not None
            and ano is not None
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
        if _do_proprio_caso(ano, houve.texto, estrutura.acontecimentos):
            cf.descartes["precedente_do_proprio_caso"] += 1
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


def _opcoes(valor, estrutura: Estrutura, cf: _Conferidor) -> list[Opcao]:
    saida: list[Opcao] = []
    for item in _lista(valor):
        item = _dicionario(item)
        if len(saida) >= MAX_OPCOES:
            cf.descartes["opcao_invalida"] += 1
            continue
        nome, descricao = cf.texto(item.get("nome"), limite=300), cf.texto(item.get("descricao"))
        provas = {}
        for papel in PAPEIS:
            prova = _dicionario(_dicionario(item.get("cenarios")).get(papel))
            por_que = cf.texto(prova.get("por_que"), limite=300)
            resultado = _escolha(prova.get("resultado"), RESULTADOS)
            if por_que and resultado:
                provas[papel] = ProvaDaOpcao(resultado=resultado, por_que=por_que)
        if not (nome and descricao) or len(provas) != 3:
            cf.descartes["opcao_invalida"] += 1
            continue
        saida.append(
            Opcao(
                id=f"o{len(saida) + 1}",
                nome=nome,
                descricao=descricao,
                quem=estrutura.ids_atores.get(str(item.get("quem"))),
                cenarios=provas,
            )
        )
    return saida


def _palavras(texto: str) -> set[str]:
    return set(re.findall(r"\w{4,}", texto.casefold()))


def _curinga(valor, cenarios: list[CenarioProspectivo], cf: _Conferidor) -> Curinga | None:
    if not isinstance(valor, dict):
        return None
    evento = cf.texto(valor.get("evento"), limite=300)
    como, mudaria = cf.texto(valor.get("como")), cf.texto(valor.get("o_que_mudaria"))
    sinal = cf.texto(valor.get("primeiro_sinal"), limite=300)
    # Um curinga que repete um dos futuros não é curinga.
    dito = _palavras(evento or "")
    repete = dito and any(
        len(dito & _palavras(f"{c.nome} {c.ideia}")) / len(dito) >= 0.8 for c in cenarios
    )
    if not (evento and como and sinal and mudaria) or repete:
        cf.descartes["curinga_invalido"] += 1
        return None
    return Curinga(evento=evento, como=como, primeiro_sinal=sinal, o_que_mudaria=mudaria)


def _um_de_cada_papel(valor) -> list[dict]:
    brutos = [
        c | {"papel": str(c.get("papel")).strip().upper()}
        for c in _lista(valor)
        if isinstance(c, dict)
    ]
    if sorted(c["papel"] for c in brutos) != list(PAPEIS):
        raise ErroDeAnalise("os cenários precisam ser A, B e C, uma vez cada")
    return brutos


def _posicao_nas_incertezas(valor, estrutura: Estrutura, cf: _Conferidor) -> dict[str, int | None]:
    posicao = {}
    for chave, polo in _dicionario(valor).items():
        alvo = estrutura.ids_incertezas.get(str(chave))
        try:
            polo = _polo(polo)
        except ValueError:
            alvo = None
        if alvo is None:
            cf.descartes["referencia_inexistente"] += 1
            continue
        posicao[alvo] = polo
    return posicao


CAMPOS_DO_SINAL = ("sinal", "leitura", "onde_acompanhar", "quando", "nao_ocorreu")


def _sinais(
    valor,
    estrutura: Estrutura,
    horizonte: Horizonte,
    cf: _Conferidor,
    *,
    exigidos: tuple[str, ...] = CAMPOS_DO_SINAL,
) -> tuple[list[SinalAObservar], dict[str, str]]:
    """Os sinais e o id que o modelo deu → o canônico. Sem um dos `exigidos`, o sinal sai."""
    sinais: list[SinalAObservar] = []
    ids: dict[str, str] = {}
    for item in _lista(valor):
        item = _dicionario(item)
        campos = {
            k: cf.texto(item.get(k), limite=300 if k != "leitura" else 4000) for k in exigidos
        }
        if not all(campos.values()):
            cf.descartes["sinal_invalido"] += 1
            continue
        if not _prazo_proprio(campos["quando"], horizonte.inicio, horizonte.fim):
            cf.descartes["sinal_sem_prazo"] += 1
            continue
        sinais.append(
            SinalAObservar(
                id=_registrar_id(ids, item.get("id") or f"_sem_id_{len(sinais)}", "s"),
                forca=estrutura.ids_forcas.get(str(item.get("forca"))),
                favorece=_papeis(item.get("favorece")),
                enfraquece=_papeis(item.get("enfraquece")),
                **campos,
            )
        )
    return sinais, ids


def _marcos(valor, horizonte: Horizonte, cf: _Conferidor) -> list[Marco]:
    marcos = []
    for m in _lista(valor):
        ano = _ano(m.get("ano")) if isinstance(m, dict) else None
        texto = cf.texto(m.get("texto")) if isinstance(m, dict) else None
        if ano is None or not (horizonte.inicio - 1 <= ano <= horizonte.fim):
            cf.descartes["marco_fora_do_horizonte"] += 1
            continue
        if texto is None:
            continue
        marcos.append(Marco(ano=ano, texto=texto, tipo=_tipo_do_futuro(m.get("tipo"), cf)))
    return marcos


def interpretar_cenarios(bruto: str, dossie: Dossie, estrutura: Estrutura) -> Cenarios:
    dados = _json(bruto)
    cf = _Conferidor(dossie)
    r = Cenarios(premissas_comuns=cf.afirmacoes(dados.get("premissas_comuns")))
    horizonte = dossie.delimitacao.horizonte

    r.sinais, ids_sinais = _sinais(dados.get("sinais"), estrutura, horizonte, cf)
    for c in _um_de_cada_papel(dados.get("cenarios")):
        marcos = _marcos(c.get("linha_do_tempo"), horizonte, cf)
        implicacoes = []
        for i in _lista(c.get("implicacoes")):
            texto = cf.texto(i.get("texto")) if isinstance(i, dict) else None
            if texto is None:
                continue
            tipo = _tipo_do_futuro(i.get("tipo"), cf)
            atores = _referencias(i.get("atores"), estrutura.ids_atores, cf)
            implicacoes.append(Implicacao(texto=texto, tipo=tipo, atores=atores))
        direcao, estado = {}, {}
        for chave, valor in _dicionario(c.get("direcao_das_forcas")).items():
            alvo = estrutura.ids_forcas.get(str(chave))
            # {"estado": "sobe", "texto": "..."}; só o texto também vale (era assim até a versão 3).
            texto = cf.texto(valor.get("texto") if isinstance(valor, dict) else valor)
            if alvo is None or texto is None:
                cf.descartes["referencia_inexistente"] += 1
                continue
            direcao[alvo] = texto
            if dito := _escolha(_dicionario(valor).get("estado"), TENDENCIAS):
                estado[alvo] = dito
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
                posicao=_posicao_nas_incertezas(c.get("posicao"), estrutura, cf),
                direcao_das_forcas=direcao,
                estado_das_forcas=estado,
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
    r.precedentes = _precedentes(dados.get("precedentes"), dossie, estrutura, cf)
    r.opcoes = _opcoes(dados.get("opcoes"), estrutura, cf)
    r.curinga = _curinga(dados.get("curinga"), r.cenarios, cf)
    r.limitacoes = [t for t in (cf.texto(x) for x in _lista(dados.get("limitacoes"))) if t]
    r.limitacoes += _aviso_sem_sinal(r.sinais)
    r.descartes = Counter({k: v for k, v in cf.descartes.items() if v})
    return r


def _estados_da_relacao(valor: dict, cf: _Conferidor) -> dict[str, EstadoDaRelacao]:
    """O que cada cenário faz com a relação. Levanta `ValueError` se um estado não serve."""
    estados = {}
    for papel, e in valor.items():
        if papel not in PAPEIS or not isinstance(e, dict):
            continue
        texto = cf.texto(e.get("texto"), limite=300)
        if texto is None:
            raise ValueError("estado sem texto")
        # Tipo que não existe fica vazio: só quer dizer que a natureza da relação não muda.
        estados[papel] = EstadoDaRelacao(
            mudanca=normalizar(str(e.get("mudanca"))),
            tipo=_escolha(e.get("tipo"), TIPOS_DE_RELACAO),
            texto=texto,
        )
    return estados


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
            estados = _estados_da_relacao(bruta["cenarios"], cf)
            if not estados:
                raise ValueError("relação sem cenários")
            hoje = bruta.get("hoje")
            saida.append(
                RelacaoProspectiva(
                    de=de,
                    para=para,
                    tipo=normalizar(str(bruta.get("tipo"))),
                    tema=normalizar(str(bruta.get("tema"))),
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
