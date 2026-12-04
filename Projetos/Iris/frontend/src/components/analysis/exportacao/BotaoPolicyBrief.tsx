/**
 * "Exportar policy brief" na barra da análise (ao lado de Imprimir/PDF). Abre a visão de impressão; ao fechar, o foco
 * volta ao botão.
 */
import { FileDown } from "lucide-react";
import { useRef, useState } from "react";
import { useResultado } from "../investigacao/contexto";
import { VisaoPolicyBrief } from "./VisaoPolicyBrief";

export function BotaoPolicyBrief() {
  const { r } = useResultado();
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={botao}
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Exportar policy brief"
        aria-haspopup="dialog"
        title="Exportar policy brief"
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-2 v3-legenda text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto print:hidden"
      >
        <FileDown size={17} aria-hidden="true" />
        <span className="max-xl:sr-only">Policy brief</span>
      </button>
      {aberto && (
        <VisaoPolicyBrief
          r={r}
          aoFechar={() => {
            setAberto(false);
            botao.current?.focus();
          }}
        />
      )}
    </>
  );
}
