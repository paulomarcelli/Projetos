/** "Reduzir movimento": o pedido do sistema ou a preferência "Reduzir sempre" (Configurações). */
export function reduzirMovimento() {
  return (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) || document.documentElement.dataset.movimento === "reduzido";
}

/**
 * Leva um item da análise ao topo (ou ao centro) da área que rola. Dentro de `[data-rolagem-analise]`, rola SÓ essa
 * área: `scrollIntoView` rola também a página, e a barra da análise saía da tela junto com o começo do texto.
 */
export function rolarAte(el: HTMLElement | null | undefined, { bloco = "start", suave = true }: { bloco?: "start" | "center"; suave?: boolean } = {}) {
  if (!el) return;
  const behavior = suave && !reduzirMovimento() ? "smooth" : "auto";
  const area = el.closest<HTMLElement>("[data-rolagem-analise]");
  if (!area?.scrollTo) {
    el.scrollIntoView?.({ behavior, block: bloco });
    return;
  }
  const item = el.getBoundingClientRect();
  const caixa = area.getBoundingClientRect();
  const sobra = bloco === "center" ? Math.max(0, (caixa.height - item.height) / 2) : 16;
  area.scrollTo({ top: Math.max(0, area.scrollTop + item.top - caixa.top - sobra), behavior });
}
