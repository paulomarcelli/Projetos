/**
 * Painel da análise (spec v3 §14; Figma 07): à direita da conversa, com as 3 paradas e a exploração do cenário.
 * Cabeçalho: "ANÁLISE" + título; Imprimir/PDF (só o painel); Expandir (tela cheia, aria-pressed); Fechar (Esc).
 * Segunda linha: paradas compactas (35:161, tablist de 44 px, descrição no title) + "Como foi feita?".
 * Na impressão saem as 3 paradas, com os blocos abertos.
 */
import { ArrowLeft, Maximize2, MessageSquare, Minimize2, Printer, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { PREVIA } from "../../../config/env";
import { useResultado } from "../investigacao/contexto";
import { PainelContextual } from "../investigacao/PainelContextual";
import { rotuloCurto } from "../../research/historico/hooks/useResultados";
import { reduzirMovimento } from "../../../utils/movimento";
import { BarraDoTrecho, dataCurtaDaAnalise } from "./AnaliseDaInvestigacao";
import { CabecalhoEditorial } from "../../v3/primitivos";
import { ModulosDoCenario } from "./ExploracaoDoCenario";
import { PainelMetodo } from "./pecas";
import { ParadaEntender, ParadaFundamentos, ParadaFuturos } from "./paradas";
import { PARADAS, type Parada } from "./prospectiva";
import { useVisao } from "./visao";

/** Painel · Paradas (compacto): as 3 paradas na largura do painel, 44 px, setas do teclado. */
export function ParadasCompactas({ ativa, aoEscolher }: { ativa: Parada; aoEscolher: (p: Parada) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const teclado = (e: KeyboardEvent, i: number) => {
    const passo = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const extremo = e.key === "Home" ? 0 : e.key === "End" ? PARADAS.length - 1 : -1;
    if (!passo && extremo < 0) return;
    e.preventDefault();
    const alvo = extremo >= 0 ? extremo : (i + passo + PARADAS.length) % PARADAS.length;
    aoEscolher(PARADAS[alvo].id);
    refs.current[alvo]?.focus();
  };
  return (
    <div role="tablist" aria-label="Paradas da análise" className="inline-flex max-w-full gap-1 rounded-[4px] border border-v3-linha-campo bg-v3-superficie p-1">
      {PARADAS.map((p, i) => {
        const sel = p.id === ativa;
        return (
          <button
            key={p.id}
            ref={(el) => void (refs.current[i] = el)}
            type="button"
            role="tab"
            id={`parada-${p.id}`}
            aria-selected={sel}
            aria-controls="painel-conteudo"
            tabIndex={sel ? 0 : -1}
            title={p.descricao}
            onClick={() => aoEscolher(p.id)}
            onKeyDown={(e) => teclado(e, i)}
            className={`flex min-h-9 items-center gap-1.5 rounded-[3px] px-3 v3-legenda max-md:min-h-11 ${sel ? "bg-v3-primario font-medium text-v3-sobre-primario" : "text-v3-texto hover:bg-v3-recuo"}`}
          >
            <span className="v3-numeral opacity-80">{p.numero}</span>
            {p.nome}
          </button>
        );
      })}
    </div>
  );
}

export function PainelDaAnalise({
  expandido,
  aoExpandir,
  aoFechar,
  aoAbrirConversa,
  celular,
  exemplo = false,
}: {
  expandido: boolean;
  aoExpandir: () => void;
  aoFechar: () => void;
  /** Tablet e celular: abre a conversa (folha). */
  aoAbrirConversa?: () => void;
  celular: boolean;
  /** A análise de exemplo da prévia aberta a partir do P2 (não responde à pergunta da pessoa). */
  exemplo?: boolean;
}) {
  const { r } = useResultado();
  const visao = useVisao()!;
  const [metodo, setMetodo] = useState(false);
  const [imprimindo, setImprimindo] = useState(false);
  const conteudo = useRef<HTMLDivElement>(null);
  const corpo = useRef<HTMLDivElement>(null);

  // ao abrir, o foco vai ao painel (e volta para quem abriu ao fechar: a visão cuida disso)
  useEffect(() => {
    conteudo.current?.focus({ preventScroll: true });
  }, []);

  // troca de parada ou de cenário: volta ao topo do painel
  useEffect(() => {
    if (visao.destaque) return;
    conteudo.current?.scrollTo?.({ top: 0 });
  }, [visao.parada, visao.cenario]); // eslint-disable-line react-hooks/exhaustive-deps

  // referência citada: rola até o item destacado
  useEffect(() => {
    if (!visao.destaque) return;
    const id = requestAnimationFrame(() => {
      const el = conteudo.current?.querySelector<HTMLElement>("[data-citado]");
      // no celular, o item fica no alto, para continuar visível acima da folha da conversa
      el?.scrollIntoView?.({ behavior: reduzirMovimento() ? "auto" : "smooth", block: celular ? "start" : "center" });
    });
    return () => cancelAnimationFrame(id);
  }, [visao.destaque, visao.parada, visao.cenario, celular]);

  useEffect(() => {
    const antes = () => flushSync(() => setImprimindo(true));
    const depois = () => setImprimindo(false);
    window.addEventListener("beforeprint", antes);
    window.addEventListener("afterprint", depois);
    return () => {
      window.removeEventListener("beforeprint", antes);
      window.removeEventListener("afterprint", depois);
    };
  }, []);

  const paradas: Parada[] = imprimindo ? PARADAS.map((p) => p.id) : [visao.parada];
  const titulo = rotuloCurto(r, 72);

  return (
    <section
      aria-label="Análise"
      className="flex h-full min-h-0 min-w-0 flex-col bg-v3-fundo print:h-auto"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented && !metodo) {
          e.stopPropagation();
          aoFechar();
        }
      }}
    >
      <header className="flex flex-col gap-3 border-b border-v3-linha px-4 pt-3 pb-3 sm:px-6 print:hidden">
        <div className="flex items-start gap-2">
          {celular && (
            <button type="button" onClick={aoFechar} aria-label="Voltar à conversa" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-[4px] text-v3-texto hover:bg-v3-recuo">
              <X size={20} aria-hidden="true" />
            </button>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="m-0 v3-rotulo text-v3-texto-3">
              Análise{exemplo ? " · exemplo da prévia (não responde à sua pergunta)" : PREVIA ? " · exemplo da prévia" : ""}
            </p>
            <p className="m-0 truncate v3-corpo font-semibold text-v3-texto" title={r.pergunta}>
              {titulo}
            </p>
          </div>
          {aoAbrirConversa && (
            <button type="button" onClick={aoAbrirConversa} aria-label="Abrir a conversa" className="hidden size-11 shrink-0 place-items-center rounded-[4px] text-v3-texto-2 hover:bg-v3-recuo md:grid lg:hidden">
              <MessageSquare size={18} aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[4px] px-2 v3-legenda text-v3-texto-2 hover:bg-v3-recuo" aria-label="Imprimir ou salvar a análise em PDF">
            <Printer size={16} aria-hidden="true" />
            <span className="max-md:sr-only">Imprimir/PDF</span>
          </button>
          {!celular && (
            <button
              type="button"
              onClick={aoExpandir}
              aria-pressed={expandido}
              aria-label={expandido ? "Mostrar conversa" : "Expandir a análise"}
              title={expandido ? "Mostrar conversa" : "Expandir"}
              className="grid size-11 shrink-0 place-items-center rounded-[4px] text-v3-texto-2 hover:bg-v3-recuo"
            >
              {expandido ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}
            </button>
          )}
          {!celular && (
            <button type="button" onClick={aoFechar} aria-label="Fechar a análise" className="grid size-11 shrink-0 place-items-center rounded-[4px] text-v3-texto-2 hover:bg-v3-recuo">
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ParadasCompactas ativa={visao.parada} aoEscolher={visao.irPara} />
          <div className="flex items-center gap-3">
            {expandido && (
              <button type="button" onClick={aoExpandir} className="inline-flex items-center gap-1 v3-link v3-legenda">
                <ArrowLeft size={14} aria-hidden="true" />
                Mostrar conversa
              </button>
            )}
            <button type="button" className="v3-link v3-legenda" aria-haspopup="dialog" onClick={() => setMetodo(true)}>
              Como foi feita?
            </button>
          </div>
        </div>
      </header>

      <div
        ref={conteudo}
        id="painel-conteudo"
        role="tabpanel"
        aria-labelledby={`parada-${visao.parada}`}
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-y-auto outline-none print:overflow-visible"
      >
        <div ref={corpo} className={`mx-auto w-full px-4 pt-6 pb-16 sm:px-8 ${expandido ? "max-w-[1000px]" : ""}`}>
          {visao.cenario && !imprimindo ? (
            <div key={visao.cenario} className="v3-entra">
              <ModulosDoCenario id={visao.cenario} />
            </div>
          ) : (
            <>
            <div className="mb-8">
              <CabecalhoEditorial rotulo={`Investigação prospectiva · horizonte ${r.horizonte.inicio}–${r.horizonte.fim} · atualizada em ${dataCurtaDaAnalise(r.atualizadoEm)}`} titulo={r.pergunta}>
                <p className="m-0 v3-legenda text-v3-texto-2">
                  Recorte: {r.escopo} · {r.fontes.length} fontes · {r.natureza.toLowerCase()}
                </p>
              </CabecalhoEditorial>
            </div>
            {paradas.map((p) => (
              <div key={p} className={imprimindo ? "mb-12" : "v3-entra"} data-parada={p}>
                {imprimindo && <h2 className="mb-6 v3-titulo">{PARADAS.find((x) => x.id === p)!.nome}</h2>}
                {p === "entender" ? (
                  <ParadaEntender irPara={visao.irPara} />
                ) : p === "futuros" ? (
                  <ParadaFuturos irPara={visao.irPara} />
                ) : (
                  <ParadaFundamentos key={visao.bloco ?? "fundamentos"} inicial={visao.bloco} />
                )}
              </div>
            ))}
            </>
          )}
        </div>
      </div>
      <BarraDoTrecho alvo={corpo} />
      <PainelContextual />
      {metodo && <PainelMetodo r={r} aoFechar={() => setMetodo(false)} />}
    </section>
  );
}
