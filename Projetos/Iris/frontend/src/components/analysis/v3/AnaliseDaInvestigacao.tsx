/**
 * A visão "conversa + painel" da investigação (Paulo, 02/12/2026; spec v3 §14; Figma 07). A conversa conduz e o painel
 * mostra; os dois apontam um para o outro. Serve a três rotas:
 *   - /app/conversas/:id (depois de "Gerar análise prospectiva": progresso, P2 ou resultado, e o painel abre sozinho);
 *   - /app/investigacoes/:id (a rota antiga: o painel na parada pedida; sem conversa salva, a Iris resume a análise);
 *   - /app/investigacoes/:id/cenarios/:cenario (o painel já no cenário).
 *
 * Proporções (§14.3):
 *   - ≥ 1280: conversa 40% (mín. 380) · divisor de 9 px (30–55%, setas ±5, duplo clique volta a 40, largura salva) · painel;
 *   - 1024–1279: conversa fixa em 380;
 *   - 768–1023: o painel cobre a tela e a conversa é uma folha lateral (não desenhada: discreta);
 *   - < 768: o painel cobre a tela e a conversa é uma folha de baixo (recolhida, ~2/3 aberta, arrastável até 90%).
 * Com o painel aberto, a barra superior sai e o menu recolhe (LayoutDoApp); fechado, o chip "Análise · <parada>" o reabre.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as ME, type PointerEvent as PE, type RefObject } from "react";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { CenarioId } from "../../../types/cenario";
import type { Conversa } from "../../../types/conversa";
import { useMidia } from "../../../hooks/useMidia";
import { usePrenderFoco } from "../../../hooks/usePrenderFoco";
import { ajustarConversa, CONVERSA, usePreferencias } from "../../../store/preferencias";
import { definirPainel } from "../../../store/interface";
import { ProvedorDoResultado, useResultado } from "../investigacao/contexto";
import { useInvestigacao } from "../investigacao/hooks/useInvestigacao";
import { useConversas } from "../conversa/historico";
import { ProvedorDoChat, useChatDaAnalise } from "./chatContexto";
import { ConversaDaInvestigacao, type ModoDaConversa } from "./ConversaDaInvestigacao";
import { PainelDaAnalise } from "./PainelDaAnalise";
import { PARADAS, type Parada } from "./prospectiva";
import type { BlocoFundamento } from "./paradas";
import { CtxVisao, type Alvo, type Visao } from "./visao";

const DATA = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
export const dataCurtaDaAnalise = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : DATA.format(d).replace(/\./g, "");
};

/** "Perguntar à Iris · Copiar com fonte" sobre o trecho selecionado no painel (35:162). Esc fecha. */
export function BarraDoTrecho({ alvo }: { alvo: RefObject<HTMLElement | null> }) {
  const { r } = useResultado();
  const { focar } = useChatDaAnalise();
  const [sel, setSel] = useState<{ texto: string; x: number; y: number } | null>(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const el = alvo.current;
    if (!el) return;
    const ler = (e?: Event) => {
      if (e instanceof KeyboardEvent && e.key === "Escape") return setSel(null);
      const s = window.getSelection?.();
      const texto = s?.toString().trim() ?? "";
      if (!s || s.rangeCount === 0 || texto.length < 4 || !el.contains(s.anchorNode)) return setSel(null);
      const ret = s.getRangeAt(0).getBoundingClientRect?.();
      if (!ret) return;
      setCopiado(false);
      setSel({ texto: texto.slice(0, 280), x: ret.left + ret.width / 2, y: ret.top });
    };
    const limpar = () => setSel(null);
    el.addEventListener("mouseup", ler);
    el.addEventListener("keyup", ler);
    window.addEventListener("scroll", limpar, { passive: true, capture: true });
    return () => {
      el.removeEventListener("mouseup", ler);
      el.removeEventListener("keyup", ler);
      window.removeEventListener("scroll", limpar, { capture: true });
    };
  }, [alvo]);
  if (!sel) return null;
  const parar = (e: ME) => e.preventDefault();
  const copiar = async () => {
    const citacao = `“${sel.texto}” — Iris, “${r.pergunta}”, versão ${r.versao} (${location.href})`;
    try {
      await navigator.clipboard.writeText(citacao);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };
  return (
    <div
      role="toolbar"
      aria-label="Trecho selecionado"
      onMouseDown={parar}
      className="fixed z-40 flex -translate-x-1/2 -translate-y-full rounded-[4px] bg-v3-primario text-v3-sobre-primario shadow-v3-elevada print:hidden"
      style={{ left: Math.max(120, Math.min(sel.x, window.innerWidth - 120)), top: Math.max(8, sel.y - 8) }}
    >
      <button
        type="button"
        className="min-h-11 px-3 v3-legenda font-medium"
        onClick={() => {
          focar({ tipo: "trecho", rotulo: sel.texto.length > 160 ? `${sel.texto.slice(0, 160)}…` : sel.texto });
          setSel(null);
          window.getSelection?.()?.removeAllRanges();
        }}
      >
        Perguntar à Iris
      </button>
      <button type="button" className="min-h-11 border-l border-v3-sobre-primario/25 px-3 v3-legenda font-medium" onClick={copiar}>
        {copiado ? "Copiado" : "Copiar com fonte"}
      </button>
    </div>
  );
}

