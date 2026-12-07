/**
 * Notícias sob demanda (`POST /news/context`): buscadas só quando uma análise é criada, sobre o tema dela.
 * Não há central de notícias nem coleta contínua. Na prévia publicada não há servidor: a função recusa com o
 * código `previa`. Nenhuma notícia é simulada.
 */

import { API_BASE, PREVIA } from "../config/env";
import type { ContextoDeNoticias } from "../types/noticias";
import { ErroApi } from "./api";
import { cabecalhoCsrf } from "./csrf";

const SEM_CONEXAO = "Não foi possível falar com a API. Confira se o servidor está em execução e tente de novo.";
export const MENSAGEM_PREVIA = "A prévia publicada roda sem servidor, então não busca notícias.";

export interface OpcoesDaBusca {
  /** Quantas notícias, de 1 a 15 (padrão 8). */
  limite?: number;
  /** Só notícias destas últimas horas, de 1 a 720 (padrão 72). */
  horas?: number;
  sinal?: AbortSignal;
}

export async function buscarNoticiasDoTema(tema: string, opcoes: OpcoesDaBusca = {}): Promise<ContextoDeNoticias> {
  if (PREVIA) throw new ErroApi(0, "previa", MENSAGEM_PREVIA);
  let resposta: Response;
  try {
    resposta = await fetch(`${API_BASE}/news/context`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...cabecalhoCsrf() },
      body: JSON.stringify({ tema, limite: opcoes.limite ?? 8, horas: opcoes.horas ?? 72 }),
      signal: opcoes.sinal,
    });
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === "AbortError") throw erro;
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
  return corpo as ContextoDeNoticias;
}
