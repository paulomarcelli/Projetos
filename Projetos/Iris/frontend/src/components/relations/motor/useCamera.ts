/**
 * A câmera do mapa: arrastar, pinça, roda, botões e teclado, sem biblioteca.
 *
 * No toque, arrastar na vertical continua rolando a página (touch-action: pan-y); na horizontal move o mapa, e dois
 * dedos aproximam. A roda do mouse só aproxima quando o mapa é o assunto da tela (`rodaLivre`) ou com Ctrl: dentro da
 * análise ela continua rolando a leitura. Enquanto ninguém mexe, o quadro acompanha o tamanho da caixa.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { ALTURA, LARGURA } from "../geo/mundo";
import { aproximarEm, enquadrar, estaNoQuadro, limitarCamera, lugarNaTela, type Camera, type Retangulo, type Tela } from "./geometria";
import type { No } from "./rede";

const semMovimento = () => document.documentElement.dataset.movimento === "reduzido" || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);

const suave = (t: number) => 1 - (1 - t) ** 3;

/** O centro da tela em unidades do mapa. */
const centroDe = (c: Camera, t: Tela) => ({ x: (t.w / 2 - c.x) / c.k, y: (t.h / 2 - c.y) / c.k });

interface ControleDoMapa {
  cam: Camera;
  /** Verdadeiro durante um gesto ou um voo: hora de desenhar menos. */
  emMovimento: boolean;
  /** Alguém moveu ou aproximou: o botão de centralizar passa a valer. */
  mexido: boolean;
  /** Aproxima ou afasta; com `alvo` no quadro, na direção dele (sem, do meio da tela). */
  aproximar: (fator: number, alvo?: No | null) => void;
  centralizar: () => void;
  /** Voa até estes nós, se algum deles estiver fora do quadro. */
  mostrar: (nos: No[]) => void;
  eventos: {
    onPointerDown: (e: PointerEvent) => void;
    onPointerMove: (e: PointerEvent) => void;
    onPointerUp: (e: PointerEvent) => void;
    onPointerCancel: (e: PointerEvent) => void;
    onClickCapture: (e: MouseEvent) => void;
    onDoubleClick: (e: MouseEvent) => void;
    onKeyDown: (e: KeyboardEvent) => void;
  };
}

interface Opcoes {
  /** A caixa que recebe os gestos. */
  caixa: HTMLElement | null;
  tela: Tela;
  nos: No[];
  foco: string | null;
  /** Onde ficam os controles do mapa. */
  reservado: Retangulo[];
  /** Muda quando o assunto é outro (outra análise): a câmera volta ao quadro inicial. */
  assunto: string;
  /** A roda do mouse aproxima sem Ctrl. */
  rodaLivre: boolean;
}

