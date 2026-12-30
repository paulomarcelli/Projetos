/**
 * Leitura prospectiva do resultado, pelo método de src/config/metodo.ts (spec v3 §6). Funções puras: tudo sai dos
 * campos que o resultado já tem; nada é inventado e nenhum tipo epistêmico é trocado.
 *
 * - Cenário de referência (tendencial): o que o resultado declara como "Continuidade", qualquer que seja a letra
 *   (no exemplo do Flávio 2026 é o A). Regra do Paulo (04/12/2026): marcado pelo DADO, nunca pela letra. Se nenhum
 *   cenário vier marcado, NENHUM é referência (estado honesto) e todos aparecem como cenários, sem "rompe com".
 * - Origem de cada cenário: a combinação de hipóteses (polos) sobre as incertezas críticas (`posicao`).
 * - O que muda: as relações que mudam no cenário, agrupadas pelo tema, com a comparação com a referência.
 * - Plausibilidade só em palavras e só quando o resultado traz; nunca número.
 */
import type { Afirmacao, Evidencia, Fonte } from "../../../types/fonte";
import type { Ator } from "../../../types/ator";
import type { Cenario, CenarioId, IncertezaCritica, Variavel } from "../../../types/cenario";
import type { Sinal } from "../../../types/evento";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { Tema } from "../../../types/relacao";
import { METODO } from "../../../config/metodo";
import { contar, minuscula } from "../../../utils/formatadores";

