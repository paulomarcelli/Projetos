/**
 * Geometria do mapa de relações em PIXELS da caixa (sem zoom nem arraste: o quadro se ajusta sozinho).
 *
 * - Quadro: em caixa larga, todos os países. Em caixa estreita (celular), só a região do país em foco (o de mais
 *   relações) fica no quadro; quem fica fora vira uma marca na borda, na direção dele, ainda tocável. Assim o mapa
 *   funciona a 390 px sem rolagem lateral e sem gesto de pinça.
 * - Rótulos: colocação gulosa em quatro posições (direita, esquerda, acima, abaixo); sem lugar livre, o rótulo some
 *   (o nome continua no leitor de tela, na lista e no detalhe) e volta quando o país é escolhido.
 */
import { ALTURA, LARGURA, prepararMapa } from "../geo/mundo";
import type { InfoPais } from "./dados";

export interface NoDoMapa {
  iso3: string;
  info: InfoPais;
  x: number;
  y: number;
  /** Fora do quadro: desenhado na borda, apontando para onde fica. */
  fora: null | "esquerda" | "direita" | "acima" | "abaixo";
  rotulo: null | { x: number; y: number; ancora: "start" | "middle" | "end" };
}

export interface Quadro {
  k: number;
  tx: number;
  ty: number;
  nos: NoDoMapa[];
}

const LARGURA_DO_CARACTERE = 6.9; // Inter 12,5 px, média
const ALTURA_DO_ROTULO = 15;

type Retangulo = { x0: number; y0: number; x1: number; y1: number };
let caixas: Map<string, Retangulo> | null = null;

/**
 * O território principal de cada país (unidades do mapa 960 × 470): o retângulo do maior polígono do contorno. O
 * maior, e não todos: assim ilhas distantes (Alasca, Havaí, territórios ultramarinos) não puxam o quadro.
 */
export function territorioDoPais(isoNum: string): Retangulo | null {
  if (!caixas) {
    caixas = new Map();
    for (const p of prepararMapa().paises) {
      let melhor: Retangulo | null = null;
      let area = -1;
      for (const parte of p.d.split("M")) {
        const nums = parte.match(/-?\d+(?:\.\d+)?/g);
        if (!nums || nums.length < 4) continue;
        const r = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
        for (let i = 0; i + 1 < nums.length; i += 2) {
          const x = +nums[i];
          const y = +nums[i + 1];
          r.x0 = Math.min(r.x0, x);
          r.x1 = Math.max(r.x1, x);
          r.y0 = Math.min(r.y0, y);
          r.y1 = Math.max(r.y1, y);
        }
        const a = (r.x1 - r.x0) * (r.y1 - r.y0);
        if (a > area) {
          area = a;
          melhor = r;
        }
      }
      if (melhor) caixas.set(p.id, melhor);
    }
  }
  return caixas.get(isoNum) ?? null;
}

/** Distância (em unidades do mapa 960 × 470) que conta como "a mesma região" no celular. */
const RAIO_DA_REGIAO = 190;

