/**
 * Gaveta, folha e painel sobreposto (spec v3 §3.1): o foco fica preso dentro enquanto está aberto, Esc fecha e, ao
 * fechar, o foco volta ao elemento que abriu.
 */
import { useEffect, useRef } from "react";

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function usePrenderFoco<T extends HTMLElement>(ativo: boolean, aoFechar: () => void, { prender = true }: { prender?: boolean } = {}) {
  const ref = useRef<T>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  useEffect(() => {
    if (!ativo) return;
    const origem = document.activeElement as HTMLElement | null;
    const el = ref.current;
    // o primeiro controle (ou o próprio painel) recebe o foco
    const primeiro = el?.querySelector<HTMLElement>("[data-foco-inicial]") ?? el?.querySelector<HTMLElement>(FOCAVEIS);
    (primeiro ?? el)?.focus({ preventScroll: true });
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        fechar.current();
        return;
      }
      if (!prender || e.key !== "Tab" || !el) return;
      const itens = [...el.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((x) => x.offsetParent !== null || x === document.activeElement);
      if (!itens.length) return;
      const [a, z] = [itens[0], itens[itens.length - 1]];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      if (origem && document.contains(origem)) origem.focus({ preventScroll: true });
    };
  }, [ativo, prender]);
  return ref;
}
