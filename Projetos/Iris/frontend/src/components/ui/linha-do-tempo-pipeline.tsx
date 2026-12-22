/**
 * Linha do tempo em fluxo (pedido do Paulo, 06/12/2026, no estilo do "AI agent pipeline" do 21st.dev).
 *
 * O que muda em relação ao componente de origem:
 * - Nada é inventado: os nós, o letreiro e os números vêm da investigação aberta (fatos, tendências do cenário de
 *   referência, "Hoje", os três cenários). Sem dado, o nó diz "nenhum".
 * - Os nós contam a ideia da Iris: o que já aconteceu → o que continua → hoje → três futuros possíveis. Cada saída leva
 *   a cor do seu cenário (A continuidade, B transformação, C ruptura) e abre o cenário ao ser tocada.
 * - Cores pelos tokens v4 (claro e escuro); a ação azul faz o papel do #0052FF do original.
 * - framer-motion → "motion/react" (mesma biblioteca, já instalada), com LazyMotion via <Movimento>.
 * - Movimento reduzido: sem pontos correndo, sem pulsar e sem letreiro automático (setas continuam).
 * - O letreiro pausa sozinho com a aba escondida, e tem botão de pausa (conteúdo que muda sozinho, WCAG 2.2.2).
 * - Celular: o desenho vira vertical, para o texto não encolher a ponto de sumir.
 */
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { Movimento } from "../common/movimento";
import { ROTAS } from "../../config/rotas";
import type { CenarioId } from "../../types/cenario";
import type { EventoTempo } from "../../types/evento";
import type { ResultadoDeInvestigacao } from "../../types/investigacao";

const COR: Record<CenarioId, string> = { A: "var(--color-v3-cenario-a)", B: "var(--color-v3-cenario-b)", C: "var(--color-v3-cenario-c)" };
const ACAO = "var(--color-v3-acao)";
const TEXTO = "var(--color-v3-texto)";
const TEXTO_2 = "var(--color-v3-texto-2)";
const TEXTO_3 = "var(--color-v3-texto-3)";
const FUNDO_NO = "var(--color-v3-recuo)";
const LINHA = "var(--color-v3-linha)";

const CATEGORIA: Record<EventoTempo["categoria"], string> = { observado: "fato", inferido: "inferência", condicional: "condicional", projetado: "projeção" };

const curto = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function Ponto({ caminho, dur, atraso, r, opacidade }: { caminho: string; dur: number; atraso: number; r: number; opacidade: number }) {
  return (
    <circle r={r} fill={ACAO} opacity={opacidade}>
      <animateMotion dur={`${dur}s`} repeatCount="indefinite" begin={`${atraso}s`} path={caminho} />
    </circle>
  );
}

function Pulso({ cx, cy, cor, dur, atraso = 0, r = 2.8, parado }: { cx: number; cy: number; cor: string; dur: number; atraso?: number; r?: number; parado: boolean }) {
  if (parado) return <circle cx={cx} cy={cy} r={r} fill={cor} opacity={0.9} />;
  return <m.circle cx={cx} cy={cy} r={r} fill={cor} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: dur, delay: atraso, repeat: Infinity, ease: "easeInOut" }} />;
}

interface Dados {
  fatos: EventoTempo[];
  projecoes: EventoTempo[];
  inflexoes: number;
  tendencias: number;
  anoInicial?: number;
  referencia?: CenarioId;
}

function No({ x, y, w, h, rotulo, titulo, sub, destaque = false }: { x: number; y: number; w: number; h: number; rotulo: string; titulo: string; sub?: string; destaque?: boolean }) {
  const cx = x + w / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={destaque ? 10 : 8} fill={destaque ? "var(--color-v3-acao-suave, var(--color-v3-recuo))" : FUNDO_NO} stroke={destaque ? ACAO : LINHA} strokeWidth={destaque ? 1 : 0.75} />
      {destaque && <rect x={x + 12} y={y + 0.5} width={w - 24} height={1} rx={0.5} fill={ACAO} opacity={0.6} />}
      <text x={cx} y={y + (destaque ? 22 : 17)} textAnchor="middle" fontSize="11" fill={destaque ? ACAO : TEXTO_3} letterSpacing=".04em">
        {rotulo}
      </text>
      <text x={cx} y={y + (destaque ? 41 : 34)} textAnchor="middle" fontSize={destaque ? 13 : 12} fill={TEXTO} fontWeight={destaque ? 600 : 400}>
        {titulo}
      </text>
      {sub && (
        <text x={cx} y={y + h + 15} textAnchor="middle" fontSize="11" fill={TEXTO_3} className="font-dados">
          {sub}
        </text>
      )}
    </g>
  );
}

