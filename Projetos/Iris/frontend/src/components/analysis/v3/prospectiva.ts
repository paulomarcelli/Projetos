/**
 * Leitura prospectiva do resultado, pelo método de src/config/metodo.ts (spec v3 §6). Funções puras: tudo sai dos
 * campos que o resultado já tem; nada é inventado e nenhum tipo epistêmico é trocado.
 *
 * - Cenário de referência (tendencial): o que o resultado declara como "Continuidade", qualquer que seja a letra
 *   (no exemplo do Flávio 2026 é o A). Regra do Paulo (04/12/2026): marcado pelo DADO, nunca pela letra. Se nenhum
 *   cenário vier marcado, NENHUM é referência (estado honesto) e todos aparecem como cenários, sem "rompe com".
 * - Origem de cada cenário: a combinação de hipóteses (polos) sobre as incertezas críticas (`posicao`).
 * - Impactos por dimensão: as relações que mudam no cenário, agrupadas pelo tema, e as consequências regionais.
 * - Plausibilidade só em palavras e só quando o resultado traz; nunca número.
 */
import type { Afirmacao, Evidencia, Fonte } from "../../../types/fonte";
import type { Cenario, CenarioId, IncertezaCritica } from "../../../types/cenario";
import type { EventoTempo, Sinal } from "../../../types/evento";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { Tema } from "../../../types/relacao";
import { METODO } from "../../../config/metodo";

export type Parada = "entender" | "futuros" | "fundamentos";
export const PARADAS: { id: Parada; numero: number; nome: string; descricao: string }[] = [
  { id: "entender", numero: 1, nome: "Entender", descricao: "a conclusão em 1 minuto" },
  { id: "futuros", numero: 2, nome: "Futuros", descricao: "os cenários e o que decide o rumo" },
  { id: "fundamentos", numero: 3, nome: "Fundamentos", descricao: "por que chegamos aqui" },
];
export const paradaDoEndereco = (v: string | null): Parada | null => (v === "entender" || v === "futuros" || v === "fundamentos" ? v : null);

// ------------------------------------------------------------------ cenários

export function cenarioDeReferencia(r: ResultadoDeInvestigacao): Cenario | undefined {
  return r.cenarios.find((c) => c.arquetipo === "Continuidade");
}

export function cenariosAlternativos(r: ResultadoDeInvestigacao): Cenario[] {
  const ref = cenarioDeReferencia(r);
  return r.cenarios.filter((c) => c.id !== ref?.id).sort((a, b) => a.id.localeCompare(b.id));
}

export function ehReferencia(r: ResultadoDeInvestigacao, c: Cenario) {
  return cenarioDeReferencia(r)?.id === c.id;
}

/** "Cenário de referência · tendencial" ou "Alternativo · Ruptura" (o arquétipo declarado pelo resultado). */
export function papelDoCenario(r: ResultadoDeInvestigacao, c: Cenario) {
  if (ehReferencia(r, c)) return "Cenário de referência · tendencial";
  return cenarioDeReferencia(r) ? `Alternativo · ${c.arquetipo}` : `Cenário · ${c.arquetipo}`;
}

/** As hipóteses que geram o cenário: o polo escolhido em cada incerteza crítica (`null` = indiferente). */
export function geradoPor(r: ResultadoDeInvestigacao, c: Cenario): { incerteza: IncertezaCritica; codigo: string; polo: string | null }[] {
  return r.incertezas.map((i, n) => {
    const p = c.posicao[i.id];
    return { incerteza: i, codigo: `I${n + 1}`, polo: p === 0 || p === 1 ? i.polos[p] : null };
  });
}

