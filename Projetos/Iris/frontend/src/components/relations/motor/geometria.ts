/**
 * Geometria do mapa de relações, em pixels da caixa. Funções puras: câmera, lugar dos nós, curvas, rótulos.
 *
 * As regras das curvas vêm do estudo de mapas de fluxo de Jenny e outros (2016 e 2018): curva simétrica em vez de reta,
 * linha longa curva mais, não passar por cima de nó alheio, evitar cruzamento em ângulo fechado, espalhar as linhas em
 * volta do nó. Aqui isso vira uma escolha: cada ligação testa algumas curvas e fica com a de menor custo.
 *
 * - Nós que cairiam um em cima do outro (Bruxelas e Paris, Montevidéu e Buenos Aires) se afastam e ganham um fio até o
 *   lugar certo.
 * - Quem fica fora do quadro vira uma marca na borda, na direção dele, ainda tocável.
 * - Tudo é determinístico: os mesmos dados dão sempre o mesmo desenho.
 */
import { ALTURA, LARGURA, prepararMapa } from "../geo/mundo";
import type { No } from "./rede";

// ------------------------------------------------------------------ câmera

/** Do mapa 960 × 470 para a tela: x = u·k + x0, y = v·k + y0. */
export interface Camera {
  k: number;
  x: number;
  y: number;
}
export interface Tela {
  w: number;
  h: number;
}

const APROXIMACAO_MAXIMA = 9;
/** A escala em que o mundo cobre a caixa inteira, sem faixa vazia: é dela que o quadro inicial parte. */
export const escalaDeCobertura = ({ w, h }: Tela) => Math.max(w / LARGURA, h / ALTURA);
/** Até onde dá para afastar. Na caixa estreita ou alta, até o mundo caber na largura: é o único jeito de ver a rede toda. */
const escalaMinima = (tela: Tela) => (caixaEstreita(tela) || tela.w / tela.h < 1.3 ? Math.min(tela.w / LARGURA, escalaDeCobertura(tela)) : escalaDeCobertura(tela));

export function limitarCamera(c: Camera, tela: Tela): Camera {
  const min = escalaMinima(tela);
  const k = Math.min(Math.max(min, APROXIMACAO_MAXIMA), Math.max(min, c.k));
  // menor que a caixa: no meio; maior: sem descolar das beiras
  const prender = (t: number, caixa: number, mundo: number) => (mundo * k <= caixa ? (caixa - mundo * k) / 2 : Math.min(0, Math.max(caixa - mundo * k, t)));
  return { k, x: prender(c.x, tela.w, LARGURA), y: prender(c.y, tela.h, ALTURA) };
}

/** Aproxima ou afasta mantendo parado o ponto (px, py) da tela. */
export function aproximarEm(c: Camera, tela: Tela, fator: number, px = tela.w / 2, py = tela.h / 2): Camera {
  const min = escalaMinima(tela);
  const k = Math.min(Math.max(min, APROXIMACAO_MAXIMA), Math.max(min, c.k * fator));
  const f = k / c.k;
  return limitarCamera({ k, x: px - (px - c.x) * f, y: py - (py - c.y) * f }, tela);
}

export type Retangulo = { x0: number; y0: number; x1: number; y1: number };
let territorios: Map<string, Retangulo> | null = null;

/**
 * O território principal de cada país (unidades do mapa 960 × 470): o retângulo do maior polígono do contorno. O
 * maior, e não todos: assim ilhas distantes (Alasca, Havaí, territórios ultramarinos) não puxam o quadro.
 */
export function territorioDoPais(isoNum: string): Retangulo | null {
  if (!territorios) {
    territorios = new Map();
    for (const p of prepararMapa().paises) {
      let melhor: Retangulo | null = null;
      let area = -1;
      for (const parte of p.d.split("M")) {
        const nums = parte.match(/-?\d+(?:\.\d+)?/g);
        if (!nums || nums.length < 4) continue;
        const r = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
        for (let i = 0; i + 1 < nums.length; i += 2) {
          r.x0 = Math.min(r.x0, +nums[i]);
          r.x1 = Math.max(r.x1, +nums[i]);
          r.y0 = Math.min(r.y0, +nums[i + 1]);
          r.y1 = Math.max(r.y1, +nums[i + 1]);
        }
        const a = (r.x1 - r.x0) * (r.y1 - r.y0);
        if (a > area) {
          area = a;
          melhor = r;
        }
      }
      if (melhor) territorios.set(p.id, melhor);
    }
  }
  return territorios.get(isoNum) ?? null;
}

