// Dados: pacote world-countries (mledoze/countries), licença ODbL 1.0 (https://opendatacommons.org/licenses/odbl/1.0/).
// O JSON gerado é uma base derivada e fica sob a mesma licença; a atribuição aparece no mapa e em
// CREDITOS-DE-TERCEIROS.md.
// Gera src/components/relations/geo/paises-iso3.json: ISO 3166-1 alfa-3 → [ISO numérico, nome em português, nome
// curto para o mapa, longitude, latitude]. O mapa de relações entre países (GET /graph/countries devolve alfa-3) põe
// o nó no centro aproximado do país (campo `latlng` do pacote world-countries), não na capital.
// Rode com `node scripts/gerar-paises-iso3.mjs` só se mudar as regras abaixo.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const paises = require("world-countries/countries.json");

/** Nomes curtos para o rótulo do mapa (o nome inteiro fica no texto e na lista). */
const CURTO = {
  USA: "EUA",
  GBR: "Reino Unido",
  ARE: "Emirados Árabes",
  COD: "RD Congo",
  CAF: "Rep. Centro-Africana",
  DOM: "Rep. Dominicana",
  BIH: "Bósnia",
  KOR: "Coreia do Sul",
  PRK: "Coreia do Norte",
};
/** Nomes que o pacote traz diferentes do uso no Brasil. */
const NOME = { USA: "Estados Unidos", RUS: "Rússia" };

const saida = {};
for (const p of paises) {
  if (!p.cca3 || !p.latlng || p.latlng.length < 2) continue;
  const nome = NOME[p.cca3] ?? p.translations?.por?.common ?? p.name.common;
  const [lat, lon] = p.latlng;
  saida[p.cca3] = [
    p.ccn3 ?? "",
    nome,
    CURTO[p.cca3] ?? nome,
    Math.round(lon * 100) / 100,
    Math.round(lat * 100) / 100,
  ];
}
writeFileSync(
  new URL("../src/components/relations/geo/paises-iso3.json", import.meta.url),
  JSON.stringify(saida) + "\n",
);
console.log(`${Object.keys(saida).length} países`);