function Saida({ x, y, w, id, nome, referencia, parado, atraso, abrir }: { x: number; y: number; w: number; id: CenarioId; nome: string; referencia: boolean; parado: boolean; atraso: number; abrir: (id: CenarioId) => void }) {
  const tecla = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      abrir(id);
    }
  };
  return (
    <g role="link" tabIndex={0} aria-label={`Abrir o cenário ${id}: ${nome}`} onClick={() => abrir(id)} onKeyDown={tecla} className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--color-v3-foco)] [&:focus-visible>rect]:[stroke-width:2] [&:hover>rect]:fill-[var(--color-v3-superficie)]">
      <title>{`Cenário ${id}: ${nome}`}</title>
      <rect x={x} y={y} width={w} height={30} rx={7} fill={FUNDO_NO} stroke={COR[id]} strokeOpacity={0.55} strokeWidth={0.75} />
      <text x={x + 12} y={y + 19} fontSize="12" fill={COR[id]} fontWeight={600}>
        {id}
      </text>
      <text x={x + 24} y={y + 19} fontSize="12" fill={TEXTO_2}>
        {curto(nome, Math.floor((w - 44) / 6.4))}
      </text>
      {/* cheio = cenário de referência; pulsando = alternativa em aberto */}
      <Pulso cx={x + w - 10} cy={y + 9} r={3} cor={COR[id]} dur={referencia ? 0 : 1.9 + atraso} atraso={atraso} parado={parado || referencia} />
    </g>
  );
}

function Desenho({ d, r, vertical, parado, abrir, hoje }: { d: Dados; r: ResultadoDeInvestigacao; vertical: boolean; parado: boolean; abrir: (id: CenarioId) => void; hoje: string }) {
  const cen = r.cenarios.slice(0, 3);
  const subFatos = d.fatos.length ? `${d.fatos.length} ${d.fatos.length === 1 ? "fato" : "fatos"} · desde ${d.anoInicial}` : "nenhum fato";
  const subTend = d.tendencias ? `${d.tendencias} que continuam` : "nenhuma";
  const subHoje = `${r.horizonte.inicio}–${r.horizonte.fim}`;
  if (!vertical) {
    const c = { p1: "M136,88 L172,88", p2: "M302,88 L338,88", s: ["M488,88 C504,88 510,49 526,49", "M488,88 L526,88", "M488,88 C504,88 510,127 526,127"] };
    return (
      <svg viewBox="0 0 764 176" className="mx-auto block w-full max-w-[820px] font-[family-name:var(--font-interface)]" role="img" aria-label="Fluxo da linha do tempo: fatos, tendências, hoje e os três cenários">
        <defs>
          <marker id="lt-seta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M2 1.5L7.5 5L2 8.5" fill="none" stroke={ACAO} strokeOpacity={0.5} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        </defs>
        {[c.p1, c.p2].map((p) => (
          <path key={p} d={p} fill="none" stroke={ACAO} strokeOpacity={0.3} strokeWidth="1.5" strokeDasharray="3 5" markerEnd="url(#lt-seta)" />
        ))}
        {c.s.map((p, i) => (
          <path key={p} d={p} fill="none" stroke={cen[i] ? COR[cen[i].id] : ACAO} strokeOpacity={0.35} strokeWidth="1.5" strokeDasharray="3 5" />
        ))}
        {!parado && (
          <>
            <Ponto caminho={c.p1} dur={1.05} atraso={0} r={2.5} opacidade={1} />
            <Ponto caminho={c.p1} dur={1.05} atraso={0.35} r={1.8} opacidade={0.6} />
            <Ponto caminho={c.p2} dur={0.9} atraso={0.18} r={2.5} opacidade={1} />
            <Ponto caminho={c.p2} dur={0.9} atraso={0.62} r={1.8} opacidade={0.6} />
            {c.s.map((p, i) => (
              <Ponto key={p} caminho={p} dur={1.2 + i * 0.12} atraso={0.1 + i * 0.2} r={2.2} opacidade={0.85} />
            ))}
          </>
        )}
        <No x={16} y={66} w={120} h={44} rotulo="JÁ ACONTECEU" titulo="Fatos" sub={subFatos} />
        <No x={172} y={66} w={130} h={44} rotulo="CONTINUA" titulo="Tendências" sub={subTend} />
        <No x={338} y={50} w={150} h={76} rotulo="HOJE" titulo={hoje} sub={`horizonte ${subHoje}`} destaque />
        {[401, 413, 425].map((x, i) => (
          <Pulso key={x} cx={x} cy={106} cor={ACAO} dur={1.2} atraso={i * 0.4} parado={parado} />
        ))}
        {cen.map((x, i) => (
          <Saida key={x.id} x={526} y={34 + i * 39} w={226} id={x.id} nome={x.nome} referencia={x.id === d.referencia} parado={parado} atraso={i * 0.3} abrir={abrir} />
        ))}
      </svg>
    );
  }
  const ys = [306, 344, 382];
  const s = ys.map((y) => `M170,274 C170,290 18,286 18,300 L18,${y + 15} L30,${y + 15}`);
  return (
    <svg viewBox="0 0 340 420" className="mx-auto block w-full max-w-[400px] font-[family-name:var(--font-interface)]" role="img" aria-label="Fluxo da linha do tempo: fatos, tendências, hoje e os três cenários">
      {["M170,60 L170,92", "M170,136 L170,176"].map((p) => (
        <path key={p} d={p} fill="none" stroke={ACAO} strokeOpacity={0.3} strokeWidth="1.5" strokeDasharray="3 5" />
      ))}
      {s.map((p, i) => (
        <path key={p} d={p} fill="none" stroke={cen[i] ? COR[cen[i].id] : ACAO} strokeOpacity={0.35} strokeWidth="1.5" strokeDasharray="3 5" />
      ))}
      {!parado && (
        <>
          <Ponto caminho="M170,60 L170,92" dur={0.9} atraso={0} r={2.5} opacidade={1} />
          <Ponto caminho="M170,136 L170,176" dur={0.9} atraso={0.3} r={2.5} opacidade={1} />
          {s.map((p, i) => (
            <Ponto key={p} caminho={p} dur={1.1 + i * 0.1} atraso={i * 0.2} r={2.2} opacidade={0.85} />
          ))}
        </>
      )}
      <No x={90} y={16} w={160} h={44} rotulo="JÁ ACONTECEU" titulo={`Fatos · ${d.fatos.length}`} />
      <No x={90} y={92} w={160} h={44} rotulo="CONTINUA" titulo={`Tendências · ${d.tendencias}`} />
      <No x={100} y={176} w={140} h={76} rotulo="HOJE" titulo={hoje} sub={`horizonte ${subHoje}`} destaque />
      {[158, 170, 182].map((x, i) => (
        <Pulso key={x} cx={x} cy={232} cor={ACAO} dur={1.2} atraso={i * 0.4} parado={parado} />
      ))}
      {cen.map((x, i) => (
        <Saida key={x.id} x={30} y={ys[i]} w={296} id={x.id} nome={x.nome} referencia={x.id === d.referencia} parado={parado} atraso={i * 0.3} abrir={abrir} />
      ))}
    </svg>
  );
}

