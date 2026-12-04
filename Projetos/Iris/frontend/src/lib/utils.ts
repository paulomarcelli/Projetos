/**
 * `cn` no formato do shadcn: junta classes e ignora as vazias. A versão do shadcn usa clsx + tailwind-merge (que também
 * resolve conflitos entre utilitários do Tailwind); aqui não precisamos disso ainda, então fica sem dependência.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
