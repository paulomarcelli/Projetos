/**
 * Fronteira com a API para a conversa. ÚNICO lugar que decide de onde vem a resposta de uma pergunta.
 *
 * Fora da prévia: `POST /conversation/ask` (Fase 5, docs/BACKEND.md), que responde em Server-Sent Events, uma linha
 * `data: {EventoDaPergunta}` por evento: as etapas (pergunta → evidências → atores → cenários) e, por último, a
 * resposta (análise, complemento, indisponível ou erro). Na prévia (`vite --mode previa`) não há servidor: uma
 * demonstração responde com a investigação de exemplo, marcada como tal.
 *
 * Gasta crédito do provedor de IA no servidor. Se a pessoa interromper (ou fechar a página), o `AbortSignal` corta a
 * leitura; o servidor termina a análise e a guarda (o que foi pago não se perde). As etapas trazem o id da análise assim
 * que ela existe: se a conexão cair, a última resposta é a própria análise, que a conversa acompanha por ele.
 */
import { API_BASE } from "../config/env";
import type { AfirmacaoDaResposta, ContextoDaPergunta, Etapa, EventoDaPergunta, Intencao, Resposta } from "../types/conversa";
import { cabecalhoCsrf } from "./csrf";
import { conferirSessao } from "./sessao";

// Condição escrita aqui (e não via PREVIA) para o build normal descartar a demonstração inteira.
const carregarDemonstracao = import.meta.env.MODE === "previa" ? () => import("../previa/conversaDemo") : null;

/** Sem resposta do servidor até os cabeçalhos: desiste. */
const ESPERA_DA_CONEXAO_MS = 30_000;
/** Sem nada por este tempo no meio do fluxo, a conexão morreu: o servidor manda um sinal de vida a cada 15 s. */
const ESPERA_ENTRE_EVENTOS_MS = 60_000;

export const MENSAGENS = {
  semConexao: "Não foi possível falar com o servidor da Iris. Confira a conexão e tente de novo.",
  semResposta: "O servidor da Iris não respondeu a tempo. Tente de novo em alguns minutos.",
  parou: "A Iris ficou mais de um minuto sem dar sinal, e a espera foi encerrada. Tente de novo.",
  caiu: "A conexão caiu antes da resposta.",
  foraDoAr: "O servidor da Iris está fora do ar agora. Tente de novo em alguns minutos.",
  invalida: "O servidor mandou uma resposta que a interface não reconhece. Nada foi mostrado, para não exibir dado errado.",
  recusada: "O servidor recusou a pergunta.",
} as const;

export async function* perguntar(pergunta: string, contexto: ContextoDaPergunta, sinal: AbortSignal): AsyncGenerator<EventoDaPergunta> {
  if (carregarDemonstracao) {
    const { perguntarNaDemonstracao } = await carregarDemonstracao();
    yield* perguntarNaDemonstracao(pergunta, contexto, sinal);
    return;
  }
  yield* perguntarAoServidor(pergunta, contexto, sinal);
}

const erro = (mensagem: string): EventoDaPergunta => ({ tipo: "resposta", resposta: { tipo: "erro", mensagem } });
const abortada = () => new DOMException("Pergunta interrompida", "AbortError");

/** A análise que o servidor já está fazendo (ou já fez): a conversa a abre pelo id, esperando se ela ainda gera. */
export const acompanharPeloId = (investigacaoId: string): Resposta => ({ tipo: "analise", investigacaoId, versao: 1, cenarios: "prontos", demonstracao: false });

/**
 * Lê o fluxo SSE de `POST /conversation/ask`. Interrupção pela pessoa sai como AbortError (quem chama diz
 * "interrompida"); qualquer outra falha vira o último evento, uma resposta de erro com texto honesto.
 */
