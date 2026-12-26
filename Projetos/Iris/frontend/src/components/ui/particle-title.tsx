/**
 * Título de partículas (ParticleTitle), adaptado para a Iris v4 (Sofia, 04/12/2026, pedido do Paulo).
 *
 * O título se desfaz em poeira, a poeira deriva num campo largo e volta a formar o texto nítido. Seis jeitos de
 * desfazer se revezam. Só React e canvas: nenhuma dependência.
 *
 * O que mudou em relação ao código original:
 * - Tema: lê `data-tema="claro"` no <html> (o padrão da Iris é escuro) e observa esse atributo.
 * - Cores: as da Iris v4 (tinta = texto; campo = o gradiente da IA: ação, violeta e rosa). As "manchas" do original
 *   NÃO são desenhadas como fundo (viravam um orbe esbranquiçado, que o Paulo mandou tirar): elas só dão a cor da
 *   poeira enquanto ela está no campo.
 * - Fonte e tamanho: os do próprio h1 (classe `v3-manchete`), lidos do CSS; respeitam a preferência de tamanho do texto.
 * - Quebra de linha: o texto quebra em palavras quando não cabe (celular), em vez de passar da borda.
 * - Altura: a do texto + uma faixa curta para a poeira, não 360 px fixos.
 * - Movimento: com `prefers-reduced-motion` ou "Reduzir sempre" (data-movimento="reduzido"), só o texto. Sem canvas
 *   (jsdom) ou sem os observadores, também só o texto.
 * - `pausado`: termina no texto e para (por exemplo, enquanto a pessoa escreve a pergunta).
 * - O h1 real fica no DOM (leitor de tela e testes); o canvas é aria-hidden.
 */
import { useEffect, useRef, useState, type ElementType } from "react";
import "./particle-title.css";

type RGB = [number, number, number];
type Box = { x: number; y: number; w: number; h: number };
type Field = { cx: number; cy: number; rx: number; ry: number };
type Mode = "smoke" | "vortex" | "sand" | "burst" | "sweep" | "absorb";
type Blob = { rgb: RGB; a: number; fx: number; fy: number; fw: number; fh: number };
type Palette = { ink: RGB; page: RGB; blobs: Blob[] };

