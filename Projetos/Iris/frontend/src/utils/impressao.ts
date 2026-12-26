/**
 * Impressão e PDF. Antes de imprimir:
 *   - a página vai para o tema claro (papel não tem fundo escuro) e volta ao tema da pessoa depois. É a troca de
 *     verdade, no <html>, e não uma cópia dos tokens em @media print: a cópia ficou para trás quando a paleta mudou, e
 *     quem usava o tema escuro recebia um PDF escuro;
 *   - as seções <details> recolhidas abrem (no papel não há clique) e fecham de volta depois.
 * O resto da adaptação ao papel é CSS (@media print em styles/globais.css): menu, abas, painéis e botões escondidos.
 * Conteúdo que só existe depois de um clique é montado por quem o conhece (hooks/useImprimindo.ts).
 */
import { reaplicarTema } from "../store/preferencias";

const abertos = new Set<HTMLDetailsElement>();

/** Abre o que está recolhido e lembra o que abriu, para fechar depois. `data-papel="fechado"`: já sai em outro lugar. */
export function abrirRecolhidos() {
  document.querySelectorAll<HTMLDetailsElement>('details:not([open], [data-papel="fechado"])').forEach((d) => {
    d.open = true;
    abertos.add(d);
  });
}

export function prepararImpressao() {
  window.addEventListener("beforeprint", () => {
    document.documentElement.dataset.tema = "claro";
    abrirRecolhidos();
  });
  window.addEventListener("afterprint", () => {
    reaplicarTema();
    abertos.forEach((d) => (d.open = false));
    abertos.clear();
  });
}
