/**
 * Os fios da linha do tempo: os fatos convergem em Hoje, e de Hoje saem os três futuros. É um desenho por trás do texto
 * (aria-hidden): mede onde cada coisa ficou e liga os pontos. Sem medida (testes, impressão) o texto continua inteiro.
 *
 * Fio cheio é o que aconteceu; fio partido é projeção, na cor do cenário. É a mesma gramática do mapa. Ao abrir, uma luz
 * percorre os fios uma vez, dos fatos até hoje e de hoje aos futuros: é a ordem de leitura. Depois tudo fica parado.
 */
import { useId, useLayoutEffect, useState, type CSSProperties } from "react";
import type { CenarioId } from "../../types/cenario";

/** anda: o tempo vai para a direita. desce: vai para baixo, com os futuros lado a lado. um: desce, um futuro por vez. */
export type Arranjo = "anda" | "desce" | "um";
interface Ponto {
  x: number;
  y: number;
}
interface Medidas {
  w: number;
  h: number;
  hoje: Ponto | null;
  fatos: (Ponto & { id: string; premissa: boolean })[];
  /** Onde a linha de cada futuro corre: do começo (x, y) ao fim. */
  ramos: (Ponto & { id: CenarioId; fimX: number; fimY: number })[];
  /** Um futuro por vez: os botões que escolhem. */
  escolhas: (Ponto & { id: CenarioId; pe: number; marcado: boolean })[];
}

function medir(q: HTMLElement): Medidas | null {
  const b = q.getBoundingClientRect();
  if (!b.width || !b.height) return null;
  const caixa = (e: Element) => {
    const c = e.getBoundingClientRect();
    return { x0: c.left - b.left, x1: c.right - b.left, y0: c.top - b.top, y1: c.bottom - b.top };
  };
  const todos = [...q.querySelectorAll<HTMLElement>("[data-ancora]")].map((e) => ({ e, nome: e.dataset.ancora!, c: caixa(e) }));
  const de = (tipo: string) => todos.filter((t) => t.nome.startsWith(tipo));
  const [hoje] = de("hoje");
  return {
    w: b.width,
    h: b.height,
    hoje: hoje ? { x: (hoje.c.x0 + hoje.c.x1) / 2, y: (hoje.c.y0 + hoje.c.y1) / 2 } : null,
    fatos: de("fato:").map(({ e, nome, c }) => ({ id: nome.slice(5), premissa: e.dataset.especie === "premissa", x: c.x1, y: c.y0 + 11 })),
    ramos: de("ramo:").map(({ nome, c }) => ({ id: nome.slice(5) as CenarioId, x: c.x0, y: c.y0, fimX: c.x1, fimY: c.y1 })),
    escolhas: [...q.querySelectorAll<HTMLElement>("[data-opcao]")].map((e) => {
      const c = caixa(e);
      return { id: e.dataset.opcao as CenarioId, x: (c.x0 + c.x1) / 2, y: c.y0, pe: c.y1, marcado: e.getAttribute("aria-checked") === "true" };
    }),
  };
}

const f = (n: number) => n.toFixed(1);

/** Curva em S deitada: sai e chega na horizontal. */
const deitada = (a: Ponto, b: Ponto) => `M${f(a.x)},${f(a.y)} C${f(a.x + (b.x - a.x) * 0.5)},${f(a.y)} ${f(b.x - (b.x - a.x) * 0.5)},${f(b.y)} ${f(b.x)},${f(b.y)}`;

/** Desce, anda de lado na altura `trilho` e volta a descer, com os cantos arredondados. */
function desvio(a: Ponto, trilho: number, b: Ponto, raio = 12) {
  const dx = b.x - a.x;
  if (Math.abs(dx) < 1) return `M${f(a.x)},${f(a.y)} V${f(b.y)}`;
  const q = Math.max(0, Math.min(raio, Math.abs(dx) / 2, trilho - a.y, b.y - trilho));
  const s = Math.sign(dx);
  return `M${f(a.x)},${f(a.y)} V${f(trilho - q)} Q${f(a.x)},${f(trilho)} ${f(a.x + s * q)},${f(trilho)} H${f(b.x - s * q)} Q${f(b.x)},${f(trilho)} ${f(b.x)},${f(trilho + q)} V${f(b.y)}`;
}

interface Fio {
  id: string;
  d: string;
  cenario?: CenarioId;
  tipo: "fato" | "premissa" | "ramo" | "apagado";
}

/** Distância entre os três fios quando correm juntos. */
const JUNTOS = 4;

