/**
 * Edições do grupo no policy brief. A visão de impressão deixa o grupo escrever direto na folha; cada campo editado
 * fica guardado aqui por caminho ("capa.tema", "cenarios.1.narrativa"...) e entra no documento, na impressão e no .md.
 * O conteúdo gerado pela Iris não muda: as edições ficam por cima e podem ser desfeitas. Campo apagado volta ao
 * original (ou ao espaço "A preencher").
 */
import type { FormatoDoBrief, Item, PolicyBrief } from "./tipos";

/** Como o texto digitado vira valor: um texto, parágrafos (linha em branco separa) ou lista (uma linha por item). */
export type TipoDeCampo = "texto" | "paragrafos" | "lista";

export interface Edicao {
  tipo: TipoDeCampo;
  valor: string;
}

export type Edicoes = Record<string, Edicao>;

export const paraParagrafos = (v: string) =>
  v
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean);

export const paraLista = (v: string): Item[] =>
  v
    .split("\n")
    .map((t) => t.replace(/^\s*[-•*]\s+/, "").trim())
    .filter(Boolean)
    .map((texto) => ({ titulo: "", texto }));

function converter(e: Edicao): unknown {
  if (e.tipo === "paragrafos") return paraParagrafos(e.valor);
  if (e.tipo === "lista") return paraLista(e.valor);
  return e.valor.trim();
}

const vazia = (x: unknown) => (Array.isArray(x) ? x.length === 0 : x === "");

/** O brief com as edições do grupo aplicadas. Caminho que não existe é ignorado; campo esvaziado volta ao original. */
export function aplicarEdicoes(b: PolicyBrief, ed: Edicoes): PolicyBrief {
  const chaves = Object.keys(ed);
  if (!chaves.length) return b;
  const novo = structuredClone(b) as unknown as Record<string, unknown>;
  for (const caminho of chaves) {
    const valor = converter(ed[caminho]);
    if (vazia(valor)) continue;
    const partes = caminho.split(".");
    let alvo: Record<string, unknown> | undefined = novo;
    for (const p of partes.slice(0, -1)) {
      const prox: unknown = alvo?.[p];
      alvo = typeof prox === "object" && prox !== null ? (prox as Record<string, unknown>) : undefined;
    }
    const ultima = partes[partes.length - 1];
    if (alvo && ultima in alvo) alvo[ultima] = valor;
  }
  return novo as unknown as PolicyBrief;
}

const prefixo = "iris:policy-brief:edicoes:v1:";

export function lerEdicoes(id: string): Edicoes {
  try {
    const x = JSON.parse(localStorage.getItem(prefixo + id) ?? "null");
    return x && typeof x === "object" ? (x as Edicoes) : {};
  } catch {
    return {};
  }
}

const CHAVE_DO_FORMATO = "iris:policy-brief:formato:v1";

/** O último formato escolhido neste navegador. */
export function lerFormato(): FormatoDoBrief {
  try {
    return localStorage.getItem(CHAVE_DO_FORMATO) === "politica" ? "politica" : "cenarios";
  } catch {
    return "cenarios";
  }
}

export function gravarFormato(f: FormatoDoBrief) {
  try {
    localStorage.setItem(CHAVE_DO_FORMATO, f);
  } catch {
    // navegação privada: vale enquanto a visão estiver aberta
  }
}

export function gravarEdicoes(id: string, ed: Edicoes) {
  try {
    if (Object.keys(ed).length) localStorage.setItem(prefixo + id, JSON.stringify(ed));
    else localStorage.removeItem(prefixo + id);
  } catch {
    // navegação privada: as edições valem enquanto a visão estiver aberta
  }
}
