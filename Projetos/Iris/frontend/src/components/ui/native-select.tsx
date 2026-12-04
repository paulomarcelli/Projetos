/**
 * Seletor nativo com acabamento.
 *
 * Origem: o "Native Select" do coss UI (antigo Origin UI, coss.com/ui, MIT), que também é o padrão do shadcn/ui para
 * select nativo: o <select> do navegador sem a seta dele (`appearance: none`) e uma seta própria por cima. Mantém o
 * menu do sistema (melhor no celular), o teclado e o leitor de tela; muda só a cara, que passa a seguir o campo v3.
 */
import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function SeletorNativo({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="hz-seletor relative inline-flex w-full max-w-full sm:w-auto">
      <select className={cn("v3-campo w-full appearance-none truncate pr-10", className)} {...props}>
        {children}
      </select>
      <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-v3-texto-2" />
    </span>
  );
}