const MODES: Mode[] = ["smoke", "vortex", "sand", "burst", "sweep", "absorb"];
const TIMING = { hold: 5200, field: 1400, travel: 4200 };

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
const ease = (t: number) => {
  const c = clamp(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

function createModeBag(seed: number): () => Mode {
  const r = createRng(seed);
  let bag: Mode[] = [];
  let last: Mode | null = null;
  return () => {
    if (!bag.length) {
      bag = MODES.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag[bag.length - 1] === last) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
    last = bag.pop() as Mode;
    return last;
  };
}

function blobStrength(b: Blob, A: Box, x: number, y: number) {
  const bw = b.fw * A.w, bh = b.fh * A.h;
  const cx = A.x + b.fx * A.w + bw / 2, cy = A.y + b.fy * A.h + bh / 2;
  return Math.max(0, 1 - Math.hypot((x - cx) / (bw / 2), (y - cy) / (bh / 2))) * b.a;
}

function rimMask(A: Box, x: number, y: number) {
  const r = Math.hypot((x - (A.x + A.w / 2)) / (A.w / 2), (y - (A.y + A.h / 2)) / (A.h / 2));
  return r < 0.55 ? 1 : r >= 1 ? 0 : 1 - (r - 0.55) / 0.45;
}

function glowAt(pal: Palette, A: Box, x: number, y: number): { c: RGB; s: number } {
  let [r, g, b] = pal.page;
  let vis = 0;
  const m = rimMask(A, x, y);
  for (const bl of pal.blobs) {
    const s = blobStrength(bl, A, x, y) * m;
    r = mix(r, bl.rgb[0], s);
    g = mix(g, bl.rgb[1], s);
    b = mix(b, bl.rgb[2], s);
    vis = Math.max(vis, s);
  }
  return { c: [r, g, b], s: vis };
}

function sampleFieldPoint(pal: Palette, rand: () => number, f: Field, A: Box) {
  let best: { x: number; y: number; c: RGB; s: number } | null = null;
  for (let k = 0; k < 4; k++) {
    const a = rand() * 6.2832;
    const q = Math.pow(rand(), 0.6);
    const x = f.cx + Math.cos(a) * f.rx * q;
    const y = f.cy + Math.sin(a) * f.ry * q;
    const g = glowAt(pal, A, x, y);
    if (!best || g.s > best.s) best = { x, y, c: g.c, s: g.s };
  }
  return best as { x: number; y: number; c: RGB; s: number };
}

/* ------------------------------------------------------------------ */
/* Canvas engine                                                       */
/* ------------------------------------------------------------------ */

type Cell = {
  rx: number; ry: number; rw: number; rh: number; hx: number; hy: number; nx: number; ny: number;
  r1: number; r2: number; r3: number; size: number; fx: number; fy: number; fc: RGB;
  lt: number; bend: number; pa: number;
};
type Phase = "text" | "dissolving" | "field" | "gathering";

function plan(mode: Mode, p: Cell, W: number, H: number) {
  switch (mode) {
    case "smoke": return { delay: (1 - clamp(p.ny)) * 0.35 + p.r3 * 0.25, bend: (p.r1 - 0.5) * 150 };
    case "vortex":
      return {
        delay: (Math.hypot(p.hx - W / 2, p.hy - H / 2) / Math.max(1, W)) * 0.9 + p.r3 * 0.15,
        bend: (p.r2 > 0.5 ? 1 : -1) * (90 + p.r1 * 140),
      };
    case "sand": return { delay: p.nx * 0.6 + p.r3 * 0.18, bend: (p.r1 - 0.5) * 60 };
    case "burst": return { delay: p.r3 * 0.1, bend: (p.r2 - 0.5) * 26 };
    case "sweep": return { delay: (1 - p.nx) * 0.6 + p.r3 * 0.18, bend: -(60 + p.r1 * 90) };
    default: return { delay: p.r1 * 0.55, bend: (p.r2 - 0.5) * 100 };
  }
}

function bowAt(a: [number, number], b: [number, number], bend: number, t: number) {
  const e = ease(t), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const bow = Math.sin(e * Math.PI) * bend;
  return [mix(a[0], b[0], e) + (-dy / L) * bow, mix(a[1], b[1], e) + (dx / L) * bow, e] as const;
}

const rgbStr = (a: RGB, b: RGB, t: number) => {
  const c = (i: number) => Math.max(0, Math.min(255, Math.round(mix(a[i], b[i], t))));
  return `rgb(${c(0)},${c(1)},${c(2)})`;
};

type Engine = { setActive: (on: boolean) => void; resize: () => void; destroy: () => void };
type Fonte = { tamanho: number; familia: string; peso: string; entrelinha: number; espaco: string };

const INTRO_LEAD = 0.08;

/** Quebra o texto em linhas que cabem em `largura` (por palavras). */
function quebrar(o: CanvasRenderingContext2D, texto: string, largura: number): string[] {
  const palavras = texto.split(/\s+/);
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const teste = atual ? `${atual} ${p}` : p;
    if (atual && o.measureText(teste).width > largura) {
      linhas.push(atual);
      atual = p;
    } else atual = teste;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function createEngine(cv: HTMLCanvasElement, text: string, pal: Palette, fonte: () => Fonte): Engine | null {
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  const textCv = document.createElement("canvas");
  const nextMode = createModeBag((Date.now() & 0xffff) ^ 0x5a5a);
  let W = 0, H = 0, dpr = 1;
  let field: Field = { cx: 0, cy: 0, rx: 0, ry: 0 };
  let box: Box = { x: 0, y: 0, w: 0, h: 0 };
  let parts: Cell[] = [];
  let phase: Phase = "gathering", mode: Mode = nextMode(), phaseStart = 0, raf = 0, timer = 0;
  let intro = true, active = true, destroyed = false;

  function reroll() {
    const r = createRng((Math.random() * 1e9) | 0);
    for (const p of parts) { const q = sampleFieldPoint(pal, r, field, box); p.fx = q.x; p.fy = q.y; p.fc = q.c; }
  }

  function build() {
    W = cv.clientWidth; H = cv.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    textCv.width = cv.width; textCv.height = cv.height;
    ctx!.setTransform(1, 0, 0, 1, 0, 0);
    const f = fonte();
    const fs = f.tamanho;
    const lh = fs * f.entrelinha;
    box = { x: 0, y: 0, w: W, h: H };
    field = { cx: W / 2, cy: H / 2, rx: Math.min(420, W * 0.46), ry: Math.max(18, H * 0.42) };
    const o = textCv.getContext("2d") as CanvasRenderingContext2D;
    o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, W, H);
    o.font = `${f.peso} ${fs}px ${f.familia}`; o.textAlign = "center"; o.textBaseline = "middle";
    // o mesmo espaçamento entre letras do h1 (Chrome e Safari aceitam; onde não houver, fica o padrão)
    (o as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = f.espaco;
    const linhas = quebrar(o, text, W - 16);
    const topo = H / 2 - (linhas.length * lh) / 2;
    o.fillStyle = `rgba(${pal.ink.join(",")},1)`;
    let maisLarga = 0;
    linhas.forEach((l, i) => {
      o.fillText(l, W / 2, topo + lh * (i + 0.5));
      maisLarga = Math.max(maisLarga, o.measureText(l).width);
    });
    const X0 = Math.max(0, Math.floor((W / 2 - maisLarga / 2 - 6) * dpr)), X1 = Math.min(cv.width, Math.ceil((W / 2 + maisLarga / 2 + 6) * dpr));
    const Y0 = Math.max(0, Math.floor((topo - 4) * dpr)), Y1 = Math.min(cv.height, Math.ceil((topo + linhas.length * lh + 4) * dpr));
    const d = o.getImageData(0, 0, cv.width, cv.height).data;
    let cs = Math.max(2, Math.round(3 * dpr));
    let pts: number[][];
    for (;;) {
      pts = [];
      for (let y = Y0; y < Y1; y += cs) for (let x = X0; x < X1; x += cs) {
        const w = Math.min(cs, cv.width - x), h = Math.min(cs, cv.height - y);
        let hit = false;
        for (let yy = y; yy < y + h && !hit; yy++) for (let xx = x; xx < x + w; xx++) if (d[(yy * cv.width + xx) * 4 + 3] > 0) { hit = true; break; }
        if (hit) pts.push([x, y, w, h]);
      }
      if (pts.length <= 2400) break;
      cs++;
    }
    let minX = 1e9, maxX = -1e9;
    for (const p of pts) {
      p[4] = (p[0] + p[2] / 2) / dpr; p[5] = (p[1] + p[3] / 2) / dpr;
      if (p[4] < minX) minX = p[4];
      if (p[4] > maxX) maxX = p[4];
    }
    const altura = Math.max(1, linhas.length * lh);
    const r = createRng(7);
    parts = pts.map((p) => {
      const u = r(), size = u < 0.62 ? 0.9 + r() * 0.8 : u < 0.9 ? 1.6 + r() * 1.2 : 2.8 + r() * 2.2;
      return {
        rx: p[0], ry: p[1], rw: p[2], rh: p[3], hx: p[4], hy: p[5], nx: (p[4] - minX) / Math.max(1, maxX - minX),
        ny: (p[5] - topo) / altura, r1: r(), r2: r(), r3: r(), size, fx: 0, fy: 0, fc: [0, 0, 0] as RGB, lt: 0, bend: 0, pa: 0,
      };
    });
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    reroll();
  }
  function drawRealText() {
    const c = ctx as CanvasRenderingContext2D;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.globalAlpha = 1; c.drawImage(textCv, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now: number) {
    raf = 0;
    const c = ctx as CanvasRenderingContext2D;
    const lead = intro && phase === "gathering" ? INTRO_LEAD : 0;
    const prog = clamp((now - phaseStart) / TIMING.travel + lead), out = phase === "dissolving";
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    for (const p of parts) {
      const pl = plan(mode, p, W, H), lt = clamp((prog - pl.delay * 0.55) / 0.45);
      p.lt = lt; p.bend = pl.bend;
      p.pa = out ? 1 - smooth(lt / 0.18) : smooth((lt - 0.82) / 0.18);
      if (p.pa <= 0.002) continue;
      c.globalAlpha = p.pa; c.drawImage(textCv, p.rx, p.ry, p.rw, p.rh, p.rx, p.ry, p.rw, p.rh);
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of parts) {
      const lt = p.lt;
      if (lt <= 0 || lt >= 1) continue;
      const a: [number, number] = out ? [p.hx, p.hy] : [p.fx, p.fy];
      const b: [number, number] = out ? [p.fx, p.fy] : [p.hx, p.hy];
      const q = bowAt(a, b, out ? p.bend : -p.bend, lt), e = out ? q[2] : 1 - q[2];
      let alpha = 0.1 + 0.9 * (1 - smooth((e - 0.45) / 0.55));
      alpha *= out ? 1 - smooth((lt - 0.85) / 0.15) : smooth(lt / 0.15) * (1 - p.pa);
      if (alpha <= 0.004) continue;
      c.globalAlpha = Math.min(1, alpha); c.fillStyle = rgbStr(pal.ink, p.fc, smooth(e / 0.6));
      c.beginPath(); c.arc(q[0], q[1], (p.size * mix(1, 1.7, smooth(e))) / 2, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    if (prog < 1) raf = requestAnimationFrame(frame); else advance();
  }

  function stopWork() { clearTimeout(timer); cancelAnimationFrame(raf); raf = 0; }

  function enter(next: Phase) {
    phase = next; phaseStart = performance.now(); stopWork();
    if (!active || destroyed) return;
    if (next === "text") { intro = false; drawRealText(); timer = window.setTimeout(advance, TIMING.hold); }
    else if (next === "field") {
      ctx!.setTransform(1, 0, 0, 1, 0, 0); ctx!.clearRect(0, 0, cv.width, cv.height); ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      timer = window.setTimeout(advance, TIMING.field);
    } else {
      if (next === "dissolving") { mode = nextMode(); reroll(); }
      frame(performance.now());
    }
  }
  function advance() {
    enter(phase === "text" ? "dissolving" : phase === "dissolving" ? "field" : phase === "field" ? "gathering" : "text");
  }

  build();
  enter("gathering");
  return {
    setActive(on) {
      if (on === active || destroyed) return;
      active = on;
      if (on) enter("text");
      else { stopWork(); phase = "text"; intro = false; drawRealText(); }
    },
    resize() {
      if (destroyed) return;
      stopWork(); build();
      if (active) enter(phase); else if (phase === "text") drawRealText();
    },
    destroy() { destroyed = true; active = false; stopWork(); },
  };
}

/* ------------------------------------------------------------------ */
/* Componente React                                                    */
/* ------------------------------------------------------------------ */

/** Paletas da Iris v4 (src/styles/tokens.css): tinta = --color-v3-texto, página = --color-v3-fundo; o campo usa o
 *  gradiente da IA (--hz-ia-1/2/3). As manchas só colorem a poeira; não são desenhadas como fundo. */
const CLARO: Palette = {
  ink: [14, 19, 28],
  page: [245, 246, 248],
  blobs: [
    { rgb: [58, 114, 245], a: 0.95, fx: 0.0, fy: 0.0, fw: 0.6, fh: 1 },
    { rgb: [125, 92, 240], a: 0.9, fx: 0.3, fy: 0.0, fw: 0.45, fh: 1 },
    { rgb: [194, 66, 127], a: 0.8, fx: 0.55, fy: 0.0, fw: 0.45, fh: 1 },
  ],
};
const ESCURO: Palette = {
  ink: [236, 238, 243],
  page: [11, 14, 20],
  blobs: [
    { rgb: [91, 140, 255], a: 0.95, fx: 0.0, fy: 0.0, fw: 0.6, fh: 1 },
    { rgb: [154, 134, 255], a: 0.9, fx: 0.3, fy: 0.0, fw: 0.45, fh: 1 },
    { rgb: [224, 143, 191], a: 0.8, fx: 0.55, fy: 0.0, fw: 0.45, fh: 1 },
  ],
};

/** Movimento reduzido: o do sistema ou a preferência "Reduzir sempre" da Iris (data-movimento no <html>). */
function useMovimentoReduzido() {
  const ler = () =>
    document.documentElement.dataset.movimento === "reduzido" || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  const [reduz, setReduz] = useState(() => (typeof document === "undefined" ? true : ler()));
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const on = () => setReduz(ler());
    on();
    mq?.addEventListener?.("change", on);
    const mo = new MutationObserver(on);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-movimento"] });
    return () => { mq?.removeEventListener?.("change", on); mo.disconnect(); };
  }, []);
  return reduz;
}

/** Tema da Iris: claro quando o <html> tem data-tema="claro"; o padrão é escuro. */
function useTemaClaro() {
  const [claro, setClaro] = useState(() => typeof document !== "undefined" && document.documentElement.dataset.tema === "claro");
  useEffect(() => {
    const root = document.documentElement;
    const ler = () => setClaro(root.dataset.tema === "claro");
    ler();
    const mo = new MutationObserver(ler);
    mo.observe(root, { attributes: true, attributeFilter: ["data-tema"] });
    return () => mo.disconnect();
  }, []);
  return claro;
}

/** O ambiente consegue animar? (canvas 2D e os dois observadores). No jsdom, não: fica só o texto. */
function podeAnimar() {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return false;
  try {
    return Boolean(document.createElement("canvas").getContext("2d"));
  } catch {
    return false;
  }
}

export interface ParticleTitleProps {
  /** O texto do título. O h1 (ou `as`) real fica no DOM para leitores de tela. */
  text: string;
  /** Palavra que, sem animação, ganha o gradiente da IA (`hz-texto-ia`). */
  destaque?: string;
  /** Elemento do título (padrão h1). */
  as?: ElementType;
  /** Classe do título (tipografia). A fonte e o tamanho do canvas saem dela. Padrão: `v3-manchete`. */
  classeTitulo?: string;
  /** Termina no texto e para (ex.: enquanto a pessoa escreve). */
  pausado?: boolean;
  className?: string;
}

/** Texto com a palavra de destaque em gradiente (só quando não há animação). */
function TextoComDestaque({ text, destaque }: { text: string; destaque?: string }) {
  if (!destaque || !text.includes(destaque)) return <>{text}</>;
  const [antes, depois] = text.split(destaque);
  return (
    <>
      {antes}
      <span className="hz-texto-ia">{destaque}</span>
      {depois}
    </>
  );
}

export function ParticleTitle({ text, destaque, as: Titulo = "h1", classeTitulo = "v3-manchete", pausado = false, className = "" }: ParticleTitleProps) {
  const reduz = useMovimentoReduzido();
  const claro = useTemaClaro();
  const [anima] = useState(podeAnimar);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tituloRef = useRef<HTMLElement>(null);
  const motor = useRef<Engine | null>(null);
  const pausadoRef = useRef(pausado);
  const comCanvas = anima && !reduz;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!comCanvas || !cv) return;
    const fonte = (): Fonte => {
      const cs = tituloRef.current ? getComputedStyle(tituloRef.current) : null;
      const tamanho = cs ? parseFloat(cs.fontSize) || 40 : 40;
      const lh = cs ? parseFloat(cs.lineHeight) : NaN;
      return {
        tamanho,
        familia: cs?.fontFamily || "Inter, system-ui, sans-serif",
        peso: cs?.fontWeight || "500",
        entrelinha: Number.isFinite(lh) ? lh / tamanho : 1.15,
        espaco: cs?.letterSpacing && cs.letterSpacing !== "normal" ? cs.letterSpacing : "0px",
      };
    };
    const engine = createEngine(cv, text, claro ? CLARO : ESCURO, fonte);
    if (!engine) return;
    motor.current = engine;
    let visible = true;
    let size = `${cv.clientWidth}x${cv.clientHeight}`;
    const sync = () => engine.setActive(visible && !document.hidden && !pausadoRef.current);
    const io = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    io.observe(cv);
    let rz = 0;
    const ro = new ResizeObserver(() => {
      const next = `${cv.clientWidth}x${cv.clientHeight}`;
      if (next === size) return;
      size = next;
      clearTimeout(rz);
      rz = window.setTimeout(() => engine.resize(), 200);
    });
    ro.observe(cv);
    document.addEventListener("visibilitychange", sync);
    // a fonte variável pode chegar depois da primeira pintura: refaz quando ela estiver pronta
    document.fonts?.ready.then(() => engine.resize()).catch(() => {});
    sync();
    return () => {
      document.removeEventListener("visibilitychange", sync);
      clearTimeout(rz);
      io.disconnect();
      ro.disconnect();
      engine.destroy();
      motor.current = null;
    };
  }, [comCanvas, claro, text]);

  useEffect(() => {
    pausadoRef.current = pausado;
    if (pausado) motor.current?.setActive(false);
    else if (!document.hidden) motor.current?.setActive(true);
  }, [pausado]);

  return (
    <div className={`relative w-full ${comCanvas ? "v4-titulo-particulas" : ""} ${className}`}>
      {comCanvas && <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />}
      <Titulo ref={tituloRef} className={`m-0 ${classeTitulo} text-v3-texto ${comCanvas ? "sr-only" : ""}`}>
        {comCanvas ? text : <TextoComDestaque text={text} destaque={destaque} />}
      </Titulo>
    </div>
  );
}

export default ParticleTitle;
