/**
 * Poeira de luz (código próprio, 07/12/2026): pontos que piscam devagar e sobem um pouco, num canvas, sob a palavra
 * IRIS do herói. Substitui o componente "sparkles" copiado do Aceternity (a licença dele proíbe redistribuir o código)
 * e a dependência tsparticles.
 *
 * - Decorativo (aria-hidden). Quem usa não o monta com "reduzir movimento".
 * - Só anima enquanto está na tela (IntersectionObserver) e para quando a aba fica oculta (requestAnimationFrame).
 * - A densidade é por área (pontos por 10.000 px²), com teto, para não pesar em telas grandes.
 */
import { useEffect, useRef } from "react";

type Ponto = { x: number; y: number; r: number; fase: number; ritmo: number; sobe: number };

export function PoeiraDeLuz({ cor, densidade = 9, className = "" }: { cor: string; densidade?: number; className?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = tela.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let pontos: Ponto[] = [];
    let quadro = 0;
    let visivel = true;
    let w = 0;
    let h = 0;
    const montar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(900, Math.round(((w * h) / 10000) * densidade));
      pontos = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.4 + Math.random() * 0.6, fase: Math.random() * Math.PI * 2, ritmo: 0.6 + Math.random() * 1.4, sobe: 2 + Math.random() * 6 }));
    };
    const desenhar = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = cor;
      const s = t / 1000;
      for (const p of pontos) {
        const y = (((p.y - s * p.sobe) % h) + h) % h;
        ctx.globalAlpha = 0.15 + 0.85 * (0.5 + 0.5 * Math.sin(p.fase + s * p.ritmo));
        ctx.beginPath();
        ctx.arc(p.x, y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const laco = (t: number) => {
      desenhar(t);
      quadro = visivel ? requestAnimationFrame(laco) : 0;
    };
    montar();
    quadro = requestAnimationFrame(laco);
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([e]) => {
            visivel = e.isIntersecting;
            if (visivel && !quadro) quadro = requestAnimationFrame(laco);
          });
    io?.observe(el);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(montar);
    ro?.observe(el);
    return () => {
      cancelAnimationFrame(quadro);
      io?.disconnect();
      ro?.disconnect();
    };
  }, [cor, densidade]);
  return <canvas ref={tela} aria-hidden="true" className={`poeira-de-luz ${className}`} />;
}
