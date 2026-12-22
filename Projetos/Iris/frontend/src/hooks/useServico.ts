/**
 * O estado real do serviço (`GET /health/ready`). "sem-ia": o banco responde, mas o servidor não tem a chave do provedor
 * de IA; dá para ler e pesquisar, não para gerar análises. Só vale o que o servidor diz: enquanto verifica, nada é
 * afirmado. Telas montadas juntas dividem o mesmo pedido.
 */
import { useCallback, useEffect, useState } from "react";
import { PREVIA } from "../config/env";
import { prontidao } from "../services/api";

export type EstadoDoServico = "verificando" | "pronto" | "sem-ia" | "parcial" | "fora" | "previa";

let emVoo: Promise<EstadoDoServico> | null = null;

export function verificarServico(): Promise<EstadoDoServico> {
  if (PREVIA) return Promise.resolve("previa");
  emVoo ??= prontidao()
    .then((p): EstadoDoServico => (p.status !== "ready" ? "parcial" : p.optional?.llm === "not_configured" ? "sem-ia" : "pronto"))
    .catch((): EstadoDoServico => "fora")
    .finally(() => {
      emVoo = null;
    });
  return emVoo;
}

export function useServico() {
  const [estado, setEstado] = useState<EstadoDoServico>(PREVIA ? "previa" : "verificando");
  useEffect(() => {
    let vivo = true;
    void verificarServico().then((e) => vivo && setEstado(e));
    return () => {
      vivo = false;
    };
  }, []);
  /** Pergunta de novo ao servidor (a IA pode ter sido ligada depois que a tela abriu). */
  const conferir = useCallback(async () => {
    const e = await verificarServico();
    setEstado(e);
    return e;
  }, []);
  return { estado, conferir };
}
