/**
 * Formato do RESULTADO de uma investigação prospectiva. Ainda não há API para isso: o tipo existe
 * para a interface ficar pronta e para a prévia mostrar um exemplo. Quando o motor existir, ele
 * deve devolver exatamente esta estrutura.
 *
 * Princípio: a rastreabilidade é estrutural. Afirmações apontam para EVIDÊNCIAS; cada evidência
 * aponta para FONTES e declara a interpretação e a implicação prospectiva. Atores, relações,
 * cenários e eventos da linha do tempo usam as mesmas evidências.
 */

import type { TipoEpistemico } from "../components/common/Epistemico";
import type { Ator } from "./ator";
import type { Cenario, CenarioId, IncertezaCritica, Variavel, Vista } from "./cenario";
import type { EventoTempo, Horizonte, Sinal } from "./evento";
import type { Afirmacao, Evidencia, Fonte } from "./fonte";
import type { Monitoramento } from "./monitoramento";
import type { Relacao } from "./relacao";

/** Bloco desenhado como região em volta dos países membros; muda por vista. */
export interface Bloco {
  id: string;
  nome: string;
  ator: string; // ator (organização) com o painel do bloco
  membros: Record<Vista, string[]>;
  estado: Record<Vista, "ativo" | "reforcado" | "enfraquecido">;
}

export interface Metodo {
  nome: string;
  finalidade: string;
  aplicacao: "aplicado" | "parcial" | "nao-aplicado";
  como: string;
}

/**
 * Diagnóstico estratégico escrito pelo motor: o que está acontecendo, o problema estratégico central, por que ele
 * importa e as implicações para o futuro. Opcional: sem ele, a interface o monta a partir da síntese, do aviso de
 * contexto, da incerteza principal e das implicações declaradas nas evidências (features/investigacao/estrutura.ts).
 */
export interface Diagnostico {
  situacao: Afirmacao[];
  problema: Afirmacao;
  relevancia: Afirmacao;
  implicacoes: Afirmacao[];
}

/**
 * Grau de confiança NA ANÁLISE (qualidade das fontes, cobertura, coerência), que não é a probabilidade de um cenário.
 * Opcional: o motor ainda não o fornece. Sem ele, a interface diz que o campo não veio e não estima nada.
 */
export interface ConfiancaDaAnalise {
  nivel: "baixa" | "moderada" | "alta";
  /** Por que esse nível: o que sustenta e o que limita a análise. Obrigatório quando há nível. */
  justificativa: string;
  /** Como o nível foi atribuído (critério ou escala usada). */
  criterio?: string;
}

/** Um risco ou uma oportunidade geopolítica, com quem ganha e quem perde (ids de atores). */
export interface RiscoOuOportunidade {
  texto: string;
  tipo: TipoEpistemico;
  /** Em que cenários vale; ausente = em todos. */
  cenarios?: CenarioId[];
  beneficiados?: string[];
  prejudicados?: string[];
  evidencias?: string[];
}

/** Como uma força (variável) mexe em outra, de forma direta. */
export interface RelacaoEntreFatores {
  de: string; // id de Variavel
  para: string; // id de Variavel
  /** Opcionais (motor prospectiva-4). "reforca": quando a primeira cresce, a segunda cresce; "freia": cai. */
  sentido?: "reforca" | "freia";
  forca?: "fraca" | "media" | "forte";
  texto: string;
  tipo: TipoEpistemico;
  evidencias?: string[];
}

export type ResultadoDaProva = "funciona" | "ajuste" | "falha";
/** robusta: funciona nos três futuros; ajustavel: nos três, com mudanças; condicional: falha em um; aposta: só se
 *  sustenta em um; descartada: em nenhum. Sai por regra, no servidor (`prospective_engine/calculo.py`). */
export type Veredito = "robusta" | "ajustavel" | "condicional" | "aposta" | "descartada";

/** Um caminho de ação de quem decide, posto à prova em cada futuro. A Iris não recomenda: diz onde ele se sustenta. */
export interface OpcaoTestada {
  id: string;
  nome: string;
  descricao: string;
  /** Id do ator que decide, quando a análise diz. */
  quem?: string;
  veredito: Veredito;
  cenarios: Record<CenarioId, { resultado: ResultadoDaProva; porQue: string }>;
}

/** Acontecimento fora dos futuros descritos: pouco provável, mas mudaria tudo. É hipótese. */
export interface Curinga {
  evento: string;
  como: string;
  primeiroSinal: string;
  oQueMudaria: string;
}

/** O que a Iris conferiu sozinha no conjunto dos futuros, pelas regras do método. */
export interface Conferencia {
  texto: string;
  ok: boolean;
}

/** Um parágrafo das dinâmicas geopolíticas: afirmações rastreáveis, na ordem da narrativa. */
export interface ParagrafoDeDinamica {
  afirmacoes: Afirmacao[];
  /** Atores citados no parágrafo (abrem o perfil). */
  atores?: string[];
}

/** Notícia da última semana do tema (Fase 7): contexto marcado, não evidência. Só título, lide curto, veículo, data e
 *  link; nunca o texto da matéria. */