export async function* perguntarAoServidor(
  pergunta: string,
  contexto: ContextoDaPergunta,
  sinal: AbortSignal,
  esperas = { conexao: ESPERA_DA_CONEXAO_MS, eventos: ESPERA_ENTRE_EVENTOS_MS },
): AsyncGenerator<EventoDaPergunta> {
  if (sinal.aborted) throw abortada();
  // controle próprio, ligado ao de fora: o tempo de espera também corta, mas não conta como "interrompida pela pessoa"
  const controle = new AbortController();
  const repassar = () => controle.abort();
  sinal.addEventListener("abort", repassar, { once: true });
  let esgotou: "conexao" | "eventos" | null = null;
  let emCurso: string | undefined;
  /** A conexão se foi. A análise que já existe segue no servidor, e perdê-la aqui não é uma falha dela. */
  const queda = (mensagem: string): EventoDaPergunta => (emCurso ? { tipo: "resposta", resposta: acompanharPeloId(emCurso) } : erro(mensagem));
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const armar = (qual: "conexao" | "eventos") => {
    clearTimeout(relogio);
    relogio = setTimeout(() => {
      esgotou = qual;
      controle.abort();
    }, esperas[qual]);
  };

  try {
    armar("conexao");
    let resposta: Response;
    try {
      resposta = await fetch(`${API_BASE}/conversation/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream", ...cabecalhoCsrf() },
        body: JSON.stringify({ pergunta: pergunta.trim().slice(0, LIMITES.pergunta), contexto: contextoNosLimites(contexto) }),
        signal: controle.signal,
      });
    } catch {
      if (sinal.aborted) throw abortada();
      yield erro(esgotou ? MENSAGENS.semResposta : MENSAGENS.semConexao);
      return;
    }
    conferirSessao(resposta.status);

    const emFluxo = (resposta.headers.get("Content-Type") ?? "").includes("text/event-stream");
    if (!emFluxo) {
      // rota ausente neste servidor (versão sem a Fase 5): a conversa só não está ligada; não é erro da pessoa
      if (resposta.status === 404 || resposta.status === 405 || resposta.status === 501) {
        yield { tipo: "resposta", resposta: { tipo: "indisponivel" } };
        return;
      }
      // erro em JSON antes do fluxo (422/503) ou resposta inteira em JSON
      yield resposta.ok ? await respostaEmJson(resposta) : erro(await mensagemDoErro(resposta));
      return;
    }
    // em SSE, o servidor manda o evento de erro com o texto certo qualquer que seja o status (429, 422, 413, 503)
    if (!resposta.body) {
      yield erro(resposta.ok ? MENSAGENS.caiu : await mensagemDoErro(resposta));
      return;
    }
    const statusDeErro = !resposta.ok;

    armar("eventos");
    const leitor = resposta.body.getReader();
    const decodificador = new TextDecoder();
    let resto = "";
    let respondeu = false;
    try {
      for (;;) {
        let parte: ReadableStreamReadResult<Uint8Array>;
        try {
          parte = await leitor.read();
        } catch {
          if (sinal.aborted) throw abortada();
          yield queda(esgotou === "eventos" ? MENSAGENS.parou : MENSAGENS.caiu);
          return;
        }
        if (parte.done) break;
        armar("eventos");
        resto += decodificador.decode(parte.value, { stream: true });
        const blocos = resto.split(/\r?\n\r?\n/);
        resto = blocos.pop() ?? "";
        for (const bloco of blocos) {
          const ev = lerEvento(bloco);
          if (ev === null) continue;
          if (ev === "invalido") {
            yield erro(MENSAGENS.invalida);
            return;
          }
          yield ev;
          if (ev.tipo !== "resposta") {
            emCurso = ev.investigacaoId ?? emCurso;
            continue;
          }
          respondeu = true;
          // a análise pode vir em duas partes (cenários "gerando" → "prontos"); o resto encerra o fluxo
          if (ev.resposta.tipo !== "analise" || ev.resposta.cenarios === "prontos") return;
        }
      }
      resto += decodificador.decode();
      const ultimo = resto.trim() ? lerEvento(resto) : null;
      if (ultimo === "invalido") {
        yield erro(MENSAGENS.invalida);
        return;
      }
      if (ultimo) {
        yield ultimo;
        if (ultimo.tipo === "resposta") respondeu = true;
      }
      if (!respondeu) yield statusDeErro ? erro(mensagemPeloStatus(resposta.status, null)) : queda(MENSAGENS.caiu);
    } finally {
      leitor.cancel().catch(() => {});
    }
  } finally {
    clearTimeout(relogio);
    sinal.removeEventListener("abort", repassar);
  }
}

/** Os limites do servidor (prospective_engine/conversa.py): acima deles, 422 e nenhuma resposta. */
const LIMITES = { pergunta: 500, anteriores: 50, anterior: 2000, texto: 500, atores: 12, ator: 200, documentos: 50 } as const;

/** Corta o contexto nos limites do servidor: as 50 perguntas anteriores mais recentes, rótulos e textos até 500. */
export function contextoNosLimites(c: ContextoDaPergunta): ContextoDaPergunta {
  const corta = (t: string | undefined, n: number = LIMITES.texto) => (t === undefined ? undefined : t.slice(0, n));
  const d = c.delimitacao;
  return {
    ...c,
    anteriores: c.anteriores.slice(-LIMITES.anteriores).map((p) => p.slice(0, LIMITES.anterior)),
    ...(c.foco ? { foco: { ...c.foco, rotulo: c.foco.rotulo.slice(0, LIMITES.texto) } } : {}),
    ...(d
      ? {
          delimitacao: {
            ...d,
            recorte: corta(d.recorte),
            objetivo: corta(d.objetivo),
            atores: d.atores?.slice(0, LIMITES.atores).map((a) => a.slice(0, LIMITES.ator)),
            documentos: d.documentos?.slice(0, LIMITES.documentos),
          },
        }
      : {}),
  };
}

async function lerJson(resposta: Response): Promise<unknown> {
  try {
    return await resposta.json();
  } catch {
    return null;
  }
}

/** Resposta 2xx que não veio em SSE: um evento ou uma resposta em JSON; fora disso, inválida. */
async function respostaEmJson(resposta: Response): Promise<EventoDaPergunta> {
  const corpo = await lerJson(resposta);
  if (corpo && typeof corpo === "object") {
    const ev = lerEvento(`data: ${JSON.stringify("tipo" in corpo && corpo.tipo !== "resposta" && corpo.tipo !== "etapa" ? { tipo: "resposta", resposta: corpo } : corpo)}`);
    if (ev && ev !== "invalido" && ev.tipo === "resposta") return ev;
  }
  return erro(MENSAGENS.invalida);
}

async function mensagemDoErro(resposta: Response): Promise<string> {
  const c = (await lerJson(resposta)) as { detail?: unknown } | null;
  return mensagemPeloStatus(resposta.status, c && typeof c.detail === "string" && c.detail.trim() ? c.detail.trim() : null);
}

/** Texto do erro pelo status, quando o servidor não mandou um evento de erro. 502/503/504 sem motivo = fora do ar
 *  (o proxy responde assim quando a API está desligada); "não respondeu a tempo" fica só para o tempo esgotado. */
function mensagemPeloStatus(status: number, detalhe: string | null): string {
  if (status === 422 && !detalhe) return `${MENSAGENS.recusada} Confira se ela tem entre 3 e ${LIMITES.pergunta} caracteres e tente de novo.`;
  if (status === 429) return detalhe ?? "O servidor está ocupado com outras análises agora. Tente de novo em alguns minutos.";
  if (status === 503 && detalhe) return `O servidor da Iris está fora do ar agora: ${detalhe}`;
  if (status >= 500) return MENSAGENS.foraDoAr;
  return detalhe ? `${MENSAGENS.recusada} ${detalhe}` : MENSAGENS.recusada;
}

const ETAPAS: Etapa[] = ["pergunta", "evidencias", "atores", "cenarios"];
const TIPOS_DE_AFIRMACAO: AfirmacaoDaResposta["tipo"][] = ["fato", "inferencia", "hipotese", "limitacao"];
const INTENCOES: Intencao[] = ["brasil", "interesses", "alteracoes", "historia", "indicadores", "livre"];

/** Um bloco SSE → evento. `null`: bloco sem dados (comentário, keep-alive). "invalido": fora do contrato. */
export function lerEvento(bloco: string): EventoDaPergunta | null | "invalido" {
  const dados = bloco
    .split(/\r?\n/)
    .filter((l) => l.startsWith("data:"))
    .map((l) => l.slice(5).replace(/^ /, ""))
    .join("\n");
  if (!dados) return null;
  let v: unknown;
  try {
    v = JSON.parse(dados);
  } catch {
    return "invalido";
  }
  if (!v || typeof v !== "object") return "invalido";
  const o = v as { tipo?: unknown; etapa?: unknown; investigacaoId?: unknown; resposta?: unknown };
  if (o.tipo === "etapa") {
    if (!ETAPAS.includes(o.etapa as Etapa)) return "invalido";
    return { tipo: "etapa", etapa: o.etapa as Etapa, ...(typeof o.investigacaoId === "string" && o.investigacaoId ? { investigacaoId: o.investigacaoId } : {}) };
  }
  if (o.tipo !== "resposta") return "invalido";
  const r = validarResposta(o.resposta);
  return r ? { tipo: "resposta", resposta: r } : "invalido";
}

function validarResposta(v: unknown): Resposta | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Record<string, unknown>;
  switch (r.tipo) {
    case "indisponivel":
      return { tipo: "indisponivel" };
    case "erro":
      return { tipo: "erro", mensagem: typeof r.mensagem === "string" && r.mensagem.trim() ? r.mensagem.trim() : "A Iris não conseguiu responder." };
    case "analise":
      if (typeof r.investigacaoId !== "string" || typeof r.versao !== "number") return null;
      return {
        tipo: "analise",
        investigacaoId: r.investigacaoId,
        versao: r.versao,
        cenarios: r.cenarios === "gerando" ? "gerando" : "prontos",
        demonstracao: r.demonstracao === true,
      };
    case "complemento": {
      if (typeof r.investigacaoId !== "string") return null;
      const afirmacoes = Array.isArray(r.afirmacoes) ? r.afirmacoes.map(validarAfirmacao).filter((a): a is AfirmacaoDaResposta => !!a) : undefined;
      return {
        tipo: "complemento",
        investigacaoId: r.investigacaoId,
        intencao: INTENCOES.includes(r.intencao as Intencao) ? (r.intencao as Intencao) : "livre",
        demonstracao: r.demonstracao === true,
        ...(afirmacoes ? { afirmacoes } : {}),
      };
    }
    default:
      return null;
  }
}

/** Probabilidade em número ("40% de chance", "probabilidade de 0,3"): nunca é mostrada. */
const PROBABILIDADE_EM_NUMERO = /\d+(?:[.,]\d+)?\s*%\s*(?:de\s+)?(?:chances?|probabilidade)|probabilidade\s+(?:de\s+)?(?:\d|cerca)/i;

function validarAfirmacao(v: unknown): AfirmacaoDaResposta | null {
  if (!v || typeof v !== "object") return null;
  const a = v as Record<string, unknown>;
  const tipo = a.tipo as AfirmacaoDaResposta["tipo"];
  if (!TIPOS_DE_AFIRMACAO.includes(tipo) || typeof a.texto !== "string" || !a.texto.trim()) return null;
  // o servidor já descarta essas duas; aqui é a segunda trava
  if (PROBABILIDADE_EM_NUMERO.test(a.texto)) return null;
  const evidencias = Array.isArray(a.evidencias) ? a.evidencias.filter((e): e is string => typeof e === "string") : [];
  if (tipo === "fato" && !evidencias.length) return null;
  return { tipo, texto: a.texto.trim(), evidencias };
}
