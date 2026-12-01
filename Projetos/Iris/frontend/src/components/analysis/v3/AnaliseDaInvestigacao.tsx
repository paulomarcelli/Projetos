/**
 * A tela de análise v3 (prioridade máxima do brief): cabeçalho editorial com a pergunta prospectiva, as 3 paradas
 * (Entender → Futuros → Fundamentos) e o chat contextual recolhível. Um só ProvedorDoResultado (o mesmo de antes, que o
 * mapa protegido usa) e o provedor do chat envolvem tudo.
 *
 * - A parada fica no endereço (?parada=); endereços antigos (?area=relacoes|timeline|evidencias) abrem Fundamentos no
 *   bloco certo.
 * - Primeira visita abre em Entender; as seguintes, em Futuros (spec §7).
 * - Na impressão, as três paradas saem juntas, com os blocos abertos.
 * - Selecionar um trecho mostra "Perguntar à Iris · Copiar com fonte".
 */
import { Printer } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type MouseEvent as ME } from "react";
import { flushSync } from "react-dom";
import { ROTAS } from "../../../config/rotas";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { useMidia } from "../../../hooks/useMidia";
import { chat } from "../../../store/interface";
import { usePreferencias } from "../../../store/preferencias";
import { useTrilha } from "../../../store/interface";
import { reduzirMovimento } from "../../../utils/movimento";
import { ProvedorDoResultado, useResultado } from "../investigacao/contexto";
import { PainelContextual } from "../investigacao/PainelContextual";
import { CabecalhoEditorial } from "../../v3/primitivos";
import { ProvedorDoChat, useChatDaAnalise } from "./chatContexto";
import { ChatContextual } from "./ChatContextual";
import { NavegacaoParadas } from "./pecas";
import { ParadaEntender, ParadaFundamentos, ParadaFuturos, type BlocoFundamento } from "./paradas";
import { PARADAS, type Parada } from "./prospectiva";

const DATA = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
export const dataCurtaDaAnalise = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : DATA.format(d).replace(/\./g, "");
};

