import { RotateCw } from "lucide-react";
import type { ErroApi } from "../../services/api";
import { AvisoV3 } from "../v3/primitivos";

/** O que não carregou, por quê, e o botão para tentar de novo. O mesmo aviso de erro do resto da Iris. */
export function ErroDeCarregamento({ erro, aoTentarDeNovo }: { erro: ErroApi; aoTentarDeNovo?: () => void }) {
  return (
    <AvisoV3 tipo="erro" titulo={erro.status === 0 ? "API indisponível" : "Não foi possível carregar"}>
      <p className="m-0 max-w-[60ch]">{erro.message}</p>
      {aoTentarDeNovo && (
        <button type="button" className="mt-3 v3-botao v3-botao-secundario v3-botao-pequeno" onClick={aoTentarDeNovo}>
          <RotateCw size={14} aria-hidden="true" />
          Tentar de novo
        </button>
      )}
    </AvisoV3>
  );
}
