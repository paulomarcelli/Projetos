/**
 * Todos os endereços da interface. A landing e as telas de conta (entrar, criar conta, recuperar
 * e redefinir senha) ficam na raiz; a plataforma, em /app.
 * Trocar um caminho aqui troca em todos os links.
 */
export const ROTAS = {
  landing: "/",
  entrar: "/entrar",
  /** Entrar e voltar para a tela pedida; para a inicial, o endereço fica limpo. */
  entrarPara: (destino: string) => comVolta("/entrar", destino),
  criarConta: "/criar-conta",
  recuperarSenha: "/recuperar-senha",
  redefinirSenha: "/redefinir-senha",
  inicio: "/app",
  conversa: (id: string) => `/app/conversas/${encodeURIComponent(id)}`,
  /** O formulário com horizonte, regiões e dimensões (o ponto de entrada anterior à conversa). */
  novaComParametros: "/app/nova",
  investigacoes: "/app/investigacoes",
  investigacao: (id: string) => `/app/investigacoes/${encodeURIComponent(id)}`,
  /** Uma parada da análise (Entender, Futuros, Fundamentos). */
  parada: (id: string, parada: "entender" | "futuros" | "fundamentos") => `/app/investigacoes/${encodeURIComponent(id)}?parada=${parada}`,
  /** A análise aprofundada de um cenário, ligada à investigação de origem. */
  cenarioDaInvestigacao: (id: string, cenario: string) => `/app/investigacoes/${encodeURIComponent(id)}/cenarios/${encodeURIComponent(cenario)}`,
  relacoes: "/app/relacoes",
  relacoesDe: (id: string) => `/app/relacoes/${encodeURIComponent(id)}`,
  /** Retomar um rascunho na Nova investigação (o endereço antigo, /app/investigacoes?rascunho=, redireciona). */
  rascunho: (id: string) => `/app/nova?rascunho=${encodeURIComponent(id)}`,
  base: "/app/base-cientifica",
  fonte: (id: string) => `/app/base-cientifica/${encodeURIComponent(id)}`,
  /** O documento na página da citação, com o trecho marcado. Vai tudo no endereço: serve para recarregar e para mandar a alguém. */
  trechoDaFonte: (id: string, pagina?: number | null, trecho?: string | null) => {
    const busca = new URLSearchParams();
    if (pagina) busca.set("p", String(pagina));
    // citação longa: basta o começo para a marca cair no lugar certo
    if (trecho) busca.set("trecho", trecho.length > 300 ? trecho.slice(0, trecho.lastIndexOf(" ", 300)) : trecho);
    return `/app/base-cientifica/${encodeURIComponent(id)}${busca.size ? `?${busca}` : ""}`;
  },
  mapas: "/app/mapas",
  cenarios: "/app/cenarios",
  sinais: "/app/sinais",
  monitoramento: "/app/monitoramento",
  /** Linha do tempo de todas as investigações (nova no v3). */
  linhaDoTempo: "/app/linha-do-tempo",
  ajuda: "/app/ajuda",
  favoritos: "/app/favoritos",
  configuracoes: "/app/configuracoes",
  acervo: "/app/configuracoes/acervo",
  acervoDocumento: (id: string) => `/app/configuracoes/acervo/${encodeURIComponent(id)}`,
  designSystem: "/app/design-system",
} as const;

/** Para onde ir depois de entrar: só um endereço da plataforma, nunca outro site. */
export function voltaSegura(volta: string | null): string {
  return volta && /^\/app(?:[/?]|$)/.test(volta) && !volta.includes("\\") ? volta : "/app";
}

/** O endereço de uma tela de conta levando junto a volta (`?volta=`). */
export function comVolta(rota: string, destino: string): string {
  return destino === "/app" ? rota : `${rota}?volta=${encodeURIComponent(destino)}`;
}
