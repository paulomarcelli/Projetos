/**
 * Porta de entrada do painel lateral animado (painel-lateral.tsx), carregado sob demanda.
 *
 * - O módulo (Motion + Radix + Animate UI) não entra no pacote principal: baixa quando o navegador fica ocioso depois
 *   da página pronta (pré-carga) ou, no máximo, no primeiro clique que abre um painel.
 * - O painel só monta na primeira abertura e depois fica montado, fechado: é isso que deixa a SAÍDA animar (o Animate
 *   UI precisa ver `aberto` passar de true para false).
 */
import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import type { PropsDoPainelLateral } from "./painel-lateral";

/** O módulo, quando já chegou: renderiza direto, sem passar pelo Suspense (que atrasaria a abertura um quadro). */
let Carregado: ComponentType<PropsDoPainelLateral> | null = null;
let promessa: Promise<{ default: ComponentType<PropsDoPainelLateral> }> | null = null;
const carregar = (): Promise<{ default: ComponentType<PropsDoPainelLateral> }> =>
  (promessa ??= import("./painel-lateral").then((m) => {
    Carregado = m.default;
    return { default: m.default };
  }));
const PainelLateralAnimado = lazy(carregar);

let preCarregado = false;
/** Baixa o módulo quando o navegador estiver ocioso (uma vez por visita). */
export function usePreCarregarPainelLateral() {
  useEffect(() => {
    if (preCarregado || typeof window === "undefined") return;
    preCarregado = true;
    const ocioso = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1200));
    ocioso(() => void carregar());
  }, []);
}

export function PainelLateral(props: PropsDoPainelLateral) {
  const [jaAbriu, setJaAbriu] = useState(props.aberto);
  if (props.aberto && !jaAbriu) setJaAbriu(true);
  if (!jaAbriu) return null;
  if (Carregado) return <Carregado {...props} />;
  return (
    <Suspense fallback={null}>
      <PainelLateralAnimado {...props} />
    </Suspense>
  );
}
