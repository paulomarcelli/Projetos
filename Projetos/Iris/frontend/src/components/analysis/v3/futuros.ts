/**
 * Contas de leitura dos futuros (design-system-v3 §34). Funções puras, sem tela:
 *   - `montarMatriz`: onde cada futuro cai no cruzamento das duas primeiras incertezas;
 *   - `ladosDaIncerteza`: para que lado cada ator puxa;
 *   - `ordenarOpcoes`, `VEREDITO`, `PROVA`: o teste das opções em palavras;
 *   - `agruparForcas`: o que decide o rumo, o que conta em qualquer futuro e o que só se acompanha.
 * O veredito e o papel das forças vêm calculados do servidor (`prospective_engine/calculo.py`). Aqui nada é recalculado.
 */
import type { Cenario, CenarioId, EstadoDaForca, IncertezaCritica, PapelDaForca, PosicaoDoAtor, Variavel } from "../../../types/cenario";
import type { OpcaoTestada, RelacaoEntreFatores, ResultadoDaProva, ResultadoDeInvestigacao, Veredito } from "../../../types/investigacao";

// ------------------------------------------------------------------ a matriz

type Vao = { de: 0 | 1; ate: 0 | 1 };
export interface LugarNaMatriz {
  c: Cenario;
  coluna: Vao;
  linha: Vao;
}
export interface Matriz {
  /** O eixo de cima (colunas) e, com duas incertezas, o do lado (linhas). */
  x: IncertezaCritica;
  y?: IncertezaCritica;
  lugares: LugarNaMatriz[];
  /** Quadrantes sem futuro descrito, na ordem de leitura. */
  vazios: { coluna: 0 | 1; linha: 0 | 1 }[];
}

const vao = (p: 0 | 1 | null | undefined): Vao => (p === 0 || p === 1 ? { de: p, ate: p } : { de: 0, ate: 1 });
const celulas = (l: Pick<LugarNaMatriz, "coluna" | "linha">) => {
  const saida: string[] = [];
  for (let y = l.linha.de; y <= l.linha.ate; y++) for (let x = l.coluna.de; x <= l.coluna.ate; x++) saida.push(`${x}${y}`);
  return saida;
};

/**
 * O lugar de cada futuro. Futuro que não depende de uma incerteza (`null`) ocupa os dois lados dela. Devolve `null`
 * quando o desenho mentiria: sem incerteza, ou com dois futuros no mesmo quadrante. Aí a tela usa a lista.
 */
export function montarMatriz(r: ResultadoDeInvestigacao): Matriz | null {
  const [x, y] = r.incertezas;
  if (!x || !r.cenarios.length) return null;
  const lugares = r.cenarios.map((c) => ({ c, coluna: vao(c.posicao[x.id]), linha: y ? vao(c.posicao[y.id]) : { de: 0 as const, ate: 0 as const } }));
  const ocupadas = lugares.flatMap(celulas);
  if (new Set(ocupadas).size !== ocupadas.length) return null;
  const vazios: Matriz["vazios"] = [];
  for (const linha of y ? ([0, 1] as const) : ([0] as const)) for (const coluna of [0, 1] as const) if (!ocupadas.includes(`${coluna}${linha}`)) vazios.push({ coluna, linha });
  // na ordem de leitura: de cima para baixo, da esquerda para a direita
  lugares.sort((a, b) => a.linha.de - b.linha.de || a.coluna.de - b.coluna.de);
  return { x, y, lugares, vazios };
}

/** "Continuidade · referência", "Transformação", "Ruptura": o arquétipo declarado pelo dado. */
export const papelCurto = (c: Cenario) => (c.arquetipo === "Continuidade" ? "Continuidade · referência" : c.arquetipo);

// ------------------------------------------------------------------ quem puxa para cada lado

export interface LadosDaIncerteza {
  lados: [PosicaoDoAtor[], PosicaoDoAtor[]];
  semLado: PosicaoDoAtor[];
  balanco: string | null;
}

const PESO = { decisiva: 0, influente: 1, limitada: 2 } as const;

