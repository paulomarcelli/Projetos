/**
 * Estado de interface compartilhado pela moldura da plataforma e pelas páginas, fora do React (useSyncExternalStore):
 *   - chat: a página de análise diz que tem chat (disponivel) e a barra superior abre e fecha o painel;
 *   - trilha: a página diz onde a pessoa está ("Minhas investigações / Pergunta / Cenário A").
 */
import { useEffect, useSyncExternalStore } from "react";

export interface ItemDaTrilha {
  rotulo: string;
  para?: string;
}
interface EstadoInterface {
  chatDisponivel: boolean;
  chatAberto: boolean;
  trilha: ItemDaTrilha[] | null;
  /** Entrada estilo chat: a barra superior fica limpa (sem busca), como na referência. */
  barraLimpa: boolean;
  /** O rascunho que a conversa de delimitação está editando agora (acende nos Recentes). */
  rascunhoAtivo: string | null;
  /** Análise no painel (spec v3 §14): aberto esconde a barra superior e recolhe o menu; fechado mostra o chip. */
  painel: { aberto: boolean; rotulo: string; reabrir: () => void } | null;
  /** Área de trabalho da investigação no celular e no tablet (§18.2): ocupa a tela, sem as margens da coluna. */
  areaCheia: boolean;
}

let estado: EstadoInterface = { chatDisponivel: false, chatAberto: false, trilha: null, barraLimpa: false, rascunhoAtivo: null, painel: null, areaCheia: false };
const ouvintes = new Set<() => void>();
function atualizar(p: Partial<EstadoInterface>) {
  estado = { ...estado, ...p };
  ouvintes.forEach((f) => f());
}
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};

export function useInterface() {
  return useSyncExternalStore(assinar, () => estado, () => estado);
}

export const chat = {
  abrir: () => atualizar({ chatAberto: true }),
  fechar: () => atualizar({ chatAberto: false }),
  alternar: () => atualizar({ chatAberto: !estado.chatAberto }),
  disponivel: (d: boolean, abertoInicial = false) => atualizar({ chatDisponivel: d, chatAberto: d ? abertoInicial : false }),
};

/** A página pede a barra superior limpa enquanto está montada. */
export function useBarraLimpa() {
  useEffect(() => {
    atualizar({ barraLimpa: true });
    return () => atualizar({ barraLimpa: false, rascunhoAtivo: null });
  }, []);
}

export const definirRascunhoAtivo = (id: string | null) => atualizar({ rascunhoAtivo: id });
export const definirPainel = (painel: EstadoInterface["painel"]) => atualizar({ painel });
export const definirAreaCheia = (areaCheia: boolean) => {
  if (estado.areaCheia !== areaCheia) atualizar({ areaCheia });
};

/** A página declara a sua trilha enquanto está montada. */
export function useTrilha(trilha: ItemDaTrilha[] | null) {
  const chave = JSON.stringify(trilha);
  useEffect(() => {
    atualizar({ trilha });
    return () => atualizar({ trilha: null });
    // a chave serializada evita reaplicar a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
}
