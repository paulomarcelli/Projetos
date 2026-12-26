"""Modelos de dados compartilhados da inteligência da Iris (Pydantic).

Regra do método (decisão do Paulo, 04/12/2026): **a Iris faz análise prospectiva, não previsão.**
- Cenários A (continuidade), B (transformação) e C (ruptura) têm plausibilidade **só em palavras**.
- Plausibilidade, confiança da análise e qualidade das evidências são medidas **separadas**.
- Nenhum campo aceita probabilidade numérica, e os textos livres são conferidos por
  `sem_probabilidade_numerica`. Campos desconhecidos são recusados (`extra="forbid"`), então um
  `probabilidade: 0.4` vindo de um modelo de linguagem não passa calado.

Os níveis seguem o contrato da interface (`frontend/src/types`): plausibilidade com cinco degraus,
confiança e intensidade em três, tipos de relação iguais aos do mapa.
"""

from __future__ import annotations

import re
import uuid
from datetime import date, datetime
from enum import StrEnum
from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_serializer,
    model_validator,
)

from shared.geografia import normalizar_iso3, sem_acento

# ------------------------------------------------------------------ validadores reutilizáveis

_NUM = r"(?:\d+(?:[.,]\d+)?|[.,]\d+)"
_EXTENSO = (
    r"(?:um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|vinte|trinta|quarenta|"
    r"cinquenta|sessenta|setenta|oitenta|noventa|cem|one|two|three|four|five|six|seven|eight|"
    r"nine|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|uno|dos|cuatro|"
    r"cinco|seis|siete|ocho|nueve|diez|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|"
    r"ochenta|noventa|cien)"
)
_POR_CENTO = r"(?:%|por\s*cento|percent|por\s*ciento|pontos?\s+percentuais|percentage\s+points?)"
_PCT = (
    rf"(?:{_NUM}\s*(?:-\s*{_NUM}\s*)?{_POR_CENTO}"
    rf"|{_EXTENSO}(?:[\s-]+(?:e\s+|y\s+)?{_EXTENSO}){{0,3}}\s+{_POR_CENTO})"
)
# Quantidades que, perto de uma palavra de probabilidade, viram probabilidade em número.
_QUANTIDADE = (
    rf"(?:{_PCT}"
    r"|\b\d+\s*/\s*\d+\b"  # 1/3
    r"|(?<![\d.,])(?:0?[.,]\d+|1[.,]0+)(?![\d%])"  # 0,7  .7  1,0
    rf"|\b(?:\d+|{_EXTENSO})\s+(?:em(?:\s+cada)?|in(?:\s+every)?|en(?:\s+cada)?|de\s+cada|para|to|a|"
    r"contra|against)\s+"
    rf"(?:\d+|{_EXTENSO})\b)"  # 1 em 4, 3 para 1, odds of 3 to 1, tres em quatro
)
_FORTES = (
    r"(?:probabilidades?|probabilidad(?:es)?|probabilit(?:y|ies)|chances?|likelihood|odds|"
    r"possibilidades?|posibilidad(?:es)?|plausibilidade|plausibilidad|plausibility|"
    r"plausive(?:l|is)|plausible|(?:im)?provave(?:l|is)|(?:im)?probables?|(?:un)?likely)"
)
_JANELA = r"[^.;\n]{0,40}?"
_PREENCHIMENTO = (
    r"(?:\s+(?:de|of|del|da|do|e|é|es|is|em|en|in|a|al|estimada|estimado|estimated|"
    r"around|about|cerca|torno|igual|equal|to|aproximadamente|approximately)){0,4}"
)
# Entre a quantidade e a palavra de chance: curta e sem conjunção ("0,5% e a chance de corte" fala
# de duas coisas). Repetição com limite: o tempo continua linear no tamanho do texto.
_LIGACAO = r"(?:(?!\b(?:e|and|y|mas|but|pero)\b)[^.;,\n]){0,15}?"
_DECIMAL = r"(?:0?[.,]\d+|1[.,]0+)(?![\d%])"
_GRAU = r"(?:confianca|confidence|confianza|certeza|certainty|risco|risk|riesgo)"
_PADROES_DE_PROBABILIDADE = [
    # "70% de chance", "1/3 de chance", "a 60 percent likelihood", "odds of 3 to 1"
    re.compile(rf"{_QUANTIDADE}{_LIGACAO}\b{_FORTES}\b"),
    # "Nível de confiança: 0,85", "Risco de ruptura: 0,3", "Confidence level = 0.7"
    re.compile(rf"\b{_GRAU}\b[^.;\n\d]{{0,25}}?[:=]\s*{_DECIMAL}"),
    # "Grau de certeza 0.9", "nível de confiança 85%"
    re.compile(
        rf"\b(?:grau|nivel|level|grado)\s+(?:de\s+)?{_GRAU}\s*[:=]?\s*(?:{_DECIMAL}|{_PCT})"
    ),
    # "Cenário B — 60%", "Cenário C: 15 %"
    re.compile(rf"\b(?:cenario|scenario|escenario)\s+[a-z]?\s*[-—–:=(]\s*{_NUM}\s*{_POR_CENTO}"),
    re.compile(rf"\b{_FORTES}\b{_JANELA}{_QUANTIDADE}"),
    # "probabilidade de 70", "probabilidade estimada em 70 pontos", "probability = 7"
    re.compile(rf"\b{_FORTES}\b{_PREENCHIMENTO}\s*[:=≈~]?\s*\d"),
    # "65% de confiança", "confiança de 80%", "risco de 40%"
    re.compile(rf"{_PCT}\s*(?:de|of|del)\s+(?:confianca|confidence|confianza|certeza|certainty)"),
    re.compile(
        rf"\b(?:confianca|confidence|confianza|certeza|certainty|risco|risk|riesgo)\s*"
        rf"(?:de|of|del|:)?\s*{_PCT}"
    ),
    # "estimamos 65% para o cenário B"
    re.compile(
        rf"{_PCT}\s*(?:para|for|al|ao|a)\s+(?:o\s+|the\s+|el\s+)?(?:cenario|scenario|escenario)"
    ),
    # "O cenário A tem peso 0.6", "peso de 0,4 para o cenário B" (peso de cenário é probabilidade)
    re.compile(
        rf"\b(?:cenarios?|scenarios?|escenarios?)\b[^.;\n]{{0,30}}?\b(?:peso|weight)s?\b"
        rf"[^.;\n\d]{{0,15}}?(?:{_DECIMAL}|{_PCT})"
    ),
    re.compile(
        rf"\b(?:peso|weight)s?\b[^.;\n\d]{{0,15}}?(?:{_DECIMAL}|{_PCT})[^.;\n]{{0,25}}?"
        r"\b(?:cenarios?|scenarios?|escenarios?)\b"
    ),
    # "Cenário A: 60/40 contra o B" (razão entre cenários)
    re.compile(
        r"\b(?:cenarios?|scenarios?|escenarios?)\b[^.;\n]{0,15}?\b\d{1,3}\s*/\s*\d{1,3}\b(?!\s*d)"
    ),
    # "quase certo (90%)", "provavelmente (75%)": certeza com porcentagem colada
    re.compile(
        rf"\b(?:certo|certa|certeza|garantido|garantida|seguro|certain|sure|probably|"
        rf"provavelmente|probablemente)\b\s*[(\[,:—–-]?\s*{_PCT}"
    ),
    # notação "p = 0.8", "P(ruptura) = 0,2"
    re.compile(r"\bp\s*(?:\([^)]{0,40}\))?\s*[=<>≈]\s*0?[.,]\d+"),
]