function chaveVisita(id: string) {
  return `iris:visitou:${id}`;
}
function jaVisitou(id: string) {
  try {
    return localStorage.getItem(chaveVisita(id)) === "1";
  } catch {
    return false;
  }
}
function marcarVisita(id: string) {
  try {
    localStorage.setItem(chaveVisita(id), "1");
  } catch {
    // sem armazenamento, toda visita abre em Entender
  }
}

const AREA_PARA_BLOCO: Record<string, BlocoFundamento> = { relacoes: "sistema", timeline: "contexto", tempo: "contexto", cenarios: "contexto", evidencias: "referencias", fontes: "referencias" };

// ------------------------------------------------------------------ divisor (role="separator")

function Divisor({ pct, container }: { pct: number; container: RefObject<HTMLDivElement | null> }) {
  const arrastando = useRef(false);
  const mover = (e: PE) => {
    if (!arrastando.current || !container.current) return;
    const caixa = container.current.getBoundingClientRect();
    ajustarConversa(((e.clientX - caixa.left) / caixa.width) * 100, false);
  };
  const teclado = (e: KeyboardEvent) => {
    const novo = e.key === "ArrowLeft" ? pct - 5 : e.key === "ArrowRight" ? pct + 5 : e.key === "Home" ? CONVERSA.min : e.key === "End" ? CONVERSA.max : null;
    if (novo === null) return;
    e.preventDefault();
    ajustarConversa(novo);
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Largura da conversa"
      aria-valuenow={pct}
      aria-valuemin={CONVERSA.min}
      aria-valuemax={CONVERSA.max}
      aria-valuetext={`Conversa com ${pct}% da largura`}
      tabIndex={0}
      onKeyDown={teclado}
      onDoubleClick={() => ajustarConversa(CONVERSA.padrao)}
      onPointerDown={(e) => {
        arrastando.current = true;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={mover}
      onPointerUp={(e) => {
        arrastando.current = false;
        (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
        ajustarConversa(pct);
      }}
      className="group relative flex w-[9px] shrink-0 cursor-col-resize items-center justify-center border-x border-v3-linha bg-v3-superficie touch-none print:hidden"
    >
      <span aria-hidden="true" className="h-10 w-[3px] rounded-full bg-v3-linha-campo group-hover:bg-v3-texto-3" />
    </div>
  );
}

// ------------------------------------------------------------------ folhas (celular e tablet)

function FolhaDeBaixo({ aberta, aoAbrir, aoRecolher, children, recolhida }: { aberta: boolean; aoAbrir: () => void; aoRecolher: () => void; children: React.ReactNode; recolhida: React.ReactNode }) {
  const [altura, setAltura] = useState(66);
  const ref = usePrenderFoco<HTMLDivElement>(aberta, aoRecolher);
  const arrasto = useRef<number | null>(null);
  if (!aberta)
    return (
      <div className="fixed inset-x-0 bottom-0 z-30 rounded-t-[12px] border-t border-v3-linha bg-v3-fundo px-4 pt-1 shadow-v3-elevada print:hidden" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
        {recolhida}
        <span className="sr-only">
          <button type="button" onClick={aoAbrir}>
            Abrir a conversa
          </button>
        </span>
      </div>
    );
  return (
    <div className="fixed inset-0 z-40 print:hidden" role="dialog" aria-modal="true" aria-label="Conversa">
      <button type="button" tabIndex={-1} aria-label="Recolher a conversa" className="v3-veu absolute inset-0 cursor-default" onClick={aoRecolher} />
      <div
        ref={ref}
        className="v3-entra-baixo absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[12px] border-t border-v3-linha bg-v3-fundo shadow-v3-elevada"
        style={{ height: `${altura}dvh` }}
        onPointerMove={(e) => {
          if (arrasto.current === null) return;
          const vh = window.innerHeight;
          setAltura(Math.min(90, Math.max(40, ((vh - e.clientY) / vh) * 100)));
        }}
        onPointerUp={() => (arrasto.current = null)}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 z-10 h-6 cursor-row-resize touch-none"
          onPointerDown={(e) => {
            arrasto.current = e.clientY;
            (e.currentTarget.parentElement as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
        />
        {children}
      </div>
    </div>
  );
}

function FolhaLateral({ aoFechar, children }: { aoFechar: () => void; children: React.ReactNode }) {
  const ref = usePrenderFoco<HTMLDivElement>(true, aoFechar);
  return (
    <div className="fixed inset-0 z-40 print:hidden" role="dialog" aria-modal="true" aria-label="Conversa">
      <button type="button" tabIndex={-1} aria-label="Fechar a conversa" className="v3-veu absolute inset-0 cursor-default" onClick={aoFechar} />
      <div ref={ref} className="v3-entra-esquerda absolute inset-y-0 left-0 w-[min(400px,90vw)] border-r border-v3-linha shadow-v3-elevada">
        {children}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ a visão

interface Props {
  conversa?: Conversa;
  resultado?: ResultadoDeInvestigacao;
  paradaPedida?: Parada | null;
  area?: string | null;
  cenarioInicial?: CenarioId | null;
  aoTrocar?: (p: Parada) => void;
}

function Visao({ conversa, r, exemplo, aoVerExemplo, abrirDeInicio, paradaPedida, area, cenarioInicial, aoTrocar, prontaParaAbrir }: Omit<Props, "resultado"> & {
  r: ResultadoDeInvestigacao | null;
  exemplo: boolean;
  aoVerExemplo: () => void;
  abrirDeInicio: boolean;
  prontaParaAbrir: boolean;
}) {
  const largo = useMidia("(min-width: 1280px)");
  const desktop = useMidia("(min-width: 1024px)");
  const tablet = useMidia("(min-width: 768px)");
  const { conversaPct } = usePreferencias();
  const blocoInicial = area ? (AREA_PARA_BLOCO[area] ?? null) : null;
  const [parada, setParada] = useState<Parada>(() => paradaPedida ?? (blocoInicial ? "fundamentos" : cenarioInicial ? "futuros" : r && jaVisitou(r.id) ? "futuros" : "entender"));
  const [cenario, setCenario] = useState<CenarioId | null>(cenarioInicial ?? null);
  const [bloco, setBloco] = useState<BlocoFundamento | null>(blocoInicial);
  const [aberto, setAberto] = useState(abrirDeInicio && !!r);
  const [expandido, setExpandido] = useState(false);
  const [destaque, setDestaque] = useState<(Alvo & { n: number }) | null>(null);
  const [folha, setFolha] = useState(false);
  const { foco } = useChatDaAnalise();
  const container = useRef<HTMLDivElement>(null);
  const [topo, setTopo] = useState(0);
  const quemAbriu = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (paradaPedida) setParada(paradaPedida);
  }, [paradaPedida]);

  // a análise termina: o painel abre sozinho (uma vez)
  const jaAbriu = useRef(aberto);
  useEffect(() => {
    if (prontaParaAbrir && r && !jaAbriu.current) {
      jaAbriu.current = true;
      setAberto(true);
    }
  }, [prontaParaAbrir, r]);

  useEffect(() => {
    if (aberto && r) marcarVisita(r.id);
  }, [aberto, r]);

  // um trecho do painel virou citação: no celular, a folha sobe para a pessoa perguntar
  useEffect(() => {
    if (foco && foco.tipo !== "parada" && foco.tipo !== "cenario" && !desktop) setFolha(true);
  }, [foco, desktop]);

  const irPara = useCallback(
    (p: Parada) => {
      setParada(p);
      setCenario(null);
      setBloco(null);
      aoTrocar?.(p);
    },
    [aoTrocar],
  );
  const abrirPainel = useCallback(() => {
    quemAbriu.current = document.activeElement as HTMLElement | null;
    setAberto(true);
  }, []);
  const fecharPainel = useCallback(() => {
    setAberto(false);
    setExpandido(false);
    setFolha(false);
    requestAnimationFrame(() => quemAbriu.current?.focus?.());
  }, []);
  const abrirCenario = useCallback(
    (id: CenarioId) => {
      setParada("futuros");
      setCenario(id);
      if (!aberto) abrirPainel();
    },
    [aberto, abrirPainel],
  );
  const destacar = useCallback(
    (alvo: Alvo, n: number) => {
      if (!r) return;
      setDestaque({ ...alvo, n });
      if (alvo.tipo === "cenario" || alvo.tipo === "sinal") {
        setParada("futuros");
        setCenario(null);
      } else {
        // evidência: o cenário que a usa; sem cenário, as referências em Fundamentos
        const usa = r.cenarios.find((c) => [...c.favoraveis, ...c.contrarias].some((a) => a.evidencias?.includes(alvo.id)));
        if (usa) {
          setParada("futuros");
          setCenario(usa.id);
        } else {
          setParada("fundamentos");
          setCenario(null);
          setBloco("referencias");
        }
      }
      if (!aberto) abrirPainel();
      // celular: a análise rola até o item antes de a folha subir
      if (!desktop) {
        setFolha(false);
        window.setTimeout(() => setFolha(true), 450);
      }
    },
    [r, aberto, abrirPainel, desktop],
  );

  // pergunta nova apaga o destaque anterior
  const totalTurnos = conversa?.turnos.length ?? 0;
  useEffect(() => setDestaque(null), [totalTurnos]);

  const rotuloDaParada = cenario ? `Cenário ${cenario}` : (PARADAS.find((p) => p.id === parada)?.nome ?? "Entender");
  // barra superior: aberto esconde a barra e recolhe o menu; fechado mostra o chip "Análise · <parada>"
  useEffect(() => {
    definirPainel(r ? { aberto, rotulo: rotuloDaParada, reabrir: abrirPainel } : null);
  }, [r, aberto, rotuloDaParada, abrirPainel]);
  useEffect(() => () => definirPainel(null), []);

  // altura da área dividida: da posição dela até o fim da tela (a barra superior sai quando o painel abre)
  useLayoutEffect(() => {
    if (!aberto) return;
    const medir = () => {
      const t = Math.max(0, Math.round((container.current?.getBoundingClientRect().top ?? 0) + window.scrollY));
      setTopo((x) => (x === t ? x : t));
    };
    medir();
    const id = requestAnimationFrame(medir);
    window.addEventListener("resize", medir);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", medir);
    };
  });

  const visao: Visao = useMemo(
    () => ({ parada, cenario, bloco, irPara, abrirCenario, voltarFuturos: () => setCenario(null), destaque, destacar, painelAberto: aberto && !!r, abrirPainel, fecharPainel }),
    [parada, cenario, bloco, irPara, abrirCenario, destaque, destacar, aberto, r, abrirPainel, fecharPainel],
  );

  const conversaEm = (modo: ModoDaConversa) => (
    <ConversaDaInvestigacao
      conversa={conversa}
      r={r}
      modo={modo}
      exemplo={exemplo}
      aoVerExemplo={aoVerExemplo}
      aoAbrirFolha={() => setFolha(true)}
      aoRecolher={() => setFolha(false)}
    />
  );

  let corpo;
  if (!aberto || !r) corpo = conversaEm("pagina");
  else if (desktop) {
    const larguraConversa = largo ? `max(380px, ${conversaPct}%)` : "380px";
    corpo = (
      <div ref={container} className="flex w-full overflow-hidden print:block print:h-auto" style={{ height: `calc(100dvh - ${topo}px)` }} data-visao-dividida>
        {!expandido && (
          <div className="v3-transicao-largura h-full min-w-[380px] shrink-0 print:hidden" style={{ width: larguraConversa, maxWidth: "calc(100% - 569px)" }}>
            {conversaEm("coluna")}
          </div>
        )}
        {!expandido && largo && <Divisor pct={conversaPct} container={container} />}
        {!expandido && !largo && <div aria-hidden="true" className="w-px shrink-0 bg-v3-linha" />}
        <div className="v3-entra-direita h-full min-w-[560px] flex-1 print:min-w-0">
          <PainelDaAnalise expandido={expandido} aoExpandir={() => setExpandido((v) => !v)} aoFechar={fecharPainel} celular={false} exemplo={exemplo} />
        </div>
      </div>
    );
  } else {
    corpo = (
      <div ref={container} className="w-full" style={{ height: `calc(100dvh - ${topo}px)` }}>
        <div className={`h-full ${tablet ? "" : "pb-[150px]"}`}>
          <PainelDaAnalise expandido={false} aoExpandir={() => {}} aoFechar={fecharPainel} aoAbrirConversa={() => setFolha(true)} celular={!tablet} exemplo={exemplo} />
        </div>
        {tablet
          ? folha && <FolhaLateral aoFechar={() => setFolha(false)}>{conversaEm("coluna")}</FolhaLateral>
          : (
              <FolhaDeBaixo aberta={folha} aoAbrir={() => setFolha(true)} aoRecolher={() => setFolha(false)} recolhida={conversaEm("recolhida")}>
                {conversaEm("folha")}
              </FolhaDeBaixo>
            )}
      </div>
    );
  }

  return <CtxVisao.Provider value={visao}>{corpo}</CtxVisao.Provider>;
}

/** Decide de onde vêm a conversa e o resultado, e monta os provedores. */
export function VisaoDaInvestigacao({ conversa: conversaDada, resultado, paradaPedida, area, cenarioInicial, aoTrocar }: Props) {
  const conversas = useConversas();
  const conversa = conversaDada ?? (resultado ? conversas.find((c) => c.investigacaoId === resultado.id && c.canal !== "analise") ?? conversas.find((c) => c.investigacaoId === resultado.id) : undefined);
  const primeiro = conversa && conversa.canal !== "analise" ? conversa.turnos[0] : undefined;
  const idDoResultado = resultado ? undefined : primeiro?.resposta.tipo === "analise" ? primeiro.resposta.investigacaoId : undefined;
  const carregado = useInvestigacao(idDoResultado ?? "__sem-investigacao__");
  const [exemplo, setExemplo] = useState<ResultadoDeInvestigacao | null>(null);
  const r = resultado ?? (idDoResultado && carregado.tipo === "pronto" ? carregado.r : null) ?? exemplo;
  const prontos = !!resultado || (primeiro?.resposta.tipo === "analise" && primeiro.resposta.cenarios === "prontos") || !!exemplo;
  // "Ver a análise de exemplo" (P2): o exemplo da prévia, carregado só nesse clique e marcado como exemplo
  const verExemplo = useCallback(() => {
    void import("../../../previa/investigacao-exemplo").then(({ INVESTIGACAO_EXEMPLO }) => setExemplo(INVESTIGACAO_EXEMPLO));
  }, []);
  const visao = (
    <Visao
      key={r?.id ?? "sem-resultado"}
      conversa={conversa}
      r={r}
      exemplo={!!exemplo && !resultado && !idDoResultado}
      aoVerExemplo={verExemplo}
      abrirDeInicio={!!resultado || !!exemplo}
      prontaParaAbrir={prontos}
      paradaPedida={paradaPedida}
      area={area}
      cenarioInicial={cenarioInicial}
      aoTrocar={aoTrocar}
    />
  );
  return <ProvedorDoChat>{r ? <ProvedorDoResultado r={r}>{visao}</ProvedorDoResultado> : visao}</ProvedorDoChat>;
}

/** A rota da investigação (e a da exploração do cenário) abre a mesma visão conversa + painel (spec §14.6). */
export function AnaliseDaInvestigacao({
  r,
  paradaPedida,
  area,
  aoTrocar,
  cenarioInicial,
}: {
  r: ResultadoDeInvestigacao;
  paradaPedida: Parada | null;
  area?: string | null;
  aoTrocar?: (p: Parada) => void;
  cenarioInicial?: CenarioId | null;
}) {
  return <VisaoDaInvestigacao resultado={r} paradaPedida={paradaPedida} area={area} aoTrocar={aoTrocar} cenarioInicial={cenarioInicial} />;
}
