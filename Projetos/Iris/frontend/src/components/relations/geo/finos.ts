import { useEffect, useState } from "react";
import type { PaisDesenhado } from "./mundo";

let cache: PaisDesenhado[] | null = null;

/** Os contornos 1:50m (contornos-finos.json, ~100 kB comprimidos). Só baixa quando o mapa aproxima: `ativo`. */
export function useContornosFinos(ativo: boolean): PaisDesenhado[] | null {
  const [paises, setPaises] = useState(cache);
  useEffect(() => {
    if (!ativo || paises) return;
    let vivo = true;
    import("./contornos-finos.json")
      .then((m) => {
        cache = (m.default as { paises: { id: string; d: string }[] }).paises.map((p) => ({ ...p, regiao: null }));
        if (vivo) setPaises(cache);
      })
      .catch(() => {
        // sem rede para o detalhe: o contorno simples continua
      });
    return () => {
      vivo = false;
    };
  }, [ativo, paises]);
  return ativo ? paises : null;
}