/** Distância (em unidades do mapa) que conta como "a mesma região" numa caixa estreita. */
const RAIO_DA_REGIAO = 190;
export const caixaEstreita = (tela: Tela) => tela.w < 560;
/** Na caixa estreita os controles do mapa ocupam uma faixa embaixo; o quadro inicial deixa ela livre. */
export const FAIXA_DE_BAIXO = 64;

const emUnidades = (n: No): [number, number] | null => (n.lugar ? (prepararMapa().projetar(n.lugar[0], n.lugar[1]) as [number, number]) : null);

/** Onde o nó cai na tela, se cair dentro da caixa; `null` quando fica fora ou não tem lugar no mapa. */
export function lugarNaTela(no: No, c: Camera, tela: Tela): { x: number; y: number } | null {
  const u = emUnidades(no);
  if (!u) return null;
  const [x, y] = [u[0] * c.k + c.x, u[1] * c.k + c.y];
  return x >= BORDA && x <= tela.w - BORDA && y >= BORDA && y <= tela.h - BORDA ? { x, y } : null;
}

/** O nó aparece dentro da caixa (e não como marca na borda)? */
export const estaNoQuadro = (no: No, c: Camera, tela: Tela): boolean => !!lugarNaTela(no, c, tela);

const extensao = (vs: number[]) => Math.max(...vs) - Math.min(...vs);

interface NoLugar {
  n: No;
  x: number;
  y: number;
}
/** O retângulo que estes nós pedem (com `terras`, o território inteiro de cada país). */
function moldura(ps: NoLugar[], terras: boolean) {
  const rs = terras ? ps.map((p) => (p.n.isoNum ? territorioDoPais(p.n.isoNum) : null)).filter((r): r is Retangulo => !!r) : [];
  const xs = [...ps.map((p) => p.x), ...rs.flatMap((r) => [r.x0, r.x1])];
  const ys = [...ps.map((p) => p.y), ...rs.flatMap((r) => [r.y0, r.y1])];
  // Pontos muito próximos não viram um zoom exagerado.
  return { largo: Math.max(150, extensao(xs)), alto: Math.max(110, extensao(ys)), cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2 };
}
const escalaPara = (m: { largo: number; alto: number }, w: number, h: number) => Math.min(Math.max(40, w) / m.largo, Math.max(40, h) / m.alto);

/** Quanto o quadro dos países pode se afastar para caber a sede de uma organização. */
const RECUO_PELA_SEDE = 0.75;

/**
 * Quem decide o quadro são os países. A sede de uma organização diz pouco sobre a geografia do caso: a ONU em Nova
 * York abriria o mapa do Mar do Sul da China para o mundo inteiro. A sede só entra se o mapa quase não se afastar por
 * causa dela; a outra vira marca na borda. Com um país só, todas entram: é para elas que as linhas vão.
 */
function semSedesDistantes(pontos: NoLugar[], tela: Tela, menor: number): NoLugar[] {
  const paises = pontos.filter((p) => p.n.especie !== "organizacao");
  if (paises.length < 2) return pontos;
  const escala = (ps: NoLugar[]) => Math.max(menor, escalaPara(moldura(ps, true), tela.w, tela.h));
  const limite = escala(paises) * RECUO_PELA_SEDE;
  return pontos.filter((p) => p.n.especie === "organizacao").reduce((dentro, sede) => (escala([...dentro, sede]) >= limite ? [...dentro, sede] : dentro), paises);
}

interface OpcoesDoQuadro {
  /** Margem em volta dos nós. */
  folga?: { x: number; y: number };
  /** Obriga a mostrar todos os países (e as sedes por perto): os quadros de comparar e o voo até uma relação. */
  todos?: boolean;
  /** Onde ficam os controles do mapa: ninguém começa embaixo deles. */
  reservado?: Retangulo[];
}

/**
 * A câmera que mostra estes nós. Onde todos cabem, abraça o território inteiro de cada país; onde não cabem (celular,
 * caixa alta), mostra a região do foco.
 */
