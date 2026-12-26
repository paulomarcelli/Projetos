/** Atores do sistema internacional (Estados, organizações, instituições, grupos). */

import type { CenarioId } from "./cenario";
import type { Afirmacao } from "./fonte";

export type TipoAtor = "estado" | "organizacao" | "instituicao" | "grupo";
export type GrupoRegional = "brasil" | "americas" | "europa" | "africa" | "asia" | "multilateral";

export interface Ator {
  id: string;
  nome: string;
  curto: string; // rótulo do mapa
  tipo: TipoAtor;
  grupo: GrupoRegional;
  /** Código ISO 3166 alfa-3 (só países). */
  iso?: string;
  /** Código ISO 3166 numérico (liga o ator ao território no mapa). */
  isoNum?: string;
  papel: string;
  caracteristicas: Afirmacao[]; // interesses e capacidades
  incerteza?: string;
  implicacoes: Record<CenarioId, string>;
}

/** Natureza de uma relação entre atores. (Os tipos não dependem de componentes visuais.) */