def sem_probabilidade_numerica(texto: str) -> bool:
    """True quando o texto não expressa probabilidade em número (pt, en, es).

    Números comuns passam ("as tarifas subiram 25%", "cobre 2/3 do comércio"); o que é
    recusado é quantidade (porcentagem, fração, decimal, chances "3 para 1", número por extenso)
    ligada a probabilidade, chance, plausibilidade, likelihood, odds, provável, à confiança ou ao
    risco em porcentagem, a um cenário ("65% para o cenário B") ou à notação p = 0,x.
    """
    alvo = sem_acento(texto or "")
    return not any(p.search(alvo) for p in _PADROES_DE_PROBABILIDADE)


def _texto_sem_probabilidade(valor: str) -> str:
    if not sem_probabilidade_numerica(valor):
        raise ValueError(
            "a Iris não dá probabilidade numérica: descreva a plausibilidade em palavras"
        )
    return valor


def _iso3(valor: str) -> str:
    return normalizar_iso3(valor)


TextoProspectivo = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
    AfterValidator(_texto_sem_probabilidade),
]
TextoNaoVazio = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
ISO3 = Annotated[str, AfterValidator(_iso3)]


class _Modelo(BaseModel):
    model_config = ConfigDict(extra="forbid", use_enum_values=True)


