import { useSearchParams } from "react-router";
import { NovaInvestigacaoConversacional } from "../../components/research/consulta/NovaInvestigacaoConversacional";

/**
 * Nova investigação (/app/nova): conversa progressiva com a Iris (v3). `?pergunta=` (da landing ou da Visão geral)
 * entra no campo sem ser enviada; `?rascunho=` retoma um rascunho de onde parou.
 */
export function PaginaNovaComParametros() {
  const [params] = useSearchParams();
  const rascunho = params.get("rascunho");
  const pergunta = params.get("pergunta")?.slice(0, 600) ?? "";
  return <NovaInvestigacaoConversacional key={rascunho ?? pergunta} rascunhoId={rascunho} perguntaInicial={pergunta} />;
}
