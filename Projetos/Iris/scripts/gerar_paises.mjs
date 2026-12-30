// Gera shared/geografia/paises.json: códigos ISO 3166-1 (alfa-2, alfa-3, numérico), nomes em pt, en e es
// e a região geopolítica. Roda offline:
//   - códigos: /usr/share/iso-codes/json/iso_3166-1.json (pacote iso-codes do sistema);
//   - nomes: Intl.DisplayNames do Node (dados do CLDR embutidos no ICU);
//   - regiões, apelidos e nomes de rótulo: as tabelas abaixo.
// Uso: node scripts/gerar_paises.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const iso = JSON.parse(readFileSync("/usr/share/iso-codes/json/iso_3166-1.json", "utf8"))["3166-1"];
// O Kosovo não está na ISO 3166-1. XK e XKX são os códigos de uso comum (CLDR, União Europeia, Banco
// Mundial), da faixa que a norma deixa livre; não há número. Estar aqui não toma posição.
iso.push({ alpha_2: "XK", alpha_3: "XKX", numeric: "", name: "Kosovo" });

// Regiões de shared/geografia (REGIOES). Sem região: só a Antártida e os territórios sem população.
const REGIOES = {
  "america-norte":
    "ABW AIA ATG BES BHS BLM BLZ BMU BRB CAN CRI CUB CUW CYM DMA DOM GLP GRD GRL GTM HND HTI JAM KNA LCA MAF MEX " +
    "MSR MTQ NIC PAN PRI SLV SPM SXM TCA TTO USA VCT VGB VIR",
  "america-sul": "ARG BOL BRA CHL COL ECU FLK GUF GUY PER PRY SUR URY VEN",
  europa:
    "ALA ALB AND AUT BEL BGR BIH BLR CHE CYP CZE DEU DNK ESP EST FIN FRA FRO GBR GGY GIB GRC HRV HUN IMN IRL ISL " +
    "ITA JEY LIE LTU LUX LVA MCO MDA MKD MLT MNE NLD NOR POL PRT ROU SJM SMR SRB SVK SVN SWE UKR VAT XKX",
  eurasia: "KAZ KGZ RUS TJK TKM UZB",
  mena: "ARE ARM AZE BHR DZA EGY ESH GEO IRQ ISR JOR KWT LBN LBY MAR OMN PSE QAT SAU SDN SYR TUN TUR YEM",
  africa:
    "AGO BDI BEN BFA BWA CAF CIV CMR COD COG COM CPV DJI ERI ETH GAB GHA GIN GMB GNB GNQ KEN LBR LSO MDG MLI MOZ " +
    "MRT MUS MWI MYT NAM NER NGA REU RWA SEN SHN SLE SOM SSD STP SWZ SYC TCD TGO TZA UGA ZAF ZMB ZWE",
  "asia-sul": "AFG BGD BTN IND IRN LKA MDV NPL PAK",
  "asia-pacifico":
    "ASM AUS BRN CCK CHN COK CXR FJI FSM GUM HKG IDN JPN KHM KIR KOR LAO MAC MHL MMR MNG MNP MYS NCL NFK NIU NRU " +
    "NZL PCN PHL PLW PNG PRK PYF SGP SLB THA TKL TLS TON TUV TWN VNM VUT WLF WSM",
};
const regiaoDe = Object.fromEntries(
  Object.entries(REGIOES).flatMap(([regiao, codigos]) => codigos.split(" ").map((c) => [c, regiao])),
);

const cldr = Object.fromEntries(
  ["pt", "en", "es"].map((l) => [l, new Intl.DisplayNames([l], { type: "region", fallback: "none" })]),
);
// Rótulo no lugar do nome do CLDR quando ele não é o de uso ("Congo - Kinshasa", "Hong Kong, RAE da China").
const ROTULOS = {
  CIV: { en: "Ivory Coast", es: "Costa de Marfil" },
  COD: { pt: "República Democrática do Congo", en: "Democratic Republic of the Congo" },
  COG: { en: "Republic of the Congo", es: "República del Congo" },
  HKG: { pt: "Hong Kong", en: "Hong Kong", es: "Hong Kong" },
  MAC: { pt: "Macau", en: "Macao", es: "Macao" },
  MMR: { pt: "Mianmar", en: "Myanmar", es: "Myanmar" },
  PSE: { pt: "Palestina", en: "Palestine", es: "Palestina" },
};

