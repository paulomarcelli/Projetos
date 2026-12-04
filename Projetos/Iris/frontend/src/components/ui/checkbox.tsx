/**
 * Caixa de marcar.
 *
 * Origem: o Checkbox do coss UI (antigo Origin UI, coss.com/ui, MIT) e do shadcn/ui (ui.shadcn.com, MIT), com o
 * movimento da receita "press" do Animate UI (skill oficial `animate-ui`, references/recipes/press.md). Os originais
 * usam Base UI ou Radix, que não estão no projeto: esta versão é um <input type="checkbox"> nativo com aparência
 * própria, então teclado, formulário, leitor de tela e o rótulo em volta continuam funcionando como antes.
 *
 * Movimento (horizonte.css): o preenchimento cresce de 70% enquanto aparece (300 ms, `ease.fill`) e a marca se
 * desenha (traço, 300 ms depois de 100 ms, `ease.draw`). A caixa não muda de escala. Movimento reduzido: aparece
 * de uma vez. Cores só dos tokens: borda `linha-campo`, preenchimento `primario`, marca `sobre-primario`.
 */
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function CaixaDeMarcar({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <span className={cn("hz-caixa", className)}>
      <input type="checkbox" {...props} />
      <span aria-hidden="true" className="hz-caixa-fundo" />
      <svg aria-hidden="true" viewBox="0 0 24 24" className="hz-caixa-marca" fill="none" stroke="currentColor" strokeWidth={3.25} strokeLinecap="round" strokeLinejoin="round">
        <path pathLength={1} d="M20 6 9 17l-5-5" />
      </svg>
    </span>
  );
}
