/**
 * Organizações que o mapa reconhece pelo nome: onde ficam (a sede) e quem são os membros. Serve para pôr a União
 * Europeia em Bruxelas e acender os países do bloco. Só entra lista de membros que muda pouco e tem fonte oficial;
 * nas outras, a sede basta. Sem sede própria (BRICS, G7), a organização não ganha lugar no mapa.
 *
 * Conferido em 25/12/2026: UE (european-union.europa.eu, "EU countries"), OTAN (nato.int, "NATO member countries"),
 * Mercosul (gov.br/mre, comunicado conjunto: Bolívia é Estado Parte desde 7/8/2024; Venezuela suspensa desde 2016),
 * BRICS (gov.br/planalto, "Afinal, o que é o BRICS?") e ASEAN (asean.org: Timor-Leste entrou em 26/10/2025).
 */
export interface Organizacao {
  id: string;
  nome: RegExp;
  curto: string;
  /** O nome para fora do mapa, quando a sigla sozinha diz pouco. */
  extenso?: string;
  /** Longitude e latitude da sede. */
  sede?: [number, number];
  cidade?: string;
  /** ISO 3166-1 alfa-3. */
  membros?: string[];
}

const lista = (t: string) => t.split(" ");

export const ORGANIZACOES: Organizacao[] = [
  {
    id: "ue",
    nome: /uni[ãa]o europeia|european union|comiss[ãa]o europeia|conselho europeu|parlamento europeu|\bue\b/i,
    curto: "UE",
    extenso: "União Europeia",
    sede: [4.35, 50.85],
    cidade: "Bruxelas",
    membros: lista("AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE"),
  },
  {
    id: "otan",
    nome: /\botan\b|\bnato\b|atl[âa]ntico norte/i,
    curto: "OTAN",
    sede: [4.42, 50.88],
    cidade: "Bruxelas",
    membros: lista(
      "ALB BEL BGR CAN HRV CZE DNK EST FIN FRA DEU GRC HUN ISL ITA LVA LTU LUX MNE NLD MKD NOR POL PRT ROU SVK SVN ESP SWE TUR GBR USA",
    ),
  },
  { id: "mercosul", nome: /\bmercosu[lr]\b/i, curto: "Mercosul", sede: [-56.18, -34.91], cidade: "Montevidéu", membros: lista("ARG BRA PRY URY BOL") },
  { id: "brics", nome: /\bbrics\b/i, curto: "BRICS", membros: lista("BRA RUS IND CHN ZAF SAU EGY ARE ETH IDN IRN") },
  { id: "g7", nome: /\bg-?7\b/i, curto: "G7", membros: lista("USA CAN GBR FRA DEU ITA JPN") },
  {
    id: "asean",
    nome: /\basean\b|sudeste asi[áa]tico \(asean\)/i,
    curto: "ASEAN",
    sede: [106.8, -6.24],
    cidade: "Jacarta",
    membros: lista("BRN KHM IDN LAO MYS MMR PHL SGP THA VNM TLS"),
  },
  { id: "tpi", nome: /tribunal penal internacional|\btpi\b/i, curto: "TPI", sede: [4.31, 52.1], cidade: "Haia" },
  { id: "cij", nome: /corte internacional de justi[çc]a|\bcij\b/i, curto: "CIJ", sede: [4.3, 52.09], cidade: "Haia" },
  { id: "aiea", nome: /ag[êe]ncia internacional de energia at[ôo]mica|\baiea\b/i, curto: "AIEA", sede: [16.42, 48.23], cidade: "Viena" },
  { id: "opep", nome: /\bopep\b|pa[íi]ses exportadores de petr[óo]leo/i, curto: "OPEP", sede: [16.37, 48.21], cidade: "Viena" },
  { id: "omc", nome: /organiza[çc][ãa]o mundial d[oe] com[ée]rcio|\bomc\b/i, curto: "OMC", sede: [6.15, 46.22], cidade: "Genebra" },
  { id: "oms", nome: /organiza[çc][ãa]o mundial d[ae] sa[úu]de|\boms\b/i, curto: "OMS", sede: [6.13, 46.23], cidade: "Genebra" },
  { id: "ocde", nome: /coopera[çc][ãa]o e desenvolvimento econ[ôo]mico|\bocde\b/i, curto: "OCDE", sede: [2.27, 48.86], cidade: "Paris" },
  { id: "fmi", nome: /fundo monet[áa]rio internacional|\bfmi\b/i, curto: "FMI", sede: [-77.04, 38.9], cidade: "Washington" },
  { id: "bird", nome: /banco mundial/i, curto: "Banco Mundial", sede: [-77.04, 38.9], cidade: "Washington" },
  { id: "oea", nome: /organiza[çc][ãa]o dos estados americanos|\boea\b/i, curto: "OEA", sede: [-77.04, 38.89], cidade: "Washington" },
  { id: "ua", nome: /uni[ãa]o africana/i, curto: "União Africana", sede: [38.75, 9.0], cidade: "Adis Abeba" },
  { id: "liga-arabe", nome: /liga [áa]rabe|liga dos estados [áa]rabes/i, curto: "Liga Árabe", sede: [31.23, 30.05], cidade: "Cairo" },
  // por último: "Conselho de Segurança da ONU" é ONU, mas "Organização Mundial da Saúde (ONU)" já casou acima
  { id: "onu", nome: /na[çc][õo]es unidas|\bonu\b|conselho de seguran[çc]a/i, curto: "ONU", sede: [-73.97, 40.75], cidade: "Nova York" },
];

/** A organização conhecida que este nome cita (a primeira da lista que casar), ou nada. */
export function organizacaoPeloNome(nome: string): Organizacao | null {
  return ORGANIZACOES.find((o) => o.nome.test(nome)) ?? null;
}
