/**
 * O elemento da análise que a pessoa escolheu para perguntar (uma parada, um cenário, um ator, um sinal, um fator, uma
 * evidência ou um trecho selecionado). A conversa mostra "Responde com base em: …" e manda isso junto com a pergunta.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { CenarioId } from "../../../types/cenario";

export interface FocoDoChat {
  tipo: "parada" | "cenario" | "ator" | "sinal" | "fator" | "evidencia" | "trecho";
  rotulo: string;
  cenario?: CenarioId;
}

interface Contexto {
  foco: FocoDoChat | null;
  focar: (f: FocoDoChat) => void;
  limpar: () => void;
}

const Ctx = createContext<Contexto | null>(null);
const SEM_PROVEDOR: Contexto = { foco: null, focar: () => {}, limpar: () => {} };

export function ProvedorDoChat({ children }: { children: ReactNode }) {
  const [foco, focar] = useState<FocoDoChat | null>(null);
  const limpar = useCallback(() => focar(null), []);
  const valor = useMemo(() => ({ foco, focar, limpar }), [foco, limpar]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

/** Fora do provedor (peças reaproveitadas em outro lugar), não faz nada. */
export function useChatDaAnalise() {
  return useContext(Ctx) ?? SEM_PROVEDOR;
}

export const ROTULO_FOCO: Record<FocoDoChat["tipo"], string> = {
  parada: "Seção",
  cenario: "Cenário",
  ator: "Ator",
  sinal: "Sinal",
  fator: "Fator",
  evidencia: "Evidência",
  trecho: "Trecho",
};
