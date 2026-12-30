/**
 * As análises prontas das conversas do histórico, para as telas que reúnem várias análises (Linha do tempo, Mapa de
 * relações, Monitoramento). Ligadas ao histórico (07/12/2026): cada conversa do histórico com `investigacaoId` traz a
 * sua análise (`GET /prospective/analyses/{id}?formato=frontend`); excluir a conversa tira a análise da lista na hora.
 * As análises guardadas na conta entram junto, mesmo as feitas em outro aparelho.
 * O chat lateral de uma análise (canal "analise") não conta: ele pertence à análise, não ao histórico.
 *
 * Só entram análises prontas (ou com evidência insuficiente, mas com resultado). As que ainda geram, falharam ou não
 * foram achadas ficam de fora; a tela de cada análise diz o estado dela.
 *
 * Na prévia, o exemplo entra sempre (ele não é uma conversa e não pode ser excluído), carregado sob demanda: não vai
 * para o build normal.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { buscarAnalise } from "../../../../services/analises";
import type { ResultadoDeInvestigacao } from "../../../../types/investigacao";
import { useConversas } from "../../../analysis/conversa/historico";
import { soNaConta, useAnalisesDaConta } from "../analisesDaConta";

// Condição escrita aqui (e não via PREVIA) para o build normal descartar o exemplo.
const carregarExemplo = import.meta.env.MODE === "previa" ? () => import("../../../../previa/investigacao-exemplo") : null;

/** Cada análise da conta é um pedido ao servidor: entram as mais recentes, tantas quantas cabem no histórico local. */
const LIMITE_DA_CONTA = 40;

type Lida = ResultadoDeInvestigacao | "fora";

interface Resultados {
  carregando: boolean;
  resultados: ResultadoDeInvestigacao[];
  /**
   * A análise que a tela mostra: a pedida ou, sem ela, a mais recente. Enquanto a certa ainda não chegou, devolve
   * nada (e `carregando` é verdadeiro), para a tela não mostrar outra no lugar e trocar depois.
   */
  escolher: (pedida?: string, serve?: (r: ResultadoDeInvestigacao) => boolean) => ResultadoDeInvestigacao | undefined;
}

export function useResultados(): Resultados {
  const conversas = useConversas();
  const { estado: conta, itens: daConta } = useAnalisesDaConta();
  // a ordem do histórico (a mais recente primeiro), sem repetir a mesma análise
  const ids = useMemo(
    () => [
      ...new Set([
        ...conversas.filter((c) => c.canal !== "analise" && c.investigacaoId).map((c) => c.investigacaoId!),
        ...soNaConta(daConta, conversas)
          .filter((x) => x.estado !== "gerando")
          .slice(0, LIMITE_DA_CONTA)
          .map((x) => x.id),
      ]),
    ],
    [conversas, daConta],
  );
  const [exemplo, setExemplo] = useState<ResultadoDeInvestigacao | null | undefined>(carregarExemplo ? undefined : null);
  const [lidas, setLidas] = useState<Record<string, Lida>>({});

  useEffect(() => {
    if (!carregarExemplo) return;
    let vivo = true;
    carregarExemplo().then(({ INVESTIGACAO_EXEMPLO }) => vivo && setExemplo(INVESTIGACAO_EXEMPLO));
    return () => {
      vivo = false;
    };
  }, []);

  const faltam = ids.filter((id) => !(id in lidas) && id !== exemplo?.id);
  const chave = faltam.join("|");
  // Um pedido por análise. A lista do que falta muda a cada chegada; só sair da tela cancela o que está a caminho.
  const voo = useRef<{ ctrl: AbortController; pedidas: Set<string> } | null>(null);
  useEffect(() => {
    const atual = { ctrl: new AbortController(), pedidas: new Set<string>() };
    voo.current = atual;
    return () => atual.ctrl.abort();
  }, []);
  useEffect(() => {
    if (!chave || exemplo === undefined || !voo.current) return;
    const { ctrl, pedidas } = voo.current;
    for (const id of chave.split("|")) {
      if (pedidas.has(id)) continue;
      pedidas.add(id);
      buscarAnalise(id, ctrl.signal)
        .then((env): Lida => (env.estado === "pronta" ? env.r : env.estado === "evidencia_insuficiente" && env.r ? env.r : "fora"))
        .catch((e): Lida | null => (e instanceof DOMException && e.name === "AbortError" ? null : "fora"))
        .then((x) => x && setLidas((l) => ({ ...l, [id]: x })));
    }
  }, [chave, exemplo]);

  return useMemo(() => {
    const ordem = [...new Set([...(exemplo ? [exemplo.id] : []), ...ids])];
    const lida = (id: string): Lida | undefined => (id === exemplo?.id ? exemplo : lidas[id]);
    const resultados = ordem.map(lida).filter((x): x is ResultadoDeInvestigacao => !!x && x !== "fora");
    const escolher: Resultados["escolher"] = (pedida, serve = () => true) => {
      if (exemplo === undefined) return undefined;
      const conhecida = !!pedida && ordem.includes(pedida);
      if (pedida && !conhecida && conta === "verificando") return undefined; // pode estar na conta
      for (const id of conhecida ? [pedida, ...ordem] : ordem) {
        const x = lida(id);
        if (!x) return undefined; // ainda vem
        if (x !== "fora" && serve(x)) return x;
      }
      return undefined;
    };
    return { carregando: exemplo === undefined || conta === "verificando" || faltam.length > 0, resultados, escolher };
  }, [ids, lidas, exemplo, conta, faltam.length]);
}

/** A pergunta encurtada para rótulos ("O que aconteceria se…" → primeiras palavras). */
export function rotuloCurto(r: ResultadoDeInvestigacao, max = 48) {
  return r.pergunta.length > max ? `${r.pergunta.slice(0, max).replace(/\s+\S*$/, "")}…` : r.pergunta;
}