/** Liga o chat na barra superior enquanto a análise está aberta. */
export function useChatNaPagina() {
  const { chatPadrao } = usePreferencias();
  const largo = useMidia("(min-width: 1280px)");
  useEffect(() => {
    chat.disponivel(true, chatPadrao && largo);
    return () => chat.disponivel(false);
    // só na montagem: a escolha de abrir é da pessoa depois disso
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** "Perguntar à Iris · Copiar com fonte" sobre o trecho selecionado (camada 3). */
export function BarraDoTrecho({ alvo }: { alvo: React.RefObject<HTMLElement | null> }) {
  const { r } = useResultado();
  const { focar } = useChatDaAnalise();
  const [sel, setSel] = useState<{ texto: string; x: number; y: number } | null>(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const el = alvo.current;
    if (!el) return;
    const ler = () => {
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
    window.addEventListener("scroll", limpar, { passive: true });
    return () => {
      el.removeEventListener("mouseup", ler);
      el.removeEventListener("keyup", ler);
      window.removeEventListener("scroll", limpar);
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
        className="px-3 py-2 v3-legenda font-medium"
        onClick={() => {
          focar({ tipo: "trecho", rotulo: sel.texto.length > 60 ? `${sel.texto.slice(0, 60)}…` : sel.texto });
          setSel(null);
        }}
      >
        Perguntar à Iris
      </button>
      <button type="button" className="border-l border-v3-sobre-primario/25 px-3 py-2 v3-legenda font-medium" onClick={copiar}>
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

const ROTULO_PARADA: Record<Parada, string> = { entender: "Entender", futuros: "Futuros", fundamentos: "Fundamentos" };

function Conteudo({ parada, aoEscolher, blocoInicial }: { parada: Parada; aoEscolher: (p: Parada) => void; blocoInicial: BlocoFundamento | null }) {
  const { r, selecao } = useResultado();
  const { definirBase } = useChatDaAnalise();
  const [imprimindo, setImprimindo] = useState(false);
  const corpo = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLDivElement>(null);
  useTrilha([{ rotulo: "Minhas investigações", para: ROTAS.investigacoes }, { rotulo: r.pergunta }]);
  useChatNaPagina();

  useEffect(() => {
    definirBase({ tipo: "parada", rotulo: ROTULO_PARADA[parada] });
  }, [parada, definirBase]);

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

  const irPara = useCallback(
    (p: Parada) => {
      aoEscolher(p);
      // volta ao começo das paradas, sem animação quando o movimento é reduzido
      requestAnimationFrame(() => titulo.current?.scrollIntoView?.({ behavior: reduzirMovimento() ? "auto" : "smooth", block: "start" }));
    },
    [aoEscolher],
  );

  const paradas = imprimindo ? PARADAS.map((p) => p.id) : [parada];
  return (
    <article className={`flex flex-col gap-8 pb-24 transition-[margin] duration-300 md:pb-0 ${selecao ? "lg:mr-[400px] print:mr-0" : ""}`}>
      <CabecalhoEditorial
        manchete
        rotulo={`Investigação prospectiva · horizonte ${r.horizonte.fim} · atualizada em ${dataCurtaDaAnalise(r.atualizadoEm)}`}
        titulo={r.pergunta}
        acoes={
          <button type="button" className="v3-botao v3-botao-fantasma v3-botao-pequeno print:hidden" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            Imprimir ou salvar PDF
          </button>
        }
      >
        <p className="m-0 v3-legenda text-v3-texto-2">
          Recorte: {r.escopo} · {r.fontes.length} fontes · {r.natureza.toLowerCase()}
        </p>
      </CabecalhoEditorial>

      <div ref={titulo} className="scroll-mt-[calc(var(--altura-topo,0px)+1rem)]">
        <NavegacaoParadas ativa={parada} aoEscolher={irPara} />
      </div>

      <div ref={corpo} id="parada-conteudo" role="tabpanel" aria-labelledby={`parada-${parada}`} tabIndex={-1} className="outline-none">
        {paradas.map((p) => (
          <div key={p} className={`${imprimindo ? "mb-12" : "v3-entra"}`} data-parada={p}>
            {imprimindo && <h2 className="mb-6 v3-titulo">{ROTULO_PARADA[p]}</h2>}
            {p === "entender" ? <ParadaEntender irPara={irPara} /> : p === "futuros" ? <ParadaFuturos irPara={irPara} /> : <ParadaFundamentos inicial={blocoInicial} />}
          </div>
        ))}
      </div>

      <BarraDoTrecho alvo={corpo} />
      <ChatContextual />
      <PainelContextual />
    </article>
  );
}

const AREA_PARA_BLOCO: Record<string, BlocoFundamento> = { relacoes: "sistema", timeline: "contexto", tempo: "contexto", cenarios: "contexto", evidencias: "referencias", fontes: "referencias" };

/**
 * `paradaPedida`: a do endereço (ou null). `area`: o endereço antigo (?area=), que leva a Fundamentos.
 * `aoTrocar`: a página reflete a parada no endereço.
 */
export function AnaliseDaInvestigacao({
  r,
  paradaPedida,
  area,
  aoTrocar,
}: {
  r: ResultadoDeInvestigacao;
  paradaPedida: Parada | null;
  area?: string | null;
  aoTrocar?: (p: Parada) => void;
}) {
  const blocoInicial = area ? (AREA_PARA_BLOCO[area] ?? null) : null;
  const [parada, setParada] = useState<Parada>(() => paradaPedida ?? (blocoInicial ? "fundamentos" : jaVisitou(r.id) ? "futuros" : "entender"));
  useEffect(() => {
    if (paradaPedida) setParada(paradaPedida);
  }, [paradaPedida]);
  useEffect(() => {
    marcarVisita(r.id);
  }, [r.id]);
  const escolher = useCallback(
    (p: Parada) => {
      setParada(p);
      aoTrocar?.(p);
    },
    [aoTrocar],
  );
  return (
    <ProvedorDoResultado r={r}>
      <ProvedorDoChat>
        <Conteudo parada={parada} aoEscolher={escolher} blocoInicial={blocoInicial} />
      </ProvedorDoChat>
    </ProvedorDoResultado>
  );
}
