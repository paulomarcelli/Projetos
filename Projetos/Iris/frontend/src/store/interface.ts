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
}

let estado: EstadoInterface = { chatDisponivel: false, chatAberto: false, trilha: null };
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
