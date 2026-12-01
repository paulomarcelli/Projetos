/**
 * Coluna de conteúdo da plataforma: recebe o foco ao trocar de página e limita a largura (1200 px; quem precisa de mais,
 * como o mapa, marca um descendente com data-largura="ampla" e a coluna se abre a 1600 px). Margens v3: 16 px no
 * celular, 32 no tablet, 48 no desktop; topo de 36 a 48 px.
 */
import type { ReactNode, Ref } from "react";

export function ConteudoPrincipal({ ref, children }: { ref?: Ref<HTMLElement>; children: ReactNode }) {
  return (
    <main
      id="conteudo"
      ref={ref}
      tabIndex={-1}
      className="flex-1 bg-v3-fundo outline-none focus:outline-none focus-visible:outline-none"
      style={{ paddingLeft: "max(1rem, env(safe-area-inset-left))", paddingRight: "max(1rem, env(safe-area-inset-right))" }}
    >
      <div className="coluna-pagina mx-auto w-full pt-7 pb-16 sm:px-4 md:pt-9 lg:px-8 lg:pt-10">{children}</div>
    </main>
  );
}
