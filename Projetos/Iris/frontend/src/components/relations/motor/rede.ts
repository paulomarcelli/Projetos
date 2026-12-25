/**
 * A rede de relações de UMA análise, pronta para o mapa: quem são os nós e como está cada ligação hoje, em A, em B e
 * em C. Sem JSX e sem desenho.
 *
 * - Hoje junta o que a análise registra (`relacoes[].presente`) com o que a base sabe das mesmas relações
 *   (GET /graph/countries: intensidade, confiança e fontes). Se a base não responder, o mapa continua com a análise.
 * - Da base só entram relações entre países que a análise cita: o mapa é da análise, não da base inteira.
 * - Nos cenários, cada ligação diz o que MUDA em relação a hoje. É projeção da análise, nunca fato.
 * - Todo ator com relação aparece: país no território, organização na sede, ator de dentro de um país junto dele.
 *   Quem não tem lugar no mapa (BRICS, um grupo sem país) fica com `lugar: null` e a interface o mostra à parte.
 * Intensidade e confiança são palavras. Sem dado para sustentar uma intensidade, ela fica vazia e ninguém a inventa.
 */
import { organizacaoPeloNome } from "../geo/organizacoes";
import type { Ator } from "../../../types/ator";
import type { CenarioId, Vista } from "../../../types/cenario";
import type { Direcao, FonteDaRelacao, Ordinal, Periodo, RelacaoEntrePaises } from "../../../types/grafo";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { Mudanca, Relacao, Tema, TipoRelacao } from "../../../types/relacao";
import type { TipoEpistemico } from "../../common/Epistemico";
import { confiancaPelasFontes, direcaoDoTipo, fontesDasEvidencias, infoDoPais, noPeriodo, parDe } from "./dados";

export const VISTAS: Vista[] = ["presente", "A", "B", "C"];
const CENARIOS: CenarioId[] = ["A", "B", "C"];

// ------------------------------------------------------------------ tipos

/** País no território, organização na sede, ator de dentro de um país (junto dele) ou sem lugar no mapa. */
export type EspecieDeNo = "pais" | "organizacao" | "interno" | "solto";

export interface No {
  /** Países: ISO alfa-3. Os outros: o id do ator na análise. */
  id: string;
  especie: EspecieDeNo;
  nome: string;
  curto: string;
  /** Longitude e latitude; `null` quando não há lugar no mapa. */
  lugar: [number, number] | null;
  /** Países: ISO numérico (liga o nó ao território desenhado). */
  isoNum?: string;
  /** Atores internos: ISO alfa-3 do país a que pertencem. */
  pais?: string;
  papel?: string;
  /** Organizações: membros (ISO alfa-3) em cada vista. */
  membros?: Record<Vista, string[]>;
}

export interface EstadoDaLigacao {
  /** Falso só quando a relação existe hoje e o cenário diz que ela acaba. */
  existe: boolean;
  tipo: TipoRelacao;
  direcao: Direcao;
  /** Vazia quando nem a base nem o cenário a sustentam. */
  intensidade: Ordinal | null;
  confianca: Ordinal;
  texto: string;
  /** De que tipo é a frase: fato, inferência, hipótese… */
  marca: TipoEpistemico;
  fontes: FonteDaRelacao[];
  /** Quantas afirmações da base sustentam a relação (só hoje). */
  afirmacoes: number;
  /** Só nos cenários: o que muda em relação a hoje. */
  mudanca?: Mudanca;
}

export interface Ligacao {
  id: string;
  de: string;
  para: string;
  tema?: Tema;
  mecanismo?: string;
  incerteza?: string;
  /** "base": a base registra e a análise não trata (só aparece em Hoje). */
  origem: "analise" | "base";
  estados: Record<Vista, EstadoDaLigacao | null>;
}

export interface Rede {
  nos: No[];
  ligacoes: Ligacao[];
  /** As ligações que decidem o lugar das linhas, quando não são só as mostradas (no recorte de um período). */
  tracadas?: Ligacao[];
  /** O país com mais relações: o centro do mapa. */
  foco: string | null;
  /** ISO alfa-3 de todos os países que a análise cita (com relação ou não). */
  paisesCitados: string[];
}

// ------------------------------------------------------------------ famílias (o que a cor quer dizer em Hoje)

export type Familia = "aproxima" | "tensiona" | "pesa";
export const FAMILIA: Record<TipoRelacao, Familia> = {
  cooperacao: "aproxima",
  fluxo: "aproxima",
  competicao: "tensiona",
  conflito: "tensiona",
  dependencia: "pesa",
  influencia: "pesa",
};
export const ORDEM_DOS_TIPOS: TipoRelacao[] = ["cooperacao", "fluxo", "competicao", "conflito", "dependencia", "influencia"];

