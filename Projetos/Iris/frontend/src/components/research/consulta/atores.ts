/**
 * Quem a pergunta cita, na ordem em que aparece: países pelo nome (a lista do mapa) ou pelo adjetivo ("soja brasileira",
 * "relações sino-russas"), organizações e grupos conhecidos. Só sugere: a pessoa confirma.
 *
 * Procura palavra por palavra numa tabela, sem uma expressão regular por país: montar 300 delas travava por 0,2 s um
 * celular lento, bem no envio da pergunta. O `\b` do JavaScript também não servia, porque só conhece letra sem acento.
 */
import { ORGANIZACOES } from "../../relations/geo/organizacoes";
import PAISES from "../../relations/geo/paises-iso3.json";

/** Adjetivo em -o: russo, russa, russos, russas. */
const o = (raiz: string) => ["o", "a", "os", "as"].map((f) => raiz + f);
/** Adjetivo em -ês: chinês, chinesa, chineses, chinesas. */
const es = (raiz: string) => ["ês", "esa", "eses", "esas"].map((f) => raiz + f);

/** Como mais se diz cada país: o adjetivo, a capital que vale pelo governo e o apelido. */
const OUTROS_NOMES: Record<string, string[]> = {
  AFG: ["afegão", "afegã", "afegãos", "afegãs"],
  AGO: o("angolan"),
  ARG: o("argentin"),
  AUS: o("australian"),
  AUT: o("austríac"),
  BEL: ["belga", "belgas"],
  BOL: o("bolivian"),
  BRA: o("brasileir"),
  CAN: ["canadense", "canadenses"],
  CHE: o("suíç"),
  CHL: o("chilen"),
  CHN: [...es("chin"), "pequim"],
  COD: [...es("congol"), "congo"],
  COL: o("colombian"),
  CUB: o("cuban"),
  CZE: [...o("tchec"), "república tcheca"],
  DEU: ["alemão", "alemã", "alemães", "alemãs", "berlim"],
  DNK: es("dinamarqu"),
  ECU: o("equatorian"),
  EGY: o("egípci"),
  ESP: ["espanhol", "espanhola", "espanhóis", "espanholas"],
  ETH: ["etíope", "etíopes"],
  FIN: es("finland"),
  FRA: es("franc"),
  GBR: [...o("britânic"), ...es("ingl"), "inglaterra", "grã-bretanha", "londres"],
  GRC: o("greg"),
  HUN: o("húngar"),
  IDN: o("indonési"),
  IND: o("indian"),
  IRN: o("iranian"),
  IRQ: o("iraquian"),
  ISR: ["israelense", "israelenses"],
  ITA: o("italian"),
  JPN: [...es("japon"), ...o("nipônic")],
  KOR: o("sul-corean"),
  LBN: es("liban"),
  MEX: o("mexican"),
  MOZ: o("moçambican"),
  NGA: o("nigerian"),
  NLD: [...es("holand"), ...es("neerland"), "holanda"],
  NOR: es("noruegu"),
  PAK: es("paquistan"),
  PER: o("peruan"),
  PHL: o("filipin"),
  POL: es("polon"),
  PRK: o("norte-corean"),
  PRT: es("portugu"),
  PRY: o("paraguai"),
  PSE: [...o("palestin"), "gaza", "cisjordânia"],
  RUS: [...o("russ"), "moscou", "kremlin"],
  SAU: ["saudita", "sauditas"],
  SDN: es("sudan"),
  SWE: o("suec"),
  SYR: o("síri"),
  TUR: o("turc"),
  TWN: es("taiwan"),
  UKR: [...o("ucranian"), "kiev"],
  URY: o("uruguai"),
  USA: [...o("american"), ...o("norte-american"), "estadunidense", "estadunidenses", "washington", "casa branca"],
  VAT: ["vaticano", "santa sé"],
  VEN: o("venezuelan"),
  VNM: ["vietnamita", "vietnamitas"],
  ZAF: o("sul-african"),
};

/** A primeira metade de um adjetivo composto: "sino-brasileiras", "franco-alemão". */
const PREFIXOS: Record<string, string> = { sino: "CHN", franco: "FRA", germano: "DEU", anglo: "GBR", luso: "PRT", nipo: "JPN" };

