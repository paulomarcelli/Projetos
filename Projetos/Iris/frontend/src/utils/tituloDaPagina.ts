/**
 * Título da aba por rota (M2 da auditoria, WCAG 2.4.2): "<Tela> · Iris". A landing leva o nome e o que a Iris faz.
 *
 * `TituloDaRota` (montado uma vez, antes das rotas) põe o título da tela a partir do endereço. Uma página com título
 * de conteúdo (a pergunta da análise, o nome do documento) chama `useTituloDaPagina`: o efeito dela roda depois e
 * vale por cima. Ao sair, volta o título da rota.
 */
import { useEffect } from "react";
import { useLocation } from "react-router";

export const TITULO_DA_LANDING = "Iris · Análise prospectiva em Relações Internacionais";
const SUFIXO = " · Iris";

/** Padrão do caminho → nome da tela. A ordem importa: o mais específico primeiro. */
const TELAS: [RegExp, string][] = [
  [/^\/entrar$/, "Entrar"],
  [/^\/criar-conta$/, "Criar conta"],
  [/^\/recuperar-senha$/, "Recuperar a senha"],
  [/^\/redefinir-senha$/, "Redefinir a senha"],
  [/^\/app$/, "Nova investigação"],
  [/^\/app\/nova$/, "Nova investigação"],
  [/^\/app\/conversas\/[^/]+$/, "Conversa"],
  [/^\/app\/investigacoes$/, "Minhas investigações"],
  [/^\/app\/investigacoes\/[^/]+\/cenarios\/[^/]+$/, "Cenário"],
  [/^\/app\/investigacoes\/[^/]+$/, "Investigação"],
  [/^\/app\/relacoes(\/[^/]+)?$/, "Mapa de relações"],
  [/^\/app\/base-cientifica$/, "Base de conhecimento"],
  [/^\/app\/base-cientifica\/[^/]+$/, "Documento"],
  [/^\/app\/monitoramento$/, "Monitoramento"],
  [/^\/app\/linha-do-tempo$/, "Linha do tempo"],
  [/^\/app\/noticias$/, "Central de notícias"],
  [/^\/app\/ajuda$/, "Ajuda e metodologia"],
  [/^\/app\/favoritos$/, "Favoritos"],
  [/^\/app\/configuracoes$/, "Configurações"],
  [/^\/app\/configuracoes\/acervo$/, "Gestão do acervo"],
  [/^\/app\/configuracoes\/acervo\/[^/]+$/, "Documento do acervo"],
  [/^\/app\/design-system$/, "Sistema de design"],
];

export function tituloDaRota(caminho: string): string {
  const c = caminho.length > 1 ? caminho.replace(/\/+$/, "") : caminho;
  if (c === "/" || c === "") return TITULO_DA_LANDING;
  const tela = TELAS.find(([p]) => p.test(c));
  return `${tela ? tela[1] : "Página não encontrada"}${SUFIXO}`;
}

/** Título de conteúdo (encurtado para caber na aba); `null` deixa o da rota. */
export function useTituloDaPagina(titulo: string | null | undefined) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!titulo) return;
    const curto = titulo.length > 70 ? `${titulo.slice(0, 69).trimEnd()}…` : titulo;
    document.title = `${curto}${SUFIXO}`;
    return () => {
      // ao trocar de tela, o TituloDaRota da tela nova roda depois e vale
      document.title = tituloDaRota(pathname);
    };
  }, [titulo, pathname]);
}

export function TituloDaRota() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = tituloDaRota(pathname);
  }, [pathname]);
  return null;
}