# ------------------------------------------------------------------ vocabulário


class TipoDeFonte(StrEnum):
    PDF = "pdf"
    NOTICIA = "noticia"


class Credibilidade(StrEnum):
    """Credibilidade dada por quem cadastrou a fonte ou por regra explícita; nunca inventada."""

    ALTA = "alta"
    MEDIA = "media"
    BAIXA = "baixa"
    NAO_AVALIADA = "nao_avaliada"


class NivelDaBase(StrEnum):
    """Os três níveis da base documental.

    - original: o texto como veio da fonte (página do PDF, trecho da matéria). Imutável.
    - sintetico: texto gerado a partir de trechos originais (resumo, tradução), com `derivado_de`.
    - semantico: o que é calculado sobre os trechos (vetores, entidades, relações). Não é texto:
      fica em `chunk_embeddings` e no grafo, e não aparece como nível de trecho.
    """

    ORIGINAL = "original"
    SINTETICO = "sintetico"
    SEMANTICO = "semantico"


class TipoDeAfirmacao(StrEnum):
    FATO_DOCUMENTADO = "fato_documentado"  # a fonte documenta o fato (registro, dado, ato oficial)
    AFIRMACAO_DE_FONTE = "afirmacao_de_fonte"  # alguém afirma, a fonte relata
    INTERPRETACAO = "interpretacao"  # leitura de um analista ou da própria fonte
    HIPOTESE = "hipotese"  # suposição a testar
    INFERIDA_PELO_SISTEMA = (
        "inferida_pelo_sistema"  # conclusão da Iris, sem afirmação direta na fonte
    )


class TipoDeAssercao(StrEnum):
    """O que a fonte afirma sobre a relação (eixo separado de `TipoDeAfirmacao`, que diz quem
    afirma e com que base)."""

    FATO = "fato"  # aconteceu ou está acontecendo
    ANUNCIO = "anuncio"  # foi anunciado oficialmente, ainda sem efeito comprovado
    INTENCAO = "intencao"  # alguém diz que pretende, planeja ou quer
    ESPECULACAO = "especulacao"  # possibilidade levantada por alguém, sem compromisso


Vigencia = Literal["em_vigor", "encerrada", "prevista", "indeterminada"]
Ordinal = Literal["baixa", "moderada", "alta"]
NivelDePlausibilidade = Literal["baixa", "baixa a moderada", "moderada", "moderada a alta", "alta"]
TipoDeRelacao = Literal[
    "cooperacao", "competicao", "conflito", "dependencia", "influencia", "fluxo"
]
PapelDoCenario = Literal["A", "B", "C"]
ROTULO_DO_PAPEL = {"A": "continuidade", "B": "transformacao", "C": "ruptura"}


# ------------------------------------------------------------------ base documental