export function enquadrar(nos: No[], tela: Tela, foco: string | null, { folga, todos = false, reservado = [] }: OpcoesDoQuadro = {}): Camera {
  const comLugar = nos.flatMap((n) => {
    const u = emUnidades(n);
    return u ? [{ n, x: u[0], y: u[1] }] : [];
  });
  const menor = todos ? escalaMinima(tela) : escalaDeCobertura(tela);
  if (!comLugar.length || tela.w <= 0 || tela.h <= 0) return limitarCamera({ k: menor, x: 0, y: 0 }, tela);
  const pontos = semSedesDistantes(comLugar, tela, menor);
  const naoCabem = extensao(pontos.map((p) => p.x)) * menor > tela.w - BORDA * 2 || extensao(pontos.map((p) => p.y)) * menor > tela.h - BORDA * 2;
  const soRegiao = !todos && (caixaEstreita(tela) || naoCabem);
  const centro = pontos.find((p) => p.n.id === foco) ?? pontos[0];
  const base = soRegiao ? pontos.filter((p) => Math.hypot(p.x - centro.x, p.y - centro.y) <= RAIO_DA_REGIAO) : pontos;
  const m = moldura(base, !soRegiao && !todos);
  const mx = folga?.x ?? (soRegiao ? 60 : 56);
  const my = folga?.y ?? (soRegiao ? 34 : 40);
  const montar = (w: number, h: number) => {
    const k = Math.max(menor, escalaPara(m, w - mx * 2, h - my * 2));
    return limitarCamera({ k, x: w / 2 - m.cx * k, y: h / 2 - m.cy * k }, tela);
  };
  const altura = caixaEstreita(tela) && soRegiao && !folga ? tela.h - FAIXA_DE_BAIXO + my / 2 : tela.h;
  const cam = montar(tela.w, altura);
  // se um ator começaria embaixo dos controles, o quadro se arruma na parte livre da caixa
  const cobrem = reservado.filter((r) => base.some((p) => embaixoDe(r, p.x * cam.k + cam.x, p.y * cam.k + cam.y)));
  if (!cobrem.length) return cam;
  const emPe = (r: Retangulo) => r.y1 - r.y0 > r.x1 - r.x0;
  return montar(Math.min(tela.w, ...cobrem.filter(emPe).map((r) => r.x0)), Math.min(altura, ...cobrem.filter((r) => !emPe(r)).map((r) => r.y0)));
}

/** O ponto cai embaixo desta caixa, ou encostado nela? */
const embaixoDe = (r: Retangulo, x: number, y: number) => x > r.x0 - 12 && x < r.x1 + 12 && y > r.y0 - 12 && y < r.y1 + 12;

// ------------------------------------------------------------------ texto

let regua: CanvasRenderingContext2D | null | undefined;
/** Largura de um texto na fonte da interface. Sem canvas (testes, servidor), uma média por letra. */
export function larguraDoTexto(texto: string, px: number, peso = 500): number {
  if (regua === undefined) {
    try {
      regua = typeof document === "undefined" || /jsdom/i.test(navigator.userAgent) ? null : document.createElement("canvas").getContext("2d");
    } catch {
      regua = null;
    }
  }
  if (!regua) return texto.length * px * 0.56;
  regua.font = `${peso} ${px}px "Inter Variable", Inter, system-ui, sans-serif`;
  return regua.measureText(texto).width;
}

// ------------------------------------------------------------------ nós

export type Borda = "esquerda" | "direita" | "acima" | "abaixo";
export interface Rotulo {
  x: number;
  y: number;
  ancora: "start" | "middle" | "end";
}
export interface NoPosto {
  no: No;
  /** Onde o nó é desenhado. */
  x: number;
  y: number;
  /** O lugar verdadeiro na tela (diferente de x, y quando o nó se afastou de um vizinho). */
  ax: number;
  ay: number;
  r: number;
  fora: Borda | null;
  rotulo: Rotulo | null;
  /** Vai junto do nome, mais claro: "+4" quando o país tem quatro atores de dentro, ainda fechados. */
  extra?: string;
}

const BORDA = 20;
const RAIO = { foco: 7, pais: 5.5, organizacao: 5.5, interno: 4.5, fora: 4.5 } as const;

