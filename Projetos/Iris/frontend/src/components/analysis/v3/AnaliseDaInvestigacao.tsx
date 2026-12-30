/**
 * A área de trabalho da investigação (direção v4, Paulo 03/12/2026; design-system-v3 §18). A ANÁLISE é a área principal
 * e a CONVERSA a acompanha; as duas apontam uma para a outra ([n] da conversa leva ao trecho da análise; um trecho da
 * análise vira citação na conversa). Serve a três rotas:
 *   - /app/conversas/:id (depois de "Gerar análise prospectiva": o progresso aparece na conversa; quando a análise fica
 *     pronta, ela aparece sozinha na área principal ou na aba Análise);
 *   - /app/investigacoes/:id (?parada= e ?area= rolam a leitura contínua até a âncora certa);
 *   - /app/investigacoes/:id/cenarios/:cenario (a análise já no cenário).
 *
 * Proporções:
 *   - ≥ 1024: conversa à esquerda (25–45%, padrão 32%, mín. 320) · divisor (16 px de toque, 1 px visível; ←/→ ±5,
 *     Home/End, duplo clique volta ao padrão; largura salva) · análise à direita (mín. 520). A barra superior sai e o menu
 *     recolhe. (Paulo, 04/12/2026: a análise fica na direita.)
 *   - < 1024 (celular e tablet): área de trabalho em tela cheia com o controle segmentado "Conversa | Análise" (a análise
 *     também à direita), fixo no topo. As duas ficam montadas (o histórico, o texto digitado e a rolagem sobrevivem à troca).
 */
import { FileText, Loader2, MessageSquare } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as ME, type PointerEvent as PE, type RefObject } from "react";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { CenarioId } from "../../../types/cenario";
import type { Conversa } from "../../../types/conversa";
import { useMidia } from "../../../hooks/useMidia";
import { ajustarConversa, CONVERSA, usePreferencias } from "../../../store/preferencias";
import { definirAreaCheia, definirPainel } from "../../../store/interface";
import { ProvedorDoResultado, useResultado } from "../investigacao/contexto";
import { useInvestigacao, type EstadoDaInvestigacao } from "../investigacao/hooks/useInvestigacao";
import { useConversas } from "../conversa/historico";
import { ProvedorDoChat, useChatDaAnalise } from "./chatContexto";
import { ConversaDaInvestigacao, type ModoDaConversa } from "./ConversaDaInvestigacao";
import { retomar, useEtapas } from "../conversa/motor";
import { AnaliseEmPreparo, PainelDaAnalise } from "./PainelDaAnalise";
import { PARADAS, type Parada } from "./prospectiva";
import type { BlocoFundamento } from "./ParadaFundamentos";
import { CtxVisao, type Alvo, type Citado, type Visao } from "./visao";
import { IndicadorDeslizante, useIndicadorDeslizante } from "../../ui/indicador-deslizante";

const DATA = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
export const dataCurtaDaAnalise = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : DATA.format(d).replace(/ de /g, " ");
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
      className="fixed z-40 flex -translate-x-1/2 -translate-y-full rounded-[10px] bg-v3-primario text-v3-sobre-primario shadow-v3-elevada print:hidden"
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

const AREA_PARA_BLOCO: Record<string, BlocoFundamento> = { relacoes: "sistema", timeline: "contexto", tempo: "contexto", cenarios: "contexto", evidencias: "referencias", fontes: "referencias" };

// ------------------------------------------------------------------ divisor (role="separator")

/**
 * O divisor entre a conversa (esquerda) e a análise (direita). O valor é a largura da conversa em %: as setas movem o
 * divisor para o lado da seta (→ alarga a conversa, ← estreita), Home/End vão ao mínimo/máximo da conversa, o duplo
 * clique volta ao padrão e a largura fica salva. A área de toque tem 16 px; o fio visível, 1 px.
 */
