import { Copy } from "lucide-react";
import { useNotificar } from "../../../app/provedores/ProvedorDeNotificacoes";

/** Copia um código que ninguém digita (SHA-256, identificador) e diz se deu certo. */
export function Copiar({ texto, oQue }: { texto: string; oQue: string }) {
  const notificar = useNotificar();
  return (
    <button
      type="button"
      aria-label={`Copiar ${oQue}`}
      className="grid size-8 shrink-0 place-items-center rounded-[8px] text-v3-texto-3 hover:bg-v3-recuo hover:text-v3-texto print:hidden"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          notificar("sucesso", "Copiado.");
        } catch {
          notificar("erro", "Não foi possível copiar.");
        }
      }}
    >
      <Copy size={14} aria-hidden="true" />
    </button>
  );
}
