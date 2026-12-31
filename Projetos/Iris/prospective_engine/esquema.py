"""Contrato da análise prospectiva (Fase 4): o que o motor devolve depois de conferir o modelo.

Regras do método (decisão do Paulo, 04/12/2026), impostas aqui e não só no prompt:
- toda afirmação diz o tipo: `fato` (a fonte documenta; exige citação literal conferida),
  `inferencia` (leitura da Iris a partir das fontes) ou `hipotese` (suposição a testar);
- nenhum texto expressa probabilidade em número (`sem_probabilidade_numerica`), e campos
  desconhecidos são recusados (`extra="forbid"`);
- plausibilidade (do cenário), confiança da análise e qualidade da evidência são medidas
  separadas, em palavras;
- os papéis dos cenários são fixos: A continuidade, B transformação, C ruptura, com a cor de
  cada um (tokens `--color-v3-cenario-a/b/c` da interface).

Os campos do prospectiva-4 (influências, posições, acontecimentos, opções, curinga) são opcionais:
uma análise antiga abre sem eles. O que se CALCULA a partir deles (papel de cada força, coerência
dos futuros, lado dos atores, veredito das opções) não é gravado: sai de `calculo.py` na hora.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import Field, StringConstraints, field_validator, model_validator

from shared.esquemas import (
    ISO3,
    ROTULO_DO_PAPEL,
    Avaliacao,
    Cenario,
    Horizonte,
    Ordinal,
    PapelDoCenario,
    Plausibilidade,
    TextoProspectivo,
    _Modelo,
    sem_probabilidade_numerica,
)
from shared.geografia import REGIOES

VERSAO_DO_MOTOR = "prospectiva-4"
VERSAO_ENXUTA = "prospectiva-5"  # três passos, cada coisa escrita uma vez (`enxuta.py`)

TipoProspectivo = Literal["fato", "inferencia", "hipotese"]
NivelDeAnalise = Literal["individuo", "estado", "sistema"]
TeoriaDeRI = Literal["realismo", "institucionalismo", "construtivismo"]
EstadoDaForca = Literal["sobe", "estavel", "cai", "oscila"]
Ref = Annotated[str, StringConstraints(pattern=r"^[TG]\d{1,3}$")]
Ident = Annotated[str, StringConstraints(pattern=r"^[a-z]{1,2}\d{1,3}$")]
Curto = Annotated[TextoProspectivo, StringConstraints(max_length=300)]
Longo = Annotated[TextoProspectivo, StringConstraints(max_length=4000)]

ARQUETIPO_DO_PAPEL = {"A": "Continuidade", "B": "Transformação", "C": "Ruptura"}
COR_DO_PAPEL = {"A": "cenario-a", "B": "cenario-b", "C": "cenario-c"}
SIGNIFICADO_DO_PAPEL = {
    "A": "As tendências observadas seguem; mudanças graduais dentro das regras atuais.",
    "B": "Uma mudança estrutural muda as regras do jogo sem quebra abrupta.",
    "C": "Uma descontinuidade abrupta rompe com a trajetória atual.",
}
ESTADOS = ("gerando", "pronta", "evidencia_insuficiente", "falhou")


MAX_ANEXOS = 8


class Delimitacao(_Modelo):
    """O que a pessoa pediu: a pergunta, o horizonte (anos), a região, os atores, o objetivo e os
    documentos da base que anexou."""

    pergunta: Annotated[TextoProspectivo, StringConstraints(min_length=10, max_length=500)]
    horizonte: Horizonte
    regiao: list[str] = Field(default_factory=list, max_length=8)
    atores: list[Annotated[TextoProspectivo, StringConstraints(max_length=200)]] = Field(
        default_factory=list, max_length=12
    )
    # A região como a pessoa escreveu ("Amazônia"); `regiao` são os ids que deu para reconhecer.
    recorte: Annotated[TextoProspectivo, StringConstraints(max_length=200)] | None = None
    # Para que ela quer a análise: orienta a ênfase e as opções, nunca as regras das fontes.
    objetivo: Annotated[TextoProspectivo, StringConstraints(max_length=500)] | None = None
    documentos: list[uuid.UUID] = Field(default_factory=list, max_length=MAX_ANEXOS)

    @model_validator(mode="after")
    def _regioes_conhecidas(self) -> Delimitacao:
        desconhecidas = [r for r in self.regiao if r not in REGIOES]
        if desconhecidas:
            raise ValueError(f"região desconhecida: {', '.join(desconhecidas)}")
        return self


# Revisão jurídica (B4): a citação é curta POR CÓDIGO, não só pelo prompt. Cortar no começo do
# trecho mantém a citação literal (a validação confere que ela está no texto da fonte).
MAX_PALAVRAS_CITACAO = 25
MAX_CARACTERES_CITACAO = 200


def cortar_citacao(texto: str) -> str:
    """Até 25 palavras e 200 caracteres, cortando entre palavras quando há espaço."""
    palavras = texto.split()
    if len(palavras) > MAX_PALAVRAS_CITACAO:
        # posição do fim da 25ª palavra no texto original (preserva os espaços de dentro)
        fim = 0
        for palavra in palavras[:MAX_PALAVRAS_CITACAO]:
            fim = texto.index(palavra, fim) + len(palavra)
        texto = texto[:fim]
    if len(texto) > MAX_CARACTERES_CITACAO:
        corte = texto[:MAX_CARACTERES_CITACAO]
        espaco = corte.rfind(" ")
        texto = corte[:espaco] if espaco > MAX_CARACTERES_CITACAO // 2 else corte
    return texto.rstrip()


class Citacao(_Modelo):
    """Trecho literal de um item do dossiê (T = trecho da base, G = relação do grafo)."""

    ref: Ref
    fonte_id: uuid.UUID | None = None
    chunk_id: int | None = None
    pagina: int | None = None  # documento do acervo: onde o trecho está
    citacao: Annotated[str, StringConstraints(strip_whitespace=True, min_length=8, max_length=1000)]

    @field_validator("citacao")
    @classmethod
    def _curta(cls, valor: str) -> str:
        return cortar_citacao(valor)


class Afirmacao(_Modelo):
    texto: Longo
    tipo: TipoProspectivo
    citacoes: list[Citacao] = Field(default_factory=list)

    @model_validator(mode="after")
    def _fato_com_citacao(self) -> Afirmacao:
        if self.tipo == "fato" and not self.citacoes:
            raise ValueError("um fato precisa de ao menos uma citação literal conferida")
        return self


class Ator(_Modelo):
    id: Ident
    nome: Curto
    tipo: Literal["estado", "organizacao", "instituicao", "grupo"]
    iso3: ISO3 | None = None
    papel: Longo
    interesses: list[Afirmacao] = Field(default_factory=list)


class Forca(_Modelo):
    """Força de mudança ou tendência (vira `Variavel` na interface)."""

    id: Ident
    nome: Curto
    descricao: Afirmacao
    por_que_importa: Longo | None = None  # a análise enxuta (prospectiva-5) não o escreve
    tendencia: EstadoDaForca | None = None
    # Onde a força age, nos três níveis de análise de RI. Vazio nas análises até prospectiva-2.
    nivel: NivelDeAnalise | None = None
    # O quanto mexe na resposta da pergunta e o quanto não se sabe para onde vai. Vazios até
    # prospectiva-3.
    impacto: Ordinal | None = None
    incerteza: Ordinal | None = None


class Influencia(_Modelo):
    """Uma força mexe em outra, de forma direta. `reforca`: quando a primeira cresce, a segunda
    cresce; `freia`: quando a primeira cresce, a segunda cai. É leitura da Iris, nunca fato."""

    de: Ident
    para: Ident
    sentido: Literal["reforca", "freia"]
    forca: Literal["fraca", "media", "forte"]
    como: Curto

    @model_validator(mode="after")
    def _duas_forcas(self) -> Influencia:
        if self.de == self.para:
            raise ValueError("uma força não influencia ela mesma")
        return self


class Incerteza(_Modelo):
    id: Ident
    nome: Curto
    pergunta: Curto
    polos: tuple[Curto, Curto]
    por_que: Afirmacao
    forcas: list[Ident] = Field(default_factory=list)  # as forças de que ela sai


class PosicaoDoAtor(_Modelo):
    """Para que lado de uma incerteza o ator puxa, pelo que quer e pelo que consegue fazer. Sem
    polo, a base não mostra lado."""

    ator: Ident
    incerteza: Ident
    polo: Literal[0, 1] | None = None
    capacidade: Literal["decisiva", "influente", "limitada"]
    por_que: Curto


class Acontecimento(_Modelo):
    """Fato com data conferida na fonte (`data`: AAAA, AAAA-MM ou AAAA-MM-DD, só até onde a fonte
    vai). `agendado`: compromisso que ainda não aconteceu e que a fonte documenta."""

    data: Annotated[str, StringConstraints(pattern=r"^\d{4}(?:-\d{2}(?:-\d{2})?)?$")]
    texto: Longo
    agendado: bool = False
    citacoes: list[Citacao] = Field(min_length=1)

    @property
    def ano(self) -> int:
        return int(self.data[:4])


class Marco(_Modelo):
    ano: int = Field(ge=1900, le=2200)
    texto: Longo
    tipo: Literal["inferencia", "hipotese"]


class Implicacao(_Modelo):
    texto: Longo
    tipo: Literal["inferencia", "hipotese"]
    atores: list[Ident] = Field(default_factory=list)


class SinalAObservar(_Modelo):
    id: Ident
    sinal: Curto
    forca: Ident | None = None
    favorece: list[PapelDoCenario] = Field(default_factory=list)
    enfraquece: list[PapelDoCenario] = Field(default_factory=list)
    leitura: Longo | None = None  # a análise enxuta não a escreve: `favorece` já diz
    onde_acompanhar: Curto
    quando: Curto  # o prazo: até quando conferir
    # O que mostraria que o sinal não veio. Vazio só nas análises do motor prospectiva-1.
    nao_ocorreu: Curto | None = None


class PremissaChave(_Modelo):
    """A premissa que, se cair, derruba o cenário. É suposição sobre o futuro, nunca fato."""

    texto: Longo
    se_cair: Longo  # o que acontece com o cenário


class LeituraTeorica(_Modelo):
    """Como uma teoria de RI leria ESTE caso. É interpretação da Iris: serve para comparar lentes,
    não para rotular a análise, e não traz autor nem obra (a indicação de leitura é fixa, na
    interface, e não sai do modelo)."""

    teoria: TeoriaDeRI
    leitura: Longo
    incertezas: list[Ident] = Field(default_factory=list)
    cenario: PapelDoCenario | None = None  # o que a lente acharia mais natural, se algum
    deixa_de_fora: Longo


class Precedente(_Modelo):
    """Caso passado comparável, só quando o dossiê o documenta: o que houve é fato com citação, e o
    ano está no texto citado. Sem as diferenças, a comparação engana; por isso são obrigatórias."""

    caso: Curto
    ano: int = Field(ge=1000, le=2200)
    o_que_houve: Afirmacao
    semelhancas: Longo
    diferencas: Longo
    cenarios: list[PapelDoCenario] = Field(default_factory=list)

    @model_validator(mode="after")
    def _documentado(self) -> Precedente:
        if self.o_que_houve.tipo != "fato":
            raise ValueError("um precedente precisa de fato com citação conferida")
        return self


class ProvaDaOpcao(_Modelo):
    """O que acontece com uma opção dentro de um futuro."""

    resultado: Literal["funciona", "ajuste", "falha"]
    por_que: Curto


class Opcao(_Modelo):
    """Um caminho de ação de quem decide, posto à prova nos três futuros (wind-tunnelling). A Iris
    não recomenda: diz onde cada caminho se sustenta."""

    id: Ident
    nome: Curto
    descricao: Longo
    quem: Ident | None = None  # o ator que decide
    cenarios: dict[Literal["A", "B", "C"], ProvaDaOpcao]

    @model_validator(mode="after")
    def _nos_tres(self) -> Opcao:
        if set(self.cenarios) != {"A", "B", "C"}:
            raise ValueError("a opção precisa ser testada em A, B e C")
        return self


class Curinga(_Modelo):
    """Acontecimento fora dos três futuros, de plausibilidade baixa e impacto alto. É hipótese."""

    evento: Curto
    como: Longo
    primeiro_sinal: Curto
    o_que_mudaria: Longo


class CenarioProspectivo(_Modelo):
    papel: PapelDoCenario
    nome: Curto
    ideia: Longo
    narrativa: Longo
    premissas: list[Afirmacao] = Field(default_factory=list)
    premissa_chave: PremissaChave | None = None  # vazia nas análises até prospectiva-2
    linha_do_tempo: list[Marco] = Field(default_factory=list)
    sinais: list[Ident] = Field(default_factory=list)
    implicacoes: list[Implicacao] = Field(default_factory=list)
    evidencias_a_favor: list[Afirmacao] = Field(default_factory=list)
    evidencias_contra: list[Afirmacao] = Field(default_factory=list)
    gatilhos: list[Longo] = Field(default_factory=list)
    posicao: dict[Ident, Literal[0, 1] | None] = Field(default_factory=dict)
    direcao_das_forcas: dict[Ident, Longo] = Field(default_factory=dict)
    # Só o estado, para o cálculo da coerência. Vazio nas análises até prospectiva-3.
    estado_das_forcas: dict[Ident, EstadoDaForca] = Field(default_factory=dict)
    plausibilidade: Plausibilidade
    confianca_da_analise: Avaliacao
    qualidade_das_evidencias: Avaliacao

    @property
    def rotulo(self) -> str:
        return ROTULO_DO_PAPEL[self.papel]

    @property
    def arquetipo(self) -> str:
        return ARQUETIPO_DO_PAPEL[self.papel]

    @property
    def cor(self) -> str:
        return COR_DO_PAPEL[self.papel]

    def para_cenario_compartilhado(self, horizonte) -> Cenario:
        """O cenário no formato de `shared.esquemas.Cenario` (o contrato das Fases 1 e 2)."""
        refs = {c.ref for a in self.evidencias_a_favor for c in a.citacoes}
        return Cenario(
            papel=self.papel,
            nome=self.nome,
            narrativa=self.narrativa,
            plausibilidade=self.plausibilidade,
            confianca_da_analise=self.confianca_da_analise,
            qualidade_das_evidencias=self.qualidade_das_evidencias,
            horizonte=horizonte,
            premissas=[p.texto for p in self.premissas],
            gatilhos=list(self.gatilhos),
            evidencias=sorted(refs),
        )


class FonteCitada(_Modelo):
    id: uuid.UUID
    tipo: Literal["pdf", "noticia"]
    titulo: str
    veiculo: str = ""
    url: str | None = None
    publicada_em: datetime | None = None


TipoDaRelacao = Literal[
    "cooperacao", "competicao", "conflito", "dependencia", "influencia", "fluxo"
]
TemaDaRelacao = Literal["politica", "economia", "seguranca", "diplomacia", "instituicoes"]
MudancaDaRelacao = Literal[
    "mantida", "reforcada", "enfraquecida", "transformada", "nova", "ausente"
]
MAX_RELACOES_DA_ANALISE = 6
MAX_PRECEDENTES = 3
MAX_OPCOES = 4


class EstadoDaRelacao(_Modelo):
    """Como um cenário muda a relação (Fase 7). É projeção: texto curto, sem citação."""

    mudanca: MudancaDaRelacao
    tipo: TipoDaRelacao | None = None  # só quando o cenário muda a natureza da relação
    texto: Curto


class RelacaoProspectiva(_Modelo):
    """Relação entre dois atores da estrutura, hoje e em cada cenário (Fase 7). Vai para o mapa
    (`relacoes` no formato do frontend; o mapa usa as que ligam dois estados com ISO3)."""

    de: Ident
    para: Ident
    tipo: TipoDaRelacao
    tema: TemaDaRelacao
    hoje: Afirmacao | None = None  # o estado observado, com citação
    mecanismo: Curto | None = None  # a análise enxuta não o escreve: `hoje` já mostra
    # Vazio quando a análise enxuta saiu sem os desdobramentos: o mapa mostra só o presente.
    cenarios: dict[Literal["A", "B", "C"], EstadoDaRelacao] = Field(default_factory=dict)

    @model_validator(mode="after")
    def _coerente(self) -> RelacaoProspectiva:
        if self.de == self.para:
            raise ValueError("relação de um ator com ele mesmo")
        if self.cenarios and set(self.cenarios) != {"A", "B", "C"}:
            raise ValueError("a relação precisa dizer o que acontece em A, B e C")
        return self


class NoticiaRecente(_Modelo):
    """Notícia da semana do tema (Fase 7). Só título, lide curto, veículo, data e link: nunca o
    texto da matéria (direito autoral). É CONTEXTO marcado, não evidência citável."""

    titulo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
    veiculo: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    url: Annotated[str, StringConstraints(pattern=r"^https?://\S+$", max_length=2048)]
    publicada_em: datetime | None = None
    lide: Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)] | None = None
    marca: Literal["notícia recente"] = "notícia recente"
    # quem fala; "oficial" é a posição do ator, não a prova do fato
    tipo: Literal["imprensa", "oficial", "analise"] = "imprensa"


class FuturoDoRival(_Modelo):
    id: Ident
    nome: Curto
    ideia: Longo
    evidencias_a_favor: list[Afirmacao] = Field(min_length=1)
    evidencias_contra: list[Afirmacao] = Field(min_length=1)
    # Da comparação: o cenário da análise que descreve o mesmo futuro. Vazio = a análise não o tem.
    parecido_com: PapelDoCenario | None = None
    diferenca: Longo | None = None


class LeituraRival(_Modelo):
    """A segunda leitura (fase 3, opcional): o mesmo dossiê, por uma chamada que NÃO vê a primeira
    análise. Só depois as duas são comparadas, e ninguém é eleito. `comparada=False` quer dizer que
    a leitura saiu e a comparação não: os campos da comparação ficam vazios, sem conclusão."""

    leitura: Longo
    incerteza: Incerteza
    futuros: list[FuturoDoRival] = Field(min_length=1, max_length=3)
    comparada: bool = False
    incerteza_igual_a: Ident | None = None  # incerteza da análise que é a mesma, se houver
    diferenca_da_incerteza: Longo | None = None


class AnaliseProspectiva(_Modelo):
    id: uuid.UUID
    delimitacao: Delimitacao
    estado: Literal["pronta", "evidencia_insuficiente"]
    evidencia_suficiente: bool
    sintese: TextoProspectivo
    problema: Afirmacao | None = None
    relevancia: Afirmacao | None = None
    conjuntura: list[Afirmacao] = Field(default_factory=list)
    acontecimentos: list[Acontecimento] = Field(default_factory=list)
    atores: list[Ator] = Field(default_factory=list)
    forcas: list[Forca] = Field(default_factory=list)
    influencias: list[Influencia] = Field(default_factory=list)
    incertezas: list[Incerteza] = Field(default_factory=list)
    posicoes: list[PosicaoDoAtor] = Field(default_factory=list)
    premissas_comuns: list[Afirmacao] = Field(default_factory=list)
    sinais: list[SinalAObservar] = Field(default_factory=list)
    cenarios: list[CenarioProspectivo] = Field(default_factory=list)
    leituras_teoricas: list[LeituraTeorica] = Field(default_factory=list, max_length=3)
    precedentes: list[Precedente] = Field(default_factory=list, max_length=MAX_PRECEDENTES)
    opcoes: list[Opcao] = Field(default_factory=list, max_length=MAX_OPCOES)
    curinga: Curinga | None = None
    limitacoes: list[Longo] = Field(default_factory=list)
    fontes: list[FonteCitada] = Field(default_factory=list)
    noticias_recentes: list[NoticiaRecente] = Field(default_factory=list, max_length=5)
    relacoes: list[RelacaoProspectiva] = Field(
        default_factory=list, max_length=MAX_RELACOES_DA_ANALISE
    )
    leitura_rival: LeituraRival | None = None  # só com o analista rival ligado
    descartes: dict[str, int] = Field(default_factory=dict)
    modelos: dict[str, str] = Field(default_factory=dict)
    gerada_em: datetime
    versao_do_motor: str = VERSAO_DO_MOTOR

    @model_validator(mode="after")
    def _coerente(self) -> AnaliseProspectiva:
        papeis = sorted(c.papel for c in self.cenarios)
        if self.estado == "pronta" and papeis != ["A", "B", "C"]:
            raise ValueError("uma análise pronta tem os cenários A, B e C, uma vez cada")
        if self.estado == "evidencia_insuficiente" and self.evidencia_suficiente:
            raise ValueError("estado evidencia_insuficiente com evidencia_suficiente=true")
        self.cenarios.sort(key=lambda c: c.papel)
        return self


def textos_com_probabilidade(valor, caminho: str = "") -> list[str]:
    """Caminhos (ex.: "cenarios.0.narrativa") de todo texto que expressa probabilidade em número.
    Varredura final: nada sai do motor sem passar por aqui."""
    achados: list[str] = []
    if isinstance(valor, str):
        if not sem_probabilidade_numerica(valor):
            achados.append(caminho)
    elif isinstance(valor, dict):
        for chave, item in valor.items():
            achados += textos_com_probabilidade(item, f"{caminho}.{chave}" if caminho else chave)
    elif isinstance(valor, list | tuple):
        for i, item in enumerate(valor):
            achados += textos_com_probabilidade(item, f"{caminho}.{i}" if caminho else str(i))
    return achados
