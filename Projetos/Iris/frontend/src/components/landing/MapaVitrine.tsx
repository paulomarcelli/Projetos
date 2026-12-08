/**
 * O mapa de relações da landing (v6, design-system-v3 §28): o MESMO mapa de Conjuntura e atores (MapaDeRelacoes):
 * mesma base (geo/mundo, Natural Earth), mesmo enquadramento (`montarQuadro`), mesmos arcos (`arco`), mesmo traço por
 * tipo e espessura por intensidade (TRACO, ESPESSURA) e as mesmas classes de terra e rótulo.
 *
 * Por que não o componente inteiro: ele pede a análise (ProvedorDoResultado) e busca GET /graph/countries. No build
 * normal a API não está hospedada (o cartão mostraria erro), e o exemplo da prévia é um caso real com nomes de
 * pessoas, que a landing não mostra (paginas.test.tsx). Aqui entram relações de EXEMPLO ligadas à pergunta da
 * demonstração, sem texto de afirmação: só países e linhas. Decorativo (aria-hidden); o texto do cartão diz o que é.
 *
 * Movimento: os países aparecem e as linhas se desenham uma a uma (pathLength), uma vez, ao entrar na tela. Com
 * "reduzir movimento", tudo já nasce desenhado.
 */
import "../relations/motor/mapa-relacoes.css";
import { m, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { prepararMapa } from "../relations/geo/mundo";
import { infoDoPais, type InfoPais } from "../relations/motor/dados";
import { arco, montarQuadro, textoDoRotulo } from "../relations/motor/layout";
import { ESPESSURA, TRACO } from "../relations/motor/MapaDeRelacoes";
import type { TipoRelacao } from "../../types/relacao";
import { CURVA_SAIDA } from "../common/movimento";

/** Relações de exemplo (ilustração): a disputa entre EUA e China e o comércio do Brasil. */
const RELACOES: { de: string; para: string; tipo: TipoRelacao; intensidade: keyof typeof ESPESSURA }[] = [
  { de: "USA", para: "CHN", tipo: "competicao", intensidade: "alta" },
  { de: "BRA", para: "CHN", tipo: "fluxo", intensidade: "alta" },
  { de: "BRA", para: "USA", tipo: "fluxo", intensidade: "moderada" },
  { de: "BRA", para: "ARG", tipo: "cooperacao", intensidade: "moderada" },
];

export function MapaVitrine() {
  const reduzir = useReducedMotion();
  const caixa = useRef<HTMLDivElement>(null);
  const [tela, setTela] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0) setTela({ w: Math.round(r.width), h: Math.round(r.height) });
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const paises = useMemo(() => [...new Set(RELACOES.flatMap((r) => [r.de, r.para]))].map(infoDoPais).filter((p): p is InfoPais => !!p), []);
  const quadro = useMemo(() => montarQuadro(paises, tela.w, tela.h, "BRA", null), [paises, tela]);
  const pos = new Map(quadro.nos.map((n) => [n.iso3, n]));
  const envolvidos = new Set(paises.map((p) => p.isoNum));
  const mapa = prepararMapa();
  const inicio = reduzir ? "visivel" : "oculto";

  return (
    <div ref={caixa} className="absolute inset-0">
      {tela.w > 0 && (
        <m.svg width={tela.w} height={tela.h} viewBox={`0 0 ${tela.w} ${tela.h}`} className="block" initial={inicio} whileInView="visivel" viewport={{ once: true, amount: 0.4 }}>
          <g transform={`translate(${quadro.tx} ${quadro.ty}) scale(${quadro.k})`}>
            {mapa.paises.map((p) => (
              <path key={p.id || p.d.slice(0, 20)} d={p.d} className="mapa-rel-terra" data-envolvido={envolvidos.has(p.id) || undefined} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          {RELACOES.map((r, i) => {
            const a = pos.get(r.de);
            const b = pos.get(r.para);
            if (!a || !b) return null;
            const { d } = arco(a, b, 0, false);
            return (
              <m.path
                key={`${r.de}-${r.para}`}
                d={d}
                fill="none"
                stroke="var(--color-v3-texto-2)"
                strokeWidth={ESPESSURA[r.intensidade]}
                strokeDasharray={TRACO[r.tipo] || undefined}
                strokeLinecap="round"
                variants={{
                  oculto: { pathLength: 0, opacity: 0 },
                  visivel: { pathLength: 1, opacity: 1, transition: { duration: reduzir ? 0 : 0.9, delay: reduzir ? 0 : 0.6 + i * 0.3, ease: CURVA_SAIDA } },
                }}
              />
            );
          })}
          {quadro.nos.map((n, i) => (
            <m.g key={n.iso3} variants={{ oculto: { opacity: 0 }, visivel: { opacity: 1, transition: { duration: 0.35, delay: reduzir ? 0 : 0.1 + i * 0.1 } } }}>
              {n.iso3 === "BRA" && !reduzir && (
                <circle aria-hidden="true" className="lp8-pulso" cx={n.x} cy={n.y} r={5.5} fill="none" stroke="var(--color-v3-acao)" strokeWidth={1.5} />
              )}
              <circle cx={n.x} cy={n.y} r={n.iso3 === "BRA" ? 5.5 : 4.5} fill="var(--color-v3-texto)" stroke="var(--color-v3-superficie)" strokeWidth={2} />
              {n.rotulo && (
                <text x={n.rotulo.x} y={n.rotulo.y} textAnchor={n.rotulo.ancora} className="mapa-rel-rotulo">
                  {textoDoRotulo(n)}
                </text>
              )}
            </m.g>
          ))}
        </m.svg>
      )}
    </div>
  );
}

export default MapaVitrine;
