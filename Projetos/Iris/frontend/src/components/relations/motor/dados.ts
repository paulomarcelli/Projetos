/**
 * O que o mapa de relações precisa saber sobre países, fontes, datas e palavras. Sem JSX. A rede da análise é montada em
 * rede.ts. Intensidade e confiança são sempre palavras: nenhuma função aqui produz número de plausibilidade.
 */
import paisesIso3 from "../geo/paises-iso3.json";
import { citacaoDaEvidencia } from "../../analysis/v3/prospectiva";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { TipoRelacao } from "../../../types/relacao";
import type {
  Direcao,
  FonteDaRelacao,
  Ordinal,
  Periodo,
  RelacaoEntrePaises,
} from "../../../types/grafo";

type Linha = [
  num: string,
  nome: string,
  curto: string,
  lon: number,
  lat: number,
];
const TABELA = paisesIso3 as unknown as Record<string, Linha>;

export interface InfoPais {
  iso3: string;
  isoNum: string;
  nome: string;
  curto: string;
  lon: number;
  lat: number;
}

export function infoDoPais(iso3: string): InfoPais | null {
  const l = TABELA[iso3];
  if (!l) return null;
  return { iso3, isoNum: l[0], nome: l[1], curto: l[2], lon: l[3], lat: l[4] };
}

/** Tipos com sentido documentado (a origem age sobre o destino). Os outros são de mão dupla. */
const COM_SENTIDO: TipoRelacao[] = ["dependencia", "influencia"];
export const direcaoDoTipo = (t: TipoRelacao): Direcao =>
  COM_SENTIDO.includes(t) ? "origem_para_destino" : "bidirecional";

/** O par de países, sempre na mesma ordem. */
export const parDe = (a: string, b: string) => [a, b].sort().join("-");

// ------------------------------------------------------------------ fontes do resultado da investigação

/** As fontes (únicas) por trás de uma lista de evidências da investigação. */
export function fontesDasEvidencias(
  r: ResultadoDeInvestigacao,
  evidencias: string[] = [],
): FonteDaRelacao[] {
  const vistas = new Set<string>();
  const out: FonteDaRelacao[] = [];
  for (const id of evidencias) {
    const ev = r.evidencias.find((e) => e.id === id);
    for (const fid of ev?.fontes ?? []) {
      if (vistas.has(fid)) continue;
      const f = r.fontes.find((x) => x.id === fid);
      if (!ev || !f || f.demonstrativa) continue;
      vistas.add(fid);
      const { trecho, pagina } = citacaoDaEvidencia(r.evidencias, ev, f);
      out.push({
        citacao: trecho,
        veiculo: f.veiculo,
        data: f.data,
        titulo: f.titulo,
        url: f.url,
        ...(f.documento && { documento: f.documento, pagina }),
      });
    }
  }
  return out;
}

/** A mesma regra do backend: alta com duas fontes e algum fato; moderada com uma; baixa sem fonte. */
export function confiancaPelasFontes(
  fontes: number,
  temFato: boolean,
): Ordinal {
  if (fontes >= 2 && temFato) return "alta";
  if (fontes >= 1) return "moderada";
  return "baixa";
}

// ------------------------------------------------------------------ período

export const anoDe = (data: string) => Number(data.slice(0, 4));
export const noPeriodo = (data: string, p: Periodo) =>
  !p || (anoDe(data) >= p.desde && anoDe(data) <= p.ate);

/** Recorta a lista do presente por período pelas datas das fontes (o que a API faz no banco). */
export function recortarPorPeriodo(
  lista: RelacaoEntrePaises[],
  p: Periodo,
): RelacaoEntrePaises[] {
  if (!p) return lista;
  return lista.flatMap((x) => {
    if (!x.fontes?.length) return [x]; // sem datas para recortar (a API já recortou)
    const fontes = x.fontes.filter((f) => noPeriodo(f.data, p));
    return fontes.length ? [{ ...x, fontes }] : [];
  });
}

// ------------------------------------------------------------------ textos (sempre em palavras)

export const NOME_DO_TIPO: Record<TipoRelacao, string> = {
  cooperacao: "Cooperação",
  competicao: "Competição",
  conflito: "Conflito",
  dependencia: "Dependência",
  influencia: "Influência",
  fluxo: "Fluxo",
};

/** "out. 2026", "13 jan. 2026" ou "2026", a partir de "2026-10", "2026-01-13" ou "2026". */
export function dataCurta(data: string): string {
  const MESES = [
    "jan.",
    "fev.",
    "mar.",
    "abr.",
    "maio",
    "jun.",
    "jul.",
    "ago.",
    "set.",
    "out.",
    "nov.",
    "dez.",
  ];
  const [a, m, d] = data.split("-");
  if (!m) return a;
  const mes = MESES[Number(m) - 1] ?? m;
  return d ? `${Number(d)} ${mes} ${a}` : `${mes} ${a}`;
}
