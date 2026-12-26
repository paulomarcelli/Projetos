import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { abrirRecolhidos } from "../utils/impressao";

/** A largura útil de uma folha A4, na medida da tela: 182 mm de papel com o texto a 84% (styles/globais.css). */
export const LARGURA_DO_PAPEL = 819;

/**
 * Verdadeiro enquanto a página é impressa (ou salva em PDF). Serve a quem precisa montar, só para o papel, o que na tela
 * aparece com um clique: os cenários inteiros, a lista de relações do mapa. `flushSync` porque o navegador tira a foto
 * assim que o aviso termina; os blocos recolhidos do que acabou de nascer são abertos na mesma hora.
 */
export function useImprimindo() {
  const [imprimindo, setImprimindo] = useState(false);
  useEffect(() => {
    const antes = () => {
      flushSync(() => setImprimindo(true));
      abrirRecolhidos();
    };
    const depois = () => setImprimindo(false);
    window.addEventListener("beforeprint", antes);
    window.addEventListener("afterprint", depois);
    return () => {
      window.removeEventListener("beforeprint", antes);
      window.removeEventListener("afterprint", depois);
    };
  }, []);
  return imprimindo;
}