/** O que cada tipo quer dizer, para a legenda. */
export const SENTIDO_DO_TIPO: Record<TipoRelacao, string> = {
  cooperacao: "agem juntos",
  fluxo: "comércio, energia, capital",
  competicao: "interesses em choque",
  conflito: "confronto aberto",
  dependencia: "um precisa do outro",
  influencia: "um molda o outro",
};

// ------------------------------------------------------------------ nós

const membrosEmTodas = (m: string[]): Record<Vista, string[]> => ({ presente: m, A: m, B: m, C: m });

function noDoAtor(a: Ator, r: ResultadoDeInvestigacao, isoDoAtor: Map<string, string>): No {
  if (a.tipo === "estado" && a.iso) {
    const p = infoDoPais(a.iso);
    if (p) return { id: p.iso3, especie: "pais", nome: p.nome, curto: p.curto, lugar: [p.lon, p.lat], isoNum: p.isoNum, papel: a.papel };
  }
  const base = { id: a.id, nome: a.nome, curto: a.curto || a.nome, papel: a.papel };
  // Uma instituição ou um grupo de dentro de um país: o motor manda o ISO do país; o exemplo antigo só marca o grupo.
  const pais = a.tipo !== "estado" && a.tipo !== "organizacao" ? (a.iso ?? (a.grupo === "brasil" ? "BRA" : undefined)) : undefined;
  if (pais && infoDoPais(pais)) return { ...base, especie: "interno", lugar: null, pais };
  const org = organizacaoPeloNome(a.nome) ?? (a.curto ? organizacaoPeloNome(a.curto) : null);
  const bloco = r.blocos.find((b) => b.ator === a.id);
  const isos = (ids: string[]) => ids.map((x) => isoDoAtor.get(x)).filter((x): x is string => !!x);
  const membros = bloco
    ? (Object.fromEntries(VISTAS.map((v) => [v, isos(bloco.membros[v] ?? [])])) as Record<Vista, string[]>)
    : org?.membros
      ? membrosEmTodas(org.membros)
      : undefined;
  // A lista conhecida é mais completa que os atores da análise (a UE tem 27 países, a análise cita um).
  const completos = org?.membros && membros && bloco ? (Object.fromEntries(VISTAS.map((v) => [v, [...new Set([...org.membros!, ...membros[v]])]])) as Record<Vista, string[]>) : membros;
  if (org?.sede) return { ...base, curto: org.curto ?? base.curto, especie: "organizacao", lugar: org.sede, membros: completos };
  return { ...base, curto: org?.curto ?? base.curto, especie: "solto", lugar: null, membros: completos };
}

// ------------------------------------------------------------------ estados

const ORDINAIS: Ordinal[] = ["baixa", "moderada", "alta"];
const degrau = (o: Ordinal, n: number): Ordinal => ORDINAIS[Math.max(0, Math.min(2, ORDINAIS.indexOf(o) + n))];

/** Espessura do traço (0, 1 ou 2): a palavra da base e, no cenário, o degrau que a mudança pede. */
export function grauDoTraco(e: EstadoDaLigacao): 0 | 1 | 2 {
  const i = e.intensidade ? ORDINAIS.indexOf(e.intensidade) : 1;
  if (e.intensidade || !e.mudanca) return i as 0 | 1 | 2;
  if (e.mudanca === "reforcada") return 2;
  if (e.mudanca === "enfraquecida" || e.mudanca === "nova") return 0;
  return 1;
}

function juntarFontes(a: FonteDaRelacao[], b: FonteDaRelacao[]): FonteDaRelacao[] {
  const chave = (f: FonteDaRelacao) => f.url || `${f.veiculo}|${f.data}|${f.titulo ?? f.citacao ?? ""}`;
  const vistas = new Set(a.map(chave));
  return [...a, ...b.filter((f) => !vistas.has(chave(f)))];
}

function estadoDeHoje(r: ResultadoDeInvestigacao, rel: Relacao): EstadoDaLigacao | null {
  const p = rel.presente;
  if (!p) return null;
  const evs = p.evidencias ?? [];
  const fontes = fontesDasEvidencias(r, evs);
  const temFato = p.tipo === "fato" || evs.some((e) => r.evidencias.find((x) => x.id === e)?.tipo === "fato");
  return {
    existe: true,
    tipo: rel.tipo,
    direcao: direcaoDoTipo(rel.tipo),
    intensidade: null,
    confianca: confiancaPelasFontes(fontes.length, temFato),
    texto: p.texto,
    marca: p.tipo,
    fontes,
    afirmacoes: evs.length,
  };
}