/** Primeira parte do polo ("Limitado: comércio e inteligência" → "Limitado"), para caber numa linha. */
export const poloCurto = (polo: string) => polo.split(/[:(]/)[0].trim();

export interface Ruptura {
  elemento: string;
  referencia: string;
  cenario: string;
  tipo: "incerteza" | "relacao";
}

/** O que muda em relação ao cenário de referência: os polos que trocam e as relações que mudam de estado. */
export function rompeComReferencia(r: ResultadoDeInvestigacao, c: Cenario): Ruptura[] {
  const ref = cenarioDeReferencia(r);
  if (!ref || ref.id === c.id) return [];
  const saida: Ruptura[] = [];
  for (const i of r.incertezas) {
    const a = ref.posicao[i.id];
    const b = c.posicao[i.id];
    if (b === null || b === undefined || a === b) continue;
    saida.push({ elemento: i.nome, referencia: a === null || a === undefined ? "indiferente" : i.polos[a], cenario: i.polos[b], tipo: "incerteza" });
  }
  const nome = new Map(r.atores.map((x) => [x.id, x.curto]));
  for (const rel of r.relacoes) {
    const e = rel.cenarios[c.id];
    const er = rel.cenarios[ref.id];
    if (!e || !er || e.mudanca === er.mudanca) continue;
    saida.push({ elemento: `${nome.get(rel.de) ?? rel.de} e ${nome.get(rel.para) ?? rel.para}`, referencia: er.texto, cenario: e.texto, tipo: "relacao" });
  }
  return saida;
}

export interface Marco {
  id: string;
  data: string;
  ano: number;
  texto: string;
  inflexao: boolean;
  condicao?: string;
  categoria: EventoTempo["categoria"];
  evidencias?: string[];
}

/** Os acontecimentos do cenário (projetados e condicionais), em ordem. */
export function marcosDoCenario(r: ResultadoDeInvestigacao, c: Cenario): Marco[] {
  return r.linhaDoTempo
    .filter((e) => e.cenarios?.includes(c.id))
    .sort((a, b) => a.ano - b.ano)
    .map((e) => ({ id: e.id, data: e.data, ano: e.ano, texto: e.texto, inflexao: !!e.inflexao, condicao: e.condicao, categoria: e.categoria, evidencias: e.evidencias }));
}

/** Até três marcos para o resumo: o primeiro, a inflexão (se houver) e o último. */
export function marcosResumidos(r: ResultadoDeInvestigacao, c: Cenario): Marco[] {
  const todos = marcosDoCenario(r, c);
  if (todos.length <= 3) return todos;
  const inflexao = todos.find((m, i) => m.inflexao && i > 0 && i < todos.length - 1) ?? todos[Math.floor(todos.length / 2)];
  return [todos[0], inflexao, todos[todos.length - 1]];
}

export function sinaisDoCenario(r: ResultadoDeInvestigacao, id: CenarioId): { reforcam: Sinal[]; enfraquecem: Sinal[] } {
  return { reforcam: r.sinais.filter((s) => s.favorece.includes(id)), enfraquecem: r.sinais.filter((s) => s.enfraquece.includes(id)) };
}

export function contarSinais(r: ResultadoDeInvestigacao, id: CenarioId) {
  const { reforcam, enfraquecem } = sinaisDoCenario(r, id);
  const partes = [];
  if (reforcam.length) partes.push(`${reforcam.length} ${reforcam.length === 1 ? "reforça" : "reforçam"}`);
  if (enfraquecem.length) partes.push(`${enfraquecem.length} ${enfraquecem.length === 1 ? "enfraquece" : "enfraquecem"}`);
  return partes.length ? partes.join(" · ") : "nenhum sinal definido";
}

// ------------------------------------------------------------------ impactos por dimensão

export const DIMENSOES = [
  { id: "politica", nome: "Política" },
  { id: "economia", nome: "Economia" },
  { id: "diplomacia", nome: "Diplomacia" },
  { id: "seguranca", nome: "Segurança" },
  { id: "regional", nome: "Relações regionais e globais" },
] as const;
export type Dimensao = (typeof DIMENSOES)[number]["id"];
const DIMENSAO_DO_TEMA: Record<Tema, Dimensao> = { politica: "politica", instituicoes: "politica", economia: "economia", diplomacia: "diplomacia", seguranca: "seguranca" };
const MUDANCA = { mantida: "mantida", reforcada: "reforçada", enfraquecida: "enfraquecida", transformada: "muda de natureza", nova: "nova", ausente: "não ocorre" } as const;

export interface Impacto {
  texto: string;
  detalhe?: string;
  evidencias?: string[];
}

/** Para cada dimensão: as relações que mudam neste cenário (pelo tema) e, em "regionais e globais", as consequências
 *  por região. A primeira é a principal; as outras ficam expansíveis. */
export function impactosPorDimensao(r: ResultadoDeInvestigacao, c: Cenario): Record<Dimensao, Impacto[]> {
  const saida: Record<Dimensao, Impacto[]> = { politica: [], economia: [], diplomacia: [], seguranca: [], regional: [] };
  const nome = new Map(r.atores.map((x) => [x.id, x.curto]));
  for (const rel of r.relacoes) {
    const e = rel.cenarios[c.id];
    if (!e || e.mudanca === "mantida") continue;
    saida[DIMENSAO_DO_TEMA[rel.tema]].push({
      texto: e.texto,
      detalhe: `${nome.get(rel.de) ?? rel.de} e ${nome.get(rel.para) ?? rel.para}: relação ${MUDANCA[e.mudanca]}`,
      evidencias: e.evidencias,
    });
  }
  for (const q of c.consequencias) saida.regional.push({ texto: q.texto, detalhe: q.regiao });
  return saida;
}

/** As regiões de que pelo menos dois cenários falam, na ordem em que aparecem: só elas dão comparação lado a lado. */
export function regioesComparaveis(r: ResultadoDeInvestigacao): string[] {
  const vezes = new Map<string, number>();
  for (const c of r.cenarios) for (const g of new Set(c.consequencias.map((q) => q.regiao))) vezes.set(g, (vezes.get(g) ?? 0) + 1);
  return [...vezes].filter(([, n]) => n > 1).map(([g]) => g);
}

// ------------------------------------------------------------------ evidências e fontes

export interface Indices {
  evidencias: Map<string, Evidencia>;
  fontes: Map<string, Fonte>;
  numero: Map<string, number>;
}

/** Os números [n] das fontes por trás de uma lista de evidências, sem repetir. */
export function numerosDasFontes(ix: Indices, evidencias: string[] | undefined): { n: number; fonte: Fonte }[] {
  const vistos = new Set<string>();
  const saida: { n: number; fonte: Fonte }[] = [];
  for (const e of evidencias ?? []) {
    for (const f of ix.evidencias.get(e)?.fontes ?? []) {
      const fonte = ix.fontes.get(f);
      const n = ix.numero.get(f);
      if (!fonte || n === undefined || vistos.has(f)) continue;
      vistos.add(f);
      saida.push({ n, fonte });
    }
  }
  return saida.sort((a, b) => a.n - b.n);
}

/** As descobertas da parada Entender: a situação e as implicações do diagnóstico, com o tipo de cada uma. */
export function descobertas(diag: { situacao: Afirmacao[]; implicacoes: Afirmacao[] }, max = 4): Afirmacao[] {
  const lista = [...diag.situacao, ...diag.implicacoes];
  const vistos = new Set<string>();
  return lista.filter((a) => (vistos.has(a.texto) ? false : (vistos.add(a.texto), true))).slice(0, max);
}

// ------------------------------------------------------------------ método: o que foi feito nesta investigação

export type EstadoNaInvestigacao = "feito" | "planejado";

export function etapasDaInvestigacao(r: ResultadoDeInvestigacao): { titulo: string; curto: string; feito: EstadoNaInvestigacao; oQue: string }[] {
  const curto = ["Pergunta", "Evidências", "Sistema", "Fatores de mudança", "Cenários", "Indicadores"];
  const oQue = [
    `A questão, o recorte (${r.escopo}) e o horizonte (${r.horizonte.inicio}–${r.horizonte.fim}).`,
    `${r.evidencias.length} evidências ligadas a ${r.fontes.length} fontes, cada uma com o trecho e a interpretação.`,
    `${r.atores.length} atores e ${r.relacoes.length} relações; cada ligação diz a evidência que a sustenta.`,
    `${r.variaveis.length} variáveis-chave e ${r.incertezas.length} incertezas críticas.`,
    `${r.cenarios.length} cenários a partir das incertezas: um de referência e os alternativos, com premissas, gatilhos e evidências contrárias.`,
    `${r.sinais.length} sinais definidos, cada um ligado a uma variável e ao que reforça ou enfraquece. A revisão automática ainda não está ligada.`,
  ];
  const tem = [Boolean(r.pergunta), r.evidencias.length > 0, r.atores.length > 0, r.variaveis.length + r.incertezas.length > 0, r.cenarios.length > 0, r.sinais.length > 0];
  return METODO.map((m, i) => ({ titulo: m.titulo, curto: curto[i], feito: tem[i] ? "feito" : "planejado", oQue: oQue[i] }));
}

export const GLOSSARIO = [
  { termo: "Tendência pesada", def: "movimento que deve continuar." },
  { termo: "Incerteza crítica", def: "muito influente e sem rumo claro." },
  { termo: "Fato portador de futuro", def: "sinal fraco de hoje que pode crescer." },
  { termo: "Ruptura", def: "algo que quebra a tendência." },
];
