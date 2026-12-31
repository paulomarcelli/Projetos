/** Cenários (A, B, C), fatores de mudança e incertezas críticas. */

import type { Afirmacao, TipoEpistemico } from "./fonte";

export type CenarioId = "A" | "B" | "C";
/** Regiões do mundo que o motor usa para dizer onde uma consequência pesa. */
export type RegiaoId = "america-norte" | "america-sul" | "europa" | "eurasia" | "mena" | "africa" | "asia-sul" | "asia-pacifico";
/** O que o mapa e a linha do tempo mostram: o sistema observado ou um cenário. */
export type Vista = "presente" | CenarioId;

// ------------------------------------------------------------------ fatores de mudança

export interface IncertezaCritica {
  id: string;
  nome: string;
  pergunta: string;
  polos: [string, string];
  porQue: Afirmacao;
  /** Opcional (motor prospectiva-4): as forças (ids de Variavel) de que a incerteza sai. */
  fatores?: string[];
  /** Opcional (motor prospectiva-4): para que lado cada ator puxa. */
  posicoes?: PosicaoDoAtor[];
  /** Opcional (motor prospectiva-4): para onde pesa o conjunto dos atores. `null` = dividido, ou depende do peso. */
  balanco?: { lado: 0 | 1 | null; semLado: string[] };
}

export type Capacidade = "decisiva" | "influente" | "limitada";

/** O lado de um ator numa incerteza, pelo que quer e pelo que consegue fazer. `polo` nulo: a base não mostra lado. */
export interface PosicaoDoAtor {
  ator: string;
  polo: 0 | 1 | null;
  capacidade: Capacidade;
  porQue: string;
}

export interface Variavel {
  id: string;
  nome: string;
  /** Opcional: a análise enxuta (motor prospectiva-5) não escreve. */
  porQueImporta?: string;
  estadoAtual: Afirmacao;
  direcao: Record<CenarioId, string>;
  /** Opcionais: escalas ordinais em palavras, nunca número. `influencia` = quanto pesa na resposta; `incerteza` =
   *  quanto não se sabe para onde vai. */
  tendencia?: EstadoDaForca;
  influencia?: NivelOrdinal;
  incerteza?: NivelOrdinal;
  /** Opcional (motor prospectiva-3): onde a força age, nos três níveis de análise de RI. */
  nivel?: NivelDeAnalise;
  /** Opcional (motor prospectiva-4): o papel no sistema, calculado das influências (MICMAC). */
  papel?: PapelDaForca;
  /** Opcional (motor prospectiva-4): para onde a força vai em cada futuro. */
  estados?: Partial<Record<CenarioId, EstadoDaForca>>;
  /** Opcional (motor prospectiva-4): vai para o mesmo lado nos três futuros (elemento predeterminado de Schwartz). */
  firme?: boolean;
}

export type EstadoDaForca = "sobe" | "estavel" | "cai" | "oscila";

/** motriz: move as outras; ligacao: move e é movida; dependente: é resultado das outras; autonoma: pesa pouco. */
export type PapelDaForca = "motriz" | "ligacao" | "dependente" | "autonoma";

export type NivelDeAnalise = "individuo" | "estado" | "sistema";

export type NivelOrdinal = "baixa" | "moderada" | "alta";

export interface Mecanismo {
  condicao: string;
  mecanismo: string;
  consequencia: string;
  tipo: TipoEpistemico; // inferência ou hipótese
  evidencias?: string[];
}

export type Efeito = "aproximacao" | "atrito" | "misto" | "neutro";

export interface Cenario {
  id: CenarioId;
  arquetipo: "Continuidade" | "Transformação" | "Ruptura";
  nome: string;
  /** Ideia central em uma frase (cartão do cenário). */
  ideia: string;
  /** Impacto principal em uma frase (cartão do cenário). */
  impacto: string;
  sintese: string;
  /** Polo de cada incerteza crítica (0 ou 1); `null` = indiferente neste cenário. */
  posicao: Record<string, 0 | 1 | null>;
  premissas: Afirmacao[];
  /** Opcional (motor prospectiva-3): a premissa que, se cair, derruba o cenário. É suposição, nunca fato. */
  premissaChave?: { texto: string; seCair: string };
  tendencias: Afirmacao[];
  incertezas: string[];
  atoresDecisivos: string[];
  mecanismos: Mecanismo[];
  gatilhos: string[];
  condicoes: string[];
  consequencias: { regiao: string; regioes: RegiaoId[]; efeito: Efeito; texto: string }[];
  indicadores: string[]; // ids de sinais
  favoraveis: Afirmacao[];
  contrarias: Afirmacao[];
  limitacoes: string[];
  revisao: string[]; // o que invalidaria ou obrigaria a rever o cenário
  /**
   * Estimativa de probabilidade, SÓ quando houver método e dados que a sustentem (hoje, nenhum resultado traz).
   * Sem ela, a interface diz que nenhuma probabilidade é atribuída e por quê.
   */
  estimativa?: { valor: string; metodo: string; limitacoes: string };
  /** Opcional (motor prospectiva-4): onde este futuro vai contra as influências entre as forças. Ausente = não deu para
   *  conferir; lista vazia = conferido, sem contradição. */
  tensoes?: { fator: string; texto: string }[];
  /** Opcional (contrato v3): plausibilidade EM PALAVRAS, com a justificativa. Sem ela, a interface diz que não veio. */
  plausibilidade?: { nivel: "baixa" | "baixa a moderada" | "moderada" | "moderada a alta" | "alta"; justificativa?: string };
}