function estadoNoCenario(r: ResultadoDeInvestigacao, rel: Relacao, c: CenarioId, hoje: EstadoDaLigacao | null): EstadoDaLigacao | null {
  const e = rel.cenarios[c];
  if (!e) return null;
  if (e.mudanca === "ausente" && !hoje) return null; // não existe hoje nem no cenário: nada a mostrar
  const tipo = e.tipo ?? rel.tipo;
  const ref = hoje?.intensidade ?? null;
  const passo = e.mudanca === "reforcada" ? 1 : e.mudanca === "enfraquecida" ? -1 : 0;
  const evs = e.evidencias ?? [];
  const fontes = fontesDasEvidencias(r, evs);
  const temFato = evs.some((x) => r.evidencias.find((y) => y.id === x)?.tipo === "fato");
  return {
    existe: e.mudanca !== "ausente",
    tipo,
    direcao: direcaoDoTipo(tipo),
    // Só dá para dizer a intensidade no cenário quando a de hoje é conhecida e a relação continua da mesma natureza.
    intensidade: ref && e.mudanca !== "nova" && e.mudanca !== "transformada" && e.mudanca !== "ausente" ? degrau(ref, passo) : null,
    confianca: confiancaPelasFontes(fontes.length, temFato),
    texto: e.texto,
    marca: "hipotese",
    fontes,
    afirmacoes: 0,
    mudanca: e.mudanca,
  };
}

// ------------------------------------------------------------------ a rede

export function redeDaAnalise(r: ResultadoDeInvestigacao, base: RelacaoEntrePaises[] = []): Rede {
  const isoDoAtor = new Map(r.atores.filter((a) => a.tipo === "estado" && a.iso && infoDoPais(a.iso)).map((a) => [a.id, a.iso!]));
  const paisesCitados = [...new Set(isoDoAtor.values())];
  const citados = new Set(paisesCitados);
  const noPorAtor = new Map(r.atores.map((a) => [a.id, noDoAtor(a, r, isoDoAtor)]));

  const ligacoes: Ligacao[] = [];
  for (const rel of r.relacoes) {
    const de = noPorAtor.get(rel.de);
    const para = noPorAtor.get(rel.para);
    if (!de || !para || de.id === para.id) continue;
    const hoje = estadoDeHoje(r, rel);
    const estados = { presente: hoje } as Record<Vista, EstadoDaLigacao | null>;
    ligacoes.push({ id: rel.id, de: de.id, para: para.id, tema: rel.tema, mecanismo: rel.mecanismo || undefined, incerteza: rel.incerteza, origem: "analise", estados });
  }

  // A base completa o que a análise diz do mesmo par e do mesmo tipo; o que só ela sabe entra à parte.
  for (const x of base) {
    if (!citados.has(x.origem) || !citados.has(x.destino) || x.origem === x.destino) continue;
    const par = parDe(x.origem, x.destino);
    const igual = ligacoes.find((l) => l.estados.presente?.tipo === x.tipo && parDe(l.de, l.para) === par);
    if (igual) {
      const e = igual.estados.presente!;
      e.intensidade = x.intensidade;
      e.fontes = juntarFontes(e.fontes, x.fontes ?? []);
      e.afirmacoes = Math.max(e.afirmacoes, x.evidencias.length);
      if (ORDINAIS.indexOf(x.confianca) > ORDINAIS.indexOf(e.confianca)) e.confianca = x.confianca;
      if (x.direcao !== "bidirecional") {
        const [de, para] = x.direcao === "origem_para_destino" ? [x.origem, x.destino] : [x.destino, x.origem];
        e.direcao = igual.de === de && igual.para === para ? "origem_para_destino" : "destino_para_origem";
      }
      continue;
    }
    ligacoes.push({
      id: `base-${par}-${x.tipo}`,
      de: x.origem,
      para: x.destino,
      origem: "base",
      estados: {
        presente: {
          existe: true,
          tipo: x.tipo,
          direcao: x.direcao,
          intensidade: x.intensidade,
          confianca: x.confianca,
          texto: x.descricao ?? "",
          marca: "evidencia",
          fontes: x.fontes ?? [],
          afirmacoes: x.evidencias.length,
        },
        A: null,
        B: null,
        C: null,
      },
    });
  }

  // Os cenários vêm depois da base: a intensidade deles parte da de hoje.
  for (const l of ligacoes) {
    const rel = l.origem === "analise" ? r.relacoes.find((x) => x.id === l.id) : null;
    if (rel) for (const c of CENARIOS) l.estados[c] = estadoNoCenario(r, rel, c, l.estados.presente);
  }

  const usados = new Set(ligacoes.flatMap((l) => [l.de, l.para]));
  const porId = new Map([...noPorAtor.values()].map((n) => [n.id, n]));
  const nos = [...usados].map((id) => porId.get(id)).filter((n): n is No => !!n);
  // O país de um ator interno precisa estar no mapa, mesmo sem relação própria: é onde o ator interno fica.
  for (const n of [...nos])
    if (n.especie === "interno" && !nos.some((x) => x.id === n.pais)) {
      const p = infoDoPais(n.pais!)!;
      nos.push(porId.get(p.iso3) ?? { id: p.iso3, especie: "pais", nome: p.nome, curto: p.curto, lugar: [p.lon, p.lat], isoNum: p.isoNum });
    }

  const contagem = new Map<string, number>();
  for (const l of ligacoes) for (const id of [l.de, l.para]) contagem.set(id, (contagem.get(id) ?? 0) + 1);
  const foco = [...nos].filter((n) => n.especie === "pais").sort((a, b) => (contagem.get(b.id) ?? 0) - (contagem.get(a.id) ?? 0))[0]?.id ?? null;
  return { nos, ligacoes, foco, paisesCitados };
}