const GRUPOS: Record<string, string[]> = {
  Hamas: ["hamas"],
  Hezbollah: ["hezbollah"],
  Talibã: ["talibã"],
  Houthis: ["houthi", "houthis"],
  "Estado Islâmico": ["estado islâmico"],
  STF: ["stf", "supremo tribunal federal"],
};

/** Nomes de território que também são palavra comum ou nome de gente: "reunião de cúpula", "granada", "Maurício". */
const AMBIGUOS = new Set(["REU", "GRD", "MUS", "JEY", "GGY"]);

/** O que contém o nome ou o adjetivo de um país sem falar dele. */
const NAO_E_ATOR = [
  ...["sul", "latino", "centro", "ibero", "pan"].flatMap((p) => o(`${p}-american`)),
  ...["portuguesa", "inglesa", "francesa", "espanhola", "russa", "chinesa"].map((l) => `língua ${l}`),
  ...["português", "inglês", "francês", "espanhol"].map((l) => `em ${l}`),
  "zona franca",
];

const TABELA = PAISES as unknown as Record<string, [string, nome: string, curto: string]>;
const palavras = (texto: string) => [...texto.normalize("NFC").toLowerCase().matchAll(/[\p{L}\d]+/gu)];
const semAcento = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Sem acento pode ("india"); com o acento de outra palavra, não: "irá" (do verbo ir) não é "Irã". */
const mesmoAcento = (escrito: string, nome: string) => [...escrito].every((c, i) => c === nome[i] || c === semAcento(nome[i]));

/** Do nome sem acento e sem hífen para o ator (`null`: reconhecido e ignorado). */
let nomes: Map<string, { nome: string; ator: string | null }> | null = null;
let maisLongo = 1;
function montar() {
  const m = new Map<string, { nome: string; ator: string | null }>();
  const por = (formas: string[], ator: string | null) => {
    for (const forma of formas) {
      const partes = palavras(forma).map((p) => p[0]);
      const nome = partes.join(" ");
      maisLongo = Math.max(maisLongo, partes.length);
      if (!m.has(semAcento(nome))) m.set(semAcento(nome), { nome, ator });
    }
  };
  por(NAO_E_ATOR, null);
  for (const [iso, [, nome, curto]] of Object.entries(TABELA)) if (!AMBIGUOS.has(iso)) por([nome, curto], nome);
  for (const [iso, formas] of Object.entries(OUTROS_NOMES)) por(formas, TABELA[iso][1]);
  for (const [grupo, formas] of Object.entries(GRUPOS)) por(formas, grupo);
  return m;
}

export function deduzirAtores(pergunta: string): string[] {
  nomes ??= montar();
  const texto = pergunta.normalize("NFC");
  const partes = palavras(texto);
  const achados: { ator: string | null; de: number; ate: number }[] = [];
  for (let i = 0; i < partes.length; i++) {
    const { index: de, 0: palavra } = partes[i];
    if (PREFIXOS[palavra] && texto[de + palavra.length] === "-") achados.push({ ator: TABELA[PREFIXOS[palavra]][1], de, ate: de + palavra.length });
    // o nome mais longo primeiro: "Sudão do Sul" antes de "Sudão"
    for (let n = Math.min(maisLongo, partes.length - i); n > 0; n--) {
      const trecho = partes.slice(i, i + n).map((p) => p[0]).join(" ");
      const achado = nomes.get(semAcento(trecho));
      if (!achado || !mesmoAcento(trecho, achado.nome)) continue;
      const ultima = partes[i + n - 1];
      achados.push({ ator: achado.ator, de, ate: ultima.index + ultima[0].length });
      break;
    }
  }
  for (const x of ORGANIZACOES) {
    const m = x.nome.exec(texto);
    if (m) achados.push({ ator: x.extenso ?? x.curto, de: m.index, ate: m.index + m[0].length });
  }
  achados.sort((a, b) => a.de - b.de || b.ate - a.ate);
  const atores = new Set<string>();
  let fim = 0;
  for (const x of achados) {
    if (x.de < fim) continue; // dentro de um nome maior: "Estados Americanos" em "Organização dos Estados Americanos"
    fim = x.ate;
    if (x.ator) atores.add(x.ator);
  }
  return [...atores];
}
