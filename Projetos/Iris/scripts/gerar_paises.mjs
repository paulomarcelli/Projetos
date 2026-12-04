// Gera shared/geografia/paises.json: códigos ISO 3166-1 (alfa-2, alfa-3, numérico), nomes em pt, en e es
// e a região geopolítica usada no mapa da interface. Roda offline:
//   - códigos: /usr/share/iso-codes/json/iso_3166-1.json (pacote iso-codes do sistema);
//   - nomes: Intl.DisplayNames do Node (dados do CLDR embutidos no ICU);
//   - regiões: frontend/src/components/relations/geo/regioes.ts (só leitura).
// Uso: node scripts/gerar_paises.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const iso = JSON.parse(readFileSync("/usr/share/iso-codes/json/iso_3166-1.json", "utf8"))["3166-1"];
const regioesTs = readFileSync(join(raiz, "frontend/src/components/relations/geo/regioes.ts"), "utf8");
const regiaoPorNumero = Object.fromEntries([...regioesTs.matchAll(/"(\d{3})": "([a-z-]+)"/g)].map((m) => [m[1], m[2]]));

const nomes = Object.fromEntries(
  ["pt", "en", "es"].map((l) => [l, new Intl.DisplayNames([l], { type: "region", fallback: "none" })]),
);

// Formas comuns na imprensa que o CLDR não traz. Só nomes; siglas ambíguas ficam de fora.
const apelidos = {
  USA: ["EUA", "Estados Unidos da América", "EE.UU.", "EEUU", "U.S.", "United States of America"],
  GBR: ["Grã-Bretanha", "Inglaterra", "Britain", "Great Britain", "Gran Bretaña", "Reino Unido da Grã-Bretanha"],
  RUS: ["Federação Russa", "Russian Federation", "Federación Rusa"],
  CHN: ["República Popular da China", "People's Republic of China", "República Popular China"],
  KOR: ["Coreia do Sul", "South Korea", "Corea del Sur"],
  PRK: ["Coreia do Norte", "North Korea", "Corea del Norte"],
  IRN: ["Irã", "Irão", "Iran"],
  SYR: ["Síria", "Syria", "Siria"],
  VEN: ["Venezuela"],
  BOL: ["Bolívia", "Bolivia"],
  TWN: ["Taiwan", "Taiwán", "Formosa"],
  PSE: ["Palestina", "Palestine", "Faixa de Gaza", "Gaza", "Cisjordânia", "West Bank", "Cisjordania"],
  COD: ["República Democrática do Congo", "RDC", "DR Congo", "Democratic Republic of the Congo", "RD Congo"],
  CIV: ["Costa do Marfim", "Ivory Coast", "Côte d'Ivoire", "Costa de Marfil"],
  NLD: ["Holanda", "Holland", "Países Baixos", "Netherlands", "Países Bajos"],
  CZE: ["República Tcheca", "Czech Republic", "Chéquia", "Czechia", "República Checa"],
  TUR: ["Turquia", "Turkey", "Türkiye", "Turquía"],
  MMR: ["Mianmar", "Myanmar", "Birmânia", "Burma", "Birmania"],
  VAT: ["Vaticano", "Vatican", "Santa Sé", "Holy See", "Santa Sede"],
};

const paises = iso
  .map((p) => {
    const lista = [p.name, p.common_name, p.official_name, nomes.pt.of(p.alpha_2), nomes.en.of(p.alpha_2), nomes.es.of(p.alpha_2), ...(apelidos[p.alpha_3] ?? [])];
    return {
      iso3: p.alpha_3,
      iso2: p.alpha_2,
      numerico: p.numeric,
      nome_pt: nomes.pt.of(p.alpha_2) ?? p.name,
      nome_en: nomes.en.of(p.alpha_2) ?? p.name,
      nome_es: nomes.es.of(p.alpha_2) ?? p.name,
      regiao: regiaoPorNumero[p.numeric] ?? null,
      nomes: [...new Set(lista.filter(Boolean))],
    };
  })
  .sort((a, b) => a.iso3.localeCompare(b.iso3));

writeFileSync(join(raiz, "shared/geografia/paises.json"), JSON.stringify(paises, null, 1) + "\n");
console.log(`${paises.length} países, ${paises.filter((p) => p.regiao).length} com região`);
