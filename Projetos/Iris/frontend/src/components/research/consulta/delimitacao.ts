/**
 * Regras simples e explicáveis da delimitação na entrada estilo chat (spec v3 §13.3). Nada de modelo: a Iris só deduz o
 * que está escrito na pergunta (um ano, um prazo, um nome próprio conhecido) e pergunta o resto.
 *
 * - Ano-limite: um ano futuro citado ("até 2030", "em 2035") ou um prazo ("próxima década", "próximos 5 anos").
 * - Atores: nomes próprios de uma lista fechada (países, blocos e organizações comuns nas investigações).
 * - Futuro: a pergunta fala de possibilidade, prazo ou "e se". Sem isso, a Iris sugere 2 reformulações.
 */
import type { Horizonte } from "../../../hooks/useArmazenamentoLocal";

export const ANO_ATUAL = new Date().getFullYear();
const PRAZOS: Horizonte[] = [1, 3, 5, 10, 25];

/** Nomes próprios conhecidos, na forma em que a Iris os anota. A ordem é a da pergunta. */
const ATORES_CONHECIDOS: [RegExp, string][] = [
  [/\bbrasil\b/i, "Brasil"],
  [/\bchina\b|\bchines/i, "China"],
  [/estados unidos|\beua\b|washington/i, "Estados Unidos"],
  [/uni[ãa]o europeia/i, "União Europeia"],
  [/\br[úu]ssia\b/i, "Rússia"],
  [/\bucr[âa]nia\b/i, "Ucrânia"],
  [/\b[íi]ndia\b/i, "Índia"],
  [/\bargentina\b/i, "Argentina"],
  [/\bvenezuela\b/i, "Venezuela"],
  [/\bfran[çc]a\b/i, "França"],
  [/\balemanha\b/i, "Alemanha"],
  [/\breino unido\b|\bgr[ãa]-bretanha\b|\blondres\b/i, "Reino Unido"],
  [/\bit[áa]lia\b/i, "Itália"],
  [/\bespanha\b/i, "Espanha"],
  [/\bportugal\b/i, "Portugal"],
  [/\bpol[ôo]nia\b/i, "Polônia"],
  [/\bturquia\b/i, "Turquia"],
  [/\bm[ée]xico\b/i, "México"],
  [/\bcanad[áa]\b/i, "Canadá"],
  [/\bcol[ôo]mbia\b/i, "Colômbia"],
  [/\bchile\b/i, "Chile"],
  [/\bparaguai\b/i, "Paraguai"],
  [/\buruguai\b/i, "Uruguai"],
  [/\bbol[íi]via\b/i, "Bolívia"],
  [/\bperu\b/i, "Peru"],
  [/\bcoreia do norte\b/i, "Coreia do Norte"],
  [/\bcoreia do sul\b/i, "Coreia do Sul"],
  [/\btaiwan\b/i, "Taiwan"],
  [/\bar[áa]bia saudita\b/i, "Arábia Saudita"],
  [/\b[áa]frica do sul\b/i, "África do Sul"],
  [/\bnig[ée]ria\b/i, "Nigéria"],
  [/\begito\b/i, "Egito"],
  [/\bpaquist[ãa]o\b/i, "Paquistão"],
  [/\bindon[ée]sia\b/i, "Indonésia"],
  [/\baustr[áa]lia\b/i, "Austrália"],
  [/\bjap[ãa]o\b/i, "Japão"],
  [/\bir[ãa]\b/i, "Irã"],
  [/\bisrael\b/i, "Israel"],
  [/\bmercosul\b/i, "Mercosul"],
  [/\botan\b/i, "OTAN"],
  [/\bonu\b|na[çc][õo]es unidas/i, "ONU"],
  [/\bbrics\b/i, "BRICS"],
  [/\bstf\b|supremo tribunal/i, "STF"],
];

export function deduzirAtores(pergunta: string): string[] {
  return ATORES_CONHECIDOS.map(([re, nome]) => ({ nome, i: pergunta.search(re) }))
    .filter((x) => x.i >= 0)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.nome);
}

/** Ano-limite citado na pergunta, ou null. */
export function deduzirAno(pergunta: string): number | null {
  const anos = [...pergunta.matchAll(/\b(20\d\d)\b/g)].map((m) => +m[1]).filter((a) => a > ANO_ATUAL);
  if (anos.length) return Math.max(...anos);
  if (/pr[óo]xima d[ée]cada/i.test(pergunta)) return ANO_ATUAL + 10;
  const n = /pr[óo]ximos (\d+|dois|tr[êe]s|cinco|dez) anos/i.exec(pergunta);
  if (n) {
    const palavras: Record<string, number> = { dois: 2, três: 3, tres: 3, cinco: 5, dez: 10 };
    const v = palavras[n[1].toLowerCase()] ?? +n[1];
    if (v > 0) return ANO_ATUAL + v;
  }
  return null;
}

/** O prazo do contrato da conversa (1, 3, 5, 10 ou 25 anos) mais próximo do ano escolhido. */
export function prazoDoAno(ano: number): Horizonte {
  const anos = Math.max(1, ano - ANO_ATUAL);
  return [...PRAZOS].sort((a, b) => Math.abs(a - anos) - Math.abs(b - anos) || b - a)[0];
}

/** A pergunta fala do futuro: possibilidade, prazo, mudança ou "e se". */
export function falaDoFuturo(pergunta: string): boolean {
  return /\b(pode|podem|poderia|poderiam|poder[áa]|ser[áa]|seria|(vai|v[ãa]o) (acontecer|mudar|ser|ficar)|evolu|futur|cen[áa]ri|pr[óo]xim|tend[êe]ncia|caso|e se|depois|at[ée] 20)/i.test(pergunta) || deduzirAno(pergunta) !== null;
}