// ------------------------------------------------------------------ recortes

/** Uma ligação numa vista: o estado e se ela é diferente de hoje. */
export interface LigacaoNaVista {
  l: Ligacao;
  e: EstadoDaLigacao;
  /** Verdadeiro nos cenários quando a relação muda (inclui a que acaba e a que nasce). */
  muda: boolean;
}

export function ligacoesDaVista(rede: Rede, vista: Vista): LigacaoNaVista[] {
  return rede.ligacoes.flatMap((l) => {
    const e = l.estados[vista];
    return e ? [{ l, e, muda: !!e.mudanca && e.mudanca !== "mantida" }] : [];
  });
}

/**
 * Hoje, num período: fica a relação que tem fonte daqueles anos (e, dela, só essas fontes). Relação da base sem data
 * nas fontes fica: a API já recortou no banco.
 */
export function noRecorte(itens: LigacaoNaVista[], p: Periodo): LigacaoNaVista[] {
  if (!p) return itens;
  return itens.flatMap((x) => {
    if (!x.e.fontes.length) return x.l.origem === "base" ? [x] : [];
    const fontes = x.e.fontes.filter((f) => noPeriodo(f.data, p));
    return fontes.length ? [{ ...x, e: { ...x.e, fontes } }] : [];
  });
}

/** Os anos com fonte em Hoje, do mais recente ao mais antigo. */
export function anosDaRede(rede: Rede): number[] {
  const anos = new Set<number>();
  for (const l of rede.ligacoes) for (const f of l.estados.presente?.fontes ?? []) if (/^\d{4}/.test(f.data)) anos.add(Number(f.data.slice(0, 4)));
  return [...anos].sort((a, b) => b - a);
}

// ------------------------------------------------------------------ palavras

const NOME_CURTO_DO_TIPO: Record<TipoRelacao, string> = {
  cooperacao: "cooperação",
  competicao: "competição",
  conflito: "conflito",
  dependencia: "dependência",
  influencia: "influência",
  fluxo: "fluxo",
};

/** O rótulo que vai em cima da linha: em Hoje, o tipo; no cenário, o que muda. Vazio quando segue igual. */
export function rotuloDaLigacao(e: EstadoDaLigacao): string {
  switch (e.mudanca) {
    case undefined:
      return NOME_CURTO_DO_TIPO[e.tipo];
    case "mantida":
      return "";
    case "reforcada":
      return "ganha força";
    case "enfraquecida":
      return "perde força";
    case "transformada":
      return `vira ${NOME_CURTO_DO_TIPO[e.tipo]}`;
    case "nova":
      return `nova: ${NOME_CURTO_DO_TIPO[e.tipo]}`;
    case "ausente":
      return "acaba";
  }
}

/** O mesmo rótulo, dizendo de qual relação fala: para quando o par tem mais de uma ("comércio perde força"). */
export function rotuloCompleto(e: EstadoDaLigacao): string {
  const curto = rotuloDaLigacao(e);
  if (e.mudanca === "mantida") return `${NOME_CURTO_DO_TIPO[e.tipo]} segue igual`;
  return e.mudanca === "reforcada" || e.mudanca === "enfraquecida" || e.mudanca === "ausente" ? `${NOME_CURTO_DO_TIPO[e.tipo]} ${curto}` : curto;
}

