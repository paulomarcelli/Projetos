/**
 * "Exportar policy brief" na barra da análise (ao lado de Imprimir/PDF) e a visão que ele abre. Quem guarda se ela está
 * aberta é o painel da análise, e não o botão: na impressão a página estreita, a barra do computador some, e a visão
 * sumiria junto com o botão no meio do PDF.
 *
 * Na rota da conversa, a delimitação do aluno (região, horizonte, atores) vai junto, mas só quando a análise é a da
 * própria conversa e não é demonstração: o exemplo da prévia não responde à pergunta do aluno, e juntar os dois seria
 * misturar o recorte de um com o conteúdo de outro.
 */
import { FileDown } from "lucide-react";
import { useLocation } from "react-router";
import { useConversa } from "../conversa/historico";
import { useResultado } from "../investigacao/contexto";
import { VisaoPolicyBrief } from "./VisaoPolicyBrief";

/** A visão de impressão da análise aberta, com o recorte do aluno quando ele é desta análise. */
export function PolicyBriefDaAnalise({ aoFechar }: { aoFechar: () => void }) {
  const { r } = useResultado();
  const { pathname } = useLocation();
  const conversa = useConversa(/\/app\/conversas\/([^/]+)/.exec(pathname)?.[1]);
  const demonstracao = conversa?.turnos.some((x) => (x.resposta.tipo === "analise" || x.resposta.tipo === "complemento") && x.resposta.demonstracao) ?? false;
  const delimitacao = conversa?.investigacaoId === r.id && !demonstracao ? conversa.delimitacao : undefined;
  return <VisaoPolicyBrief r={r} delimitacao={delimitacao} aoFechar={aoFechar} />;
}

export function BotaoPolicyBrief({ aoAbrir }: { aoAbrir: () => void }) {
  return (
    <button
      type="button"
      onClick={aoAbrir}
      aria-label="Exportar policy brief"
      aria-haspopup="dialog"
      title="Exportar policy brief"
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-2 v3-legenda text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto print:hidden"
    >
      <FileDown size={17} aria-hidden="true" />
      <span className="max-xl:sr-only">Policy brief</span>
    </button>
  );
}
