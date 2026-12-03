/**
 * Estado da visão "análise + conversa" (direção v4, design-system-v3 §18): a análise é a área principal e a conversa a
 * acompanha; os dois apontam um para o outro. Um só estado, lido pela leitura contínua (cartões e sinais destacados), pela
 * exploração do cenário e pela conversa:
 *   - a seção da leitura contínua que está à vista (`parada`, só leitura: muda com a rolagem) e o cenário aberto;
 *   - o pedido de rolagem até uma seção (`rolarPara`, de um link, de ?parada= ou de uma referência);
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
  /** A seção à vista na leitura contínua (Entender, Futuros, Fundamentos). Não é aba: é a âncora mais próxima do topo. */
  parada: Parada;
  /** Pedido de rolagem até uma seção; `vez` muda a cada pedido, para repetir o mesmo destino. */
  rolarPara: { parada: Parada; vez: number } | null;
  /** A leitura avisa qual seção está à vista (não rola nada). */
  marcarParada: (p: Parada) => void;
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
