import { useCallback, useEffect, useRef, useState } from "react";
import { buscarAnalise, intervaloDaConsulta } from "../../../../services/analises";
import { ErroApi } from "../../../../services/api";
import type { ResultadoDeInvestigacao } from "../../../../types/investigacao";

// A condição fica escrita aqui (e não via PREVIA) para o build normal descartar o exemplo.
const carregarExemplo = import.meta.env.MODE === "previa" ? () => import("../../../../previa/investigacao-exemplo") : null;

/** Depois disso gerando, o servidor já considera a análise perdida (`tempo_esgotado`); paramos de consultar. */
const LIMITE_DA_ESPERA_MS = 35 * 60_000;

export type EstadoDaInvestigacao =
  | { tipo: "carregando" }
  | { tipo: "pronto"; r: ResultadoDeInvestigacao }
  /** Não existe, foi removida ou é de outra pessoa (404). */
  | { tipo: "ausente" }
  /** O servidor não tem o motor de análises (sem a rota). */
  | { tipo: "sem-motor" }
  /** Ainda gerando no servidor: consulta de novo em `proximaEm`, com intervalo crescente. */
  | { tipo: "gerando"; criadaEm: string | null; proximaEm: number; conferirAgora: () => void }
  /** A base não tinha evidência sobre a pergunta e o servidor não montou resultado. */
  | { tipo: "insuficiente" }
  /** A geração terminou com falha (mensagem fixa do servidor). */
  | { tipo: "falhou"; mensagem: string }
  /** Não deu para consultar agora (rede, servidor fora, resposta fora do contrato). */
  | { tipo: "erro"; mensagem: string; tentarDeNovo: () => void };

/**
 * Carrega uma investigação pelo id. Fora da prévia: `GET /prospective/analyses/{id}?formato=frontend`; enquanto a
 * análise gera, consulta de novo com intervalo crescente (3 s até 60 s), pausando com a aba escondida. Na prévia, o
 * exemplo é carregado sob demanda (e não entra no build normal). `null`: nada a carregar.
 */
export function useInvestigacao(id: string | undefined | null): EstadoDaInvestigacao {
  const [estado, setEstado] = useState<EstadoDaInvestigacao>(id === null || (!carregarExemplo && !id) ? { tipo: "ausente" } : { tipo: "carregando" });
  const [rodada, setRodada] = useState(0);
  const tentativa = useRef(0);
  const inicio = useRef(0);
  const recomecar = useCallback(() => setRodada((n) => n + 1), []);

  useEffect(() => {
    tentativa.current = 0;
    inicio.current = Date.now();
  }, [id]);

  useEffect(() => {
    if (id === null) {
      setEstado({ tipo: "ausente" });
      return;
    }
    let vivo = true;
    if (carregarExemplo) {
      carregarExemplo().then(({ INVESTIGACAO_EXEMPLO }) => {
        // Sem id, abre a investigação principal (na prévia, o exemplo).
        if (vivo) setEstado(!id || INVESTIGACAO_EXEMPLO.id === id ? { tipo: "pronto", r: INVESTIGACAO_EXEMPLO } : { tipo: "ausente" });
      });
      return () => {
        vivo = false;
      };
    }
    if (!id) {
      setEstado({ tipo: "ausente" });
      return;
    }
    const ctrl = new AbortController();
    let relogio: ReturnType<typeof setTimeout> | undefined;
    let aoVoltar: (() => void) | undefined;
    // "carregando" só quando ainda não há nada na tela; enquanto gera, o progresso continua visível
    setEstado((e) => (e.tipo === "gerando" || e.tipo === "pronto" ? e : { tipo: "carregando" }));
    buscarAnalise(id, ctrl.signal)
      .then((env) => {
        if (!vivo) return;
        if (env.estado === "pronta") return setEstado({ tipo: "pronto", r: env.r });
        if (env.estado === "evidencia_insuficiente") return setEstado(env.r ? { tipo: "pronto", r: env.r } : { tipo: "insuficiente" });
        if (env.estado === "falhou") return setEstado({ tipo: "falhou", mensagem: env.mensagem });
        if (Date.now() - inicio.current > LIMITE_DA_ESPERA_MS)
          return setEstado({ tipo: "falhou", mensagem: "A geração passou de meia hora sem terminar. O servidor pode ter parado." });
        const espera = intervaloDaConsulta(tentativa.current++);
        setEstado({ tipo: "gerando", criadaEm: env.criadaEm, proximaEm: Date.now() + espera, conferirAgora: recomecar });
        relogio = setTimeout(() => {
          if (typeof document !== "undefined" && document.hidden) {
            // aba escondida: espera a pessoa voltar, sem consultar à toa
            aoVoltar = () => {
              if (!document.hidden) recomecar();
            };
            document.addEventListener("visibilitychange", aoVoltar);
          } else recomecar();
        }, espera);
      })
      .catch((e: unknown) => {
        if (!vivo || (e instanceof DOMException && e.name === "AbortError")) return;
        if (e instanceof ErroApi && e.codigo === "analysis_not_found") return setEstado({ tipo: "ausente" });
        if (e instanceof ErroApi && e.codigo === "sem_motor") return setEstado({ tipo: "sem-motor" });
        setEstado({ tipo: "erro", mensagem: e instanceof ErroApi ? e.message : "Não foi possível abrir a análise agora.", tentarDeNovo: recomecar });
      });
    return () => {
      vivo = false;
      ctrl.abort();
      clearTimeout(relogio);
      if (aoVoltar) document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [id, rodada, recomecar]);

  return estado;
}
