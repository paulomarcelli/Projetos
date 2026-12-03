/**
 * O contexto do chat da investigação (camada 3): a parada ou o cenário aberto (base) e, por cima, o elemento escolhido
 * (ator, sinal, fator, evidência ou um trecho selecionado). O chat mostra "Responde com base em: …" e manda isso junto
 * com a pergunta. Escolher um elemento abre o chat.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { CenarioId } from "../../../types/cenario";
import { chat } from "../../../store/interface";

export interface FocoDoChat {
  tipo: "parada" | "cenario" | "ator" | "sinal" | "fator" | "evidencia" | "trecho";
  rotulo: string;
  cenario?: CenarioId;
}

interface Contexto {
  base: FocoDoChat | null;
  definirBase: (b: FocoDoChat | null) => void;
  foco: FocoDoChat | null;
  focar: (f: FocoDoChat) => void;
  limpar: () => void;
}

const Ctx = createContext<Contexto | null>(null);
const SEM_PROVEDOR: Contexto = { base: null, definirBase: () => {}, foco: null, focar: () => {}, limpar: () => {} };

export function ProvedorDoChat({ children }: { children: ReactNode }) {
  const [base, definirBase] = useState<FocoDoChat | null>(null);
  const [foco, setFoco] = useState<FocoDoChat | null>(null);
  const focar = useCallback((f: FocoDoChat) => {
    setFoco(f);
    chat.abrir();
  }, []);
  const limpar = useCallback(() => setFoco(null), []);
  const valor = useMemo(() => ({ base, definirBase, foco, focar, limpar }), [base, foco, focar, limpar]);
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