/** Os pares que aparecem mais de uma vez: Brasil e China podem ter comércio e atrito ao mesmo tempo. */
export function paresRepetidos(ligacoes: Ligacao[]): Set<string> {
  const vistos = new Set<string>();
  const repetidos = new Set<string>();
  for (const l of ligacoes) {
    const par = parDe(l.de, l.para);
    if (vistos.has(par)) repetidos.add(par);
    vistos.add(par);
  }
  return repetidos;
}

export const nomeDoPar = (rede: Rede, l: Ligacao, e: EstadoDaLigacao, campo: "nome" | "curto" = "nome") => {
  const nome = (id: string) => rede.nos.find((n) => n.id === id)?.[campo] ?? id;
  if (e.direcao === "bidirecional") return `${nome(l.de)} e ${nome(l.para)}`;
  const [a, b] = e.direcao === "origem_para_destino" ? [l.de, l.para] : [l.para, l.de];
  return `${nome(a)} → ${nome(b)}`;
};

const conta = (n: number, um: string, varios: string) => `${n === 1 ? "1" : n} ${n === 1 ? um : varios}`;
const juntar = (partes: string[]) => (partes.length < 2 ? partes.join("") : `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}`);

/**
 * Uma frase que resume a vista: hoje, o que aproxima e o que tensiona; no cenário, o que muda. Com `solta`, sem dizer
 * de que vista fala (quando o título logo acima já disse).
 */
export function resumoDaVista(itens: LigacaoNaVista[], vista: Vista, solta = false): string {
  if (!itens.length) return vista === "presente" ? "Nenhuma relação registrada hoje." : `O cenário ${vista} não traz relações.`;
  if (vista === "presente") {
    const n = (f: Familia) => itens.filter((x) => FAMILIA[x.e.tipo] === f).length;
    const partes = [n("aproxima") && conta(n("aproxima"), "aproxima", "aproximam"), n("tensiona") && conta(n("tensiona"), "cria tensão", "criam tensão"), n("pesa") && conta(n("pesa"), "é de dependência ou influência", "são de dependência ou influência")].filter((x): x is string => !!x);
    return `${solta ? "" : "Hoje, "}${conta(itens.length, "relação", "relações")}: ${juntar(partes)}.`;
  }
  const n = (m: Mudanca) => itens.filter((x) => x.e.mudanca === m).length;
  const mudam = itens.filter((x) => x.muda).length;
  if (!mudam) return `${solta ? "" : `Em ${vista}, `}${itens.length === 1 ? "a relação segue" : `as ${itens.length} relações seguem`} como hoje.`;
  const partes = [
    n("transformada") && conta(n("transformada"), "muda de natureza", "mudam de natureza"),
    n("nova") && conta(n("nova"), "nasce", "nascem"),
    n("reforcada") && conta(n("reforcada"), "ganha força", "ganham força"),
    n("enfraquecida") && conta(n("enfraquecida"), "perde força", "perdem força"),
    n("ausente") && conta(n("ausente"), "acaba", "acabam"),
  ].filter((x): x is string => !!x);
  const seguem = itens.length - mudam;
  return `${solta ? "" : `Em ${vista}, `}${juntar(partes)}.${seguem ? ` ${conta(seguem, "segue", "seguem")} como hoje.` : ""}`;
}

/** A ordem de leitura da lista: no cenário, primeiro o que muda mais; em Hoje, tensão antes de aproximação. */
const PESO_DA_MUDANCA: Record<Mudanca, number> = { transformada: 0, nova: 1, ausente: 2, reforcada: 3, enfraquecida: 4, mantida: 5 };
const PESO_DA_FAMILIA: Record<Familia, number> = { tensiona: 0, aproxima: 1, pesa: 2 };
export function ordenar(itens: LigacaoNaVista[], foco: string | null): LigacaoNaVista[] {
  const comFoco = (x: LigacaoNaVista) => (x.l.de === foco || x.l.para === foco ? 0 : 1);
  return [...itens].sort(
    (a, b) =>
      (a.e.mudanca ? PESO_DA_MUDANCA[a.e.mudanca] : PESO_DA_FAMILIA[FAMILIA[a.e.tipo]]) - (b.e.mudanca ? PESO_DA_MUDANCA[b.e.mudanca] : PESO_DA_FAMILIA[FAMILIA[b.e.tipo]]) ||
      comFoco(a) - comFoco(b) ||
      grauDoTraco(b.e) - grauDoTraco(a.e),
  );
}
