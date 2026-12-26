/**
 * Relações entre países para o mapa (GET /graph/countries, contrato em docs/BACKEND.md da Karol).
 *
 * Os campos obrigatórios espelham `RelacaoEntrePaises` do backend, sem mudar nome nem sentido. Intensidade (a força da
 * relação) e confiança (o quanto a base sustenta a relação) são separadas e sempre em palavras: nunca número.
 * `fontes` é opcional: a rota ainda devolve só os ids das afirmações (`evidencias`); quando trouxer as fontes, a
 * interface mostra a citação, o veículo e a data sem mudar nada aqui.
 */
import type { TipoRelacao } from "./relacao";

export type Ordinal = "baixa" | "moderada" | "alta";
export type Direcao =
  | "origem_para_destino"
  | "destino_para_origem"
  | "bidirecional";
export type CenarioDaRelacao = "presente" | "A" | "B" | "C";

/** Uma fonte de uma relação: o trecho citado, onde saiu e quando. */
export interface FonteDaRelacao {
  /** Trecho literal da fonte (a citação). Sem trecho conferido, a interface mostra só o título. */
  citacao?: string;
  veiculo: string;
  /** "2026-10-25", "2026-10" ou "2026". */
  data: string;
  titulo?: string;
  url?: string;
  /** Documento da Base de conhecimento e a página da citação, quando a fonte está na base. */
  documento?: string;
  pagina?: number;
}

export interface RelacaoEntrePaises {
  /** ISO 3166-1 alfa-3. */
  origem: string;
  destino: string;
  tipo: TipoRelacao;
  intensidade: Ordinal;
  direcao: Direcao;
  confianca: Ordinal;
  /** Ids das afirmações (`rel:<id>` na API; ids de evidência no exemplo). */
  evidencias: string[];
  cenario: CenarioDaRelacao;
  descricao?: string | null;
  /** Opcional (campo novo, proposto à Karol): as fontes das afirmações. */
  fontes?: FonteDaRelacao[];
  /** Só nas vistas de cenário: o que muda em relação a hoje. */
  mudanca?: "mantida" | "reforcada" | "enfraquecida" | "transformada" | "nova";
}

/** Período da consulta (anos inteiros). `null` = todo o período. */
export type Periodo = { desde: number; ate: number } | null;
