/**
 * A análise aberta: o resultado (`r`) e os índices (`ix`) para achar pelo id o ator, o sinal, a evidência e a fonte, com
 * o número que ela tem na bibliografia. Tudo o que está embaixo lê daqui; nenhuma tela guarda cópia destes dados.
 */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Ator } from "../../../types/ator";
import type { Sinal } from "../../../types/evento";
import type { Evidencia, Fonte } from "../../../types/fonte";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";

export interface Indices {
  atores: Map<string, Ator>;
  sinais: Map<string, Sinal>;
  evidencias: Map<string, Evidencia>;
  fontes: Map<string, Fonte>;
  /** Número de cada fonte na bibliografia (1, 2, 3…). */
  numero: Map<string, number>;
}

const porId = <T extends { id: string }>(lista: T[]) => new Map(lista.map((x) => [x.id, x]));

export const indexar = (r: ResultadoDeInvestigacao): Indices => ({
  atores: porId(r.atores),
  sinais: porId(r.sinais),
  evidencias: porId(r.evidencias),
  fontes: porId(r.fontes),
  numero: new Map(r.fontes.map((f, i) => [f.id, i + 1])),
});

const Ctx = createContext<{ r: ResultadoDeInvestigacao; ix: Indices } | null>(null);

export function useResultado() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useResultado fora do ProvedorDoResultado");
  return c;
}

export function ProvedorDoResultado({ r, children }: { r: ResultadoDeInvestigacao; children: ReactNode }) {
  const valor = useMemo(() => ({ r, ix: indexar(r) }), [r]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