function Divisor({ pct, container }: { pct: number; container: RefObject<HTMLDivElement | null> }) {
  const arrastando = useRef(false);
  const mover = (e: PE) => {
    if (!arrastando.current || !container.current) return;
    const caixa = container.current.getBoundingClientRect();
    ajustarConversa(((e.clientX - caixa.left) / caixa.width) * 100, false);
  };
  const teclado = (e: KeyboardEvent) => {
    const novo = e.key === "ArrowRight" ? pct + 5 : e.key === "ArrowLeft" ? pct - 5 : e.key === "Home" ? CONVERSA.min : e.key === "End" ? CONVERSA.max : null;
    if (novo === null) return;
    e.preventDefault();
    ajustarConversa(novo);
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Largura da conversa"
      aria-controls="area-conversa"
      aria-valuenow={pct}
      aria-valuemin={CONVERSA.min}
      aria-valuemax={CONVERSA.max}
      aria-valuetext={`Conversa com ${pct}% da largura`}
      title="Arraste ou use as setas para mudar a largura da conversa. Duplo clique volta ao padrão."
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
      className="group relative -mx-2 flex w-4 shrink-0 cursor-col-resize items-center justify-center touch-none focus-visible:-outline-offset-2 print:hidden"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-v3-linha group-hover:bg-v3-linha-campo" />
      <span aria-hidden="true" className="relative h-9 w-1.5 rounded-full border border-v3-linha-forte bg-v3-elevada group-hover:border-v3-texto-3" />
    </div>
  );
}

// ------------------------------------------------------------------ controle segmentado (celular e tablet)

type Aba = "analise" | "conversa";

/** "Conversa | Análise" (a análise à direita, como no desktop): fixo no topo da área de trabalho; setas trocam; um ponto avisa a análise que ficou pronta. */
function ControleDaArea({ aba, aoTrocar, analisePronta, preparando, novidade }: { aba: Aba; aoTrocar: (a: Aba) => void; analisePronta: boolean; preparando: boolean; novidade: Aba | null }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const abas: { id: Aba; nome: string; icone: React.ReactNode; apoio?: string }[] = [
    { id: "conversa", nome: "Conversa", icone: <MessageSquare size={17} aria-hidden="true" /> },
    { id: "analise", nome: "Análise", icone: <FileText size={17} aria-hidden="true" />, apoio: preparando ? "sendo criada" : !analisePronta ? "ainda não existe" : undefined },
  ];
  const teclado = (e: KeyboardEvent, i: number) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const alvo = e.key === "Home" ? 0 : e.key === "End" ? 1 : (i + 1) % 2;
    aoTrocar(abas[alvo].id);
    refs.current[alvo]?.focus();
  };
  const trilho = useIndicadorDeslizante<HTMLDivElement>(aba);
  return (
    <div ref={trilho} role="tablist" aria-label="Área de trabalho" className="v3-segmentado-area grid min-w-0 flex-1 grid-cols-2">
      <IndicadorDeslizante />
      {abas.map((a, i) => {
        const sel = a.id === aba;
        return (
          <button
            key={a.id}
            ref={(el) => void (refs.current[i] = el)}
            type="button"
            role="tab"
            id={`aba-${a.id}`}
            aria-selected={sel}
            aria-controls={`area-${a.id}`}
            tabIndex={sel ? 0 : -1}
            onClick={() => aoTrocar(a.id)}
            onKeyDown={(e) => teclado(e, i)}
            className="relative flex min-h-11 items-center justify-center gap-2 px-3 v3-legenda font-semibold"
          >
            {a.icone}
            {a.nome}
            {a.apoio && <span className="sr-only">({a.apoio})</span>}
            {a.id === "analise" && preparando && <Loader2 size={14} aria-hidden="true" className="v3-gira text-v3-acao" />}
            {novidade === a.id && !sel && (
              <span className="absolute top-2 right-3 size-2 rounded-full bg-v3-acao">
                <span className="sr-only">novidade</span>
              </span>
            )}
          </button>
        );
      })}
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
}

