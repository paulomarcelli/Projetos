/**
 * A análise como LEITURA CONTÍNUA (direção v4, Paulo 03/12/2026; design-system-v3 §18.3). A barra de paradas (tablist
 * Entender / Futuros / Fundamentos) saiu: as três viram seções de uma só rolagem vertical, com títulos claros e âncoras
 * (#secao-entender, #secao-futuros, #secao-fundamentos). `?parada=` e as referências da conversa rolam até a âncora.
 *
 * Barra do topo (fixa dentro da área): "Análise" + a seção à vista (só informação, não navega) · Como foi feita? ·
 * Imprimir/PDF · no desktop, Expandir (esconde a conversa) e Fechar (volta a conversa para o centro).
 * O cenário aberto (exploração em módulos) ocupa a mesma área, com "← Futuros" para voltar.
 */
import { FileText, Maximize2, MessageSquare, Minimize2, Printer, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { PREVIA } from "../../../config/env";
import type { Conversa } from "../../../types/conversa";
import { useResultado } from "../investigacao/contexto";
import { PainelContextual } from "../investigacao/PainelContextual";
import { rolarAte } from "../../../utils/movimento";
import { useEtapas } from "../conversa/motor";
import { BarraDoTrecho, dataCurtaDaAnalise } from "./AnaliseDaInvestigacao";
import { BotaoPolicyBrief } from "../exportacao/BotaoPolicyBrief";
import { ModulosDoCenario } from "./ExploracaoDoCenario";
import { PainelMetodo } from "./pecas";
import { MapaDaAnalise, ParadaEntender, ParadaFundamentos, ParadaFuturos } from "./paradas";
import { etapasDoProgresso, PipelineDoMetodo } from "./progresso";
import { PARADAS, type Parada } from "./prospectiva";
import { useVisao } from "./visao";
import { AvisoDeIA } from "./avisoDeIA";

/** Títulos das seções da leitura contínua: o nome da antiga parada abre o título, para quem chega por ?parada=. */
export const SECOES: Record<Parada, { titulo: string; apoio: string }> = {
  entender: { titulo: "Entender: o que está em jogo", apoio: "A conclusão, a conjuntura e os atores, e o que isso muda no futuro." },
  futuros: { titulo: "Futuros possíveis: cenários (contrafactuais)", apoio: "O que decide o rumo, o que acontece se as tendências continuarem e o que acontece se algo romper." },
  fundamentos: { titulo: "Fundamentos: por que estes futuros", apoio: "O mapa de relações, o contexto, os atores, os fatores de mudança, os sinais e as fontes. Abra só o que quiser conferir." },
};

/**
 * Hierarquia da leitura (Paulo, 04/12/2026: "intuitiva, explicativa, não poluída"; FutuRI Lab, 04/12/2026):
 *   nível 1 · a pergunta (h1);
 *   nível 2 · cada parte abre com o título grande e a frase do que ela responde (o número no círculo saiu: a ordem
 *             já se lê pela rolagem, e o círculo competia com o título);
 *   nível 3 · os blocos dentro dela (h3, 20 px);
 *   nível 4 · os itens (texto de leitura), com tipo e evidência numa linha discreta embaixo.
 */
function Secao({ id, numero, children }: { id: Parada; numero: number; children: ReactNode }) {
  const s = SECOES[id];
  return (
    <section id={`secao-${id}`} aria-labelledby={`titulo-${id}`} data-parada={id} className={`scroll-mt-4 ${numero > 1 ? "border-t border-v3-linha pt-10 sm:pt-12" : ""}`}>
      <header className="mb-6 flex flex-col gap-2">
        <h2 id={`titulo-${id}`} className="m-0 hz-titulo-secao text-v3-texto">
          {s.titulo}
        </h2>
        <p className="m-0 max-w-[62ch] v3-corpo text-v3-texto-2">{s.apoio}</p>
      </header>
      {children}
    </section>
  );
}

/**
 * Lugar reservado na barra da análise para "Exportar policy brief" (FutuRI Lab, 04/12/2026). O botão da Karol
 * (`BotaoPolicyBrief`, branch iris/v4-policy-brief) entra aqui como filho, no merge:
 *   <SlotExportarPolicyBrief><BotaoPolicyBrief /></SlotExportarPolicyBrief>
 * Sem filho, o lugar não ocupa espaço (`empty:hidden`). Posição: depois de "Como foi feita?" e antes do "PDF".
 * Especificação (design-system-v3 §21.4): botão quieto da barra (como o "PDF"), ícone 17 px + texto a partir de xl
 * (antes disso, só o ícone, com aria-label "Exportar policy brief"). Nada de cor de ação cheia.
 */
export function SlotExportarPolicyBrief({ children }: { children?: ReactNode }) {
  return (
    <div data-slot="exportar-policy-brief" className="flex shrink-0 items-center empty:hidden print:hidden">
      {children}
    </div>
  );
}

function BotaoDaBarra({ rotulo, onClick, children, pressionado, texto }: { rotulo: string; onClick: () => void; children: ReactNode; pressionado?: boolean; texto?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={rotulo}
      aria-pressed={pressionado}
      title={rotulo}
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-2 v3-legenda text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto"
    >
      {children}
      {texto && <span className="max-xl:sr-only">{texto}</span>}
    </button>
  );
}

export function PainelDaAnalise({
  expandido,
  aoExpandir,
  aoFechar,
  estreito,
  exemplo = false,
  exportar,
}: {
  expandido: boolean;
  aoExpandir: () => void;
  aoFechar: () => void;
  /** Celular e tablet: a análise é uma aba da área de trabalho (sem Expandir nem Fechar). */
  estreito: boolean;
  /** A análise de exemplo da prévia aberta a partir do P2 (não responde à pergunta da pessoa). */
  exemplo?: boolean;
  /** O botão "Exportar policy brief" (a Karol implementa); vai para o lugar reservado na barra. */
  exportar?: ReactNode;
}) {
  const { r } = useResultado();
  const visao = useVisao()!;
  const [metodo, setMetodo] = useState(false);
  const [imprimindo, setImprimindo] = useState(false);
  const conteudo = useRef<HTMLDivElement>(null);
  const corpo = useRef<HTMLDivElement>(null);

  // pedido de rolagem (link, ?parada=): leva a seção ao topo da área
  useEffect(() => {
    if (!visao.rolarPara || visao.cenario || visao.destaque) return;
    const p = visao.rolarPara.parada;
    const id = requestAnimationFrame(() => {
      const el = conteudo.current?.querySelector<HTMLElement>(`#secao-${p}`);
      if (p === "entender" || !el) conteudo.current?.scrollTo?.({ top: 0 });
      else rolarAte(el);
    });
    return () => cancelAnimationFrame(id);
  }, [visao.rolarPara, visao.cenario]); // eslint-disable-line react-hooks/exhaustive-deps

  // abrir um cenário: topo da área; voltar dele: a seção Futuros
  const cenarioAntes = useRef(visao.cenario);
  useEffect(() => {
    if (cenarioAntes.current === visao.cenario) return;
    const saiu = !!cenarioAntes.current && !visao.cenario;
    cenarioAntes.current = visao.cenario;
    if (visao.destaque) return;
    if (saiu) requestAnimationFrame(() => rolarAte(conteudo.current?.querySelector<HTMLElement>("#secao-futuros"), { suave: false }));
    else conteudo.current?.scrollTo?.({ top: 0 });
  }, [visao.cenario, visao.destaque]);

  // a seção à vista (para o rótulo da barra e o contexto da conversa)
  useEffect(() => {
    const raiz = conteudo.current;
    if (!raiz || visao.cenario || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entradas) => {
        const vistas = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const p = vistas[0]?.target.getAttribute("data-parada") as Parada | null;
        if (p) visao.marcarParada(p);
      },
      { root: raiz, rootMargin: "0px 0px -65% 0px" },
    );
    raiz.querySelectorAll("[data-parada]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [visao.cenario, visao.marcarParada]); // eslint-disable-line react-hooks/exhaustive-deps

  // referência citada: rola até o item destacado
  useEffect(() => {
    if (!visao.destaque) return;
    const id = requestAnimationFrame(() => {
      const el = conteudo.current?.querySelector<HTMLElement>("[data-citado]");
      rolarAte(el, { bloco: estreito ? "start" : "center" });
    });
    return () => cancelAnimationFrame(id);
  }, [visao.destaque, visao.cenario, estreito]);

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

  const secaoAtual = visao.cenario ? `Cenário ${visao.cenario}` : (PARADAS.find((p) => p.id === visao.parada)?.nome ?? "Entender");

  return (
    <section
      aria-label="Análise"
      className="flex h-full min-h-0 min-w-0 flex-col bg-v3-fundo print:h-auto"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented && !metodo && !estreito) {
          e.stopPropagation();
          aoFechar();
        }
      }}
    >
      <header className={`flex shrink-0 items-center gap-1 border-b border-v3-linha bg-v3-fundo px-3 sm:px-5 print:hidden ${estreito ? "min-h-11" : "min-h-14"}`}>
        <p className="m-0 flex min-w-0 flex-1 items-center gap-2 v3-legenda">
          {estreito ? (
            <span className="truncate font-medium text-v3-texto-2">
              <span className="sr-only">Análise, seção à vista: </span>
              {secaoAtual}
            </span>
          ) : (
            <>
              <FileText size={16} aria-hidden="true" className="shrink-0 text-v3-texto-3" />
              <span className="shrink-0 font-semibold text-v3-texto">Análise</span>
              <span aria-hidden="true" className="text-v3-texto-3">/</span>
              <span className="truncate text-v3-texto-2">{secaoAtual}</span>
            </>
          )}
          {/* o selo "exemplo" saiu da barra: a faixa da prévia (topo) e o aviso sob a pergunta já dizem isso */}
        </p>
        <button type="button" className="min-h-11 shrink-0 rounded-[10px] px-2.5 v3-link v3-legenda hover:bg-v3-recuo" aria-haspopup="dialog" onClick={() => setMetodo(true)}>
          Como foi feita?
        </button>
        <SlotExportarPolicyBrief>{exportar ?? <BotaoPolicyBrief />}</SlotExportarPolicyBrief>
        <BotaoDaBarra rotulo="Imprimir ou salvar a análise em PDF" onClick={() => window.print()} texto="PDF">
          <Printer size={17} aria-hidden="true" />
        </BotaoDaBarra>
        {!estreito && (
          <BotaoDaBarra rotulo={expandido ? "Mostrar conversa" : "Expandir a análise"} onClick={aoExpandir} pressionado={expandido}>
            {expandido ? <Minimize2 size={17} aria-hidden="true" /> : <Maximize2 size={17} aria-hidden="true" />}
          </BotaoDaBarra>
        )}
        {!estreito && (
          <BotaoDaBarra rotulo="Fechar a análise" onClick={aoFechar}>
            <X size={19} aria-hidden="true" />
          </BotaoDaBarra>
        )}
      </header>

      <div ref={conteudo} id="painel-conteudo" data-rolagem-analise tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none print:overflow-visible">
        <div ref={corpo} className="mx-auto w-full max-w-[920px] px-4 pt-6 sm:px-8 sm:pt-8" style={{ paddingBottom: "max(6rem, env(safe-area-inset-bottom))" }}>
          {visao.cenario && !imprimindo ? (
            <div key={visao.cenario} className="v3-entra">
              <ModulosDoCenario id={visao.cenario} />
              <AvisoDeIA className="mt-12" />
            </div>
          ) : (
            <div className="flex flex-col gap-12 sm:gap-14">
              <header className="flex flex-col gap-3">
                <p className="m-0 v3-legenda text-v3-texto-3">
                  Investigação prospectiva · horizonte {r.horizonte.inicio}–{r.horizonte.fim} · atualizada em {dataCurtaDaAnalise(r.atualizadoEm)}
                </p>
                <h1 tabIndex={-1} data-titulo-pagina className="m-0 v3-manchete text-v3-texto outline-none">
                  {r.pergunta}
                </h1>
                <p className="m-0 v3-legenda text-v3-texto-2">
                  Recorte: {r.escopo} · {r.fontes.length} fontes · {r.natureza.toLowerCase()}
                </p>
                <AvisoDeIA />
                {exemplo && <p className="m-0 w-fit rounded-[10px] bg-v3-atencao-suave px-3 py-2 v3-legenda text-v3-texto">Exemplo da prévia: esta análise não responde à sua pergunta.</p>}
              </header>
              <Secao id="entender" numero={1}>
                <ParadaEntender semConversa={estreito || expandido} />
              </Secao>
              <Secao id="futuros" numero={2}>
                <ParadaFuturos />
              </Secao>
              <Secao id="fundamentos" numero={3}>
                <div className="mb-10">
                  <MapaDaAnalise />
                </div>
                <ParadaFundamentos key={visao.bloco ?? "fundamentos"} inicial={visao.bloco} />
              </Secao>
            </div>
          )}
        </div>
      </div>
      <BarraDoTrecho alvo={corpo} />
      <PainelContextual />
      <PainelMetodo r={r} aberto={metodo} aoFechar={() => setMetodo(false)} />
    </section>
  );
}

