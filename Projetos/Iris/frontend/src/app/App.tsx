import { useEffect, useRef } from "react";
import { PREVIA } from "../config/env";
import { Protecao } from "../components/common/Protecao";
import { AlternadorDados } from "../dev/AlternadorDados";
import { Rotas } from "./roteador";

/**
 * Selo da prévia no fluxo da página (e não fixo): nunca cobre conteúdo, links ou fontes. Ele diz a própria altura em
 * `--faixa`, e as telas que ocupam a janela inteira descontam (`--tela`, em globais.css): sem isso, sobrava rolagem.
 */
function SeloDaPrevia() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const raiz = document.documentElement.style;
    const ro = new ResizeObserver(() => raiz.setProperty("--faixa", `${el.getBoundingClientRect().height}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      raiz.removeProperty("--faixa");
    };
  }, []);
  return (
    <aside ref={ref} aria-label="Aviso da prévia" className="print:hidden border-b border-v3-linha bg-v3-recuo px-4 py-1.5 text-center v3-dados text-v3-texto-2">
      <span className="sm:hidden">Prévia com dados de exemplo</span>
      <span className="max-sm:hidden">Prévia estática · dados de exemplo · envio e remoção desativados</span>
    </aside>
  );
}

export function App() {
  return (
    <>
      {PREVIA && <SeloDaPrevia />}
      <Protecao>
        <Rotas />
      </Protecao>
      {import.meta.env.DEV && !PREVIA && <AlternadorDados />}
    </>
  );
}
