/**
 * Visão de impressão do POLICY BRIEF (formato das entregas do FutuRI Lab). Abre por cima da área de trabalho, em
 * diálogo de tela cheia, com a folha A4 e três ações: Baixar .md (para o grupo editar), Imprimir ou salvar em PDF
 * (window.print, com o nome sugerido do arquivo no document.title) e Fechar (Esc).
 *
 * Dois formatos da mesma análise: "Cenários" e "Recomendação de política" (oito seções). Trocar não perde o que o grupo
 * escreveu: a edição fica guardada por campo, e os campos comuns valem nos dois.
 *
 * Sem dependência nova: o PDF sai da impressão do navegador. Enquanto a visão está aberta, <html data-policy-brief>
 * faz o CSS de impressão (policy-brief.css) esconder o resto da página e usar a página nomeada A4.
 * O portal vai para dentro da moldura .iris-v3, onde valem os tokens (e os de impressão, sempre claros).
 */
import { Download, Printer, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { gerarPolicyBrief } from "../../../lib/policy-brief/gerar";
import { briefParaMarkdown } from "../../../lib/policy-brief/markdown";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { Delimitacao } from "../../../types/conversa";
import type { FormatoDoBrief } from "../../../lib/policy-brief/tipos";
import { aplicarEdicoes, gravarEdicoes, gravarFormato, lerEdicoes, lerFormato, type Edicoes, type TipoDeCampo } from "../../../lib/policy-brief/edicao";
import { ContextoDeEdicao, DocumentoPolicyBrief } from "./DocumentoPolicyBrief";
import "./policy-brief.css";

/**
 * "Em parceria com…" na capa: preparado, mas DESLIGADO (pedido do Paulo, 04/12/2026). A Iris mantém a própria
 * identidade: só texto, sem logo nem cor de outra instituição. Para ligar, troque para true.
 */
export const PERMITIR_PARCERIA = false;

const FORMATOS: { id: FormatoDoBrief; nome: string }[] = [
  { id: "cenarios", nome: "Cenários" },
  { id: "politica", nome: "Recomendação de política" },
];

const FOCAVEIS = 'button:not([disabled]), a[href], input, select, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

export function baixarMarkdown(nome: string, texto: string) {
  const blob = new Blob([texto], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nome}.md`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // o navegador precisa do endereço até começar o download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function VisaoPolicyBrief({
  r,
  hoje,
  delimitacao,
  permitirParceria = PERMITIR_PARCERIA,
  aoFechar,
}: {
  r: ResultadoDeInvestigacao;
  hoje?: Date;
  delimitacao?: Delimitacao;
  permitirParceria?: boolean;
  aoFechar: () => void;
}) {
  const [parceria, setParceria] = useState("");
  const idTitulo = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const fechar = useRef<HTMLButtonElement>(null);
  const tituloAntes = useRef<string | null>(null);
  const data = useMemo(() => hoje ?? new Date(), [hoje]);
  const brief = useMemo(() => gerarPolicyBrief(r, { hoje: data, delimitacao, parceria: permitirParceria ? parceria : undefined }), [r, data, delimitacao, parceria, permitirParceria]);
  // edições do grupo, guardadas por análise neste navegador; entram na folha, na impressão e no .md
  const [edicoes, setEdicoes] = useState<Edicoes>(() => lerEdicoes(r.id));
  const [versao, setVersao] = useState(0);
  const [confirmarDesfazer, setConfirmarDesfazer] = useState(false);
  const [formato, setFormato] = useState<FormatoDoBrief>(lerFormato);
  const editar = useCallback(
    (caminho: string, tipo: TipoDeCampo, valor: string | null) =>
      setEdicoes((atual) => {
        const novo = { ...atual };
        if (valor === null) delete novo[caminho];
        else novo[caminho] = { tipo, valor };
        gravarEdicoes(r.id, novo);
        return novo;
      }),
    [r.id],
  );
  const desfazer = () => {
    gravarEdicoes(r.id, {});
    setEdicoes({});
    setVersao((v) => v + 1);
    setConfirmarDesfazer(false);
  };
  const contexto = useMemo(() => ({ edicoes, editar, versao }), [edicoes, editar, versao]);
  const editado = Object.keys(edicoes).length > 0;

  const aoFecharAtual = useRef(aoFechar);
  aoFecharAtual.current = aoFechar;

  // modo de impressão do brief + página A4 + foco inicial + título da página restaurado ao sair
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-policy-brief", "");
    // @page não aceita seletor, e o Chromium ignora o tamanho de página nomeada: a regra A4 existe só enquanto a
    // visão está aberta, para não mudar a impressão normal da análise.
    const pagina = document.createElement("style");
    pagina.setAttribute("data-policy-brief-pagina", "");
    pagina.textContent = "@page { size: A4; margin: 20mm 18mm 22mm; }";
    document.head.appendChild(pagina);
    fechar.current?.focus();
    const restaurar = () => {
      if (tituloAntes.current !== null) document.title = tituloAntes.current;
      tituloAntes.current = null;
    };
    // foco perdido no body (a barra some na prévia de impressão): o Esc ainda fecha
    const escNoBody = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && (!document.activeElement || document.activeElement === document.body)) aoFecharAtual.current();
    };
    window.addEventListener("afterprint", restaurar);
    document.addEventListener("keydown", escNoBody);
    return () => {
      html.removeAttribute("data-policy-brief");
      pagina.remove();
      window.removeEventListener("afterprint", restaurar);
      document.removeEventListener("keydown", escNoBody);
      restaurar();
    };
  }, []);

  const imprimir = () => {
    if (tituloAntes.current === null) tituloAntes.current = document.title;
    document.title = brief.arquivo;
    (document.activeElement as HTMLElement | null)?.blur?.();
    window.print();
  };

  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      // o painel da análise também fecha com Esc: o evento para aqui
      e.preventDefault();
      e.stopPropagation();
      aoFechar();
      return;
    }
    if (e.key !== "Tab" || !caixa.current) return;
    const itens = [...caixa.current.querySelectorAll<HTMLElement>(FOCAVEIS)];
    if (!itens.length) return;
    const [primeiro, ultimo] = [itens[0], itens[itens.length - 1]];
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  };

  const alvo = (typeof document !== "undefined" && document.querySelector<HTMLElement>(".iris-v3")) || document.body;
  return createPortal(
    // tabIndex -1: um clique no texto da folha mantém o foco no diálogo (senão ele cai no body e o Esc não fecha)
    <div ref={caixa} role="dialog" aria-modal="true" aria-labelledby={`${idTitulo}-barra`} tabIndex={-1} className="pb-raiz" onKeyDown={teclado}>
      <div className="pb-barra">
        <p id={`${idTitulo}-barra`} className="pb-barra-titulo">
          Policy brief <span className="pb-barra-apoio">toque no texto para editar</span>
        </p>
        <label className="pb-parceria pb-formato">
          <span>Formato</span>
          <select
            className="v3-campo min-h-11 py-1.5"
            value={formato}
            onChange={(x) => {
              const f = x.target.value as FormatoDoBrief;
              setFormato(f);
              gravarFormato(f);
            }}
          >
            {FORMATOS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
        {permitirParceria && (
          <label className="pb-parceria">
            <span>Em parceria com</span>
            <input className="v3-campo min-h-10 py-1.5" value={parceria} maxLength={120} onChange={(x) => setParceria(x.target.value)} placeholder="Opcional" />
          </label>
        )}
        <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno pb-baixar" onClick={() => baixarMarkdown(brief.arquivo, briefParaMarkdown(aplicarEdicoes(brief, edicoes), formato))}>
          <Download size={16} aria-hidden="true" />
          <span className="max-md:sr-only">Baixar .md</span>
        </button>
        <button type="button" className="v3-botao v3-botao-primario v3-botao-pequeno pb-imprimir" onClick={imprimir}>
          <Printer size={16} aria-hidden="true" />
          <span>
            <span className="max-lg:sr-only">Imprimir ou salvar em</span> PDF
          </span>
        </button>
        {editado &&
          (confirmarDesfazer ? (
            <span className="pb-confirmar pb-desfazer" role="group" aria-label="Desfazer edições">
              <span>Apagar o que o grupo escreveu?</span>
              <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={desfazer}>
                Apagar
              </button>
              <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={() => setConfirmarDesfazer(false)}>
                Manter
              </button>
            </span>
          ) : (
            <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno pb-desfazer" onClick={() => setConfirmarDesfazer(true)}>
              <RotateCcw size={16} aria-hidden="true" />
              Desfazer edições
            </button>
          ))}
        <button ref={fechar} type="button" className="pb-fechar" aria-label="Fechar a visão do policy brief" title="Fechar (Esc)" onClick={aoFechar}>
          <X size={19} aria-hidden="true" />
        </button>
      </div>
      <div className="pb-palco">
        <p className="pb-dica">Toque no texto para editar.</p>
        <ContextoDeEdicao.Provider value={contexto}>
          <DocumentoPolicyBrief key={formato} brief={brief} idTitulo={idTitulo} formato={formato} />
        </ContextoDeEdicao.Provider>
      </div>
    </div>,
    alvo,
  );
}