/**
 * O lugar da análise enquanto ela não existe. Sendo criada: as 5 etapas do método em nós (o estado real do motor) e o
 * aviso de que ela aparece aqui sozinha. Sem análise (motor desligado, erro): o vazio honesto, sem resultado inventado.
 */
export function AnaliseEmPreparo({ conversa, preparando, aoIrParaConversa }: { conversa?: Conversa; preparando: boolean; aoIrParaConversa?: () => void }) {
  const primeiro = conversa && conversa.canal !== "analise" ? conversa.turnos[0] : undefined;
  const { etapas } = useEtapas(primeiro?.id ?? "");
  return (
    <section aria-label="Análise" className="flex h-full min-h-0 flex-col bg-v3-fundo">
      <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-v3-linha px-3 v3-legenda sm:px-5">
        <FileText size={16} aria-hidden="true" className="text-v3-texto-3" />
        <span className="font-semibold text-v3-texto">Análise</span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[920px] flex-col gap-8 px-4 pt-8 pb-24 sm:px-8">
          {preparando ? (
            <>
              <div className="flex flex-col gap-2">
                <p className="m-0 v3-rotulo text-v3-acao">Sendo criada</p>
                <h2 className="m-0 v3-titulo text-v3-texto">A análise aparece aqui quando ficar pronta</h2>
                <p className="m-0 max-w-[60ch] v3-corpo text-v3-texto-2">O progresso de cada etapa do método também está na conversa. Quando ela ficar pronta, você pergunta sobre ela ali.</p>
                {PREVIA && <p className="m-0 v3-legenda text-v3-texto-3">Demonstração: na prévia, o progresso é encenado com o exemplo, sem motor.</p>}
              </div>
              <PipelineDoMetodo itens={etapasDoProgresso(etapas, null, false)} />
              <div aria-hidden="true" className="flex flex-col gap-3">
                <span className="v3-esqueleto h-5 w-2/3" />
                <span className="v3-esqueleto h-4 w-full" />
                <span className="v3-esqueleto h-4 w-5/6" />
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <span className="v3-esqueleto h-28" />
                  <span className="v3-esqueleto h-28" />
                  <span className="v3-esqueleto h-28" />
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-start gap-3">
              <h2 className="m-0 v3-titulo text-v3-texto">Esta conversa ainda não tem análise</h2>
              <p className="m-0 max-w-[60ch] v3-corpo text-v3-texto-2">
                Quando o motor do método prospectivo gerar a análise, ela aparece aqui, com os futuros, as incertezas e as evidências. Nada é preenchido com dados de mentira.
              </p>
              {aoIrParaConversa && (
                <button type="button" className="v3-botao v3-botao-secundario" onClick={aoIrParaConversa}>
                  <MessageSquare size={18} aria-hidden="true" />
                  Ir para a conversa
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

