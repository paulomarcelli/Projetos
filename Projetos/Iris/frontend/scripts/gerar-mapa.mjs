// Gera os contornos do mapa-múndi já projetados no quadro 960×470 (Natural Earth 1), a partir do world-atlas:
//   contornos.json        1:110m, 177 países, com o globo e a grade: a primeira pintura e os mapas pequenos;
//   contornos-finos.json  1:50m simplificado, 241 países e territórios: carrega só quando o mapa aproxima.
// Projetar e recortar os países no navegador custava ~100 ms no primeiro mapa aberto (mais num celular), bem no clique;
// agora isso acontece uma vez aqui. Rode com `npm run gerar-mapa` só se mudar a projeção, o quadro (LARGURA × ALTURA em
// geo/mundo.ts) ou os dados do world-atlas.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const LARGURA = 960;
const ALTURA = 470;
const ANTARTIDA = "010"; // fora de qualquer escopo
const PASTA = "../src/components/relations/geo/";

const projecao = geoNaturalEarth1().fitExtent(
  [
    [8, 8],
    [LARGURA - 8, ALTURA - 8],
  ],
  { type: "Sphere" },
);
const caminho = geoPath(projecao).digits(2);

function gravar(nome, dados) {
  const texto = JSON.stringify(dados);
  writeFileSync(new URL(PASTA + nome, import.meta.url), texto);
  console.log(`${nome}: ${dados.paises.length} países, ${Math.round(texto.length / 1024)} kB`);
}

// ------------------------------------------------------------------ 1:110m

const mundo = require("world-atlas/countries-110m.json");
gravar("contornos.json", {
  paises: feature(mundo, mundo.objects.countries)
    .features.filter((f) => String(f.id) !== ANTARTIDA)
    .map((f) => ({ id: String(f.id ?? ""), d: caminho(f) ?? "" })),
  esfera: caminho({ type: "Sphere" }) ?? "",
  grade: caminho(geoGraticule10()) ?? "",
});

// ------------------------------------------------------------------ 1:50m, simplificado

/** Triângulos menores que isto (unidades² do quadro) somem: a 6× de aproximação, menos de 2 px². */
const AREA_MINIMA = 0.04;
/** Ilhas menores que isto somem, menos a maior parte de cada país. */
const ILHA_MINIMA = 0.06;

const fino = require("world-atlas/countries-50m.json");
const { scale, translate } = fino.transform;

/** Visvalingam num arco. As fronteiras são arcos compartilhados: simplificar o arco mantém os dois países colados. */
function simplificar(pontos) {
  const n = pontos.length;
  if (n <= 2) return pontos;
  const p = pontos.map((q) => projecao(q));
  const antes = p.map((_, i) => i - 1);
  const depois = p.map((_, i) => i + 1);
  const vivo = p.map(() => true);
  const area = (i) => {
    const [a, b, c] = [p[antes[i]], p[i], p[depois[i]]];
    return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
  };
  const areas = p.map((_, i) => (i === 0 || i === n - 1 ? Infinity : area(i)));
  const anel = pontos[0][0] === pontos[n - 1][0] && pontos[0][1] === pontos[n - 1][1];
  for (let restam = n; restam > (anel ? 4 : 2); restam--) {
    let menor = -1;
    let valor = AREA_MINIMA;
    for (let i = 1; i < n - 1; i++)
      if (vivo[i] && areas[i] < valor) {
        valor = areas[i];
        menor = i;
      }
    if (menor < 0) break;
    vivo[menor] = false;
    depois[antes[menor]] = depois[menor];
    antes[depois[menor]] = antes[menor];
    for (const j of [antes[menor], depois[menor]]) if (j > 0 && j < n - 1) areas[j] = Math.max(valor, area(j));
  }
  return pontos.filter((_, i) => vivo[i]);
}

const topologia = {
  type: "Topology",
  objects: fino.objects,
  arcs: fino.arcs.map((arco) => {
    let x = 0;
    let y = 0;
    return simplificar(
      arco.map(([dx, dy]) => {
        x += dx;
        y += dy;
        return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
      }),
    );
  }),
};

/** Tira as ilhas minúsculas e fica sempre com a maior parte do país. */
function semIlhotas(geometria) {
  if (geometria?.type !== "MultiPolygon") return geometria;
  const areas = geometria.coordinates.map((c) => Math.abs(caminho.area({ type: "Polygon", coordinates: c })));
  const maior = Math.max(...areas);
  return { type: "MultiPolygon", coordinates: geometria.coordinates.filter((_, i) => areas[i] === maior || areas[i] > ILHA_MINIMA) };
}

/** Passos relativos em vez de posições absolutas: o mesmo desenho em bem menos bytes (o navegador lê direto). */
function relativo(d) {
  let saida = "";
  let x = 0;
  let y = 0;
  const num = (v) => {
    const t = String(Math.round(v * 100) / 100).replace(/^(-?)0\./, "$1.");
    return t === "-0" ? "0" : t;
  };
  for (const [, letra, px, py] of d.matchAll(/([MLZ])(?:(-?[\d.]+),(-?[\d.]+))?/g)) {
    if (letra === "Z") {
      saida += "z";
      continue;
    }
    const [dx, dy] = [+px - x, +py - y];
    if (letra === "M") saida += `M${num(+px)} ${num(+py)}`;
    else if (Math.abs(dx) < 0.005 && Math.abs(dy) < 0.005) continue;
    else {
      const b = num(dy);
      saida += `l${num(dx)}${b.startsWith("-") ? "" : " "}${b}`;
    }
    [x, y] = [+px, +py];
  }
  return saida;
}

gravar("contornos-finos.json", {
  paises: feature(topologia, topologia.objects.countries)
    .features.filter((f) => String(f.id) !== ANTARTIDA)
    .map((f) => ({ id: String(f.id ?? ""), d: relativo(caminho({ type: "Feature", properties: {}, geometry: semIlhotas(f.geometry) }) ?? "") })),
});
