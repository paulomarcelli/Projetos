import { useEffect, type RefObject } from "react";

/** A tecla "/" leva ao campo de busca da tela, menos quando a pessoa já está escrevendo em algum lugar. */
export function useAtalhoDaBusca(campo: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName))) return;
      e.preventDefault();
      campo.current?.focus();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [campo]);
}
