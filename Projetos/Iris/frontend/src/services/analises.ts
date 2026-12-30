/**
 * A análise gerada pelo motor prospectivo: `GET /prospective/analyses/{id}?formato=frontend` (Fase 4, docs/BACKEND.md).
 * O envelope diz o estado; com `formato=frontend`, `analise` é um ResultadoDeInvestigacao (nulo enquanto gera ou se
 * falhou). Só leitura, sem custo de LLM. A prévia não chama: abre o exemplo (useInvestigacao).
 */
import { API_BASE } from "../config/env";
import type { ResultadoDeInvestigacao } from "../types/investigacao";
import { ErroApi, pedir } from "./api";
import { conferirSessao } from "./sessao";

type EnvelopeDaAnalise =
  | { estado: "pronta"; r: ResultadoDeInvestigacao }
  /** A base não tinha nada sobre os atores; nenhum modelo foi chamado. Pode vir com ou sem resultado. */
  | { estado: "evidencia_insuficiente"; r: ResultadoDeInvestigacao | null }
  | { estado: "gerando"; criadaEm: string | null }
  | { estado: "falhou"; mensagem: string };

/** Uma linha da lista da conta: o bastante para reconhecer e abrir a análise. */
export interface ResumoDaAnalise {
  id: string;
  pergunta: string;
  estado: "gerando" | "pronta" | "evidencia_insuficiente" | "falhou";
  criada_em: string;
  concluida_em: string | null;
  horizonte_fim?: number | null;
}

const POR_PAGINA = 100;
const MAXIMO_DE_PAGINAS = 10;

/** As análises guardadas de quem pede, da mais recente para a mais antiga (até 1.000). */
export async function listarAnalises(): Promise<ResumoDaAnalise[]> {
  const todas = new Map<string, ResumoDaAnalise>();
  for (let i = 0; i < MAXIMO_DE_PAGINAS; i++) {
    const pagina = await pedir<ResumoDaAnalise[]>(`/prospective/analyses?limite=${POR_PAGINA}&deslocamento=${i * POR_PAGINA}`);
    if (!Array.isArray(pagina)) throw new ErroApi(200, "resposta_invalida", FORA_DO_CONTRATO);
    for (const x of pagina) todas.set(x.id, x);
    if (pagina.length < POR_PAGINA) break;
  }
  return [...todas.values()];
}

/** Apaga a análise da conta. Uma que já não existe conta como apagada. */
export async function excluirAnalise(id: string): Promise<void> {
  try {
    await pedir<void>(`/prospective/analyses/${encodeURIComponent(id)}`, { method: "DELETE" });
  } catch (e) {
    if (!(e instanceof ErroApi && e.codigo === "analysis_not_found")) throw e;
  }
}

const SEM_CONEXAO = "Não foi possível falar com o servidor da Iris. Confira a conexão e tente de novo.";
const FORA_DO_AR = "O servidor da Iris está fora do ar agora. Tente de novo em alguns minutos.";
const RECUSAS: Record<number, string> = {
  401: "Sua sessão terminou. Entre de novo para abrir a análise.",
  429: "O servidor recebeu pedidos demais agora. Tente de novo em alguns minutos.",
};
const FORA_DO_CONTRATO = "O servidor mandou a análise num formato que a interface não reconhece. Nada foi mostrado, para não exibir dado errado.";
const FALHOU_SEM_MOTIVO = "O servidor não informou o motivo.";

/**
 * Busca o envelope. Lança ErroApi:
 * - `analysis_not_found` (404 da rota; inclui análise de outra pessoa e id fora do formato, que dá 422);
 * - `sem_motor` (o servidor não tem a rota: 404 sem o código da análise, ou 405);
 * - `offline`, `fora_do_ar`, `resposta_invalida`.
 */
export async function buscarAnalise(id: string, sinal?: AbortSignal): Promise<EnvelopeDaAnalise> {
  let resposta: Response;
  try {
    resposta = await fetch(`${API_BASE}/prospective/analyses/${encodeURIComponent(id)}?formato=frontend`, {
      headers: { Accept: "application/json" },
      signal: sinal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ErroApi(0, "offline", SEM_CONEXAO);
  }
  conferirSessao(resposta.status);
  let corpo: unknown = null;
  try {
    corpo = await resposta.json();
  } catch (e) {
    if (sinal?.aborted) throw e; // cancelada no meio da leitura: não é uma resposta inválida
    corpo = null;
  }
  const codigo = corpo && typeof corpo === "object" && "code" in corpo ? (corpo as { code?: unknown }).code : undefined;
  if (resposta.status === 404 || resposta.status === 422) {
    if (codigo === "analysis_not_found" || resposta.status === 422) throw new ErroApi(404, "analysis_not_found", "Análise não encontrada.");
    throw new ErroApi(404, "sem_motor", "O servidor não tem o motor de análises.");
  }
  if (resposta.status === 405 || resposta.status === 501) throw new ErroApi(resposta.status, "sem_motor", "O servidor não tem o motor de análises.");
  if (!resposta.ok) throw new ErroApi(resposta.status, resposta.status >= 500 ? "fora_do_ar" : `http_${resposta.status}`, RECUSAS[resposta.status] ?? FORA_DO_AR);
  const envelope = lerEnvelope(corpo);
  if (!envelope) throw new ErroApi(resposta.status, "resposta_invalida", FORA_DO_CONTRATO);
  return envelope;
}

/** Confere o mínimo do envelope e do resultado (o resto é o contrato tipado: a Sabrina validou as análises reais). */
export function lerEnvelope(v: unknown): EnvelopeDaAnalise | null {
  if (!v || typeof v !== "object") return null;
  const e = v as { estado?: unknown; analise?: unknown; erro?: unknown; criada_em?: unknown };
  const r = pareceResultado(e.analise) ? (e.analise as ResultadoDeInvestigacao) : null;
  switch (e.estado) {
    case "pronta":
      return r ? { estado: "pronta", r } : null;
    case "evidencia_insuficiente":
      return { estado: "evidencia_insuficiente", r };
    case "gerando":
      return { estado: "gerando", criadaEm: typeof e.criada_em === "string" ? e.criada_em : null };
    case "falhou": {
      const m = e.erro && typeof e.erro === "object" ? (e.erro as { mensagem?: unknown }).mensagem : undefined;
      return { estado: "falhou", mensagem: typeof m === "string" && m.trim() ? m.trim() : FALHOU_SEM_MOTIVO };
    }
    default:
      return null;
  }
}

function pareceResultado(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return typeof r.id === "string" && typeof r.pergunta === "string" && Array.isArray(r.cenarios) && Array.isArray(r.atores) && Array.isArray(r.evidencias);
}

/**
 * Intervalo até a próxima consulta enquanto a análise gera: começa em 3 s e cresce até 60 s, para não martelar o
 * servidor (uma análise leva de um a alguns minutos).
 */
export function intervaloDaConsulta(tentativa: number): number {
  const passos = [3_000, 5_000, 8_000, 13_000, 21_000, 34_000];
  return passos[tentativa] ?? 60_000;
}
