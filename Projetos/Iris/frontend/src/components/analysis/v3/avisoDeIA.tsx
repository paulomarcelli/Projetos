/**
 * Aviso de IA (revisão jurídica de 07/12/2026, B3): uma linha discreta, sempre visível na análise e no cenário aberto.
 * O mesmo texto fica sob o campo da conversa (ConversaDaInvestigacao).
 */
export const TEXTO_AVISO_DE_IA = "Texto gerado com IA a partir das fontes citadas; pode conter erros. Confira as fontes.";
export function AvisoDeIA({ className = "" }: { className?: string }) {
  return <p className={`m-0 v3-legenda text-v3-texto-3 ${className}`}>{TEXTO_AVISO_DE_IA}</p>;
}
