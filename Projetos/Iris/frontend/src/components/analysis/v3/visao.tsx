/**
 * Estado da visão "conversa + painel" (spec v3 §14): a conversa conduz e o painel mostra, e os dois apontam um para o
 * outro. Um só estado, lido pelas paradas (cartões e sinais destacados), pela exploração do cenário e pela conversa:
 *   - parada e cenário abertos no painel;
 *   - painel aberto, fechado ou em tela cheia;
 *   - destaque "citado [n]" vindo de uma referência da resposta.
 * Fora da visão (componentes reaproveitados em outro lugar), `useVisao()` devolve null e as peças se comportam como antes.
 */
import { createContext, useContext } from "react";
import type { CenarioId } from "../../../types/cenario";
import type { Parada } from "./prospectiva";
import type { BlocoFundamento } from "./paradas";

export interface Alvo {
  tipo: "cenario" | "sinal" | "evidencia";
  id: string;
  rotulo: string;
}

export interface Visao {
  parada: Parada;
  cenario: CenarioId | null;
  /** Bloco de Fundamentos a abrir (endereço antigo ?area= ou referência citada). */
  bloco: BlocoFundamento | null;
  irPara: (p: Parada) => void;
  abrirCenario: (id: CenarioId) => void;
  voltarFuturos: () => void;
  destaque: (Alvo & { n: number }) | null;
  destacar: (alvo: Alvo, n: number) => void;
  painelAberto: boolean;
  abrirPainel: () => void;
  fecharPainel: () => void;
}

export const CtxVisao = createContext<Visao | null>(null);

export function useVisao() {
  return useContext(CtxVisao);
}

/** O número citado, se este elemento for o destaque atual. */
export function useCitado(tipo: Alvo["tipo"], id: string | undefined | null): number | null {
  const v = useVisao();
  return v?.destaque && id && v.destaque.tipo === tipo && v.destaque.id === id ? v.destaque.n : null;
}

/** Selo "citado [n]" (spec §14.1, cartão destacado). */
export function SeloCitado({ n }: { n: number }) {
  return <span className="shrink-0 v3-dados text-v3-acao">citado [{n}]</span>;
}

/** Classes do destaque: acao-suave + borda acao 2 px. */
export const CLASSE_CITADO = "!border-2 !border-v3-acao !bg-v3-acao-suave";