/** `reservado`: onde ficam os controles do mapa. Quem cairia embaixo deles anda até sair (e ganha o fio até o lugar certo). */
export function porNos(nos: No[], cam: Camera, tela: Tela, foco: string | null, reservado: Retangulo[] = []): NoPosto[] {
  const postos: NoPosto[] = [];
  for (const no of nos) {
    const u = emUnidades(no);
    if (!u) continue;
    const ax = u[0] * cam.k + cam.x;
    const ay = u[1] * cam.k + cam.y;
    let [x, y] = [ax, ay];
    let fora: Borda | null = null;
    if (x < BORDA || x > tela.w - BORDA || y < BORDA || y > tela.h - BORDA) {
      // Vai até a borda pela reta que sai do centro: a marca aponta para onde o país fica.
      const dx = x - tela.w / 2;
      const dy = y - tela.h / 2;
      const s = Math.min(Math.abs((tela.w / 2 - BORDA) / (dx || 1e-6)), Math.abs((tela.h / 2 - BORDA) / (dy || 1e-6)));
      x = tela.w / 2 + dx * s;
      y = tela.h / 2 + dy * s;
      fora = Math.abs(dx) * (tela.h / tela.w) >= Math.abs(dy) ? (dx < 0 ? "esquerda" : "direita") : dy < 0 ? "acima" : "abaixo";
    }
    const r = fora ? RAIO.fora : no.id === foco ? RAIO.foco : no.especie === "organizacao" ? RAIO.organizacao : RAIO.pais;
    postos.push({ no, x, y, ax, ay, r, fora, rotulo: null });
  }
  afastar(postos, tela, reservado);
  return postos;
}

/** Tira o nó de baixo dos controles, pelo lado mais curto que ainda fica dentro da caixa. Diz se precisou. */
function sairDosControles(p: NoPosto, tela: Tela, reservado: Retangulo[]): boolean {
  let saiu = false;
  for (const c of reservado) {
    if (!embaixoDe(c, p.x, p.y)) continue;
    const [melhor] = [
      { d: p.y - c.y0, x: p.x, y: c.y0 - 13 },
      { d: c.x1 - p.x, x: c.x1 + 13, y: p.y },
      { d: p.x - c.x0, x: c.x0 - 13, y: p.y },
    ]
      .filter((l) => l.x >= BORDA && l.x <= tela.w - BORDA && l.y >= BORDA)
      .sort((a, z) => a.d - z.d);
    if (!melhor) continue;
    [p.x, p.y] = [melhor.x, melhor.y];
    saiu = true;
  }
  return saiu;
}

/** Separa nós que se tocam, sem empurrar ninguém para debaixo dos controles. */
function afastar(ps: NoPosto[], tela: Tela, reservado: Retangulo[], folga = 11) {
  for (let volta = 0; volta < 60; volta++) {
    let mexeu = false;
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        const [a, b] = [ps[i], ps[j]];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        const min = a.r + b.r + folga;
        if (d >= min) continue;
        if (d < 0.01) {
          // no mesmo ponto: uma direção fixa pela ordem, para o desenho não mudar de uma vez para outra
          const ang = (j * 2.4) % (Math.PI * 2);
          [dx, dy, d] = [Math.cos(ang), Math.sin(ang), 1];
        }
        const passo = (min - Math.min(d, min)) / 2 + 0.2;
        a.x -= (dx / d) * passo;
        a.y -= (dy / d) * passo;
        b.x += (dx / d) * passo;
        b.y += (dy / d) * passo;
        mexeu = true;
      }
    for (const p of ps) {
      p.x = Math.min(tela.w - BORDA, Math.max(BORDA, p.x));
      p.y = Math.min(tela.h - BORDA, Math.max(BORDA, p.y));
      if (sairDosControles(p, tela, reservado)) mexeu = true;
    }
    if (!mexeu) break;
  }
}

// ------------------------------------------------------------------ curvas

type Ponto = { x: number; y: number };
export interface Curva {
  /** Quanto a curva se abre, em fração da distância; o sinal diz o lado. */
  dobra: number;
  p0: Ponto;
  c: Ponto;
  p1: Ponto;
}

const naCurva = ({ p0, c, p1 }: Curva, t: number): Ponto => {
  const u = 1 - t;
  return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y };
};
export { naCurva as pontoDaCurva };

/** Curva quadrática simétrica entre dois nós, aparada na beira de cada um. */
export function curvaEntre(a: Ponto & { r: number }, b: Ponto & { r: number }, dobra: number, folgaDaSeta = 0): Curva {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const abre = Math.sign(dobra) * Math.min(Math.abs(dobra) * dist, 150 + Math.abs(dobra) * 60);
  const c = { x: (a.x + b.x) / 2 + (dy / dist) * abre, y: (a.y + b.y) / 2 - (dx / dist) * abre };
  const aparar = (p: Ponto, r: number) => {
    const d = Math.hypot(c.x - p.x, c.y - p.y) || 1;
    const s = Math.min(r, d * 0.45);
    return { x: p.x + ((c.x - p.x) / d) * s, y: p.y + ((c.y - p.y) / d) * s };
  };
  return { dobra, p0: aparar(a, a.r + 4), c, p1: aparar(b, b.r + 4 + folgaDaSeta) };
}

