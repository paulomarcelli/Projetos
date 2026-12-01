import type { ReactNode } from "react";

/**
 * Cabeçalho padrão das páginas internas (v3): rótulo em caixa alta com o fio vinho, título em Source Serif 4 e a linha
 * de apoio. As ações ficam à direita.
 */
export function CabecalhoDePagina({
  rotulo,
  titulo,
  children,
  acoes,
}: {
  rotulo?: string;
  titulo: string;
  children?: ReactNode;
  acoes?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 [&:not(:last-child)]:mb-10 [.flex>&]:mb-0">
      <div className="flex min-w-0 max-w-3xl flex-col gap-3">
        {rotulo && (
          <p className="m-0 flex items-center gap-3 v3-rotulo text-v3-texto-3">
            <span className="v3-fio" aria-hidden="true" />
            {rotulo}
          </p>
        )}
        <h1 className="m-0 v3-titulo text-v3-texto">{titulo}</h1>
        {children && <div className="max-w-[65ch] v3-corpo text-v3-texto-2">{children}</div>}
      </div>
      {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}
