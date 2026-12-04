/**
 * Cliente da Central de notícias (`/news`). Na prévia publicada não há servidor: as funções recusam
 * com o código `previa` e a tela explica isso. Nenhuma notícia é simulada.
 */

import { API_BASE, PREVIA } from "../config/env";
import type { ListaDeNoticias, Noticia, RespostaComFontes, ResultadoDaBusca } from "../types/noticias";
import { ErroApi } from "./api";

const SEM_CONEXAO = "Não foi possível falar com a API. Confira se o servidor está em execução e tente de novo.";
export const MENSAGEM_PREVIA = "A prévia publicada roda sem servidor, então não recebe notícias.";

async function pedir<T>(caminho: string, init?: RequestInit): Promise<T> {
  if (PREVIA) throw new ErroApi(0, "previa", MENSAGEM_PREVIA);
  let resposta: Response;
  try {
    resposta = await fetch(API_BASE + caminho, { headers: { Accept: "application/json", "Content-Type": "application/json" }, ...init });
  } catch {
    throw new ErroApi(0, "offline", SEM_CONEXAO);
  }
  let corpo: unknown = null;
  try {
    corpo = await resposta.json();
  } catch {
    corpo = null;
  }
  if (!resposta.ok) {
    if (corpo === null && resposta.status >= 500) throw new ErroApi(0, "offline", SEM_CONEXAO);
    const c = (corpo ?? {}) as { detail?: unknown; code?: unknown };
    throw new ErroApi(
      resposta.status,
      typeof c.code === "string" ? c.code : `http_${resposta.status}`,
      typeof c.detail === "string" ? c.detail : "A requisição não pôde ser concluída.",
    );
  }
  return corpo as T;
}

export function listarNoticias(opcoes: { limite?: number; deslocamento?: number; veiculo?: string } = {}): Promise<ListaDeNoticias> {
  const q = new URLSearchParams({ limite: String(opcoes.limite ?? 30), deslocamento: String(opcoes.deslocamento ?? 0) });
  if (opcoes.veiculo) q.set("veiculo", opcoes.veiculo);
  return pedir(`/news?${q}`);
}

export function pesquisarNoticias(q: string, k = 10): Promise<ResultadoDaBusca> {
  return pedir(`/news/search?${new URLSearchParams({ q, k: String(k) })}`);
}

export function perguntarSobreNoticias(pergunta: string): Promise<RespostaComFontes> {
  return pedir("/news/ask", { method: "POST", body: JSON.stringify({ pergunta }) });
}

/**
 * Notícias novas em tempo real (Server-Sent Events). Devolve a função que fecha a conexão.
 * O navegador reconecta sozinho; `aoMudarConexao` informa se está ligada.
 */
export function acompanharNoticias(aoChegar: (n: Noticia) => void, aoMudarConexao?: (ligada: boolean) => void): () => void {
  if (PREVIA || typeof EventSource === "undefined") return () => {};
  const fonte = new EventSource(`${API_BASE}/news/stream`);
  fonte.addEventListener("noticia", (evento) => {
    try {
      aoChegar(JSON.parse((evento as MessageEvent<string>).data) as Noticia);
    } catch {
      /* evento malformado: ignora */
    }
  });
  fonte.onopen = () => aoMudarConexao?.(true);
  fonte.onerror = () => aoMudarConexao?.(false);
  return () => fonte.close();
}
