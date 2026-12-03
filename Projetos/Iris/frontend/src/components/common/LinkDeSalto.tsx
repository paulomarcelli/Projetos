/**
 * Link para um ponto da mesma página ("Pular para o conteúdo", âncoras da landing).
 *
 * Com HashRouter (prévia publicada), um `<a href="#conteudo">` comum trocaria a ROTA para "conteudo". Aqui o clique
 * não muda o endereço: rola até o alvo e leva o foco para ele (o alvo ganha tabIndex -1 se não for focável), como o
 * navegador faria com uma âncora. O `href` continua na marcação para o leitor de tela e para "abrir em nova aba".
 */
import type { AnchorHTMLAttributes, MouseEvent } from "react";

export function irPara(alvo: string) {
  const el = document.getElementById(alvo);
  if (!el) return;
  if (!el.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute("tabindex", "-1");
  const reduzir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.movimento === "reduzido";
  // o foco antes da rolagem: focar depois cancelaria a rolagem suave
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ behavior: reduzir ? "auto" : "smooth", block: "start" });
}

export function LinkDeSalto({ alvo, onClick, ...resto }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { alvo: string }) {
  return (
    <a
      {...resto}
      href={`#${alvo}`}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        irPara(alvo);
      }}
    />
  );
}
