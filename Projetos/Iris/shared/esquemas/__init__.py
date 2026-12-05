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
    model_validator,
)

from shared.geografia import normalizar_iso3, sem_acento

# ------------------------------------------------------------------ validadores reutilizáveis

_NUM = r"\d+(?:[.,]\d+)?"
_PCT = rf"{_NUM}\s*(?:%|por\s*cento|percent|por\s*ciento)"
_PALAVRAS_DE_PROBABILIDADE = (
    r"probabilidade|probabilidad|probability|chances?|likelihood|odds|possibilidade|posibilidad"
)
_PADROES_DE_PROBABILIDADE = [
    # "70% de chance", "60 percent likelihood", "25 % de probabilidade", "70% provável"
    re.compile(
        rf"{_PCT}\s*(?:de\s+|of\s+|da\s+|del\s+)?(?:{_PALAVRAS_DE_PROBABILIDADE}|likely|provavel|probable)"
    ),
    # "probabilidade de 0,3", "chance é de 1 em 4", "la probabilidad es del 25 %"
    re.compile(
        rf"(?:{_PALAVRAS_DE_PROBABILIDADE})\b[^.;:\n]{{0,25}}?"
        rf"(?:{_PCT}|\b0[.,]\d+\b|\b1[.,]0+\b|\b\d+\s+(?:em|in|en|de\s+cada)\s+\d+\b)"
    ),
    # notação "p = 0.8", "P(ruptura) = 0,2"
    re.compile(r"\bp\s*(?:\([^)]{0,40}\))?\s*[=<>]\s*0?[.,]\d+"),
]


def sem_probabilidade_numerica(texto: str) -> bool:
    """True quando o texto não expressa probabilidade em número (pt, en, es).

    Números comuns passam ("as tarifas subiram 25%"); o que é recusado é número ligado a
    probabilidade, chance, likelihood, odds… ou a notação p = 0,x.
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
