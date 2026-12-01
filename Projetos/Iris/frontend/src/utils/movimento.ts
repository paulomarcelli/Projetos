/** "Reduzir movimento": o pedido do sistema ou a preferência "Reduzir sempre" (Configurações). */
export function reduzirMovimento() {
  return (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) || document.documentElement.dataset.movimento === "reduzido";
}
