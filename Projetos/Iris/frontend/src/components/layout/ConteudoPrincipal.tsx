/**
 * Coluna de conteúdo da plataforma: recebe o foco ao trocar de página e limita a largura (1200 px; quem precisa de mais,
 * como o mapa, marca um descendente com data-largura="ampla" e a coluna se abre a 1600 px). Margens v3: 16 px no
 * celular, 32 no tablet, 48 no desktop; topo de 36 a 48 px.
 *
 * `cheio`: a visão conversa + painel ocupa toda a área, sem margens nem coluna (spec v3 §14). A árvore é a mesma nos
 * dois casos (só as classes mudam), para a página não remontar quando o painel abre ou fecha.
 */
import type { ReactNode, Ref } from "react";

export function ConteudoPrincipal({ ref, children, cheio = false }: { ref?: Ref<HTMLElement>; children: ReactNode; cheio?: boolean }) {
  return (
    <main
      id="conteudo"
      ref={ref}
      tabIndex={-1}
      className="min-w-0 flex-1 bg-transparent outline-none focus:outline-none focus-visible:outline-none"
      style={cheio ? undefined : { paddingLeft: "max(1rem, env(safe-area-inset-left))", paddingRight: "max(1rem, env(safe-area-inset-right))" }}
    >
      <div className={cheio ? "w-full" : "coluna-pagina mx-auto w-full pt-7 pb-16 sm:px-4 md:pt-9 lg:px-8 lg:pt-10"}>{children}</div>
    </main>
  );
}
