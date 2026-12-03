/**
 * Entrada da prévia publicada (GitHub Pages). A prévia usa HashRouter (decisão do Paulo, 03/12/2026, M1 da auditoria):
 * cada tela tem endereço próprio (`#/entrar`, `#/app/investigacoes/…`), o Voltar do navegador volta uma tela e
 * recarregar mantém a tela. Os endereços antigos da prévia (`#investigacao`, `#cenario-a`, `#relacoes`, `#app`)
 * continuam funcionando: viram a rota nova antes da primeira pintura.
 */
const EXEMPLO = "/app/investigacoes/exemplo-flavio-2026";

/** O hash novo para um hash antigo; `null` quando o hash já é uma rota (ou está vazio). */
export function hashDaPrevia(hash: string): string | null {
  if (!hash || hash === "#" || hash.startsWith("#/")) return null;
  const cenario = /^#cenario-([abc])$/i.exec(hash);
  if (cenario) return `#${EXEMPLO}/cenarios/${cenario[1].toUpperCase()}`;
  if (hash === "#investigacao") return `#${EXEMPLO}`;
  if (hash === "#relacoes") return "#/app/relacoes";
  if (hash === "#app") return "#/app";
  return "#/";
}

/** Troca o hash antigo pelo novo sem criar entrada no histórico. */
export function normalizarHashDaPrevia() {
  const novo = hashDaPrevia(window.location.hash);
  if (novo) window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}${novo}`);
}
