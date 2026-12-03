/**
 * Os resultados de investigação disponíveis para as telas que reúnem várias investigações (Monitoramento e Linha do
 * tempo). Ainda não há API de investigações: fora da prévia, a lista é vazia (e as telas dizem isso); na prévia, o
 * exemplo, carregado sob demanda (não entra no build normal). Quando a API existir, ela entra aqui.
 */
import { useEffect, useState } from "react";
import type { ResultadoDeInvestigacao } from "../../../../types/investigacao";

// Condição escrita aqui (e não via PREVIA) para o build normal descartar o exemplo.
const carregarExemplo = import.meta.env.MODE === "previa" ? () => import("../../../../previa/investigacao-exemplo") : null;

export function useResultados(): { carregando: boolean; resultados: ResultadoDeInvestigacao[] } {
  const [estado, setEstado] = useState<{ carregando: boolean; resultados: ResultadoDeInvestigacao[] }>({ carregando: !!carregarExemplo, resultados: [] });
  useEffect(() => {
    if (!carregarExemplo) return;
    let vivo = true;
    carregarExemplo().then(({ INVESTIGACAO_EXEMPLO }) => vivo && setEstado({ carregando: false, resultados: [INVESTIGACAO_EXEMPLO] }));
    return () => {
      vivo = false;
    };
  }, []);
  return estado;
}

/** A pergunta encurtada para rótulos ("O que aconteceria se…" → primeiras palavras). */
export function rotuloCurto(r: ResultadoDeInvestigacao, max = 48) {
  return r.pergunta.length > max ? `${r.pergunta.slice(0, max).replace(/\s+\S*$/, "")}…` : r.pergunta;
}
