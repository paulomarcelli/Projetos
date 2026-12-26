/**
 * Datas escritas em português, como as análises as trazem: "22 jul. 2026", "1º sem. 2027", "Até dezembro de 2028",
 * "2027–2028", "safra 2027/28". Lê sem adivinhar: o que o texto não diz (dia, mês) fica como período inteiro, e sem ano
 * não há período. Cada dia é um número (ano × 372 + mês × 31 + dia), que só serve para comparar e pôr em ordem.
 */
export interface Periodo {
  de: number;
  ate: number;
  grao: "dia" | "mes" | "parte" | "ano";
}

export const DIAS_DO_ANO = 12 * 31;
export const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const noDia = (ano: number, mes: number, dia: number) => ano * DIAS_DO_ANO + mes * 31 + dia;
export const diaDe = (d: Date) => noDia(d.getFullYear(), d.getMonth(), d.getDate());

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MES = "(jan(?:eiro)?|fev(?:ereiro)?|mar(?:co)?|abr(?:il)?|maio?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)(?![a-z])";
const SECULO = "(?:19|20|21)";
const PARTES: Record<string, number> = { sem: 6, met: 6, qua: 4, tri: 3 };
const PEDACOS: [RegExp, number, number][] = [
  [/\b(?:inicio|comeco)\b/, 0, 3],
  [/\bmeados\b/, 4, 7],
  [/\b(?:fim|final)\b/, 8, 11],
];

/** `anoPadrao`: o ano que a análise guarda à parte, quando o texto não o repete. */
export function lerPeriodo(texto: string, anoPadrao?: number): Periodo | null {
  const t = semAcento(texto.trim());
  const dia = (ano: number, mes: number, d: number): Periodo => ({ de: noDia(ano, mes, d), ate: noDia(ano, mes, d), grao: "dia" });
  const iso = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return dia(+iso[1], +iso[2] - 1, +iso[3]);

  const anos = [...t.matchAll(new RegExp(`\\b${SECULO}\\d{2}\\b`, "g"))].map((m) => +m[0]);
  const curto = t.match(new RegExp(`\\b(${SECULO}\\d{2})\\s*[/–—-]\\s*(\\d{2})(?!\\d)`)); // 2027/28
  if (curto && Math.floor(+curto[1] / 100) * 100 + +curto[2] > +curto[1]) anos.push(Math.floor(+curto[1] / 100) * 100 + +curto[2]);
  if (!anos.length && anoPadrao !== undefined) anos.push(anoPadrao);
  if (!anos.length) return null;
  const [a, z] = [Math.min(...anos), Math.max(...anos)];

  const diaMes = t.match(/\b(\d{1,2})\/(\d{1,2})(?!\d)/); // 05/10/2026
  if (diaMes && +diaMes[2] >= 1 && +diaMes[2] <= 12) return dia(a, +diaMes[2] - 1, +diaMes[1]);
  const meses = [...t.matchAll(new RegExp(`(?:^|[^a-z])${MES}`, "g"))].map((m) => MESES.indexOf(m[1].slice(0, 3)));
  const mesAno = t.match(new RegExp(`(?:^|[^\\d/])(\\d{1,2})\\/${SECULO}\\d{2}\\b`)); // 10/2026
  if (mesAno && +mesAno[1] >= 1 && +mesAno[1] <= 12) meses.push(+mesAno[1] - 1);
  if (meses.length) {
    const d = meses.length === 1 && t.match(new RegExp(`(?:^|\\D)(\\d{1,2})[ºo°]?\\s+(?:de\\s+)?${MES}`));
    if (d && +d[1] >= 1 && +d[1] <= 31) return dia(a, meses[0], +d[1]);
    return { de: noDia(a, meses[0], 1), ate: noDia(z, meses.at(-1)!, 31), grao: "mes" };
  }

  const parte = t.match(/\b([1-4]|primeir[oa]|segund[oa]|terceir[oa]|quart[oa])\s*[ºoª°]?\s*(sem|met|qua|tri)/);
  if (parte) {
    const n = /\d/.test(parte[1]) ? +parte[1] : ["primeir", "segund", "terceir", "quart"].findIndex((x) => parte[1].startsWith(x)) + 1;
    const tamanho = PARTES[parte[2]];
    if (n * tamanho <= 12) return { de: noDia(a, (n - 1) * tamanho, 1), ate: noDia(z, n * tamanho - 1, 31), grao: "parte" };
  }
  for (const [palavra, de, ate] of PEDACOS) if (palavra.test(t)) return { de: noDia(a, de, 1), ate: noDia(z, ate, 31), grao: "parte" };
  return { de: noDia(a, 0, 1), ate: noDia(z, 11, 31), grao: "ano" };
}

/** O prazo de um sinal: onde ele entra na agenda e quando termina. "Até dezembro de 2028" vale pelo fim, e não pelo começo. */
export function lerPrazo(texto: string): { ordem: number; ate: number } | null {
  const p = lerPeriodo(texto);
  return p && { ordem: /^(?:ate|antes)\b/.test(semAcento(texto.trim())) ? p.ate : p.de, ate: p.ate };
}