export const caminhoDaCurva = ({ p0, c, p1 }: Curva) => `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;

/** Ponta de seta cheia no fim da curva. */
export function pontaDaSeta({ c, p1 }: Curva, tamanho: number): string {
  const d = Math.hypot(p1.x - c.x, p1.y - c.y) || 1;
  const [ux, uy] = [(p1.x - c.x) / d, (p1.y - c.y) / d];
  const bico = { x: p1.x + ux * tamanho * 0.55, y: p1.y + uy * tamanho * 0.55 };
  const canto = (s: number) => `${(bico.x - ux * tamanho + s * uy * tamanho * 0.52).toFixed(1)} ${(bico.y - uy * tamanho - s * ux * tamanho * 0.52).toFixed(1)}`;
  return `M${bico.x.toFixed(1)} ${bico.y.toFixed(1)}L${canto(1)}L${canto(-1)}Z`;
}

const AMOSTRAS = 18;
const amostrar = (cv: Curva, n = AMOSTRAS) => Array.from({ length: n + 1 }, (_, i) => naCurva(cv, i / n));

const cruza = (a: Ponto, b: Ponto, c: Ponto, d: Ponto) => {
  const lado = (p: Ponto, q: Ponto, r: Ponto) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0;
};

const DOBRAS = [0.16, -0.16, 0.26, -0.26, 0.08, -0.08, 0.38, -0.38, 0.52, -0.52];

interface LigacaoParaTracar {
  id: string;
  de: string;
  para: string;
}

/** Escolhe a dobra de cada ligação. Curtas primeiro: têm menos para onde desviar. `prontas` são as que não mudam mais. */
export function escolherDobras(ligacoes: LigacaoParaTracar[], postos: NoPosto[], tela: Tela, prontas: { l: LigacaoParaTracar; curva: Curva }[] = []): Map<string, number> {
  const pos = new Map(postos.map((p) => [p.no.id, p]));
  const dist = (l: LigacaoParaTracar) => {
    const [a, b] = [pos.get(l.de)!, pos.get(l.para)!];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const fila = ligacoes.filter((l) => pos.has(l.de) && pos.has(l.para)).sort((a, b) => dist(a) - dist(b) || a.id.localeCompare(b.id));
  const feitas: { l: LigacaoParaTracar; pts: Ponto[] }[] = prontas.map((p) => ({ l: p.l, pts: amostrar(p.curva) }));
  const dobras = new Map<string, number>();
  for (const l of fila) {
    const [a, b] = [pos.get(l.de)!, pos.get(l.para)!];
    const d = dist(l);
    let melhor = { custo: Infinity, dobra: DOBRAS[0], pts: [] as Ponto[] };
    for (const dobra of DOBRAS) {
      const cv = curvaEntre(a, b, dobra);
      const pts = amostrar(cv);
      // linha longa pede mais curva; linha curta quase reta
      const ideal = Math.min(0.3, 0.1 + d / 2600);
      let custo = Math.abs(Math.abs(dobra) - ideal) * 7;
      // arco que sobe parece rota; o que desce só entra para desviar
      const meio = pts[AMOSTRAS / 2];
      if (d > 140 && meio.y > (a.y + b.y) / 2 + 2) custo += 1.1;
      for (const p of pts) if (p.x < 6 || p.x > tela.w - 6 || p.y < 6 || p.y > tela.h - 6) custo += 1.5;
      for (const n of postos) {
        if (n === a || n === b) continue;
        let perto = Infinity;
        for (const p of pts) perto = Math.min(perto, Math.hypot(p.x - n.x, p.y - n.y));
        const limite = n.r + 13;
        if (perto < limite) custo += 3 + 6 * (1 - perto / limite);
      }
      for (const f of feitas) {
        const comum = f.l.de === l.de || f.l.para === l.de ? l.de : f.l.de === l.para || f.l.para === l.para ? l.para : null;
        if (!comum) {
          for (let i = 0; i < AMOSTRAS; i += 2) for (let j = 0; j < AMOSTRAS; j += 2) if (cruza(pts[i], pts[i + 2], f.pts[j], f.pts[j + 2])) custo += 1.6;
        } else {
          // saem do mesmo nó: não podem sair coladas
          const saida = (q: Ponto[], doInicio: boolean) => (doInicio ? q[4] : q[AMOSTRAS - 4]);
          const n = pos.get(comum)!;
          const [u, v] = [saida(pts, l.de === comum), saida(f.pts, f.l.de === comum)];
          const ang = Math.abs(Math.atan2(u.y - n.y, u.x - n.x) - Math.atan2(v.y - n.y, v.x - n.x));
          const abertura = Math.min(ang, Math.PI * 2 - ang);
          if (abertura < 0.3) custo += 4 * (1 - abertura / 0.3);
        }
        const m = f.pts[AMOSTRAS / 2];
        const entreMeios = Math.hypot(m.x - meio.x, m.y - meio.y);
        if (entreMeios < 30) custo += 4 * (1 - entreMeios / 30) + 1;
      }
      if (custo < melhor.custo - 1e-9) melhor = { custo, dobra, pts };
    }
    dobras.set(l.id, melhor.dobra);
    feitas.push({ l, pts: melhor.pts });
  }
  return dobras;
}

// ------------------------------------------------------------------ rótulos

const toca = (a: Retangulo, b: Retangulo) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const dentroDe = (a: Retangulo, t: Tela, m = 3) => a.x0 >= m && a.x1 <= t.w - m && a.y0 >= m && a.y1 <= t.h - m;

/** Texto do rótulo de um nó (com a seta quando o país fica fora do quadro). */
export const textoDoRotulo = (n: NoPosto) => (n.fora === "esquerda" ? `← ${n.no.curto}` : n.fora === "direita" ? `${n.no.curto} →` : n.fora === "acima" ? `↑ ${n.no.curto}` : n.fora === "abaixo" ? `↓ ${n.no.curto}` : n.no.curto);

const CORPO_DO_ROTULO = 12.5;

export interface Pilula {
  id: string;
  x: number;
  y: number;
  /** Em que ponto da curva ela está (0 a 1). */
  t: number;
  /** Com texto, a largura inteira; sem texto, só o símbolo. */
  largura: number;
  texto: string;
}
export const ALTURA_DA_PILULA = 20;

/** A caixa que um nó ocupa. */
export const caixaDoNo = (n: NoPosto): Retangulo => ({ x0: n.x - n.r - 2, y0: n.y - n.r - 2, x1: n.x + n.r + 2, y1: n.y + n.r + 2 });

/** Os oito lugares do nome em volta de um nó, do melhor para o pior; nenhum encosta na caixa do próprio nó. */
const emVolta = (n: NoPosto, l: number): Rotulo[] => [
  { x: n.x + l, y: n.y + 4, ancora: "start" },
  { x: n.x - l, y: n.y + 4, ancora: "end" },
  { x: n.x, y: n.y - l - 2, ancora: "middle" },
  { x: n.x, y: n.y + l + 10, ancora: "middle" },
  { x: n.x + l, y: n.y - l + 2, ancora: "start" },
  { x: n.x + l, y: n.y + l + 7, ancora: "start" },
  { x: n.x - l, y: n.y - l + 2, ancora: "end" },
  { x: n.x - l, y: n.y + l + 7, ancora: "end" },
];

/**
 * Põe o nome de cada nó no lado que menos encosta em linha e em vizinho; sem lado livre, um pouco mais longe. O foco
 * escolhe primeiro. Nome sem lugar nenhum fica de fora (continua no leitor de tela, na lista e no detalhe), a não ser
 * que o nó tenha sido escolhido: aí ele sempre aparece. Devolve as caixas dos nomes.
 */
export function porNomes(postos: NoPosto[], curvas: Curva[], tela: Tela, opcoes: { foco: string | null; ocupado: Retangulo[]; obrigatorio?: boolean }): Retangulo[] {
  const ocupado = [...opcoes.ocupado];
  const riscos = curvas.flatMap((c) => amostrar(c, 30));
  const importancia = (n: NoPosto) => (n.no.id === opcoes.foco ? 2 : 0) + (n.fora ? 0 : 1);
  const nomes: Retangulo[] = [];
  for (const n of [...postos].sort((a, b) => importancia(b) - importancia(a))) {
    const l = n.r + 6;
    const lados: Rotulo[] =
      n.fora === "direita"
        ? [{ x: n.x - l, y: n.y + 4, ancora: "end" }, { x: n.x + 4, y: n.y - 11, ancora: "end" }, { x: n.x + 4, y: n.y + 20, ancora: "end" }]
        : n.fora === "esquerda"
          ? [{ x: n.x + l, y: n.y + 4, ancora: "start" }, { x: n.x - 4, y: n.y - 11, ancora: "start" }, { x: n.x - 4, y: n.y + 20, ancora: "start" }]
          : [...emVolta(n, l), ...emVolta(n, l + 9)];
    let melhor: { custo: number; o: Rotulo; c: Retangulo } | null = null;
    for (const [i, o] of lados.entries()) {
      const c = caixaDoRotulo(n, o);
      if (!dentroDe(c, tela)) continue;
      const bate = ocupado.some((r) => toca(c, r));
      if (bate && !opcoes.obrigatorio) continue;
      const porCima = riscos.filter((p) => p.x > c.x0 && p.x < c.x1 && p.y > c.y0 && p.y < c.y1).length;
      const custo = i * 0.35 + (i > 7 ? 3 : 0) + porCima * 0.8 + (bate ? 20 : 0);
      if (!melhor || custo < melhor.custo) melhor = { custo, o, c };
    }
    if (!melhor) continue;
    n.rotulo = melhor.o;
    ocupado.push(melhor.c);
    nomes.push(melhor.c);
  }
  return nomes;
}

interface LinhaComSimbolo {
  id: string;
  curva: Curva;
  prioridade: number;
}

/**
 * O símbolo de cada linha, em cima dela. Entre os lugares livres vence o que tem menos linha alheia por baixo: em cima
 * de um cruzamento, o símbolo não diz de qual linha ele é.
 */
export function porSimbolos(linhas: LinhaComSimbolo[], todas: { id: string; curva: Curva }[], tela: Tela, ocupado: Retangulo[]): Map<string, Pilula> {
  const lugar = procuraNaCurva(todas, tela, ocupado);
  const pilulas = new Map<string, Pilula>();
  for (const { id, curva } of [...linhas].sort((a, b) => b.prioridade - a.prioridade)) {
    const m = lugar(id, curva, ALTURA_DA_PILULA, [...pilulas.values()]);
    if (m) pilulas.set(id, { id, ...m, largura: ALTURA_DA_PILULA, texto: "" });
  }
  return pilulas;
}

/** Abre o texto ao lado do símbolo, nas linhas do que foi escolhido. Quem não tem espaço fica só com o símbolo. */
export function abrirTextos(pilulas: Map<string, Pilula>, linhas: { id: string; curva: Curva; texto: string }[], todas: { id: string; curva: Curva }[], tela: Tela, ocupado: Retangulo[]): Map<string, Pilula> {
  const lugar = procuraNaCurva(todas, tela, ocupado);
  const ids = new Set(linhas.map((l) => l.id));
  // as outras somem com a seleção: só estas disputam espaço
  const abertas = new Map([...pilulas].filter(([id]) => ids.has(id)));
  for (const { id, curva, texto } of linhas) {
    if (!texto) continue;
    const largura = ALTURA_DA_PILULA + larguraDoTexto(texto, 12, 500) + 9;
    const m = lugar(id, curva, largura, [...abertas.values()].filter((q) => q.id !== id), abertas.get(id)?.t);
    if (m) abertas.set(id, { id, ...m, largura, texto });
  }
  return new Map([...pilulas, ...abertas]);
}

const PASSOS = [0.5, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68, 0.26, 0.74, 0.2, 0.8];
const caixaDaPilula = (x: number, y: number, largura: number): Retangulo => ({ x0: x - largura / 2 - 2, y0: y - ALTURA_DA_PILULA / 2 - 2, x1: x + largura / 2 + 2, y1: y + ALTURA_DA_PILULA / 2 + 2 });

function procuraNaCurva(todas: { id: string; curva: Curva }[], tela: Tela, ocupado: Retangulo[]) {
  const pontos = todas.map((c) => ({ id: c.id, pts: amostrar(c.curva, 40) }));
  return (id: string, curva: Curva, largura: number, outras: Pilula[], perto = 0.5): { x: number; y: number; t: number } | null => {
    let melhor: { custo: number; t: number; x: number; y: number } | null = null;
    for (const t of PASSOS) {
      const p = naCurva(curva, t);
      const cx = caixaDaPilula(p.x, p.y, largura);
      if (!dentroDe(cx, tela) || ocupado.some((r) => toca(cx, r)) || outras.some((q) => toca(cx, caixaDaPilula(q.x, q.y, q.largura)))) continue;
      let alheias = 0;
      for (const c of pontos) if (c.id !== id) alheias += c.pts.filter((q) => q.x > cx.x0 && q.x < cx.x1 && q.y > cx.y0 && q.y < cx.y1).length;
      const custo = alheias * 0.6 + Math.abs(t - perto) * 4;
      if (!melhor || custo < melhor.custo) melhor = { custo, t, ...p };
    }
    return melhor && { x: melhor.x, y: melhor.y, t: melhor.t };
  };
}

function caixaDoRotulo(n: NoPosto, o: Rotulo): Retangulo {
  const lw = larguraDoTexto(textoDoRotulo(n), CORPO_DO_ROTULO, 600) + (n.extra ? larguraDoTexto(` ${n.extra}`, 11.5, 500) : 0);
  const x0 = o.ancora === "start" ? o.x : o.ancora === "end" ? o.x - lw : o.x - lw / 2;
  return { x0: x0 - 3, y0: o.y - 12, x1: x0 + lw + 3, y1: o.y + 4 };
}

// ------------------------------------------------------------------ atores de dentro de um país

/** O que já está desenhado e não pode ser coberto. */
interface Ocupado {
  postos: NoPosto[];
  curvas: Curva[];
  /** Nomes, controles do mapa e tudo que tem uma caixa. */
  caixas: Retangulo[];
}

/**
 * Abre os atores de dentro em leque em volta do nó do país. O leque gira, aperta e se afasta até achar as sobras: é ele
 * que se encaixa no que já está no mapa, nunca o contrário.
 */
export function abrirInternos(internos: No[], pais: NoPosto, ocupado: Ocupado, tela: Tela): NoPosto[] {
  if (!internos.length) return [];
  const riscos = ocupado.curvas.flatMap((c) => amostrar(c, 36));
  const nomes = internos.map((no) => larguraDoTexto(no.curto, CORPO_DO_ROTULO, 600));
  const VOLTAS = 32;
  let melhor = { custo: Infinity, itens: [] as { no: No; x: number; y: number }[] };
  for (const [r, raio] of (internos.length > 5 ? [94, 112] : [72, 90]).entries())
    for (const [q, passo] of (internos.length > 1 ? [0.74, 0.58, 0.46] : [0]).entries())
      for (let i = 0; i < VOLTAS; i++) {
        const centro = (i / VOLTAS) * Math.PI * 2;
        // no empate, o lado do oceano (direita) lê melhor
        let custo = r * 0.4 + q * 0.5 + Math.abs(Math.sin(centro / 2)) * 0.4;
        const itens = internos.map((no, j) => {
          const ang = centro + (j - (internos.length - 1) / 2) * passo;
          return { no, x: pais.x + Math.cos(ang) * raio, y: pais.y + Math.sin(ang) * raio };
        });
        for (const [j, p] of itens.entries()) {
          const lado = p.x >= pais.x ? 1 : -1;
          const [de, ate] = [p.x + lado * 9, p.x + lado * (11 + nomes[j])];
          const nome = { x0: Math.min(de, ate), y0: p.y - 9, x1: Math.max(de, ate), y1: p.y + 9 };
          const no = { x0: p.x - 9, y0: p.y - 9, x1: p.x + 9, y1: p.y + 9 };
          if (!dentroDe(nome, tela, 8) || !dentroDe(no, tela, 8)) custo += 12;
          for (const cx of ocupado.caixas) if (toca(no, cx) || toca(nome, cx)) custo += 7;
          for (const n of ocupado.postos) {
            const d = Math.hypot(n.x - p.x, n.y - p.y);
            if (n !== pais && d < 32) custo += 6 * (1 - d / 32);
          }
          let perto = Infinity;
          let porCima = 0;
          for (const t of riscos) {
            perto = Math.min(perto, Math.hypot(t.x - p.x, t.y - p.y));
            if (t.x > nome.x0 && t.x < nome.x1 && t.y > nome.y0 && t.y < nome.y1) porCima += 1;
          }
          if (perto < 13) custo += 3 * (1 - perto / 13);
          custo += Math.min(2, porCima * 0.4);
        }
        if (custo < melhor.custo - 1e-6) melhor = { custo, itens };
      }
  return melhor.itens.map((p) => ({ no: p.no, x: p.x, y: p.y, ax: p.x, ay: p.y, r: RAIO.interno, fora: null, rotulo: null }));
}