class Fonte(_Modelo):
    """Uma fonte da base única: um PDF ou uma notícia. O `id` é o do documento ou da matéria."""

    id: uuid.UUID
    tipo: TipoDeFonte
    titulo: TextoNaoVazio
    url: str | None = None
    veiculo: str | None = None  # veículo da notícia ou editora/periódico do PDF
    autores: list[str] = Field(default_factory=list)
    publicada_em: datetime | date | None = None
    idioma: str | None = Field(default=None, max_length=35)
    paises: list[ISO3] = Field(default_factory=list)  # países de que a fonte trata
    regioes: list[str] = Field(default_factory=list)
    temas: list[str] = Field(default_factory=list)
    credibilidade: Credibilidade = Credibilidade.NAO_AVALIADA
    conteudo_sha256: str | None = Field(default=None, pattern=r"^[0-9a-f]{64}$")


class Trecho(_Modelo):
    """Trecho de uma fonte com posição exata no texto de origem (página, para PDF)."""

    id: int
    fonte_id: uuid.UUID
    ordem: int = Field(ge=0)
    texto: TextoNaoVazio
    inicio: int = Field(ge=0)
    fim: int
    pagina: int | None = Field(default=None, ge=1)
    nivel: Literal["original", "sintetico"] = "original"
    derivado_de: list[int] = Field(default_factory=list)
    gerador: str | None = None
    idioma: str | None = None

    @model_validator(mode="after")
    def _coerente(self) -> Trecho:
        if self.fim <= self.inicio:
            raise ValueError("fim deve ser maior que inicio")
        if self.nivel == "sintetico" and not (self.derivado_de and self.gerador):
            raise ValueError("trecho sintético precisa de derivado_de e gerador")
        return self


class Evidencia(_Modelo):
    """Citação literal de um trecho que sustenta uma afirmação."""

    id: TextoNaoVazio
    fonte_id: uuid.UUID
    trecho_id: int | None = None
    citacao: TextoNaoVazio
    tipo_de_afirmacao: TipoDeAfirmacao
    confianca: Ordinal
    pagina: int | None = Field(default=None, ge=1)
    data_da_fonte: date | None = None


class Entidade(_Modelo):
    nome: TextoNaoVazio
    tipo: Literal["pais", "organizacao", "pessoa", "grupo", "lugar", "evento", "tema", "outro"]
    pais: ISO3 | None = None
    apelidos: list[str] = Field(default_factory=list)


class RelacaoTemporal(_Modelo):
    """Relação entre entidades com tipo de afirmação, tipo de asserção e janela de validade.

    `valida_de`/`valida_ate` dizem quando a relação vale (no mundo); `data_da_afirmacao`, quando
    a fonte a afirmou. `valida_ate=None` significa "sem fim conhecido", não "para sempre".
    """

    origem: TextoNaoVazio
    destino: TextoNaoVazio
    tipo: TipoDeRelacao
    tipo_de_afirmacao: TipoDeAfirmacao
    assercao: TipoDeAssercao
    vigencia: Vigencia = "indeterminada"
    predicado: str | None = None  # graphrag/predicados.py; o tipo precisa combinar
    intensidade: Ordinal | None = None  # força da relação; não é plausibilidade
    valida_de: date | None = None
    valida_ate: date | None = None
    confianca: Ordinal
    fonte_id: uuid.UUID
    data_da_afirmacao: date | None = None
    evidencias: list[Evidencia] = Field(default_factory=list)

    @model_validator(mode="after")
    def _coerente(self) -> RelacaoTemporal:
        if self.valida_de and self.valida_ate and self.valida_ate < self.valida_de:
            raise ValueError("valida_ate não pode ser anterior a valida_de")
        if self.predicado is not None:
            from shared.esquemas.predicados import PREDICADOS

            conhecido = PREDICADOS.get(self.predicado)
            if conhecido is None:
                raise ValueError(f"predicado desconhecido: {self.predicado}")
            if conhecido.tipo != self.tipo:
                raise ValueError(f"o predicado {self.predicado} é do tipo {conhecido.tipo}")
        documentais = {TipoDeAfirmacao.FATO_DOCUMENTADO, TipoDeAfirmacao.AFIRMACAO_DE_FONTE}
        if self.tipo_de_afirmacao in documentais and not self.evidencias:
            raise ValueError("fato documentado ou afirmação de fonte exige ao menos uma evidência")
        return self

    def vigente_em(self, dia: date) -> bool:
        if self.valida_de and dia < self.valida_de:
            return False
        return not (self.valida_ate and dia > self.valida_ate)


