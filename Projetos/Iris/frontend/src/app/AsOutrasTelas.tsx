import { useEffect, type ComponentType } from "react";

/** O arquivo de uma tela, para o `lazy` do React. */
export type Carregar = () => Promise<{ default: ComponentType }>;

/**
 * Depois que a tela aberta aparece, as outras chegam uma de cada vez, com o navegador parado: o clique já as encontra aqui. Quem
 * pediu ao navegador para poupar dados baixa só o que abrir.
 */
export function AsOutrasTelas({ telas }: { telas: Carregar[] }) {
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let saiu = false;
    const parado = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const chamar = (i: number) => {
      if (saiu || i >= telas.length) return;
      // se não chegar agora, chega (ou avisa) quando a pessoa abrir a tela
      parado(() => void (saiu || telas[i]().catch(() => undefined).then(() => chamar(i + 1))));
    };
    // o fôlego deixa terminar o que a própria tela ainda busca: a fonte, os dados, o mapa
    const folego = window.setTimeout(() => chamar(0), 2000);
    return () => {
      saiu = true;
      window.clearTimeout(folego);
    };
  }, [telas]);
  return null;
}
