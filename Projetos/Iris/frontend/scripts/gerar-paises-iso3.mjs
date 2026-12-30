// Dados: pacote world-countries (mledoze/countries), licença ODbL 1.0 (https://opendatacommons.org/licenses/odbl/1.0/).
// O JSON gerado é uma base derivada e fica sob a mesma licença; a atribuição aparece no mapa e em
// CREDITOS-DE-TERCEIROS.md.
// Gera src/components/relations/geo/paises-iso3.json: ISO 3166-1 alfa-3 → [ISO numérico, nome em português, nome
// curto para o mapa, longitude, latitude]. O mapa de relações entre países (GET /graph/countries devolve alfa-3) põe
// o nó no centro aproximado do país (campo `latlng` do pacote world-countries), não na capital.
// Os nomes são os do português do Brasil (Unicode CLDR, pelo Intl do Node), os mesmos de shared/geografia/paises.json:
// o pacote traz os de Portugal ("Irão", "Vietname") e chama Taiwan de "Ilha Formosa".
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
/** Nomes que o CLDR escreve de um jeito ruim para rótulo ("Congo - Kinshasa", "Hong Kong, RAE da China"). */
const NOME = {
  COD: "República Democrática do Congo",
  HKG: "Hong Kong",
  MAC: "Macau",
  MMR: "Mianmar",
  PSE: "Palestina",
};
const nomes = new Intl.DisplayNames("pt-BR", { type: "region" });

const saida = {};
for (const p of paises) {
  if (!p.cca3 || !p.latlng || p.latlng.length < 2) continue;
  // Kosovo não tem código ISO oficial; o pacote usa UNK, e o resto do mundo, XKX
  const iso3 = p.cca2 === "XK" ? "XKX" : p.cca3;
  const nome = NOME[iso3] ?? nomes.of(p.cca2);
  const [lat, lon] = p.latlng;
  saida[iso3] = [
    p.ccn3 ?? "",
    nome,
    CURTO[iso3] ?? nome,
    Math.round(lon * 100) / 100,
    Math.round(lat * 100) / 100,
  ];
}
writeFileSync(
  new URL("../src/components/relations/geo/paises-iso3.json", import.meta.url),
  JSON.stringify(saida) + "\n",
);
console.log(`${Object.keys(saida).length} países`);
