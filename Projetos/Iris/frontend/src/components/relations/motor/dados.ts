/**
 * Dados do mapa de relações entre países (o "motor" de visualização geopolítica do painel da análise). Sem JSX.
 *
 * - Hoje: o que a base registra (GET /graph/countries, ISO alfa-3), filtrado por período.
 * - Cenários A, B e C: o que a análise projeta para cada futuro, convertido para o mesmo formato. A rota da Karol só
 *   devolve `cenario: "presente"`; os cenários vêm do próprio resultado da investigação.
 * Intensidade e confiança são sempre palavras. Nenhuma função aqui produz número de plausibilidade.
 */
import paisesIso3 from "../geo/paises-iso3.json";
import type { CenarioId } from "../../../types/cenario";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { TipoRelacao } from "../../../types/relacao";
import type {
  CenarioDaRelacao,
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

export const ORDINAL: Ordinal[] = ["baixa", "moderada", "alta"];
const subir = (o: Ordinal): Ordinal =>
  ORDINAL[Math.min(2, ORDINAL.indexOf(o) + 1)];
const descer = (o: Ordinal): Ordinal =>
  ORDINAL[Math.max(0, ORDINAL.indexOf(o) - 1)];

/** Tipos com sentido documentado (a origem age sobre o destino). Os outros são de mão dupla. */
const COM_SENTIDO: TipoRelacao[] = ["dependencia", "influencia"];
export const direcaoDoTipo = (t: TipoRelacao): Direcao =>
  COM_SENTIDO.includes(t) ? "origem_para_destino" : "bidirecional";

/** Chave estável de uma relação (par na ordem da relação + tipo + vista). */
export const chaveDe = (x: RelacaoEntrePaises) =>
  `${x.cenario}|${x.origem}|${x.destino}|${x.tipo}`;
const parDe = (a: string, b: string) => [a, b].sort().join("-");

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
      if (!f || f.demonstrativa) continue;
      vistas.add(fid);
      out.push({
        citacao: f.trecho,
        veiculo: f.veiculo,
        data: f.data,
        titulo: f.titulo,
        url: f.url,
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

/** Anos que têm fonte, do mais recente ao mais antigo: as opções do filtro de período. */
export function anosDasFontes(lista: RelacaoEntrePaises[]): number[] {
  const anos = new Set<number>();
  for (const x of lista)
    for (const f of x.fontes ?? [])
      if (Number.isFinite(anoDe(f.data))) anos.add(anoDe(f.data));
  return [...anos].sort((a, b) => b - a);
}

// ------------------------------------------------------------------ cenários

/**
 * As relações entre países de cada cenário, a partir do resultado da investigação. A intensidade parte da de hoje
 * (mesmo par, quando a base a tem): reforçada sobe um degrau, enfraquecida desce um, nova começa baixa, mudança de
 * natureza fica moderada. A confiança segue as fontes que o cenário cita; projeção sem fonte é confiança baixa.
 */
export function relacoesDosCenarios(
  r: ResultadoDeInvestigacao,
  presente: RelacaoEntrePaises[],
): RelacaoEntrePaises[] {
  const iso = new Map(
    r.atores
      .filter((a) => a.tipo === "estado" && a.iso)
      .map((a) => [a.id, a.iso!]),
  );
  const hoje = new Map(presente.map((x) => [parDe(x.origem, x.destino), x]));
  const out: RelacaoEntrePaises[] = [];
  for (const rel of r.relacoes) {
    const o = iso.get(rel.de);
    const d = iso.get(rel.para);
    if (!o || !d || o === d) continue;
    const base = hoje.get(parDe(o, d));
    for (const c of ["A", "B", "C"] as CenarioId[]) {
      const est = rel.cenarios[c];
      if (!est || est.mudanca === "ausente") continue;
      const tipo = est.tipo ?? rel.tipo;
      const ref =
        base?.tipo === tipo
          ? base.intensidade
          : (base?.intensidade ?? "moderada");
      const intensidade =
        est.mudanca === "reforcada"
          ? subir(ref)
          : est.mudanca === "enfraquecida"
            ? descer(ref)
            : est.mudanca === "nova"
              ? "baixa"
              : est.mudanca === "transformada"
                ? "moderada"
                : ref;
      const evs = est.evidencias ?? [];
      const fontes = fontesDasEvidencias(r, evs);
      const temFato = evs.some(
        (e) => r.evidencias.find((x) => x.id === e)?.tipo === "fato",
      );
      out.push({
        origem: o,
        destino: d,
        tipo,
        intensidade,
        direcao: direcaoDoTipo(tipo),
        confianca: confiancaPelasFontes(fontes.length, temFato),
        evidencias: evs,
        cenario: c,
        descricao: est.texto,
        fontes,
        mudanca: est.mudanca,
      });
    }
  }
  return out;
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

export const TEXTO_DA_MUDANCA: Record<
  NonNullable<RelacaoEntrePaises["mudanca"]>,
  string
> = {
  mantida: "Segue como hoje",
  reforcada: "Fica mais forte que hoje",
  enfraquecida: "Fica mais fraca que hoje",
  transformada: "Muda de natureza",
  nova: "Não existe hoje",
};

export const NOME_DA_VISTA: Record<CenarioDaRelacao, string> = {
  presente: "Hoje",
  A: "Cenário A",
  B: "Cenário B",
  C: "Cenário C",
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

/** Frase do par: "Brasil e EUA" (mão dupla) ou "EUA → Venezuela" (com sentido). */
export function parEmTexto(
  x: RelacaoEntrePaises,
  nome: (iso: string) => string,
): string {
  if (x.direcao === "bidirecional")
    return `${nome(x.origem)} e ${nome(x.destino)}`;
  const [a, b] =
    x.direcao === "origem_para_destino"
      ? [x.origem, x.destino]
      : [x.destino, x.origem];
  return `${nome(a)} → ${nome(b)}`;
}

export { parDe };
