import { useEffect, useState } from "react";
import type { Tela } from "./geometria";

/**
 * Mede uma caixa (zero enquanto não há layout). O elemento vem por função de ref e fica em estado: quando a caixa
 * troca de lugar na árvore (o mapa que vai para a tela cheia), a medida acompanha a caixa nova.
 */
export function useMedida<T extends HTMLElement>() {
  const [el, ref] = useState<T | null>(null);
  const [tela, setTela] = useState<Tela>({ w: 0, h: 0 });
  useEffect(() => {
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      const [w, h] = [Math.round(r.width), Math.round(r.height)];
      if (w > 0 && h > 0) setTela((t) => (t.w === w && t.h === h ? t : { w, h }));
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return { ref, el, tela };
}
