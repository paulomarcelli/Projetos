/**
 * Chat · Caixa de pergunta (Figma 28:71; spec v3 §13.1): pílula de 64 px, fundo elevada, borda linha-campo; foco = borda
 * 2 px foco. Dentro: "Anexar da base" (só quando a base tem documentos; lista vinda de GET /documents) e Enviar (vazio =
 * 45% + aria-disabled). Enter envia, Shift+Enter quebra a linha; cresce até 6 linhas e o raio vira 24.
 *
 * Documento anexado (estado que a Sofia ainda não desenhou): um chip discreto acima do texto, com X para tirar.
 */
import { ArrowRight, FileText, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { useDados } from "../../hooks/useDados";
import { useMidia } from "../../hooks/useMidia";
import { listarDocumentos } from "../../services/api";
import { tituloDoDocumento } from "../../utils/formatadores";

export interface DocumentoAnexado {
  id: string;
  titulo: string;
}

const LINHA = 26; // px por linha de texto (v3-leitura)

export function CaixaDePergunta({
  valor,
  aoMudar,
  aoEnviar,
  rotulo,
  placeholder,
  placeholderCelular,
  anexados = [],
  aoAnexar,
  aoTirar,
  campoRef,
  descricao,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  aoEnviar: () => void;
  rotulo: string;
  placeholder: string;
  placeholderCelular?: string;
  anexados?: DocumentoAnexado[];
  aoAnexar?: (d: DocumentoAnexado) => void;
  aoTirar?: (id: string) => void;
  campoRef?: RefObject<HTMLTextAreaElement | null>;
  descricao?: string;
}) {
  const proprio = useRef<HTMLTextAreaElement>(null);
  const campo = campoRef ?? proprio;
  const id = useId();
  const [linhas, setLinhas] = useState(1);
  const [lista, setLista] = useState(false);
  // a base só oferece documentos quando há documentos (API real); sem API ou vazia, o botão não aparece
  const base = useDados(() => listarDocumentos({ limit: 20 }), []);
  const docs = base.tipo === "ok" ? base.dados.items : [];
  const vazio = !valor.trim();
  const celular = !useMidia("(min-width: 768px)");

  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    const altura = Math.min(el.scrollHeight, LINHA * 6 + 20);
    el.style.height = `${altura}px`;
    setLinhas(Math.max(1, Math.round((altura - 20) / LINHA)));
  }, [valor, campo]);

  const enviar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!vazio) aoEnviar();
  };

  return (
    <form onSubmit={enviar} className="relative w-full" aria-describedby={descricao ? `${id}-d` : undefined}>
      {anexados.length > 0 && (
        <ul aria-label="Documentos anexados" className="m-0 mb-2 flex list-none flex-wrap gap-2 p-0">
          {anexados.map((d) => (
            <li key={d.id} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-v3-acao bg-v3-acao-suave py-1 pr-1 pl-3 v3-legenda text-v3-texto">
              <FileText size={14} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{d.titulo}</span>
              <button type="button" aria-label={`Tirar ${d.titulo}`} onClick={() => aoTirar?.(d.id)} className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-v3-recuo">
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        className={`flex min-h-16 w-full items-end gap-1 border bg-v3-elevada p-[9px] focus-within:border-2 focus-within:border-v3-foco focus-within:p-2 ${linhas > 1 ? "rounded-[24px]" : "rounded-full"} border-v3-linha-campo`}
      >
        {docs.length > 0 && aoAnexar && (
          <button
            type="button"
            aria-label="Usar documento da base"
            aria-expanded={lista}
            aria-haspopup="listbox"
            onClick={() => setLista((v) => !v)}
            className="grid size-11 shrink-0 place-items-center rounded-full text-v3-texto-2 hover:bg-v3-recuo"
          >
            <FileText size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        <label htmlFor={id} className="sr-only">
          {rotulo}
        </label>
        <textarea
          id={id}
          ref={campo}
          rows={1}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) enviar(e);
          }}
          placeholder={celular && placeholderCelular ? placeholderCelular : placeholder}
          className={`min-h-11 flex-1 resize-none bg-transparent py-2.5 v3-leitura text-v3-texto outline-none placeholder:text-v3-texto-3 focus-visible:outline-none ${docs.length > 0 && aoAnexar ? "pl-1" : "pl-3"}`}
        />
        <button
          type="submit"
          aria-label="Enviar"
          aria-disabled={vazio}
          className={`grid size-11 shrink-0 place-items-center rounded-full bg-v3-primario text-v3-sobre-primario ${vazio ? "opacity-45" : ""}`}
        >
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
      {descricao && (
        <p id={`${id}-d`} className="m-0 mt-2 text-center v3-legenda text-v3-texto-3" role="status">
          {descricao}
        </p>
      )}
      {lista && docs.length > 0 && (
        <ul
          role="listbox"
          aria-label="Documentos da base"
          className="absolute bottom-full left-0 z-30 m-0 mb-2 max-h-72 w-[min(28rem,100%)] list-none overflow-y-auto rounded-[8px] border border-v3-linha-forte bg-v3-elevada p-1 text-left shadow-v3-elevada"
        >
          {docs.map((d) => {
            const titulo = tituloDoDocumento(d).texto;
            const ja = anexados.some((a) => a.id === d.id);
            return (
              <li key={d.id} role="option" aria-selected={ja}>
                <button
                  type="button"
                  disabled={ja}
                  onClick={() => {
                    aoAnexar?.({ id: d.id, titulo });
                    setLista(false);
                    campo.current?.focus();
                  }}
                  className="flex min-h-11 w-full items-center gap-2 rounded-[4px] px-3 text-left v3-legenda text-v3-texto hover:bg-v3-recuo disabled:opacity-45"
                >
                  <FileText size={15} aria-hidden="true" className="shrink-0 text-v3-texto-3" />
                  <span className="truncate">{titulo}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </form>
  );
}