/** O assunto da pergunta, sem a abertura interrogativa ("Como está a eleição em X?" → "a eleição em X"). */
function nucleo(pergunta: string) {
  return pergunta
    .trim()
    .replace(/[?.!]+$/, "")
    .replace(/^(como (est[áa]|anda|ficou|vai)|como|de que (forma|maneira)|o que (é|são|aconteceu (com|em)?|houve (com|em)?)|qual (é|foi) (a situa[çc][ãa]o (de|da|do|em))?|quem (é|são)|onde|quando|por que)\s+/i, "")
    .trim();
}

/** Duas reformulações prospectivas da pergunta sobre o presente. */
export function reformular(pergunta: string): [string, string] {
  const n = nucleo(pergunta) || pergunta.replace(/[?.!]+$/, "");
  const a = n.charAt(0).toLowerCase() + n.slice(1);
  // "Como a guerra muda a relação…?": o núcleo já tem verbo; o prazo vai no fim, sem repetir o "como"
  if (/^(como|de que (forma|maneira))\s/i.test(pergunta.trim()) && !/^como (est[áa]|anda|ficou|vai)\s/i.test(pergunta.trim()))
    return [`Como ${a} até ${ANO_ATUAL + 4}?`, `Como ${a} nos próximos 5 anos?`];
  return [`Como ${a} pode evoluir até ${ANO_ATUAL + 4}?`, `Que futuros são possíveis para ${a} nos próximos 5 anos?`];
}

/** Respostas rápidas do horizonte (spec M2): três anos e "Outro ano". */
export const ANOS_RAPIDOS = [ANO_ATUAL + 1, ANO_ATUAL + 4, ANO_ATUAL + 9];

// ------------------------------------------------------------------ horizonte (ano-alvo ou intervalo) e região

/** Horizonte da delimitação: `fim` é o ano-alvo; `inicio`, quando a pessoa escolheu um intervalo (2026–2035). */
export interface HorizonteEscolhido {
  inicio?: number;
  fim: number;
}

/** Quanto o início do intervalo pode ficar no passado (análise que começa num marco recente). */
const RECUO_MAXIMO = 10;

/** Lê "2030", "até 2030", "2026–2035", "2026-2035" ou "de 2027 a 2030". O fim tem de ser futuro; null se não der. */
export function lerHorizonte(texto: string): HorizonteEscolhido | null {
  const anos = [...texto.matchAll(/\b((?:19|20)\d\d)\b/g)].map((m) => +m[1]);
  if (!anos.length) return null;
  if (anos.length === 1) return anos[0] > ANO_ATUAL ? { fim: anos[0] } : null;
  const [inicio, fim] = anos;
  if (fim <= ANO_ATUAL || inicio > fim || inicio < ANO_ATUAL - RECUO_MAXIMO) return null;
  return inicio === fim ? { fim } : { inicio, fim };
}

/** "2030" ou "2026–2035"; vazio quando não há horizonte. */
export function textoDoHorizonte(d: { inicio?: number; ano?: number } | undefined): string {
  if (!d?.ano) return "";
  return d.inicio && d.inicio < d.ano ? `${d.inicio}–${d.ano}` : String(d.ano);
}

/** Sugestão de horizonte tirada da pergunta: um intervalo escrito nela ou, senão, o ano-limite de sempre. */
export function deduzirHorizonte(pergunta: string): HorizonteEscolhido | null {
  const intervalo = /\b(?:entre|de)\s+((?:19|20)\d\d)\s+(?:e|a|até)\s+(20\d\d)\b|\b((?:19|20)\d\d)\s*[–—-]\s*(20\d\d)\b/i.exec(pergunta);
  if (intervalo) {
    const lido = lerHorizonte(intervalo[0]);
    if (lido) return lido;
  }
  const ano = deduzirAno(pergunta);
  return ano ? { fim: ano } : null;
}

/** Regiões que a Iris reconhece na pergunta, na forma em que as anota. Só sugere: a pessoa confirma. */
const REGIOES_CONHECIDAS: [RegExp, string][] = [
  [/am[ée]rica do sul|sul-americ/i, "América do Sul"],
  [/am[ée]rica latina|latino-americ/i, "América Latina"],
  [/am[ée]rica do norte/i, "América do Norte"],
  [/am[ée]rica central|caribe/i, "América Central e Caribe"],
  [/\bam[ée]ricas\b|hemisf[ée]ri/i, "Américas"],
  [/indo-pac[íi]fico/i, "Indo-Pacífico"],
  [/[áa]sia-pac[íi]fico/i, "Ásia-Pacífico"],
  [/sudeste asi[áa]tico/i, "Sudeste Asiático"],
  [/oriente m[ée]dio/i, "Oriente Médio"],
  [/[áa]frica/i, "África"],
  [/\beuropa\b|europeu/i, "Europa"],
  [/\b[áa]rtico\b/i, "Ártico"],
  [/atl[âa]ntico sul/i, "Atlântico Sul"],
  [/amaz[ôo]nia|amaz[ôo]nic/i, "Amazônia"],
  [/sul global/i, "Sul Global"],
];

export function deduzirRegiao(pergunta: string): string | null {
  const achadas = REGIOES_CONHECIDAS.map(([re, nome]) => ({ nome, i: pergunta.search(re) })).filter((x) => x.i >= 0);
  return achadas.sort((a, b) => a.i - b.i)[0]?.nome ?? null;
}