function Visao({ conversa, r, exemplo, aoVerExemplo, abrirDeInicio, paradaPedida, area, cenarioInicial, prontaParaAbrir, textoGuardado, carga }: Omit<Props, "resultado"> & {
  textoGuardado: [string, (v: string) => void];
  /** Como está a análise do servidor que a primeira resposta abriu (quando ainda não está pronta). */
  carga?: Exclude<EstadoDaInvestigacao, { tipo: "pronto" }>;
  r: ResultadoDeInvestigacao | null;
  exemplo: boolean;
  aoVerExemplo: () => void;
  abrirDeInicio: boolean;
  prontaParaAbrir: boolean;
}) {
  const desktop = useMidia("(min-width: 1024px)");
  const { conversaPct } = usePreferencias();
  const blocoInicial = area ? (AREA_PARA_BLOCO[area] ?? null) : null;
  const paradaInicial: Parada | null = paradaPedida ?? (blocoInicial ? "fundamentos" : cenarioInicial ? "futuros" : null);
  const [parada, setParada] = useState<Parada>(paradaInicial ?? "entender");
  const [rolarPara, setRolarPara] = useState<Visao["rolarPara"]>(paradaInicial && paradaInicial !== "entender" ? { parada: paradaInicial, vez: 1 } : null);
  const [cenario, setCenario] = useState<CenarioId | null>(cenarioInicial ?? null);
  const [bloco, setBloco] = useState<BlocoFundamento | null>(blocoInicial);
  const [aberto, setAberto] = useState(abrirDeInicio && !!r);
  const [expandido, setExpandido] = useState(false);
  const [destaque, setDestaque] = useState<(Alvo & Citado) | null>(null);
  const [aba, setAba] = useState<Aba>(abrirDeInicio && r ? "analise" : "conversa");
  const [novidade, setNovidade] = useState<Aba | null>(null);
  const { foco } = useChatDaAnalise();
  const container = useRef<HTMLDivElement>(null);
  const [topo, setTopo] = useState(0);
  const quemAbriu = useRef<HTMLElement | null>(null);
  const [lugarDasAcoes, setLugarDasAcoes] = useState<HTMLElement | null>(null);

  // a análise está sendo criada (a primeira pergunta da conversa ainda roda pelo método)
  const primeiro = conversa && conversa.canal !== "analise" ? conversa.turnos[0] : undefined;
  const { processando } = useEtapas(primeiro?.id ?? "");
  const preparando = !r && (processando || primeiro?.resposta.tipo === "processando");

  const trocarAba = useCallback((a: Aba) => {
    setAba(a);
    setNovidade((n) => (n === a ? null : n));
  }, []);

  useEffect(() => {
    if (!paradaPedida) return;
    setParada(paradaPedida);
    setRolarPara((x) => ({ parada: paradaPedida, vez: (x?.vez ?? 0) + 1 }));
  }, [paradaPedida]);

  // a análise termina: aparece sozinha na área principal (desktop) ou na aba Análise (celular), uma vez
  const jaAbriu = useRef(aberto);
  useEffect(() => {
    if (prontaParaAbrir && r && !jaAbriu.current) {
      jaAbriu.current = true;
      setAberto(true);
      setAba("analise");
      setNovidade(null);
    }
  }, [prontaParaAbrir, r]);

  // um trecho da análise virou citação: no celular, vai para a Conversa, onde está o campo
  useEffect(() => {
    if (foco && foco.tipo !== "parada" && foco.tipo !== "cenario" && !desktop) trocarAba("conversa");
  }, [foco, desktop, trocarAba]);

  // resposta nova da Iris enquanto a pessoa lê a análise (celular): um ponto na aba Conversa
  const ultimo = conversa?.turnos.at(-1);
  const respostaDoUltimo = ultimo?.resposta.tipo;
  const vistaAntes = useRef(respostaDoUltimo);
  useEffect(() => {
    if (vistaAntes.current === respostaDoUltimo) return;
    vistaAntes.current = respostaDoUltimo;
    if (respostaDoUltimo && respostaDoUltimo !== "processando" && aba === "analise" && !desktop) setNovidade("conversa");
  }, [respostaDoUltimo, aba, desktop]);

  const abrirPainel = useCallback(() => {
    quemAbriu.current = document.activeElement as HTMLElement | null;
    setAberto(true);
    setAba("analise");
  }, []);
  const fecharPainel = useCallback(() => {
    setAberto(false);
    setExpandido(false);
    requestAnimationFrame(() => quemAbriu.current?.focus?.());
  }, []);
  const abrirCenario = useCallback(
    (id: CenarioId) => {
      setParada("futuros");
      setCenario(id);
      if (!aberto) abrirPainel();
      setAba("analise");
    },
    [aberto, abrirPainel],
  );
  const destacar = useCallback(
    (alvo: Alvo, n?: number) => {
      if (!r) return;
      setDestaque({ ...alvo, n });
      if (alvo.tipo === "cenario") {
        setParada("futuros");
        setCenario(null);
      } else if (alvo.tipo === "sinal") {
        setParada("fundamentos");
        setCenario(null);
        setBloco("indicadores");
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
      // celular: a referência leva à aba Análise, já no item citado
      setAba("analise");
    },
    [r, aberto, abrirPainel],
  );

  // pergunta nova apaga o destaque anterior
  const totalTurnos = conversa?.turnos.length ?? 0;
  useEffect(() => setDestaque(null), [totalTurnos]);

  const dividida = desktop && ((aberto && !!r) || preparando);
  const rotuloDaParada = cenario ? `Cenário ${cenario}` : (PARADAS.find((p) => p.id === parada)?.nome ?? "Entender");
  // barra superior (desktop): com a análise na tela, a barra sai e o menu recolhe; fechada, o chip "Análise · <seção>"
  // reabre. No celular e no tablet a barra fica (menu e tema) e a área de trabalho tem o seu controle segmentado.
  useEffect(() => {
    definirPainel(desktop && (r || preparando) ? { aberto: dividida, rotulo: rotuloDaParada, reabrir: abrirPainel } : null);
  }, [desktop, r, preparando, dividida, rotuloDaParada, abrirPainel]);
  useEffect(() => () => definirPainel(null), []);

  const estreita = !desktop;
  const comArea = dividida || estreita;
  useEffect(() => {
    definirAreaCheia(estreita);
    return () => definirAreaCheia(false);
  }, [estreita]);
  // altura da área de trabalho: da posição dela até o fim da tela visível (o teclado virtual encolhe o dvh)
  useLayoutEffect(() => {
    if (!comArea) return;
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

  const marcarParada = useCallback((p: Parada) => setParada((x) => (x === p ? x : p)), []);
  const visao: Visao = useMemo(
    () => ({ parada, rolarPara, marcarParada, cenario, bloco, abrirCenario, voltarFuturos: () => setCenario(null), destaque, destacar, painelAberto: r ? (estreita ? aba === "analise" : aberto) : false, abrirPainel, fecharPainel }),
    [parada, rolarPara, marcarParada, cenario, bloco, abrirCenario, destaque, destacar, aberto, r, abrirPainel, fecharPainel, estreita, aba],
  );

  const conversaEm = (modo: ModoDaConversa) => <ConversaDaInvestigacao conversa={conversa} r={r} modo={modo} exemplo={exemplo} aoVerExemplo={aoVerExemplo} textoGuardado={textoGuardado} carga={carga} />;
  const analise = r ? (
    <PainelDaAnalise expandido={expandido} aoExpandir={() => setExpandido((v) => !v)} aoFechar={fecharPainel} estreito={estreita} lugarDasAcoes={lugarDasAcoes} exemplo={exemplo} />
  ) : (
    <AnaliseEmPreparo conversa={conversa} preparando={preparando} aoIrParaConversa={estreita ? () => trocarAba("conversa") : undefined} />
  );

  let corpo;
  if (estreita) {
    corpo = (
      <div ref={container} className="flex w-full flex-col overflow-hidden print:block print:h-auto! print:overflow-visible" style={{ height: `calc(100dvh - ${topo}px)` }} data-area-de-trabalho="estreita">
        <div className="flex shrink-0 items-center gap-1.5 border-b border-v3-linha bg-v3-fundo px-4 py-1.5 print:hidden" style={{ paddingLeft: "max(1rem, env(safe-area-inset-left))", paddingRight: "max(1rem, env(safe-area-inset-right))" }}>
          <ControleDaArea aba={aba} aoTrocar={trocarAba} analisePronta={!!r} preparando={preparando} novidade={novidade} />
          {r && aba === "analise" && <div ref={setLugarDasAcoes} className="-mr-2 shrink-0" />}
        </div>
        <div id="area-conversa" role="tabpanel" aria-labelledby="aba-conversa" hidden={aba !== "conversa"} className="min-h-0 flex-1 print:hidden">
          {conversaEm("aba")}
        </div>
        <div id="area-analise" role="tabpanel" aria-labelledby="aba-analise" hidden={aba !== "analise"} className="min-h-0 flex-1 print:block!">
          {analise}
        </div>
      </div>
    );
  } else if (!dividida) corpo = conversaEm("pagina");
  else {
    const larguraConversa = `clamp(320px, ${conversaPct}%, calc(100% - 520px))`;
    corpo = (
      <div ref={container} className="flex w-full overflow-hidden print:block print:h-auto! print:overflow-visible" style={{ height: `calc(100dvh - ${topo}px)` }} data-visao-dividida>
        {!expandido && (
          <aside id="area-conversa" aria-label="Conversa" className="v3-transicao-largura h-full shrink-0 border-r border-v3-linha bg-v3-superficie print:hidden" style={{ width: larguraConversa }}>
            {conversaEm("coluna")}
          </aside>
        )}
        {!expandido && <Divisor pct={conversaPct} container={container} />}
        <div className="v3-entra h-full min-w-[520px] flex-1 print:h-auto print:min-w-0">{analise}</div>
      </div>
    );
  }

  return <CtxVisao.Provider value={visao}>{corpo}</CtxVisao.Provider>;
}

/** Decide de onde vêm a conversa e o resultado, e monta os provedores. */
export function VisaoDaInvestigacao({ conversa: conversaDada, resultado, paradaPedida, area, cenarioInicial }: Props) {
  const conversas = useConversas();
  const conversa = conversaDada ?? (resultado ? conversas.find((c) => c.investigacaoId === resultado.id && c.canal !== "analise") ?? conversas.find((c) => c.investigacaoId === resultado.id) : undefined);
  const primeiro = conversa && conversa.canal !== "analise" ? conversa.turnos[0] : undefined;
  // a página foi fechada no meio da criação: a análise seguiu no servidor, e a conversa a encontra pelo id
  const idDaConversa = conversa?.id;
  useEffect(() => {
    if (idDaConversa) retomar(idDaConversa);
  }, [idDaConversa]);
  const idDoResultado = resultado ? undefined : primeiro?.resposta.tipo === "analise" ? primeiro.resposta.investigacaoId : undefined;
  const carregado = useInvestigacao(idDoResultado ?? null);
  const [exemplo, setExemplo] = useState<ResultadoDeInvestigacao | null>(null);
  const r = resultado ?? (idDoResultado && carregado.tipo === "pronto" ? carregado.r : null) ?? exemplo;
  const prontos = !!resultado || (primeiro?.resposta.tipo === "analise" && primeiro.resposta.cenarios === "prontos") || !!exemplo;
  // "Ver a análise de exemplo" (P2): o exemplo da prévia, carregado só nesse clique e marcado como exemplo
  const verExemplo = useCallback(() => {
    void import("../../../previa/investigacao-exemplo").then(({ INVESTIGACAO_EXEMPLO }) => setExemplo(INVESTIGACAO_EXEMPLO));
  }, []);
  // fica aqui, acima da Visao (que é remontada quando o resultado chega): o texto digitado durante a criação continua no campo
  const textoGuardado = useState("");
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
      textoGuardado={textoGuardado}
      carga={idDoResultado && carregado.tipo !== "pronto" ? carregado : undefined}
    />
  );
  return <ProvedorDoChat>{r ? <ProvedorDoResultado r={r}>{visao}</ProvedorDoResultado> : visao}</ProvedorDoChat>;
}

/** A rota da investigação (e a da exploração do cenário) abre a mesma visão conversa + painel (spec §14.6). */
export function AnaliseDaInvestigacao({
  r,
  paradaPedida,
  area,
  cenarioInicial,
}: {
  r: ResultadoDeInvestigacao;
  paradaPedida: Parada | null;
  area?: string | null;
  cenarioInicial?: CenarioId | null;
}) {
  return <VisaoDaInvestigacao resultado={r} paradaPedida={paradaPedida} area={area} cenarioInicial={cenarioInicial} />;
}
