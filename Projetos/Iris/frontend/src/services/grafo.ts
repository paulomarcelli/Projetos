/**
 * Relações entre países para o mapa: `GET /graph/countries?desde&ate` (contrato estável da Karol, docs/BACKEND.md).
 * Só leitura, sem custo de LLM. Na prévia publicada não há servidor: quem chama usa os dados de exemplo (marcados
 * como exemplo na tela), e esta função recusa com o código `previa`.
 */
import { API_BASE, PREVIA } from "../config/env";
import type { Periodo, RelacaoEntrePaises } from "../types/grafo";
import { ErroApi } from "./api";
import { conferirSessao } from "./sessao";

const SEM_CONEXAO =
  "Não foi possível falar com a API. Confira se o servidor está em execução e tente de novo.";

/** Monta a consulta do período: anos inteiros, em UTC (o backend lê data sem fuso como UTC). */
export function consultaDoPeriodo(periodo: Periodo): string {
  if (!periodo) return "";
  const q = new URLSearchParams({
    desde: `${periodo.desde}-01-01T00:00:00Z`,
    ate: `${periodo.ate}-12-31T23:59:59Z`,
  });
  return `?${q.toString()}`;
}

export async function buscarRelacoesEntrePaises(
  periodo: Periodo,
  sinal?: AbortSignal,
): Promise<RelacaoEntrePaises[]> {
  if (PREVIA)
    throw new ErroApi(0, "previa", "A prévia publicada roda sem servidor.");
  let resposta: Response;
  try {
    resposta = await fetch(
      `${API_BASE}/graph/countries${consultaDoPeriodo(periodo)}`,
      { headers: { Accept: "application/json" }, signal: sinal },
    );
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === "AbortError") throw erro;
    throw new ErroApi(0, "offline", SEM_CONEXAO);
  }
  conferirSessao(resposta.status);
  let corpo: unknown = null;
  try {
    corpo = await resposta.json();
  } catch {
    corpo = null;
  }
  if (!resposta.ok) {
    if (corpo === null && resposta.status >= 500)
      throw new ErroApi(0, "offline", SEM_CONEXAO);
    const c = (corpo ?? {}) as { detail?: unknown; code?: unknown };
    throw new ErroApi(
      resposta.status,
      typeof c.code === "string" ? c.code : `http_${resposta.status}`,
      typeof c.detail === "string"
        ? c.detail
        : "A requisição não pôde ser concluída.",
    );
  }
  return Array.isArray(corpo) ? (corpo as RelacaoEntrePaises[]) : [];
}