export interface NoticiaRecente {
  titulo: string;
  lide: string;
  veiculo: string;
  data: string;
  url: string;
  marca: "notícia recente";
}

export type TeoriaDeRI = "realismo" | "institucionalismo" | "construtivismo";

/** Como uma teoria de RI leria o caso. Interpretação, para comparar lentes; nunca um rótulo da análise. */
export interface LeituraTeorica {
  teoria: TeoriaDeRI;
  leitura: string;
  /** Incertezas críticas que a lente ajuda a pensar (ids). */
  incertezas: string[];
  /** O cenário que a lente acharia mais natural, se algum. */
  cenario?: CenarioId;
  deixaDeFora: string;
}

/** Caso passado comparável, documentado numa fonte da análise, com o que é igual e o que é diferente. */
export interface Precedente {
  caso: string;
  ano: number;
  oQueHouve: Afirmacao;
  semelhancas: string;
  diferencas: string;
  cenarios: CenarioId[];
}

/** Segunda leitura do mesmo material, feita sem ver a primeira. Mostra a divergência; não elege vencedora. */
export interface LeituraRival {
  leitura: string;
  incerteza: { nome: string; pergunta: string; polos: string[]; porQue: Afirmacao };
  futuros: {
    id: string;
    nome: string;
    ideia: string;
    favoraveis: Afirmacao[];
    contrarias: Afirmacao[];
    /** Cenário da análise que descreve o mesmo futuro. Ausente, com `comparada`, = a análise não o tem. */
    parecidoCom?: CenarioId;
    diferenca?: string;
  }[];
  /** false = a leitura saiu, mas a comparação automática não: nada se conclui sobre concordância. */
  comparada: boolean;
  incertezaIgualA?: string;
  diferencaDaIncerteza?: string;
}

export interface ResultadoDeInvestigacao {
  id: string;
  pergunta: string;
  natureza: string;
  horizonte: { inicio: number; fim: number };
  escopo: string;
  dimensoes: string[];
  profundidade: string;
  origem: string;
  atualizadoEm: string;
  versao: number;
  avisoDeContexto: Afirmacao;
  /** Título do diagnóstico, numa frase curta ("Um equilíbrio estratégico sob pressão"). Opcional: sem ele, a seção
   *  abre direto na síntese. */
  manchete?: string;
  sintese: string;
  /** Opcional (ainda não fornecido pelo motor): a principal conclusão estratégica, com o seu tipo epistêmico. */
  conclusaoPrincipal?: Afirmacao;
  /** Opcional (ainda não fornecido): o impacto geopolítico potencial, com o seu tipo epistêmico. */
  impactoGeopolitico?: Afirmacao;
  /** Opcional (ainda não fornecido): confiança na análise. Nunca confundir com probabilidade de cenário. */
  confianca?: ConfiancaDaAnalise;
  /** Opcionais (ainda não fornecidos): riscos e oportunidades, com atores beneficiados e prejudicados. */
  riscos?: RiscoOuOportunidade[];
  oportunidades?: RiscoOuOportunidade[];
  /** Opcional (motor prospectiva-4): como as forças mexem umas nas outras. */
  relacoesEntreFatores?: RelacaoEntreFatores[];
  /** Opcional (ainda não fornecido): contexto histórico em afirmações rastreáveis. */
  contextoHistorico?: Afirmacao[];
  /** Opcional: escrito pelo motor. Sem ele, montado dos campos abaixo. */
  diagnostico?: Diagnostico;
  /** Opcional: a análise das dinâmicas como narrativa. Sem ela, montada de atores, relações e fatores. */
  dinamicas?: ParagrafoDeDinamica[];
  /** Opcional (Fase 7): até 5 notícias recentes do tema, separadas das fontes citadas. */
  noticiasRecentes?: NoticiaRecente[];
  principalIncerteza: string; // id de IncertezaCritica
  metodos: Metodo[];
  premissas: Afirmacao[];
  incertezas: IncertezaCritica[];
  quadranteNaoDesenvolvido?: string;
  atores: Ator[];
  blocos: Bloco[];
  relacoes: Relacao[];
  variaveis: Variavel[];
  cenarios: Cenario[];
  /** Opcionais (motor prospectiva-4). Sem eles, a interface não mostra o bloco. */
  opcoes?: OpcaoTestada[];
  curinga?: Curinga;
  conferencias?: Conferencia[];
  horizontes: Horizonte[];
  /** Opcionais (motor prospectiva-3). Sem elas, a interface não mostra o bloco. */
  leiturasTeoricas?: LeituraTeorica[];
  precedentes?: Precedente[];
  /** Opcional: só quando o analista rival está ligado no servidor. */
  leituraRival?: LeituraRival;
  linhaDoTempo: EventoTempo[];
  sinais: Sinal[];
  evidencias: Evidencia[];
  limitacoes: Afirmacao[];
  fontes: Fonte[];
  revisoes: { data: string; texto: string }[];
  /** Opcional: o que a conferência do servidor tirou da resposta do modelo, por motivo. Vazio = nada saiu. */
  descartes?: { motivo: string; quantidade: number }[];
  /** Opcional: acompanhamento depois da investigação (contrato em types/monitoramento.ts; ainda sem servidor). */
  monitoramento?: Monitoramento;
}