export function useCamera({ caixa, tela, nos, foco, reservado, assunto, rodaLivre }: Opcoes): ControleDoMapa {
  const inicial = useMemo(() => enquadrar(nos, tela, foco, { reservado }), [nos, tela, foco, reservado]);
  const [livre, setLivre] = useState<Camera | null>(null); // nula enquanto ninguém mexe
  const [emMovimento, setEmMovimento] = useState(false);
  const cam = useMemo(() => (livre ? limitarCamera(livre, tela) : inicial), [livre, tela, inicial]);

  const agora = useRef({ cam, tela });
  agora.current = { cam, tela };
  const voo = useRef(0);
  const parar = () => cancelAnimationFrame(voo.current);
  useEffect(() => parar, []);

  useEffect(() => setLivre(null), [assunto]);

  const voar = useCallback((destino: Camera, aoChegar?: () => void) => {
    parar();
    const { cam: de, tela: t } = agora.current;
    if (semMovimento()) {
      setLivre(destino);
      aoChegar?.();
      return;
    }
    const [a, b] = [centroDe(de, t), centroDe(destino, t)];
    const inicio = performance.now();
    setEmMovimento(true);
    const passo = (agoraMs: number) => {
      const e = suave(Math.min(1, (agoraMs - inicio) / 480));
      const k = de.k * (destino.k / de.k) ** e;
      const x = a.x + (b.x - a.x) * e;
      const y = a.y + (b.y - a.y) * e;
      if (e < 1) {
        setLivre(limitarCamera({ k, x: t.w / 2 - x * k, y: t.h / 2 - y * k }, t));
        voo.current = requestAnimationFrame(passo);
      } else {
        setLivre(destino);
        setEmMovimento(false);
        aoChegar?.();
      }
    };
    voo.current = requestAnimationFrame(passo);
  }, []);

  const aproximar = useCallback(
    (fator: number, alvo?: No | null) => {
      const { cam: c, tela: t } = agora.current;
      const p = alvo ? lugarNaTela(alvo, c, t) : null;
      voar(aproximarEm(c, t, fator, p?.x, p?.y));
    },
    [voar],
  );
  const centralizar = useCallback(() => voar(inicial, () => setLivre(null)), [voar, inicial]);
  const mostrar = useCallback(
    (alvo: No[]) => {
      const { cam: c, tela: t } = agora.current;
      const comLugar = alvo.filter((n) => n.lugar);
      if (t.w <= 0 || !comLugar.length || comLugar.every((n) => estaNoQuadro(n, c, t))) return;
      const d = enquadrar(comLugar, t, comLugar[0].id, { folga: { x: t.w * 0.18, y: t.h * 0.2 }, todos: true });
      // não aproxima mais do que já está: só garante que os dois lados apareçam
      voar(limitarCamera(centrada(d, t, Math.min(d.k, Math.max(c.k, 2.4))), t));
    },
    [voar],
  );

  // ---------------------------------------------------------------- gestos
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef({ arrastou: false, dist: 0 });
  const noQuadro = (e: { clientX: number; clientY: number }) => {
    const r = caixa!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  useEffect(() => {
    if (!caixa) return;
    let fim = 0;
    const roda = (e: WheelEvent) => {
      if (!rodaLivre && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      parar();
      const p = noQuadro(e);
      const passo = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      setLivre(aproximarEm(agora.current.cam, agora.current.tela, Math.exp(-Math.max(-120, Math.min(120, passo)) * (e.ctrlKey ? 0.008 : 0.0022)), p.x, p.y));
      setEmMovimento(true);
      window.clearTimeout(fim);
      fim = window.setTimeout(() => setEmMovimento(false), 160);
    };
    // passive: false para poder segurar a rolagem da página
    caixa.addEventListener("wheel", roda, { passive: false });
    return () => {
      caixa.removeEventListener("wheel", roda);
      window.clearTimeout(fim);
    };
    }, [caixa, rodaLivre]);

  const eventos: ControleDoMapa["eventos"] = {
    onPointerDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dedos.current.set(e.pointerId, noQuadro(e));
      if (dedos.current.size === 1) gesto.current = { arrastou: false, dist: 0 };
      if (dedos.current.size === 2) {
        const [a, b] = [...dedos.current.values()];
        gesto.current.dist = Math.hypot(a.x - b.x, a.y - b.y);
      }
    },
    onPointerMove(e) {
      const antes = dedos.current.get(e.pointerId);
      if (!antes) return;
      const p = noQuadro(e);
      const { cam: c, tela: t } = agora.current;
      if (dedos.current.size >= 2) {
        dedos.current.set(e.pointerId, p);
        const [a, b] = [...dedos.current.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const meio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (gesto.current.dist > 0) {
          const z = aproximarEm(c, t, d / gesto.current.dist, meio.x, meio.y);
          setLivre(limitarCamera({ ...z, x: z.x + (p.x - antes.x) / 2, y: z.y + (p.y - antes.y) / 2 }, t));
        }
        gesto.current.dist = d;
        gesto.current.arrastou = true;
        setEmMovimento(true);
        return;
      }
      const [dx, dy] = [p.x - antes.x, p.y - antes.y];
      if (!gesto.current.arrastou && Math.hypot(dx, dy) < 5) return;
      if (!gesto.current.arrastou) {
        gesto.current.arrastou = true;
        parar();
        setEmMovimento(true);
        caixa?.setPointerCapture?.(e.pointerId);
      }
      dedos.current.set(e.pointerId, p);
      setLivre(limitarCamera({ ...c, x: c.x + dx, y: c.y + dy }, t));
    },
    onPointerUp(e) {
      dedos.current.delete(e.pointerId);
      if (dedos.current.size === 0) setEmMovimento(false);
    },
    onPointerCancel(e) {
      dedos.current.delete(e.pointerId);
      if (dedos.current.size === 0) setEmMovimento(false);
    },
    // Soltar depois de arrastar não é um toque num país.
    onClickCapture(e) {
      if (!gesto.current.arrastou) return;
      gesto.current.arrastou = false;
      e.preventDefault();
      e.stopPropagation();
    },
    onDoubleClick(e) {
      if ((e.target as Element).closest("button, a, [role=button]")) return;
      const p = noQuadro(e);
      voar(aproximarEm(agora.current.cam, agora.current.tela, 2, p.x, p.y));
    },
    onKeyDown(e) {
      const { cam: c, tela: t } = agora.current;
      const passo = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
      if (passo && e.target === caixa) setLivre(limitarCamera({ ...c, x: c.x + passo[0], y: c.y + passo[1] }, t));
      else if (e.key === "+" || e.key === "=") aproximar(1.6);
      else if (e.key === "-") aproximar(1 / 1.6);
      else if (e.key === "0") centralizar();
      else return;
      e.preventDefault();
    },
  };

  return { cam, emMovimento, mexido: !!livre, aproximar, centralizar, mostrar, eventos };
}

/** A mesma vista de `c`, com outra escala, mantendo o centro. */
function centrada(c: Camera, t: Tela, k: number): Camera {
  const m = centroDe(c, t);
  const x = Math.min(LARGURA, Math.max(0, m.x));
  const y = Math.min(ALTURA, Math.max(0, m.y));
  return { k, x: t.w / 2 - x * k, y: t.h / 2 - y * k };
}
