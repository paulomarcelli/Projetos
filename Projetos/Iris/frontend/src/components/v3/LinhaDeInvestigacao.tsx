/**
 * Uma investigação apresentada pelo eixo prospectivo (spec v3, Visão geral e Minhas investigações): a pergunta, o
 * horizonte, as fontes, quando mudou e os três futuros em uma linha (quando a análise já tem cenários).
 */
import { ChevronRight, FileText, Folder, MessageSquare, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { ItemInvestigacao } from "../research/historico/hooks/useMinhasInvestigacoes";
import { ErroApi } from "../../services/api";
import { quando } from "../../utils/data";
import { LetraCenario } from "./primitivos";

const TIPO = {
  resultado: { rotulo: "Análise", icone: Folder },
  conversa: { rotulo: "Conversa", icone: MessageSquare },
  rascunho: { rotulo: "Rascunho", icone: FileText },
} as const;

/**
 * `aoRemover`: rascunhos e conversas deste navegador, e análises da conta, podem ser apagados (com confirmação). Pode ser
 * assíncrono: se falhar, o item fica e a linha diz por quê.
 */
export function LinhaDeInvestigacao({ item, aoRemover }: { item: ItemInvestigacao; aoRemover?: () => void | Promise<void> }) {
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");
  const remover = async () => {
    setErro("");
    setExcluindo(true);
    try {
      await aoRemover?.();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível apagar agora. Tente de novo.");
    } finally {
      setExcluindo(false);
    }
  };
  const t = TIPO[item.tipo];
  const Icone = t.icone;
  const meta = [
    item.horizonte ? `Horizonte ${item.horizonte}` : null,
    item.fontes ? `${item.fontes} fontes` : null,
    item.emAndamento ? "processando agora" : `atualizada ${quando(item.data)}`,
  ].filter(Boolean);
  return (
    <li className="hz-cartao-futuro mb-3 flex items-start gap-2">
      {/* rev7: no celular, a pílula do tipo desce para baixo do texto (ao lado, ela espremia a pergunta em 5 linhas) */}
      <Link to={item.para} className="group grid min-w-0 flex-1 grid-cols-[20px_minmax(0,1fr)] items-start gap-x-4 gap-y-2.5 rounded-[inherit] px-4 py-5 sm:grid-cols-[20px_minmax(0,1fr)_auto] sm:px-6">
        <Icone size={20} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0 text-v3-texto-2" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="v3-subtitulo text-v3-texto [overflow-wrap:anywhere] group-hover:underline">{item.titulo}</span>
          <span className="v3-legenda text-v3-texto-2">{meta.join(" · ")}</span>
          {item.futuros?.length ? (
            <span className="mt-2.5 flex flex-col gap-x-6 gap-y-2 border-t border-v3-linha pt-3 v3-legenda font-medium text-v3-texto sm:flex-row sm:flex-wrap">
              {item.futuros.map((f) => (
                <span key={f.id} className="inline-flex items-center gap-2">
                  <LetraCenario id={f.id} tamanho={24} />
                  {f.nome}
                </span>
              ))}
            </span>
          ) : item.tipo !== "resultado" ? (
            <span className="v3-legenda text-v3-texto-3">
              {item.tipo === "rascunho" ? "Os futuros aparecem quando a análise for gerada." : "Os futuros aparecem quando a Iris processar a pergunta."}
            </span>
          ) : null}
        </span>
        <span className="col-start-2 flex shrink-0 items-center gap-3 sm:col-start-3 sm:row-start-1">
          <span className="rounded-full border border-v3-linha-forte px-2.5 py-0.5 v3-legenda text-v3-texto-2">{item.emAndamento ? "Em andamento" : t.rotulo}</span>
          <ChevronRight size={18} aria-hidden="true" className="text-v3-texto-3 max-sm:hidden" />
        </span>
      </Link>
      {aoRemover &&
        (confirmando ? (
          <span className="flex max-w-[9.5rem] shrink-0 flex-col items-end gap-1 py-4 pr-4 text-right">
            {item.analiseDaConta && <span className="v3-legenda text-v3-texto-2">A análise sai da conta, sem volta.</span>}
            <button type="button" className="min-h-6 v3-legenda font-medium text-v3-erro hover:underline" onClick={() => void remover()} disabled={excluindo}>
              {excluindo ? "Apagando…" : item.analiseDaConta ? "Apagar da conta" : "Remover deste navegador"}
            </button>
            <button type="button" className="v3-legenda text-v3-texto-3 hover:underline" onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
            {erro && (
              <span role="alert" className="v3-legenda text-v3-erro">
                {erro}
              </span>
            )}
          </span>
        ) : (
          <button type="button" aria-label={`Remover: ${item.titulo}`} title="Remover" onClick={() => setConfirmando(true)} className="mt-3 grid size-9 shrink-0 place-items-center rounded-[10px] text-v3-texto-3 hover:bg-v3-recuo hover:text-v3-texto">
            <Trash2 size={16} aria-hidden="true" />
          </button>
        ))}
    </li>
  );
}