export function fios(m: Medidas, arranjo: Arranjo): Fio[] {
  const saida: Fio[] = [];
  const { hoje } = m;
  if (arranjo === "anda") {
    if (!hoje) return saida;
    for (const p of m.fatos) saida.push({ id: p.id, d: deitada({ x: p.x + 8, y: p.y }, hoje), tipo: p.premissa ? "premissa" : "fato" });
    for (const r of m.ramos) saida.push({ id: r.id, d: `${deitada(hoje, r)} H${f(r.fimX)}`, cenario: r.id, tipo: "ramo" });
    return saida;
  }
  // o tronco desce pelos fatos até Hoje; o trecho que parte da premissa é partido
  const fatos = m.fatos.filter((p) => !p.premissa);
  const x = hoje?.x ?? 5;
  const premissa = m.fatos.find((p) => p.premissa);
  const quebra = premissa?.y ?? hoje?.y ?? fatos.at(-1)?.y;
  if (fatos.length && quebra !== undefined && quebra > fatos[0].y) saida.push({ id: "tronco", d: `M${f(x)},${f(fatos[0].y)} V${f(quebra)}`, tipo: "fato" });
  if (hoje && premissa && premissa.y < hoje.y) saida.push({ id: "suposto", d: `M${f(x)},${f(premissa.y)} V${f(hoje.y)}`, tipo: "premissa" });
  if (!hoje) return saida;
  // os três saem juntos de Hoje e cada um desce na sua vez: quem desce primeiro corre por baixo, e nenhum cruza outro
  const destinos = arranjo === "um" && m.escolhas.length ? m.escolhas.map((e) => ({ ...e, apagado: !e.marcado })) : m.ramos.map((r) => ({ ...r, apagado: false }));
  const meio = (destinos.length - 1) / 2;
  destinos.forEach((d, i) => {
    // quem desce logo abaixo de Hoje vai reto
    const lado = Math.abs(d.x - hoje.x) < 2 * JUNTOS ? d.x - hoje.x : (i - meio) * JUNTOS;
    const alvo = m.escolhas.length ? d.y : m.ramos[i].fimY;
    const trilho = Math.min(hoje.y + 26, m.escolhas.length ? d.y - 13 : d.y + 6);
    saida.push({ id: d.id, d: desvio({ x: hoje.x + lado, y: hoje.y }, trilho - lado, { x: d.x, y: alvo }), cenario: d.id, tipo: d.apagado ? "apagado" : "ramo" });
  });
  const marcado = m.escolhas.find((e) => e.marcado);
  const [lista] = m.ramos;
  if (arranjo === "um" && marcado && lista) saida.push({ id: "lista", d: desvio({ x: marcado.x, y: marcado.pe }, marcado.pe + 14, { x: lista.x, y: lista.fimY }), cenario: marcado.id, tipo: "ramo" });
  return saida;
}

const COR: Record<CenarioId, string> = { A: "var(--color-v3-cenario-a)", B: "var(--color-v3-cenario-b)", C: "var(--color-v3-cenario-c)" };

/** `quadro` vem por estado (não por ref): o efeito do filho roda antes de o React entregar a ref do pai. `chave` muda quando o conteúdo muda (futuro escolhido, fatos abertos): o desenho é medido de novo. */
export function Ramos({ quadro, arranjo, chave }: { quadro: HTMLElement | null; arranjo: Arranjo; chave: string }) {
  const [m, setM] = useState<Medidas | null>(null);
  const id = useId();
  useLayoutEffect(() => {
    if (!quadro) return;
    const atualizar = () =>
      setM((antes) => {
        const novo = medir(quadro);
        return JSON.stringify(novo) === JSON.stringify(antes) ? antes : novo;
      });
    atualizar();
    let vivo = true;
    document.fonts?.ready.then(() => vivo && atualizar());
    if (typeof ResizeObserver === "undefined")
      return () => {
        vivo = false;
      };
    const ro = new ResizeObserver(atualizar);
    ro.observe(quadro);
    for (const e of quadro.querySelectorAll("[data-ancora]")) ro.observe(e);
    return () => {
      vivo = false;
      ro.disconnect();
    };
  }, [quadro, arranjo, chave]);
  if (!m) return null;
  const lista = fios(m, arranjo);
  const deitado = arranjo === "anda";
  const fim = Math.max(...m.ramos.map((r) => (deitado ? r.fimX : r.fimY)), 0);
  // a linha some no fim: o futuro continua depois do último ano
  const some = (x: Fio) => x.tipo === "ramo" && (arranjo !== "um" || x.id === "lista" || !m.escolhas.length);
  return (
    <svg className="tempo-fios" width={m.w} height={m.h} viewBox={`0 0 ${m.w} ${m.h}`} aria-hidden="true">
      <defs>
        {lista.filter(some).map((x) => (
          <linearGradient key={x.id} id={`${id}-${x.id}`} gradientUnits="userSpaceOnUse" x1={deitado ? fim - 140 : 0} y1={deitado ? 0 : fim - 90} x2={deitado ? fim : 0} y2={deitado ? 0 : fim}>
            <stop offset="0" style={{ stopColor: COR[x.cenario!] }} />
            <stop offset="1" style={{ stopColor: COR[x.cenario!], stopOpacity: 0 }} />
          </linearGradient>
        ))}
      </defs>
      {lista.map((x) => (
        <g key={x.id} data-tipo={x.tipo} data-etapa={x.tipo === "ramo" ? (x.id === "lista" ? 3 : 2) : 1} style={{ "--tempo-cor": x.cenario && COR[x.cenario] } as CSSProperties}>
          <path d={x.d} className="tempo-fio" style={some(x) ? { stroke: `url(#${id}-${x.id})` } : undefined} />
          {x.tipo !== "apagado" && <path d={x.d} className="tempo-luz" pathLength={1} />}
        </g>
      ))}
    </svg>
  );
}
