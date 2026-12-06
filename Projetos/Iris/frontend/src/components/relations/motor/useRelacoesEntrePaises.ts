import { useEffect, useState } from "react";
import { buscarRelacoesEntrePaises } from "../../../services/grafo";
import { ErroApi } from "../../../services/api";
import type { Periodo, RelacaoEntrePaises } from "../../../types/grafo";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { recortarPorPeriodo } from "./dados";

// Escrito aqui (e não via PREVIA) para o build normal descartar o exemplo.
const carregarExemplo =
  import.meta.env.MODE === "previa"
    ? () => import("../../../previa/grafoDeExemplo")
    : null;

export type EstadoDoGrafo =
  | { tipo: "carregando" }
  | {
      tipo: "pronto";
      presente: RelacaoEntrePaises[];
      todos: RelacaoEntrePaises[];
      exemplo: boolean;
    }
  | { tipo: "erro"; mensagem: string };

/**
 * As relações de hoje (GET /graph/countries) no período. `todos` é a resposta sem recorte (dá as opções de período e a
 * base de intensidade dos cenários). Na prévia, a resposta é montada do exemplo e marcada como exemplo.
 */
export function useRelacoesEntrePaises(
  r: ResultadoDeInvestigacao,
  periodo: Periodo,
  tentativa = 0,
): EstadoDoGrafo {
  const [estado, setEstado] = useState<EstadoDoGrafo>({ tipo: "carregando" });
  const chave = periodo ? `${periodo.desde}-${periodo.ate}` : "tudo";
  useEffect(() => {
    let vivo = true;
    const ctrl = new AbortController();
    if (carregarExemplo) {
      carregarExemplo().then(({ relacoesDeHojeDoExemplo }) => {
        if (!vivo) return;
        const todos = relacoesDeHojeDoExemplo(r);
        setEstado({
          tipo: "pronto",
          todos,
          presente: recortarPorPeriodo(todos, periodo),
          exemplo: true,
        });
      });
    } else {
      setEstado((e) => (e.tipo === "pronto" ? e : { tipo: "carregando" }));
      Promise.all([
        buscarRelacoesEntrePaises(periodo, ctrl.signal),
        periodo ? buscarRelacoesEntrePaises(null, ctrl.signal) : null,
      ])
        .then(
          ([presente, todos]) =>
            vivo &&
            setEstado({
              tipo: "pronto",
              presente,
              todos: todos ?? presente,
              exemplo: false,
            }),
        )
        .catch((e) => {
          if (!vivo || (e instanceof DOMException && e.name === "AbortError"))
            return;
          setEstado({
            tipo: "erro",
            mensagem:
              e instanceof ErroApi
                ? e.message
                : "Não foi possível carregar as relações entre países.",
          });
        });
    }
    return () => {
      vivo = false;
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, chave, tentativa]);
  return estado;
}