export function ladosDaIncerteza(i: IncertezaCritica, polo: (texto: string) => string): LadosDaIncerteza | null {
  if (!i.posicoes?.length) return null;
  const ordem = [...i.posicoes].sort((a, b) => PESO[a.capacidade] - PESO[b.capacidade]);
  const lado = i.balanco?.lado;
  return {
    lados: [ordem.filter((p) => p.polo === 0), ordem.filter((p) => p.polo === 1)],
    semLado: ordem.filter((p) => p.polo === null),
    balanco: !i.balanco ? null : lado === 0 || lado === 1 ? `Pesando a capacidade de cada um, o conjunto puxa para “${polo(i.polos[lado])}”.` : "Pesando a capacidade de cada um, nenhum lado vence com folga.",
  };
}

// ------------------------------------------------------------------ opções postas à prova

export const PROVA: Record<ResultadoDaProva, string> = { funciona: "Funciona", ajuste: "Com ajuste", falha: "Falha" };
export const VEREDITO: Record<Veredito, { nome: string; explica: string }> = {
  robusta: { nome: "Robusta", explica: "funciona nos três futuros" },
  ajustavel: { nome: "Robusta com ajustes", explica: "aguenta os três futuros, com mudanças" },
  condicional: { nome: "Depende do futuro", explica: "falha em um dos futuros" },
  aposta: { nome: "Aposta", explica: "só se sustenta em um futuro" },
  descartada: { nome: "Não se sustenta", explica: "falha nos três futuros" },
};
const FORCA_DO_VEREDITO: Veredito[] = ["robusta", "ajustavel", "condicional", "aposta", "descartada"];

/** Da que aguenta mais futuros para a que aguenta menos. */
export const ordenarOpcoes = (opcoes: OpcaoTestada[]) =>
  [...opcoes].sort((a, b) => FORCA_DO_VEREDITO.indexOf(a.veredito) - FORCA_DO_VEREDITO.indexOf(b.veredito));

// ------------------------------------------------------------------ as forças

export const ESTADO: Record<EstadoDaForca, string> = { sobe: "Sobe", estavel: "Estável", cai: "Cai", oscila: "Oscila" };
export const PAPEL: Record<PapelDaForca, string> = {
  motriz: "Puxa as outras mais do que é puxada.",
  ligacao: "Puxa as outras e é puxada por elas.",
  dependente: "É mais puxada pelas outras do que puxa.",
  autonoma: "Corre por fora: pesa pouco nas outras.",
};

export interface GrupoDeForcas {
  id: "decidem" | "contam" | "acompanhar" | "todas";
  nome: string;
  explica: string;
  forcas: Variavel[];
}

/**
 * Três grupos, pela matriz de impacto e incerteza: peso alto e rumo incerto decide o rumo; peso alto e rumo claro conta
 * em qualquer futuro; o resto se acompanha. Força firme (mesmo rumo nos três futuros) nunca "decide". Análise sem essas
 * escalas devolve um grupo só, sem nome de grupo.
 */
export function agruparForcas(variaveis: Variavel[]): GrupoDeForcas[] {
  if (!variaveis.length) return [];
  if (!variaveis.every((v) => v.influencia && v.incerteza)) return [{ id: "todas", nome: "", explica: "", forcas: variaveis }];
  const pesa = (v: Variavel) => v.influencia === "alta";
  const decide = (v: Variavel) => pesa(v) && v.incerteza !== "baixa" && !v.firme;
  const grupos: GrupoDeForcas[] = [
    { id: "decidem", nome: "Decidem o rumo", explica: "Pesam muito e podem ir para lados diferentes.", forcas: variaveis.filter(decide) },
    { id: "contam", nome: "Contam em qualquer futuro", explica: "Pesam muito e o rumo é claro.", forcas: variaveis.filter((v) => pesa(v) && !decide(v)) },
    { id: "acompanhar", nome: "Para acompanhar", explica: "Pesam menos na resposta.", forcas: variaveis.filter((v) => !pesa(v)) },
  ];
  return grupos.filter((g) => g.forcas.length > 0);
}

/** As influências que saem da força e as que chegam nela. */
export function influenciasDa(id: string, relacoes: RelacaoEntreFatores[] | undefined) {
  const todas = relacoes ?? [];
  return { saem: todas.filter((i) => i.de === id), chegam: todas.filter((i) => i.para === id) };
}

export const letrasDosCenarios = (r: ResultadoDeInvestigacao): CenarioId[] => r.cenarios.map((c) => c.id).sort();
