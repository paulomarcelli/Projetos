/**
 * Uma investigação da lista: a pergunta, os três futuros (quando a análise já os tem) e, em uma linha, o horizonte, as
 * fontes e a data. "Análise" é o normal e não se escreve; conversa, rascunho e o que está sendo gerado dizem o que são.
 */
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { ItemInvestigacao } from "../research/historico/hooks/useMinhasInvestigacoes";
import { ErroApi } from "../../services/api";
import { quando } from "../../utils/data";
import { contar } from "../../utils/formatadores";
import { LetraCenario } from "./primitivos";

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
  const meta = [
    item.emAndamento ? null : item.tipo === "conversa" ? "Conversa" : item.tipo === "rascunho" ? "Rascunho" : null,
    item.horizonte ? `Horizonte ${item.horizonte}` : null,
    item.fontes ? contar(item.fontes, "fonte", "fontes") : null,
    item.emAndamento ? null : quando(item.data),
  ].filter(Boolean);
  return (
    <li className="flex items-start gap-3 py-5">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Link to={item.para} className="v3-abre v3-subtitulo text-v3-texto [overflow-wrap:anywhere]">
          {item.titulo}
        </Link>
        {item.futuros?.length ? (
          <span className="flex flex-col gap-x-5 gap-y-1.5 v3-legenda text-v3-texto sm:flex-row sm:flex-wrap">
            {item.futuros.map((f) => (
              <span key={f.id} className="inline-flex items-center gap-2">
                <LetraCenario id={f.id} tamanho={20} />
                {f.nome}
              </span>
            ))}
          </span>
        ) : null}
        <span className="v3-legenda text-v3-texto-3 first-letter:uppercase">
          {item.emAndamento && <span className="text-v3-acao">Gerando agora{meta.length > 0 && " · "}</span>}
          {meta.join(" · ")}
        </span>
        {confirmando && (
          <div role="group" aria-label="Apagar esta investigação" className="relative z-10 mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="v3-legenda text-v3-texto-2">{item.analiseDaConta ? "A análise sai da conta, sem volta." : "Sai deste navegador, sem volta."}</span>
            <button type="button" className="v3-botao v3-botao-perigo v3-botao-pequeno" onClick={() => void remover()} disabled={excluindo}>
              {excluindo ? "Apagando…" : item.analiseDaConta ? "Apagar da conta" : "Remover deste navegador"}
            </button>
            <button type="button" autoFocus className="v3-botao v3-botao-fantasma v3-botao-pequeno" onClick={() => setConfirmando(false)} disabled={excluindo}>
              Cancelar
            </button>
            {erro && (
              <span role="alert" className="basis-full v3-legenda text-v3-erro">
                {erro}
              </span>
            )}
          </div>
        )}
      </div>
      {aoRemover && !confirmando && (
        <button type="button" aria-label={`Remover: ${item.titulo}`} title="Remover" onClick={() => setConfirmando(true)} className="relative z-10 -my-1.5 -mr-3 grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto-3 hover:bg-v3-recuo hover:text-v3-texto print:hidden">
          <Trash2 size={16} aria-hidden="true" />
        </button>
      )}
    </li>
  );
}