// Formas comuns na imprensa que o CLDR não traz. Só nomes; siglas ambíguas ficam de fora.
const APELIDOS = {
  ARE: ["Emirados Árabes", "Emiratos Árabes", "Emirados", "Emiratos"],
  BEN: ["Benim"],
  BHR: ["Bahrein"],
  BIH: ["Bósnia", "Bosnia"],
  BOL: ["Bolívia", "Bolivia"],
  CHN: ["República Popular da China", "People's Republic of China", "República Popular China"],
  CIV: ["Costa do Marfim", "Ivory Coast", "Côte d'Ivoire", "Costa de Marfil"],
  // "Congo", sem mais nada, é quase sempre a RD Congo na imprensa (a do M23 e do Conselho de Segurança).
  COD: ["Congo", "República Democrática do Congo", "RDC", "DR Congo", "Democratic Republic of the Congo", "RD Congo"],
  COG: ["Congo-Brazzaville"],
  CZE: ["República Tcheca", "Czech Republic", "Chéquia", "Czechia", "República Checa"],
  DJI: ["Jibuti"],
  DMA: ["Ilha de Dominica"],
  ESH: ["Sahara Ocidental"],
  FLK: ["Malvinas", "Falklands"],
  GBR: [
    "Grã-Bretanha", "Inglaterra", "Britain", "Great Britain", "Gran Bretaña", "Reino Unido da Grã-Bretanha", "England",
    "Irlanda do Norte", "Northern Ireland", "Irlanda del Norte", "U.K.",
  ],
  GGY: ["Ilha de Guernsey", "Bailiwick of Guernsey"],
  GRD: ["Ilha de Granada", "Isla de Granada"],
  GRL: ["Gronelândia"],
  IRN: ["Irã", "Irão", "Iran"],
  JEY: ["Ilha de Jersey", "Bailiwick of Jersey"],
  KAZ: ["Kazajstán"],
  KGZ: ["Quirguízia", "Quirguizistão"],
  KOR: ["Coreia do Sul", "South Korea", "Corea del Sur", "Republic of Korea", "República da Coreia", "República de Corea"],
  MEX: ["Estados Unidos Mexicanos"],
  MMR: ["Mianmar", "Myanmar", "Birmânia", "Burma", "Birmania"],
  MUS: ["Ilhas Maurício", "Ilha Maurício", "Maurícias", "Isla Mauricio"],
  NGA: ["Delta do Níger", "Niger Delta", "Delta del Níger"],
  NLD: ["Holanda", "Holland", "Países Baixos", "Netherlands", "Países Bajos"],
  NZL: ["Nueva Zelandia"],
  PRK: [
    "Coreia do Norte", "North Korea", "Corea del Norte", "República Popular Democrática da Coreia",
    "República Popular Democrática de Corea",
  ],
  PSE: ["Palestina", "Palestine", "Faixa de Gaza", "Gaza", "Cisjordânia", "West Bank", "Cisjordania"],
  REU: ["Ilha da Reunião", "Ilha Reunião", "Isla de la Reunión", "Isla Reunión", "Reunion Island"],
  RUS: ["Federação Russa", "Russian Federation", "Federación Rusa"],
  SGP: ["Cingapura"],
  SHN: ["Ilha de Santa Helena"],
  SWZ: ["Suazilândia", "Swaziland"],
  SYR: ["Síria", "Syria", "Siria"],
  TJK: ["Tajiquistão"],
  TKM: ["Turcomanistão", "Turquemenistão"],
  TLS: ["Timor Oriental", "East Timor"],
  TTO: ["Trinidade e Tobago", "Trindade e Tobago"],
  TUR: ["Turquia", "Turkey", "Türkiye", "Turquía"],
  TWN: ["Taiwan", "Taiwán", "Estreito de Formosa", "Estrecho de Formosa"],
  USA: ["EUA", "Estados Unidos da América", "EE.UU.", "EEUU", "U.S.", "United States of America"],
  UZB: ["Usbequistão"],
  VAT: ["Vaticano", "Vatican", "Santa Sé", "Holy See", "Santa Sede"],
  VEN: ["Venezuela"],
  VNM: ["Vietname"],
};
// Nomes que são também palavra comum, nome de gente ou de outro lugar: "Reunião de cúpula", "granada",
// "Maurício", "New Jersey", "San Martín". Esses países só contam por um nome mais completo.
const AMBIGUOS = new Set([
  "Anguila", "Dominica", "Granada", "Guadalupe", "Guernesey", "Guernsey", "Jersey", "Mauricio", "Maurício", "Reunión",
  "Reunião", "Réunion", "San Bartolomé", "San Martín", "Santa Elena", "Santa Helena", "St. Helena", "St. Martin",
  "São Bartolomeu", "São Martinho",
]);

const paises = iso
  .map((p) => {
    const nome = (l) => ROTULOS[p.alpha_3]?.[l] ?? cldr[l].of(p.alpha_2) ?? p.name;
    const lista = [
      p.name, p.common_name, p.official_name,
      ...["pt", "en", "es"].flatMap((l) => [cldr[l].of(p.alpha_2), nome(l)]),
      ...(APELIDOS[p.alpha_3] ?? []),
    ];
    return {
      iso3: p.alpha_3,
      iso2: p.alpha_2,
      numerico: p.numeric,
      nome_pt: nome("pt"),
      nome_en: nome("en"),
      nome_es: nome("es"),
      regiao: regiaoDe[p.alpha_3] ?? null,
      nomes: [...new Set(lista.filter((n) => n && !AMBIGUOS.has(n) && !(n === "Congo" && p.alpha_3 === "COG")))],
    };
  })
  .sort((a, b) => a.iso3.localeCompare(b.iso3));

writeFileSync(join(raiz, "shared/geografia/paises.json"), JSON.stringify(paises, null, 1) + "\n");
console.log(`${paises.length} países, ${paises.filter((p) => p.regiao).length} com região`);
