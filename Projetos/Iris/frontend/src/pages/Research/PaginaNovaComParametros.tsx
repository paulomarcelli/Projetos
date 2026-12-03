import { useLocation, useSearchParams } from "react-router";
import { NovaInvestigacaoConversacional } from "../../components/research/consulta/NovaInvestigacaoConversacional";

/**
 * Entrada estilo chat (spec v3 §13). Serve a /app (Visão geral, opção B) e a /app/nova (Nova investigação).
 * `?pergunta=` (da landing) entra na caixa sem ser enviada; `?rascunho=` retoma a conversa de onde parou.
 * A chave é a da navegação: "Nova investigação" no menu sempre abre a entrada vazia, mesmo vindo de uma conversa.
 */
export function PaginaNovaComParametros() {
  const [params] = useSearchParams();
  const local = useLocation();
  const rascunho = params.get("rascunho");
  const pergunta = params.get("pergunta")?.slice(0, 600) ?? "";
  return <NovaInvestigacaoConversacional key={local.key} rascunhoId={rascunho} perguntaInicial={pergunta} />;
}
