/**
 * Controle segmentado: escolhe uma opção entre poucas (Hoje, A, B e C; Mapa, Comparar e Tabela; o futuro que se lê no
 * celular). É um grupo de rádio: um item só no Tab, setas trocam. Com a classe `v3-segmentado-area` a superfície do item
 * marcado desliza de um para o outro (indicador-deslizante.tsx).
 */
import type { ReactNode } from "react";
import { IndicadorDeslizante, useIndicadorDeslizante } from "./indicador-deslizante";

export interface OpcaoSegmentada<T extends string> {
  id: T;
  conteudo: ReactNode;
  /** Nome acessível, quando o conteúdo é curto demais ("B"). */
  rotulo?: string;
}

const PASSO: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function Segmentado<T extends string>({ rotulo, valor, onMudar, opcoes, classe = "" }: { rotulo: string; valor: T; onMudar: (v: T) => void; opcoes: OpcaoSegmentada<T>[]; classe?: string }) {
  const trilho = useIndicadorDeslizante<HTMLDivElement>(valor);
  return (
    <div
      ref={trilho}
      role="radiogroup"
      aria-label={rotulo}
      className={`v3-segmentado-area hz-trilho ${classe}`}
      onKeyDown={(e) => {
        const passo = PASSO[e.key];
        if (!passo) return;
        e.preventDefault();
        const i = opcoes.findIndex((o) => o.id === valor);
        const novo = opcoes[(i + passo + opcoes.length) % opcoes.length];
        onMudar(novo.id);
        e.currentTarget.querySelector<HTMLElement>(`[data-opcao="${novo.id}"]`)?.focus();
      }}
    >
      <IndicadorDeslizante />
      {opcoes.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={valor === o.id} aria-label={o.rotulo} data-opcao={o.id} tabIndex={valor === o.id ? 0 : -1} onClick={() => onMudar(o.id)}>
          {o.conteudo}
        </button>
      ))}
    </div>
  );
}
