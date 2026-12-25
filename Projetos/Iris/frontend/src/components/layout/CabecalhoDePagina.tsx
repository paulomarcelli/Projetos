import type { ReactNode } from "react";

/**
 * Cabeçalho padrão das páginas internas: título, linha de apoio e as ações à direita. O rótulo acima do título só
 * aparece quando diz algo que o título não diz (a trilha do topo já repete o nome da página).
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
        {rotulo && rotulo !== titulo && (
          <p className="m-0 flex items-center gap-3 v3-rotulo text-v3-texto-3">
            {rotulo}
          </p>
        )}
        <h1 className="m-0 v3-titulo hz-titulo-pagina text-v3-texto">{titulo}</h1>
        {children && <div className="max-w-[65ch] v3-corpo text-v3-texto-2">{children}</div>}
      </div>
      {acoes && <div className="flex max-w-full min-w-0 flex-wrap gap-2 max-sm:w-full">{acoes}</div>}
    </div>
  );
}