export type Parada = "entender" | "futuros" | "fundamentos";
export const PARADAS: { id: Parada; nome: string }[] = [
  { id: "entender", nome: "Entender" },
  { id: "futuros", nome: "Futuros" },
  { id: "fundamentos", nome: "Fundamentos" },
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

/** As hipóteses que geram o cenário: o polo escolhido em cada incerteza crítica (`null` = tanto faz). */
export function geradoPor(r: ResultadoDeInvestigacao, c: Cenario): { incerteza: IncertezaCritica; polo: string | null }[] {
  return r.incertezas.map((i) => {
    const p = c.posicao[i.id];
    return { incerteza: i, polo: p === 0 || p === 1 ? i.polos[p] : null };
  });
}

/** Primeira parte do polo ("Limitado: comércio e inteligência" → "Limitado"), para caber numa linha. */
export const poloCurto = (polo: string) => polo.split(/[:(]/)[0].trim();

const PROPRIOS = new WeakMap<ResultadoDeInvestigacao, Set<string>>();
/** Um texto da análise no meio da frase: a primeira letra em minúscula, menos em sigla e em nome de ator do caso. */
export function noMeio(r: ResultadoDeInvestigacao, texto: string): string {
  let nomes = PROPRIOS.get(r);
  if (!nomes) PROPRIOS.set(r, (nomes = new Set(r.atores.flatMap((a) => [a.nome, a.curto]).map((n) => n.split(/[^\p{L}]/u)[0]))));
  return minuscula(texto, nomes);
}

export function sinaisDoCenario(r: ResultadoDeInvestigacao, id: CenarioId): { reforcam: Sinal[]; enfraquecem: Sinal[] } {
  return { reforcam: r.sinais.filter((s) => s.favorece.includes(id)), enfraquecem: r.sinais.filter((s) => s.enfraquece.includes(id)) };
}

// ------------------------------------------------------------------ o que muda num cenário

const DIMENSOES = [
  { id: "politica", nome: "Política" },
  { id: "economia", nome: "Economia" },
  { id: "diplomacia", nome: "Diplomacia" },
  { id: "seguranca", nome: "Segurança" },
] as const;
type Dimensao = (typeof DIMENSOES)[number]["id"];
const DIMENSAO_DO_TEMA: Record<Tema, Dimensao> = { politica: "politica", instituicoes: "politica", economia: "economia", diplomacia: "diplomacia", seguranca: "seguranca" };

export interface MudancaNoCenario {
  texto: string;
  /** Os dois lados da relação: "Brasil–China". */
  entre: string;
  /** Como a mesma relação fica no cenário de referência, quando este rompe com ele. */
  naReferencia?: string;
  evidencias?: string[];
}

/**
 * As relações que mudam no cenário, por dimensão, com as que rompem com a referência primeiro. Relação que não ocorre só
 * aparece quando, na referência, ela ocorre: "não ocorre" sozinho não é mudança.
 */
export function mudancasPorDimensao(r: ResultadoDeInvestigacao, c: Cenario): { nome: string; itens: MudancaNoCenario[] }[] {
  const ref = cenarioDeReferencia(r);
  const nome = new Map(r.atores.map((x) => [x.id, x.curto]));
  const saida = new Map<Dimensao, MudancaNoCenario[]>(DIMENSOES.map((d) => [d.id, []]));
  for (const rel of r.relacoes) {
    const e = rel.cenarios[c.id];
    if (!e) continue;
    const er = ref && ref.id !== c.id ? rel.cenarios[ref.id] : undefined;
    const rompe = !!er && er.mudanca !== e.mudanca;
    if (!rompe && (e.mudanca === "mantida" || e.mudanca === "ausente")) continue;
    saida.get(DIMENSAO_DO_TEMA[rel.tema])!.push({
      texto: e.texto,
      entre: `${nome.get(rel.de) ?? rel.de}–${nome.get(rel.para) ?? rel.para}`,
      naReferencia: rompe ? er.texto : undefined,
      evidencias: e.evidencias,
    });
  }
  return DIMENSOES.map((d) => ({ nome: d.nome, itens: saida.get(d.id)!.sort((a, b) => Number(!!b.naReferencia) - Number(!!a.naReferencia)) })).filter((d) => d.itens.length > 0);
}

/** O texto que o servidor grava quando a análise não disse o que muda para o ator (`SEM_IMPLICACAO`). */
const SEM_IMPLICACAO = "Sem implicação específica descrita neste cenário.";
/** O que muda para o ator no cenário, ou nada quando a análise não disse. */
export const implicacaoDoAtor = (a: Ator, id: CenarioId): string | undefined => {
  const texto = a.implicacoes[id];
  return texto && texto !== SEM_IMPLICACAO ? texto : undefined;
};

/** Os atores decisivos do cenário e o que muda para cada um; sem isso, o papel dele no caso. */
export function atoresNoCenario(r: ResultadoDeInvestigacao, c: Cenario): { ator: Ator; texto: string; descrito: boolean }[] {
  return c.atoresDecisivos.flatMap((id) => {
    const ator = r.atores.find((a) => a.id === id);
    if (!ator) return [];
    const texto = implicacaoDoAtor(ator, c.id);
    return [{ ator, texto: texto ?? ator.papel, descrito: !!texto }];
  });
}

/** As regiões de que pelo menos dois cenários falam, na ordem em que aparecem: só elas dão comparação lado a lado. */
export function regioesComparaveis(r: ResultadoDeInvestigacao): string[] {
  const vezes = new Map<string, number>();
  for (const c of r.cenarios) for (const g of new Set(c.consequencias.map((q) => q.regiao))) vezes.set(g, (vezes.get(g) ?? 0) + 1);
  return [...vezes].filter(([, n]) => n > 1).map(([g]) => g);
}

// ------------------------------------------------------------------ evidências e fontes

interface Indices {
  evidencias: Map<string, Evidencia>;
  fontes: Map<string, Fonte>;
  numero: Map<string, number>;
}

/**
 * O que mostrar de uma fonte para UMA evidência. No motor, `evidencia` já é a citação literal da afirmação, e `fonte.trecho`
 * é só a primeira citação daquela fonte, que pode ser de outra afirmação: mostrar as duas repetia o texto ou trocava a
 * prova. Na análise de exemplo, `evidencia` descreve com palavras do analista e a citação está na fonte.
 */
export function citacaoDaEvidencia(todas: Iterable<Evidencia>, e: Evidencia, fonte: Fonte): { descricao?: string; trecho?: string; pagina?: number } {
  const literal = [...todas].some((x) => x.evidencia === fonte.trecho && x.fontes.includes(fonte.id));
  return literal ? { trecho: e.evidencia, pagina: e.pagina } : { descricao: e.evidencia, trecho: fonte.trecho, pagina: e.pagina ?? fonte.pagina };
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

/** O motor escreve um efeito por futuro como "Cenário A: …". */
export const DO_CENARIO = /^cen[aá]rio ([ABC]):\s*/i;

/**
 * O que a análise diz que muda no futuro, para a parada Entender. Quando cada efeito é de um futuro, entra o primeiro de cada
 * um: com os quatro primeiros da lista, a análise de verdade (30/12/2026) mostrava três do A, um do B e nenhum do C. Os
 * outros estão na página do cenário, em cada ator.
 */
export function descobertas(implicacoes: Afirmacao[], max = 4): Afirmacao[] {
  const vistos = new Set<string>();
  const unicas = implicacoes.filter((a) => (vistos.has(a.texto) ? false : (vistos.add(a.texto), true)));
  const doFuturo = (["A", "B", "C"] as const).flatMap((id) => unicas.find((a) => DO_CENARIO.exec(a.texto)?.[1].toUpperCase() === id) ?? []);
  return doFuturo.length ? doFuturo : unicas.slice(0, max);
}

/** O texto que o servidor grava quando a análise não disse o rumo da força no cenário (`SEM_DIRECAO`). */
const SEM_DIRECAO = "Não descrita neste cenário.";
/** O rumo da força em cada futuro, ou nada quando a análise não disse o de nenhum. */
export const rumosDaForca = (v: Variavel): Partial<Record<CenarioId, string>> | undefined => (Object.values(v.direcao).some((t) => t && t !== SEM_DIRECAO) ? v.direcao : undefined);

// ------------------------------------------------------------------ método: o que foi feito nesta investigação

type EstadoNaInvestigacao = "feito" | "planejado";

/** O que as fontes deram à análise, em frase: as afirmações com trecho e as ligações entre atores. */
export function achadosDasFontes(r: ResultadoDeInvestigacao) {
  const n = r.evidencias.length;
  const atores = contar(r.atores.length, "ator", "atores");
  return {
    evidencias: `${contar(n, "afirmação ligada", "afirmações ligadas")} ao trecho que ${n === 1 ? "a" : "as"} sustenta, em ${contar(r.fontes.length, "fonte", "fontes")}.`,
    sistema: r.relacoes.length ? `${atores} e ${contar(r.relacoes.length, "relação", "relações")}; cada ligação diz a evidência que a sustenta.` : `${atores}. A análise não registrou relações entre eles.`,
  };
}

/** "5 forças e 3 incertezas críticas."; o que não há não vira zero. */
export function forcasEIncertezas(r: ResultadoDeInvestigacao) {
  const partes = [r.variaveis.length && contar(r.variaveis.length, "força", "forças"), r.incertezas.length && contar(r.incertezas.length, "incerteza crítica", "incertezas críticas")];
  return `${partes.filter(Boolean).join(" e ")}.`;
}

export function etapasDaInvestigacao(r: ResultadoDeInvestigacao): { titulo: string; curto: string; feito: EstadoNaInvestigacao; oQue: string }[] {
  const curto = ["Pergunta", "Evidências", "Sistema", "Fatores de mudança", "Cenários", "Indicadores"];
  const achados = achadosDasFontes(r);
  const oQue = [
    `A questão${r.escopo ? `, o recorte (${r.escopo})` : ""} e o horizonte (${r.horizonte.inicio}–${r.horizonte.fim}).`,
    achados.evidencias,
    achados.sistema,
    forcasEIncertezas(r),
    `${r.cenarios.length} cenários a partir das incertezas: um de referência e os alternativos, com premissas, gatilhos e evidências contrárias.`,
    `${contar(r.sinais.length, "sinal definido, ligado", "sinais definidos, cada um ligado")}${r.sinais.every((s) => s.variavel) ? " a uma variável e" : ""} ao que reforça ou enfraquece. A revisão automática ainda não está ligada.`,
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
