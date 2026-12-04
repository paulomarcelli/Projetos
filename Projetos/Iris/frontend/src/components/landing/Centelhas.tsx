/**
 * Linha do horizonte com centelhas, logo abaixo do título da landing (direção v4, design-system-v3 §18.8). Padrão do
 * 21st.dev "sparkles" (manuarora700), reescrito sem pacote: um fio de luz em gradiente (CSS) e um campo de pontos num
 * <canvas> leve, mascarado em elipse para sumir nas bordas. A ideia da marca: o presente é a linha; o que vem depois
 * ainda é poeira de possibilidades.
 *
 * Cores: as dos tokens v3 (`texto-2` e `acao`, com alguns pontos em `cenario-b`), lidas do CSS e relidas quando o
 * tema troca; servem no escuro e no claro.
 * Custo: ~1 ponto por 700 px², no máximo 260; DPR limitado a 2; para quando sai da tela ou a aba some. Com "reduzir
 * movimento" (do sistema ou das Configurações), desenha uma vez e não anima. Decorativo: aria-hidden.
 */
import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

interface Ponto {
  x: number;
  y: number;
  r: number;
  fase: number;
  vel: number;
  cor: 0 | 1 | 2;
}

export function Centelhas({ className = "" }: { className?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const reduzir = useReducedMotion();

  useEffect(() => {
    const c = tela.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let pontos: Ponto[] = [];
    let w = 0;
    let h = 0;
    let quadro = 0;
    let visivel = true;
    let cores = ["#bac3c7", "#86c7de", "#b6bce4"];
    const lerCores = () => {
      const st = getComputedStyle(c);
      cores = ["--color-v3-texto-2", "--color-v3-acao", "--color-v3-cenario-b"].map((v, i) => st.getPropertyValue(v).trim() || cores[i]);
    };
    const parado = reduzir || document.documentElement.dataset.movimento === "reduzido";

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(260, Math.round((w * h) / 700));
      pontos = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.4 + Math.random() * 0.9,
        fase: Math.random() * Math.PI * 2,
        vel: 0.6 + Math.random() * 1.6,
        cor: (Math.random() < 0.2 ? 1 : Math.random() < 0.12 ? 2 : 0) as Ponto["cor"],
      }));
    };

    const desenhar = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pontos) {
        const brilho = parado ? 0.55 : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.fase + (t / 1000) * p.vel));
        // mais denso perto da linha (topo), rarefeito embaixo
        const perto = 1 - p.y / h;
        ctx.globalAlpha = brilho * (0.25 + 0.75 * perto);
        ctx.fillStyle = cores[p.cor];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (!parado) {
          p.y -= 0.03 * p.vel;
          if (p.y < 0) p.y = h;
        }
      }
      ctx.globalAlpha = 1;
    };

    const laco = (t: number) => {
      desenhar(t);
      if (!parado && visivel && !document.hidden) quadro = requestAnimationFrame(laco);
    };
    const retomar = () => {
      cancelAnimationFrame(quadro);
      if (parado) desenhar(0);
      else if (visivel && !document.hidden) quadro = requestAnimationFrame(laco);
    };

    lerCores();
    medir();
    retomar();
    const mo = new MutationObserver(() => (lerCores(), retomar()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => (medir(), retomar())) : null;
    ro?.observe(c);
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([e]) => {
            visivel = e.isIntersecting;
            retomar();
          })
        : null;
    io?.observe(c);
    document.addEventListener("visibilitychange", retomar);
    return () => {
      cancelAnimationFrame(quadro);
      ro?.disconnect();
      mo.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", retomar);
    };
  }, [reduzir]);

  return (
    <div aria-hidden="true" className={`lp-centelhas relative ${className}`}>
      <span className="lp-centelhas-fio lp-centelhas-fio-largo" />
      <span className="lp-centelhas-fio lp-centelhas-fio-fino" />
      <canvas ref={tela} className="lp-centelhas-tela absolute inset-0 block size-full" />
    </div>
  );
}
