/**
 * Visão geral (/app), opção B aprovada pelo Paulo (02/12/2026; spec v3 §13.4): a Visão geral é a entrada e nada mais,
 * a mesma tela da Nova investigação. Os blocos de antes têm casa própria:
 *   - Em andamento → Minhas investigações, filtro "Em andamento" (/app/investigacoes?filtro=andamento);
 *   - Monitoramento → /app/monitoramento (a linha de "sinal novo" acima da saudação só aparece com sinal real: ver o
 *     ponto de integração em NovaInvestigacaoConversacional);
 *   - Base → /app/base-cientifica e a lista do "Anexar da base";
 *   - Atividade → os Recentes do menu.
 */
import { PaginaNovaComParametros } from "./PaginaNovaComParametros";

export function PaginaVisaoGeral() {
  return <PaginaNovaComParametros />;
}
