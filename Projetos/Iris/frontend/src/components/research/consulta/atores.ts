/**
 * Quem a pergunta cita, na ordem em que aparece: países pelo nome (a lista do mapa) ou pelo adjetivo ("soja brasileira",
 * "relações sino-russas"), organizações e grupos conhecidos. Só sugere: a pessoa confirma.
 */
import { ORGANIZACOES } from "../../relations/geo/organizacoes";
import PAISES from "../../relations/geo/paises-iso3.json";

/** Adjetivo em -ês: chinês, chineses, chinesa, chinesas. */
const es = (raiz: string) => `${raiz}(?:[êe]s|es(?:es|as?))`;
/** Adjetivo em -o: russo, russa, russos, russas. */
const o = (raiz: string) => `${raiz}[oa]s?`;

/** Como mais se diz cada país: o adjetivo, a capital que vale pelo governo e o apelido. */
const OUTROS_NOMES: Record<string, string> = {
  AFG: "afeg[ãa]o?s?",
  AGO: o("angolan"),
  ARG: o("argentin"),
  AUS: o("australian"),
  AUT: o("austr[íi]ac"),
  BEL: "belgas?",
  BOL: o("bolivian"),
  BRA: o("brasileir"),
  CAN: "canadenses?",
  CHE: o("su[íi][çc]"),
  CHL: o("chilen"),
  CHN: `${es("chin")}|sino(?=-)|pequim`,
  COD: `congo|${es("congol")}`,
  COL: o("colombian"),
  CUB: o("cuban"),
  CZE: `rep[úu]blica tcheca|${o("tchec")}`,
  DEU: "alem[ãa](?:o|es|s)?|germano(?=-)|berlim",
  DNK: es("dinamarqu"),
  ECU: o("equatorian"),
  EGY: o("eg[íi]pci"),
  ESP: "espanh(?:ol(?:as?)?|[óo]is)",
  ETH: "et[íi]opes?",
  FIN: es("finland"),
  FRA: `${es("franc")}|franco(?=-)`,
  GBR: `gr[ãa]-bretanha|inglaterra|${o("brit[âa]nic")}|${es("ingl")}|londres`,
  GRC: o("greg"),
  HUN: o("h[úu]ngar"),
  IDN: o("indon[ée]si"),
  IND: o("indian"),
  IRN: o("iranian"),
  IRQ: o("iraquian"),
  ISR: "israelenses?",
  ITA: o("italian"),
  JPN: `${es("japon")}|${o("nip[ôo]nic")}`,
  KOR: o("sul-corean"),
  LBN: es("liban"),
  MEX: o("mexican"),
  MOZ: o("mo[çc]ambican"),
  NGA: o("nigerian"),
  NLD: `holanda|${es("holand")}|${es("neerland")}`,
  NOR: es("noruegu"),
  PAK: es("paquistan"),
  PER: o("peruan"),
  PHL: o("filipin"),
  POL: es("polon"),
  PRK: o("norte-corean"),
  PRT: es("portugu"),
  PRY: o("paraguai"),
  PSE: `${o("palestin")}|gaza|cisjord[âa]nia`,
  RUS: `${o("russ")}|moscou|kremlin`,
  SAU: "sauditas?",
  SDN: es("sudan"),
  SWE: o("suec"),
  SYR: o("s[íi]ri"),
  TUR: o("turc"),
  TWN: es("taiwan"),
  UKR: `${o("ucranian")}|kiev`,
  URY: o("uruguai"),
  USA: `${o("(?:norte-)?american")}|estadunidenses?|washington|casa branca`,
  VAT: "vaticano|santa sé",
  VEN: o("venezuelan"),
  VNM: "vietnamitas?",
  ZAF: o("sul-african"),
};

/** Nomes de território que também são palavra comum ou nome de gente: "reunião de cúpula", "granada", "Maurício". */
const AMBIGUOS = new Set(["REU", "GRD", "MUS", "JEY", "GGY"]);

/** O que contém o nome de um país sem falar dele. */
const NAO_E_ATOR = ["(?:sul|latino|centro|pan)-american[oa]s?", "l[íi]ngua \\p{L}+", "em (?:portugu|ingl|franc)[êe]s", "em espanhol", "zona franca"];

/** Palavra inteira. O `\b` do JavaScript só conhece letras sem acento: não acha "Índia" nem "Irã". */
const inteira = (corpo: string) => new RegExp(`(?<!\\p{L})(?:${corpo})(?!\\p{L})`, "giu");

/** O nome com o acento opcional: quem escreve depressa põe "india". */
const semExigirAcento = (nome: string) => nome.replace(/[À-ÿ]/g, (c) => `[${c}${c.normalize("NFD")[0]}]`).replace(/[().]/g, "\\$&");

let padroes: [RegExp, string | null][] | null = null;
function listar(): [RegExp, string | null][] {
  const paises = Object.entries(PAISES as unknown as Record<string, [string, string, string]>).filter(([iso]) => !AMBIGUOS.has(iso));
  return [
    ...NAO_E_ATOR.map((corpo): [RegExp, null] => [inteira(corpo), null]),
    ...paises.map(([iso, [, nome, curto]]): [RegExp, string] => [inteira([semExigirAcento(nome), semExigirAcento(curto), OUTROS_NOMES[iso]].filter(Boolean).join("|")), nome]),
    ...ORGANIZACOES.map((x): [RegExp, string] => [new RegExp(x.nome.source, "giu"), x.extenso ?? x.curto]),
    [inteira("hamas"), "Hamas"],
    [inteira("he[zs]bollah"), "Hezbollah"],
    [inteira("talib[ãa]"), "Talibã"],
    [inteira("houthis?"), "Houthis"],
    [inteira("estado isl[âa]mico"), "Estado Islâmico"],
    [inteira("stf|supremo tribunal federal"), "STF"],
  ];
}

export function deduzirAtores(pergunta: string): string[] {
  padroes ??= listar();
  const achados = padroes.flatMap(([re, nome]) => [...pergunta.matchAll(re)].map((m) => ({ nome, de: m.index, ate: m.index + m[0].length })));
  // no mesmo ponto vale o nome mais longo: "Sudão do Sul" antes de "Sudão"
  achados.sort((a, b) => a.de - b.de || b.ate - a.ate);
  const atores = new Set<string>();
  let fim = 0;
  for (const x of achados) {
    if (x.de < fim) continue;
    fim = x.ate;
    if (x.nome) atores.add(x.nome);
  }
  return [...atores];
}
