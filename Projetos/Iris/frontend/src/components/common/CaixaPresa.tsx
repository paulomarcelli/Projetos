import type { ReactNode } from "react";

/**
 * Conta à página a altura da caixa presa (`--altura-base`, lida em globais.css), para a rolagem e o foco do teclado
 * pararem acima dela. Sem isso, o que chega ao fim da conversa fica escondido atrás do campo de texto.
 */
function medir(el: HTMLElement | null) {
  if (!el) return;
  const raiz = document.documentElement.style;
  const contar = () => raiz.setProperty("--altura-base", `${Math.ceil(el.getBoundingClientRect().height)}px`);
  contar();
  const olheiro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(contar);
  olheiro?.observe(el);
  return () => {
    olheiro?.disconnect();
    raiz.removeProperty("--altura-base");
  };
}

/** A faixa presa embaixo de uma conversa em página inteira: o campo de texto e o que vem junto dele. */
export function CaixaPresa({ children }: { children: ReactNode }) {
  return (
    <div ref={medir} className="sticky bottom-0 z-10 mt-auto bg-v3-fundo pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      {children}
    </div>
  );
}
