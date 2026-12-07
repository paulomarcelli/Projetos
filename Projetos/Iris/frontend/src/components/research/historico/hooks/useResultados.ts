/**
 * As análises prontas das conversas do histórico, para as telas que reúnem várias análises (Linha do tempo, Mapa de
 * relações, Monitoramento). Ligadas ao histórico (07/12/2026): cada conversa do histórico com `investigacaoId` traz a
 * sua análise (`GET /prospective/analyses/{id}?formato=frontend`); excluir a conversa tira a análise da lista na hora.
 * O chat lateral de uma análise (canal "analise") não conta: ele pertence à análise, não ao histórico.
 *
 * Só entram análises prontas (ou com evidência insuficiente, mas com resultado). As que ainda geram, falharam ou não
 * foram achadas ficam de fora; a tela de cada análise diz o estado dela.
 *
 * Na prévia, o exemplo entra sempre (ele não é uma conversa e não pode ser excluído), carregado sob demanda: não vai
 * para o build normal.
 */
import { useEffect, useMemo, useState } from "react";
import { buscarAnalise } from "../../../../services/analises";
import type { ResultadoDeInvestigacao } from "../../../../types/investigacao";
import { useConversas } from "../../../analysis/conversa/historico";

// Condição escrita aqui (e não via PREVIA) para o build normal descartar o exemplo.
const carregarExemplo = import.meta.env.MODE === "previa" ? () => import("../../../../previa/investigacao-exemplo") : null;

type Lida = ResultadoDeInvestigacao | "fora";

export function useResultados(): { carregando: boolean; resultados: ResultadoDeInvestigacao[] } {
  const conversas = useConversas();
  // a ordem do histórico (a mais recente primeiro), sem repetir a mesma análise
  const ids = useMemo(() => [...new Set(conversas.filter((c) => c.canal !== "analise" && c.investigacaoId).map((c) => c.investigacaoId!))], [conversas]);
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
  useEffect(() => {
    if (!chave || exemplo === undefined) return;
    const ctrl = new AbortController();
    for (const id of chave.split("|"))
      buscarAnalise(id, ctrl.signal)
        .then((env): Lida => (env.estado === "pronta" ? env.r : env.estado === "evidencia_insuficiente" && env.r ? env.r : "fora"))
        .catch((e): Lida | null => (e instanceof DOMException && e.name === "AbortError" ? null : "fora"))
        .then((x) => x && setLidas((l) => ({ ...l, [id]: x })));
    return () => ctrl.abort();
  }, [chave, exemplo]);

  return useMemo(() => {
    const daConversa = ids.map((id) => lidas[id]).filter((x): x is ResultadoDeInvestigacao => !!x && x !== "fora");
    const resultados = [...(exemplo ? [exemplo] : []), ...daConversa.filter((r) => r.id !== exemplo?.id)];
    return { carregando: exemplo === undefined || faltam.length > 0, resultados };
  }, [ids, lidas, exemplo, faltam.length]);
}

/** A pergunta encurtada para rótulos ("O que aconteceria se…" → primeiras palavras). */
export function rotuloCurto(r: ResultadoDeInvestigacao, max = 48) {
  return r.pergunta.length > max ? `${r.pergunta.slice(0, max).replace(/\s+\S*$/, "")}…` : r.pergunta;
}
