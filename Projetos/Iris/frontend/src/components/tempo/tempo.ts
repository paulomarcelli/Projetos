/**
 * A linha do tempo de uma análise, sem JSX: separa o que já aconteceu do que cada futuro projeta e põe tudo em ordem.
 *
 * - passado: os fatos com fonte e, se houver, a premissa que abre a análise (o "ponto de divergência");
 * - colunas: um ano por coluna, com o que cada cenário projeta e as datas que valem para todos (calendário);
 * - nada é inventado: sem dia ou mês na data, o acontecimento fica só com o ano.
 */
import type { Cenario, CenarioId } from "../../types/cenario";
import type { EventoTempo } from "../../types/evento";
import type { ResultadoDeInvestigacao } from "../../types/investigacao";

/** fato: tem fonte · premissa: o que a análise supõe antes de começar · calendario: data igual em todos os futuros. */
export type Especie = "fato" | "premissa" | "calendario" | "projecao" | "condicional";

export interface Marco {
  id: string;
  ano: number;
  /** Para ordenar dentro do ano: mês × 31 + dia. Sem mês, vai para o fim do ano. */
  ordem: number;
  /** A data como a análise escreveu ("22 jul. 2026"). */
  data: string;
  /** A data sem o ano ("22 jul.", "1º sem."), para usar embaixo do ano. Vazia quando só há o ano. */
  noAno: string;
  texto: string;
  condicao?: string;
  especie: Especie;
  virada: boolean;
  evento: EventoTempo;
}

export interface Coluna {
  ano: number;
  calendario: Marco[];
  cenarios: Record<CenarioId, Marco[]>;
  /** O ano acabou: a projeção já pode ser conferida. */
  passou: boolean;
}

export interface Tempo {
  passado: Marco[];
  colunas: Coluna[];
  cenarios: Cenario[];
  /** Hoje cai antes das projeções (o normal), no meio delas (coluna e fração do ano) ou depois da última. */
  hoje: { onde: "antes" } | { onde: "dentro"; ano: number; fracao: number } | { onde: "depois" };
  inicio: number;
  fim: number;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const FIM_DO_ANO = 12 * 31;

/** Lê uma data em português sem adivinhar: o que ela não diz (mês, dia) fica de fora. */
export function lerData(data: string, ano: number): { ordem: number; noAno: string } {
  const limpa = data.trim();
  const noAno = limpa
    .replace(new RegExp(`(?:\\s+de\\s+|\\s*/\\s*|\\s+|^)${ano}$`), "")
    .replace(/[,\s]+$/, "")
    .trim();
  const texto = semAcento(limpa);
  const numerica = texto.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  if (numerica && +numerica[2] >= 1 && +numerica[2] <= 12) return { ordem: (+numerica[2] - 1) * 31 + +numerica[1], noAno };
  const mes = MESES.findIndex((m) => new RegExp(`(?:^|[^a-z])${m}`).test(texto));
  if (mes >= 0) {
    const dia = texto.match(/(?:^|\s)(\d{1,2})[ºo°]?\s+(?:de\s+)?[a-z]/);
    return { ordem: mes * 31 + (dia ? Math.min(31, +dia[1]) : 15), noAno };
  }
  const parte = texto.match(/([1-4])\s*[ºo°]?\s*(sem|tri|quadri)/);
  if (parte) {
    const meses = parte[2] === "sem" ? 6 : parte[2] === "tri" ? 3 : 4;
    return { ordem: (+parte[1] - 0.5) * meses * 31, noAno };
  }
  return { ordem: FIM_DO_ANO, noAno };
}

const emOrdem = (a: Marco, b: Marco) => a.ano - b.ano || a.ordem - b.ordem;

export function marcoDe(e: EventoTempo, especie: Especie): Marco {
  return { id: e.id, ano: e.ano, ...lerData(e.data, e.ano), data: e.data, texto: e.texto, condicao: e.condicao, especie, virada: !!e.inflexao, evento: e };
}

/** Só os fatos, do mais antigo ao mais recente. */
export const fatosDaAnalise = (r: ResultadoDeInvestigacao): Marco[] => r.linhaDoTempo.filter((e) => e.categoria === "observado").map((e) => marcoDe(e, "fato")).sort(emOrdem);

/** O que a análise supõe antes de começar não é fato nem projeção: fica no fim do passado, marcado como premissa. */
export function montarTempo(r: ResultadoDeInvestigacao, agora = new Date()): Tempo {
  const cenarios = r.cenarios.slice(0, 3);
  const ids = cenarios.map((c) => c.id);
  const inicio = r.horizonte.inicio;
  const passado: Marco[] = [];
  const colunas = new Map<number, Coluna>();
  const coluna = (ano: number) => {
    let c = colunas.get(ano);
    if (!c) colunas.set(ano, (c = { ano, calendario: [], cenarios: { A: [], B: [], C: [] }, passou: ano < agora.getFullYear() }));
    return c;
  };
  for (const e of r.linhaDoTempo) {
    const deles = (e.cenarios ?? []).filter((c) => ids.includes(c));
    if (e.categoria === "observado") passado.push(marcoDe(e, "fato"));
    else if (deles.length && deles.length < ids.length) for (const c of deles) coluna(e.ano).cenarios[c].push(marcoDe(e, e.categoria === "condicional" ? "condicional" : "projecao"));
    else if (e.ano < inicio) passado.push(marcoDe(e, "premissa"));
    else coluna(e.ano).calendario.push(marcoDe(e, "calendario"));
  }
  const lista = [...colunas.values()].sort((a, b) => a.ano - b.ano);
  for (const c of lista) for (const l of [c.calendario, ...Object.values(c.cenarios)]) l.sort(emOrdem);
  const ano = agora.getFullYear();
  const [primeiro, ultimo] = [lista[0]?.ano ?? inicio, lista.at(-1)?.ano ?? r.horizonte.fim];
  const fracao = (agora.getTime() - new Date(ano, 0, 1).getTime()) / (new Date(ano + 1, 0, 1).getTime() - new Date(ano, 0, 1).getTime());
  return {
    passado: passado.sort((a, b) => Number(a.especie === "premissa") - Number(b.especie === "premissa") || emOrdem(a, b)),
    colunas: lista,
    cenarios,
    hoje: ano <= primeiro ? { onde: "antes" } : ano > ultimo ? { onde: "depois" } : { onde: "dentro", ano, fracao },
    inicio,
    fim: r.horizonte.fim,
  };
}

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

/** Uma frase que diz o que há na tela: quantos fatos levam até hoje e quantos futuros saem dele. */
export function resumoDoTempo(t: Tempo): string {
  const fatos = t.passado.filter((m) => m.especie === "fato").length;
  const viradas = new Set(t.colunas.flatMap((c) => [...c.calendario, ...Object.values(c.cenarios).flat()]).filter((m) => m.virada).map((m) => m.id)).size;
  const futuro = t.colunas.length ? `${n(t.cenarios.length, "futuro possível", "futuros possíveis")} até ${t.fim}${viradas ? `, com ${n(viradas, "ponto de virada", "pontos de virada")}` : ""}` : "";
  if (fatos && futuro) return `${n(fatos, "fato leva", "fatos levam")} até hoje. Daqui, ${futuro}.`;
  if (futuro) return `${futuro[0].toUpperCase()}${futuro.slice(1)}.`;
  return fatos ? `${n(fatos, "fato leva", "fatos levam")} até hoje.` : "";
}


/** Hoje, por extenso curto: "25 dez. 2026". */
export const dataDeHoje = (d: Date) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" }).format(d).replace(/ de /g, " ");
