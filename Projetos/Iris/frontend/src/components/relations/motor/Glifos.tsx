/**
 * Os símbolos do mapa de relações: um por tipo e um por mudança, no mesmo traço. O tipo nunca depende só da cor: tem
 * símbolo e nome. A forma diz o que a relação é: dois anéis que se ligam (cooperação), duas pontas que se encaram
 * (competição), um raio (conflito), uma seta que encosta (dependência), ondas que saem (influência), ida e volta (fluxo).
 */
import type { ReactNode } from "react";
import type { Mudanca, TipoRelacao } from "../../../types/relacao";
import { FAMILIA, type EstadoDaLigacao } from "./rede";

/** Desenhos num quadro de 12 × 12. */
const TIPO: Record<TipoRelacao, ReactNode> = {
  cooperacao: (
    <>
      <circle cx="4.3" cy="6" r="2.9" />
      <circle cx="7.7" cy="6" r="2.9" />
    </>
  ),
  competicao: <path d="M1.6 2.8 4.8 6 1.6 9.2M10.4 2.8 7.2 6l3.2 3.2" />,
  conflito: <path d="M6.9 1.3 2.9 6.7h2.7l-.6 4 4.1-5.4H6.4Z" fill="currentColor" strokeWidth="0.8" />,
  dependencia: <path d="M1.4 6h6M5 3.4 7.6 6 5 8.6M10.4 2.4v7.2" />,
  influencia: (
    <>
      <circle cx="2.6" cy="6" r="1.3" fill="currentColor" stroke="none" />
      <path d="M5.2 3.6a3.6 3.6 0 0 1 0 4.8M7.7 1.9a6.3 6.3 0 0 1 0 8.2" />
    </>
  ),
  fluxo: <path d="M1.6 4.2h8.2M7.8 2.2l2 2M10.4 7.8H2.2M4.2 9.8l-2-2" />,
};

const MUDANCA: Record<Mudanca, ReactNode> = {
  mantida: <path d="M2.6 4.6h6.8M2.6 7.4h6.8" />,
  reforcada: <path d="M6 10V2.4M2.8 5.4 6 2.2l3.2 3.2" />,
  enfraquecida: <path d="M6 2v7.6M2.8 6.6 6 9.8l3.2-3.2" />,
  transformada: <path d="M2.2 5.2A4 4 0 0 1 9.4 4M9.8 1.6V4.2H7.2M9.8 6.8A4 4 0 0 1 2.6 8M2.2 10.4V7.8h2.6" />,
  nova: <path d="M6 1.8v8.4M1.8 6h8.4" />,
  ausente: <path d="M2.8 2.8l6.4 6.4M9.2 2.8 2.8 9.2" />,
};

const TRACO = { fill: "none", stroke: "currentColor", strokeWidth: 1.45, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Para usar dentro de outro <svg>: centrado em (0, 0). */
export function SimboloNoMapa({ e, tamanho = 12 }: { e: EstadoDaLigacao; tamanho?: number }) {
  const desenho = e.mudanca && e.mudanca !== "mantida" ? MUDANCA[e.mudanca] : TIPO[e.tipo];
  return (
    <g {...TRACO} transform={`scale(${tamanho / 12}) translate(-6 -6)`}>
      {desenho}
    </g>
  );
}

export function GlifoDoTipo({ tipo, tamanho = 16, className = "" }: { tipo: TipoRelacao; tamanho?: number; className?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 12 12" aria-hidden="true" className={`shrink-0 ${className}`} {...TRACO}>
      {TIPO[tipo]}
    </svg>
  );
}

export function GlifoDaMudanca({ mudanca, tamanho = 16, className = "" }: { mudanca: Mudanca; tamanho?: number; className?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 12 12" aria-hidden="true" className={`shrink-0 ${className}`} {...TRACO}>
      {MUDANCA[mudanca]}
    </svg>
  );
}

/** O disco com o símbolo, como aparece no mapa: neutro, âmbar na tensão, a cor do cenário no que muda. */
export function DiscoDaLigacao({ e, vista, tamanho = 28 }: { e: EstadoDaLigacao; vista: string; tamanho?: number }) {
  const muda = !!e.mudanca && e.mudanca !== "mantida";
  return (
    <span className="mapa-rel-disco" data-tom={e.mudanca ? undefined : FAMILIA[e.tipo]} data-vista={vista} data-muda={muda || undefined} style={{ width: tamanho, height: tamanho }}>
      <GlifoDoTipo tipo={e.tipo} tamanho={Math.round(tamanho * 0.52)} />
    </span>
  );
}