export function montarQuadro(
  paises: InfoPais[],
  w: number,
  h: number,
  foco: string | null,
  selecionado: string | null,
): Quadro {
  const mapa = prepararMapa();
  const proj = paises.map((info) => {
    const [x, y] = mapa.projetar(info.lon, info.lat);
    return { info, ux: x, uy: y };
  });
  if (!proj.length || w <= 0 || h <= 0) return { k: 1, tx: 0, ty: 0, nos: [] };
  const estreito = w < 560;
  const centro = proj.find((p) => p.info.iso3 === foco) ?? proj[0];
  const noQuadro = estreito
    ? proj.filter(
        (p) => Math.hypot(p.ux - centro.ux, p.uy - centro.uy) <= RAIO_DA_REGIAO,
      )
    : proj;
  const base = noQuadro.length ? noQuadro : proj;

  // Folga em pixels: rótulos dos lados, marcas de borda no celular.
  const margemX = estreito ? 64 : 84;
  const margemY = estreito ? 34 : 36;
  // Na caixa larga, o quadro abraça o território inteiro de cada país (sem cortar os EUA, a China ou a ponta da
  // Argentina); no celular, só a capital, para a região em foco não ficar pequena demais.
  const terras = estreito ? [] : base.map((p) => territorioDoPais(p.info.isoNum)).filter((r): r is Retangulo => !!r);
  const xs = [...base.map((p) => p.ux), ...terras.flatMap((r) => [r.x0, r.x1])];
  const ys = [...base.map((p) => p.uy), ...terras.flatMap((r) => [r.y0, r.y1])];
  // Pontos muito próximos não viram um zoom exagerado.
  const minW = 150;
  const minH = 110;
  let x0 = Math.min(...xs);
  let x1 = Math.max(...xs);
  let y0 = Math.min(...ys);
  let y1 = Math.max(...ys);
  if (x1 - x0 < minW) {
    const c = (x0 + x1) / 2;
    x0 = c - minW / 2;
    x1 = c + minW / 2;
  }
  if (y1 - y0 < minH) {
    const c = (y0 + y1) / 2;
    y0 = c - minH / 2;
    y1 = c + minH / 2;
  }
  const uw = Math.max(40, w - margemX * 2);
  const uh = Math.max(40, h - margemY * 2);
  // Sem sobras: o zoom nunca fica menor do que o que cobre a caixa com o mapa-múndi, e o quadro não passa das bordas
  // do mundo (nada de faixa vazia em cima, embaixo ou dos lados). A proporção do mapa é sempre 1:1 (sem distorção).
  const cobre = Math.max(w / LARGURA, h / ALTURA);
  const k = Math.max(cobre, Math.min(uw / (x1 - x0), uh / (y1 - y0)));
  const limitar = (t: number, tela: number, mundo: number) => Math.min(0, Math.max(tela - mundo * k, t));
  const tx = limitar(w / 2 - ((x0 + x1) / 2) * k, w, LARGURA);
  const ty = limitar(h / 2 - ((y0 + y1) / 2) * k, h, ALTURA);

  const borda = 18;
  const nos: NoDoMapa[] = proj.map(({ info, ux, uy }) => {
    let x = ux * k + tx;
    let y = uy * k + ty;
    let fora: NoDoMapa["fora"] = null;
    if (x < borda || x > w - borda || y < borda || y > h - borda) {
      // Leva até a borda pela reta que sai do centro: a marca aponta para onde o país fica.
      const cx = w / 2;
      const cy = h / 2;
      const dx = x - cx;
      const dy = y - cy;
      const s = Math.min(
        Math.abs((w / 2 - borda) / (dx || 1e-6)),
        Math.abs((h / 2 - borda) / (dy || 1e-6)),
      );
      x = cx + dx * s;
      y = cy + dy * s;
      fora =
        Math.abs(dx) * (h / w) >= Math.abs(dy)
          ? dx < 0
            ? "esquerda"
            : "direita"
          : dy < 0
            ? "acima"
            : "abaixo";
    }
    return { iso3: info.iso3, info, x, y, fora, rotulo: null };
  });

  // ---------------------------------------------------------------- rótulos
  type Caixa = { x0: number; y0: number; x1: number; y1: number };
  const ocupadas: Caixa[] = nos.map((n) => ({
    x0: n.x - 8,
    y0: n.y - 8,
    x1: n.x + 8,
    y1: n.y + 8,
  }));
  const bate = (c: Caixa) =>
    ocupadas.some(
      (o) => c.x0 < o.x1 && c.x1 > o.x0 && c.y0 < o.y1 && c.y1 > o.y0,
    );
  const dentro = (c: Caixa) =>
    c.x0 >= 2 && c.x1 <= w - 2 && c.y0 >= 2 && c.y1 <= h - 2;
  // O selecionado escolhe primeiro (sempre tem rótulo), depois os de dentro do quadro, depois os de borda.
  const ordem = [...nos].sort(
    (a, b) =>
      Number(b.iso3 === selecionado) - Number(a.iso3 === selecionado) ||
      Number(!!a.fora) - Number(!!b.fora),
  );
  for (const n of ordem) {
    const texto =
      n.fora === "esquerda"
        ? `← ${n.info.curto}`
        : n.fora === "direita"
          ? `${n.info.curto} →`
          : n.info.curto;
    const lw = texto.length * LARGURA_DO_CARACTERE;
    const opcoes: {
      x: number;
      y: number;
      ancora: "start" | "middle" | "end";
    }[] =
      n.fora === "direita"
        ? [
            { x: n.x - 11, y: n.y + 4, ancora: "end" },
            { x: n.x, y: n.y - 12, ancora: "end" },
            { x: n.x, y: n.y + 20, ancora: "end" },
          ]
        : n.fora === "esquerda"
          ? [
              { x: n.x + 11, y: n.y + 4, ancora: "start" },
              { x: n.x, y: n.y - 12, ancora: "start" },
              { x: n.x, y: n.y + 20, ancora: "start" },
            ]
          : [
              { x: n.x + 11, y: n.y + 4, ancora: "start" },
              { x: n.x - 11, y: n.y + 4, ancora: "end" },
              { x: n.x, y: n.y - 12, ancora: "middle" },
              { x: n.x, y: n.y + 21, ancora: "middle" },
            ];
    for (const o of opcoes) {
      const cx0 =
        o.ancora === "start"
          ? o.x
          : o.ancora === "end"
            ? o.x - lw
            : o.x - lw / 2;
      const c = {
        x0: cx0 - 2,
        y0: o.y - ALTURA_DO_ROTULO + 3,
        x1: cx0 + lw + 2,
        y1: o.y + 4,
      };
      if (dentro(c) && (!bate(c) || n.iso3 === selecionado)) {
        n.rotulo = o;
        ocupadas.push(c);
        break;
      }
    }
  }
  return { k, tx, ty, nos };
}