function useVertical() {
  const consulta = "(max-width: 639px)";
  const [v, setV] = useState(() => typeof matchMedia === "function" && matchMedia(consulta).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia(consulta);
    const mudar = () => setV(mq.matches);
    mq.addEventListener("change", mudar);
    return () => mq.removeEventListener("change", mudar);
  }, []);
  return v;
}

function Conteudo({ r, referencia, hoje }: { r: ResultadoDeInvestigacao; referencia?: CenarioId; hoje: string }) {
  const reduzido = useReducedMotion() ?? false;
  const vertical = useVertical();
  const navegar = useNavigate();
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [visivel, setVisivel] = useState(() => typeof document === "undefined" || !document.hidden);

  const eventos = useMemo(() => [...r.linhaDoTempo].sort((a, b) => a.ano - b.ano), [r]);
  const ano = new Date().getFullYear();
  const dados: Dados = useMemo(() => {
    const fatos = eventos.filter((e) => e.categoria === "observado");
    const ref = r.cenarios.find((c) => c.id === referencia);
    return {
      fatos,
      projecoes: eventos.filter((e) => e.categoria !== "observado" && e.ano > ano),
      inflexoes: eventos.filter((e) => e.inflexao).length,
      tendencias: ref?.tendencias.length ?? 0,
      anoInicial: fatos[0]?.ano,
      referencia,
    };
  }, [eventos, r, referencia, ano]);

  useEffect(() => {
    const mudar = () => setVisivel(!document.hidden);
    document.addEventListener("visibilitychange", mudar);
    return () => document.removeEventListener("visibilitychange", mudar);
  }, []);
  const rodando = !reduzido && !pausado && visivel && eventos.length > 1;
  useEffect(() => {
    if (!rodando) return;
    const t = setInterval(() => setI((x) => (x + 1) % eventos.length), 3200);
    return () => clearInterval(t);
  }, [rodando, eventos.length]);

  const atual = eventos[i % Math.max(eventos.length, 1)];
  const abrir = (id: CenarioId) => navegar(ROTAS.cenarioDaInvestigacao(r.id, id));
  const passo = (n: number) => setI((x) => (x + n + eventos.length) % eventos.length);

  return (
    <section aria-label="Resumo da linha do tempo" className="overflow-hidden rounded-[14px] border border-v3-linha bg-v3-superficie">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-v3-linha px-[18px] py-[11px]">
        <div className="flex items-center gap-[7px]">
          {reduzido ? (
            <span aria-hidden="true" className="inline-block size-[6px] rounded-full bg-v3-acao" />
          ) : (
            <m.span aria-hidden="true" className="inline-block size-[6px] rounded-full bg-v3-acao" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }} />
          )}
          <span className="font-dados text-[0.8125rem] tracking-[0.08em] text-v3-texto-3">LINHA DO TEMPO</span>
        </div>
        <span className="font-dados text-[0.8125rem] text-v3-texto-3">
          {eventos.length} acontecimentos · {r.cenarios.length} cenários
        </span>
      </div>

      <div className="px-2 py-3 sm:px-3">
        <Desenho d={dados} r={r} vertical={vertical} parado={reduzido} abrir={abrir} hoje={hoje} />
      </div>

      {atual && (
        <div className="flex items-start gap-1 border-t border-v3-linha px-[10px] py-[6px] sm:px-[14px]">
          <button type="button" onClick={() => passo(-1)} aria-label="Acontecimento anterior" className="grid size-9 shrink-0 place-items-center rounded-[8px] text-v3-texto-3 hover:bg-v3-recuo hover:text-v3-texto">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <div className="relative min-h-[3.4em] flex-1 overflow-hidden py-1.5" aria-live={rodando ? "off" : "polite"}>
            <AnimatePresence mode="wait" initial={false}>
              <m.p
                key={atual.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.25 }}
                className="m-0 font-dados text-[0.8125rem] leading-[1.5] text-v3-texto-2"
              >
                <span className="text-v3-acao">›</span> {atual.data} · {CATEGORIA[atual.categoria]}
                {atual.cenarios?.length ? ` · cenário ${atual.cenarios.join(", ")}` : ""} · <span className="text-v3-texto">{atual.texto}</span>
              </m.p>
            </AnimatePresence>
          </div>
          <button type="button" onClick={() => passo(1)} aria-label="Próximo acontecimento" className="grid size-9 shrink-0 place-items-center rounded-[8px] text-v3-texto-3 hover:bg-v3-recuo hover:text-v3-texto">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          {!reduzido && eventos.length > 1 && (
            <button
              type="button"
              onClick={() => setPausado((p) => !p)}
              aria-pressed={pausado}
              aria-label={pausado ? "Continuar o letreiro" : "Pausar o letreiro"}
              className="grid size-9 shrink-0 place-items-center rounded-[8px] text-v3-texto-3 hover:bg-v3-recuo hover:text-v3-texto"
            >
              {pausado ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            </button>
          )}
        </div>
      )}

      <dl className="m-0 flex flex-wrap items-end gap-x-[22px] gap-y-2 border-t border-v3-linha px-[18px] py-[10px]">
        {(
          [
            ["Fatos", dados.fatos.length],
            ["Projeções", dados.projecoes.length],
            ["Pontos de inflexão", dados.inflexoes],
          ] as const
        ).map(([rotulo, n]) => (
          <div key={rotulo}>
            <dt className="mb-[3px] text-[0.8125rem] text-v3-texto-3">{rotulo}</dt>
            <dd className="m-0 font-dados text-[16px] text-v3-texto">{n}</dd>
          </div>
        ))}
        <div className="ml-auto text-right">
          <dt className="mb-[3px] text-[0.8125rem] text-v3-texto-3">Horizonte</dt>
          <dd className="m-0 font-dados text-[13px] text-v3-acao">
            {r.horizonte.inicio}–{r.horizonte.fim}
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** `referencia`: o cenário de referência (cheio); os outros pulsam como alternativas em aberto. */
export default function LinhaDoTempoPipeline({ r, referencia, hoje }: { r: ResultadoDeInvestigacao; referencia?: CenarioId; hoje: string }) {
  return (
    <Movimento>
      <Conteudo r={r} referencia={referencia} hoje={hoje} />
    </Movimento>
  );
}