# ------------------------------------------------------------------ prospectiva


class Avaliacao(_Modelo):
    """Um nível em palavras com a justificativa (obrigatória)."""

    nivel: Ordinal
    justificativa: TextoProspectivo


class Plausibilidade(_Modelo):
    nivel: NivelDePlausibilidade
    justificativa: TextoProspectivo


class Horizonte(_Modelo):
    inicio: int = Field(ge=1900, le=2200)
    fim: int = Field(ge=1900, le=2200)

    @model_validator(mode="after")
    def _ordem(self) -> Horizonte:
        if self.fim < self.inicio:
            raise ValueError("o fim do horizonte não pode vir antes do início")
        return self


class Cenario(_Modelo):
    """Cenário prospectivo. A plausibilidade não é probabilidade e não se soma entre cenários."""

    papel: PapelDoCenario
    nome: TextoProspectivo
    narrativa: TextoProspectivo
    plausibilidade: Plausibilidade
    confianca_da_analise: Avaliacao
    qualidade_das_evidencias: Avaliacao
    horizonte: Horizonte
    premissas: list[TextoProspectivo] = Field(default_factory=list)
    gatilhos: list[TextoProspectivo] = Field(default_factory=list)
    evidencias: list[str] = Field(default_factory=list)  # ids de Evidencia

    @property
    def rotulo(self) -> str:
        return ROTULO_DO_PAPEL[self.papel]


class FonteDaRelacao(_Modelo):
    """Uma fonte de uma relação do mapa: a citação literal gravada no grafo, o veículo, a data
    ("2026-12-01", ou "2026" quando só o ano é conhecido), o título e a url. Quando a fonte é um
    documento do acervo, também o id dele e a página da citação: a interface abre a leitura ali."""

    citacao: str | None = None
    veiculo: str
    data: str
    titulo: str | None = None
    url: str | None = None
    documento: str | None = None
    pagina: int | None = None

    @model_serializer(mode="wrap")
    def _sem_nulos(self, serializar):
        # O frontend tipa todos menos veículo e data como opcionais (ausentes), não como null.
        return {k: v for k, v in serializar(self).items() if v is not None}


class RelacaoEntrePaises(_Modelo):
    """Relação bilateral num cenário. Intensidade mede a força da relação; não é plausibilidade."""

    origem: ISO3
    destino: ISO3
    tipo: TipoDeRelacao
    intensidade: Ordinal
    direcao: Literal["origem_para_destino", "destino_para_origem", "bidirecional"]
    confianca: Ordinal
    evidencias: list[str] = Field(min_length=1)
    cenario: PapelDoCenario | Literal["presente"]
    descricao: TextoProspectivo | None = None
    # Opcional: as fontes das afirmações (GET /graph/countries); lista vazia se não houver.
    fontes: list[FonteDaRelacao] = Field(default_factory=list)

    @model_validator(mode="after")
    def _paises_diferentes(self) -> RelacaoEntrePaises:
        if self.origem == self.destino:
            raise ValueError("origem e destino devem ser países diferentes")
        return self


__all__ = [
    "Avaliacao",
    "Cenario",
    "Credibilidade",
    "Entidade",
    "Evidencia",
    "FonteDaRelacao",
    "Fonte",
    "Horizonte",
    "NivelDaBase",
    "Plausibilidade",
    "RelacaoEntrePaises",
    "RelacaoTemporal",
    "TipoDeAfirmacao",
    "TipoDeAssercao",
    "Vigencia",
    "TipoDeFonte",
    "Trecho",
    "sem_probabilidade_numerica",
]