/** Texto do rótulo de um nó (com a seta quando o país fica fora do quadro). */
export const textoDoRotulo = (n: NoDoMapa) =>
  n.fora === "esquerda"
    ? `← ${n.info.curto}`
    : n.fora === "direita"
      ? `${n.info.curto} →`
      : n.info.curto;

/** Arco entre dois nós: curva quadrática que se abre para cima; pares repetidos se afastam. */
export function arco(
  a: { x: number; y: number },
  b: { x: number; y: number },
  ordem: number,
  comSeta: boolean,
  recuoFinal = 9,
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  let nx = -dy / dist;
  let ny = dx / dist;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const curva = Math.min(dist * (0.18 + ordem * 0.14), 90 + ordem * 28);
  const c = {
    x: (a.x + b.x) / 2 + nx * curva,
    y: (a.y + b.y) / 2 + ny * curva,
  };
  const recuo = (p: { x: number; y: number }, r: number) => {
    const t = Math.hypot(c.x - p.x, c.y - p.y) || 1;
    return { x: p.x + ((c.x - p.x) / t) * r, y: p.y + ((c.y - p.y) / t) * r };
  };
  const p1 = recuo(a, 8);
  const p2 = recuo(b, comSeta ? recuoFinal + 2 : recuoFinal);
  const d = `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  let seta = "";
  if (comSeta) {
    const t = Math.hypot(p2.x - c.x, p2.y - c.y) || 1;
    const ux = (p2.x - c.x) / t;
    const uy = (p2.y - c.y) / t;
    const L = 7;
    seta = `M${(p2.x - ux * L - uy * L * 0.6).toFixed(1)} ${(p2.y - uy * L + ux * L * 0.6).toFixed(1)} L${p2.x.toFixed(1)} ${p2.y.toFixed(1)} L${(p2.x - ux * L + uy * L * 0.6).toFixed(1)} ${(p2.y - uy * L - ux * L * 0.6).toFixed(1)}`;
  }
  // ponto do meio (onde mora o alvo de toque e a dica)
  const meio = {
    x: 0.25 * p1.x + 0.5 * c.x + 0.25 * p2.x,
    y: 0.25 * p1.y + 0.5 * c.y + 0.25 * p2.y,
  };
  return { d, seta, meio };
}
