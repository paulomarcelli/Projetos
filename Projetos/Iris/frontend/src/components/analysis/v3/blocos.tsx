/**
 * Blocos reaproveitados entre as paradas e a exploração do cenário: indicador de alerta antecipado (17:310), cartão de
 * variável estratégica (3:81), cartão de incerteza crítica e linha de marcos (linha do tempo hipotética).
 */
import { AlertTriangle, ArrowDown, ArrowUp, Minus, TrendingDown, TrendingUp, Waves } from "lucide-react";
import type { CenarioId, IncertezaCritica, Variavel } from "../../../types/cenario";
import type { Sinal } from "../../../types/evento";
import { ChipEpistemico, COR_CENARIO, MarcaCenario } from "../../v3/primitivos";
import { useChatDaAnalise } from "./chatContexto";
import { VerEvidencia } from "./pecas";
import { CLASSE_CITADO, SeloCitado, useCitado } from "./visao";
import type { Marco } from "./prospectiva";

// ------------------------------------------------------------------ indicador de alerta antecipado

/** Sinal observável + onde verificar + a variável a que se liga + efeito em palavra e seta. `cenario` restringe os
 *  efeitos mostrados a um cenário (na exploração dele). Clicar em "Perguntar" põe o sinal como contexto do chat. */
export function IndicadorDeAlerta({ s, cenario }: { s: Sinal; cenario?: CenarioId }) {
  const { focar, foco } = useChatDaAnalise();
  const reforca = cenario ? (s.favorece.includes(cenario) ? [cenario] : []) : s.favorece;
  const enfraquece = cenario ? (s.enfraquece.includes(cenario) ? [cenario] : []) : s.enfraquece;
  const ativo = foco?.tipo === "sinal" && foco.rotulo === s.sinal;
  const n = useCitado("sinal", s.id);
  return (
    <li
      className={`flex gap-3.5 rounded-[10px] border px-4 py-3 ${ativo ? "border-v3-acao bg-v3-acao-suave" : "border-v3-linha bg-v3-superficie"} ${n ? CLASSE_CITADO : ""}`}
      data-sinal={s.id}
      data-citado={n ?? undefined}
    >
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-v3-atencao" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 flex items-start justify-between gap-2 v3-legenda font-medium text-v3-texto">
          <span>{s.sinal}</span>
          {n && <SeloCitado n={n} />}
        </p>
        <p className="m-0 v3-legenda text-v3-texto-3">Onde verificar: {s.ondeAcompanhar}</p>
        <p className="m-0 v3-legenda text-v3-texto-2">{s.leitura}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {reforca.map((c) => (
            <span key={`r${c}`} className="inline-flex items-center gap-1 rounded-full border border-v3-texto px-2 py-px v3-legenda font-medium text-v3-texto">
              <ArrowUp size={13} aria-hidden="true" />
              Reforça o cenário {c}
            </span>
          ))}
          {enfraquece.map((c) => (
            <span key={`e${c}`} className="inline-flex items-center gap-1 rounded-full border border-dashed border-v3-texto-2 px-2 py-px v3-legenda font-medium text-v3-texto-2">
              <ArrowDown size={13} aria-hidden="true" />
              Enfraquece o cenário {c}
            </span>
          ))}
          <span className="v3-dados text-v3-acao">Variável: {s.variavel}</span>
          {s.quando && <span className="v3-dados text-v3-texto-3">· {s.quando}</span>}
        </div>
      </div>
      <button
        type="button"
        onClick={() => focar({ tipo: "sinal", rotulo: s.sinal, cenario })}
        aria-pressed={ativo}
        className="h-fit shrink-0 rounded-[10px] px-2 py-1 v3-legenda text-v3-acao hover:bg-v3-recuo print:hidden"
      >
        Perguntar
      </button>
    </li>
  );
}

// ------------------------------------------------------------------ variável estratégica

const TENDENCIA = {
  sobe: { icone: TrendingUp, texto: "em alta" },
  cai: { icone: TrendingDown, texto: "em queda" },
  estavel: { icone: Minus, texto: "estável" },
  oscila: { icone: Waves, texto: "oscila" },
} as const;
const NIVEL = { baixa: 1, moderada: 2, alta: 3 } as const;

function Marcas({ nivel, rotulo }: { nivel: keyof typeof NIVEL; rotulo: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 v3-legenda text-v3-texto-3">
      <span aria-hidden="true" className="flex gap-[3px]">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`size-2 rounded-[1px] border border-v3-texto ${n <= NIVEL[nivel] ? "bg-v3-texto" : ""}`} />
        ))}
      </span>
      {rotulo} {nivel}
    </span>
  );
}

export function CartaoVariavel({ v, codigo, todas }: { v: Variavel; codigo: string; todas: Variavel[] }) {
  const { focar } = useChatDaAnalise();
  const T = v.tendencia ? TENDENCIA[v.tendencia] : null;
  return (
    <li className="flex flex-col gap-3 rounded-[14px] border border-v3-linha bg-v3-superficie p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="m-0 flex items-baseline gap-2 v3-corpo font-semibold text-v3-texto">
          <span className="v3-numeral text-v3-acao">{codigo}</span>
          {v.nome}
        </p>
        <button type="button" onClick={() => focar({ tipo: "fator", rotulo: `${codigo} ${v.nome}` })} className="shrink-0 rounded-[10px] px-2 py-1 v3-legenda text-v3-acao hover:bg-v3-recuo print:hidden">
          Perguntar
        </button>
      </div>
      <p className="m-0 v3-legenda text-v3-texto-2">{v.porQueImporta}</p>
      {(T || v.influencia || v.incerteza) && (
        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          {T && (
            <span className="inline-flex items-center gap-1.5 v3-legenda text-v3-texto-3">
              <T.icone size={15} aria-hidden="true" className="text-v3-texto" />
              Tendência {T.texto}
            </span>
          )}
          {v.influencia && <Marcas nivel={v.influencia} rotulo="Influência" />}
          {v.incerteza && <Marcas nivel={v.incerteza} rotulo="Incerteza" />}
        </div>
      )}
      <div className="flex flex-col gap-2 border-t border-v3-linha pt-3">
        <p className="m-0 v3-rotulo text-v3-texto-3">Estado atual</p>
        <p className="m-0 v3-legenda text-v3-texto">{v.estadoAtual.texto}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ChipEpistemico tipo={v.estadoAtual.tipo} />
          {v.estadoAtual.evidencias?.length ? <VerEvidencia evidencias={v.estadoAtual.evidencias} /> : null}
        </div>
      </div>
      <dl className="m-0 grid gap-1.5 border-t border-v3-linha pt-3">
        {(Object.keys(v.direcao) as CenarioId[]).sort().map((c) => (
          <div key={c} className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-2">
            <dt>
              <MarcaCenario id={c} />
            </dt>
            <dd className="m-0 v3-legenda text-v3-texto-2">{v.direcao[c]}</dd>
          </div>
        ))}
      </dl>
      {v.relacionadas?.length ? (
        <p className="m-0 v3-legenda text-v3-texto-3">
          Relaciona-se com:{" "}
          {v.relacionadas
            .map((id) => todas.findIndex((x) => x.id === id))
            .filter((i) => i >= 0)
            .map((i) => `V${i + 1} ${todas[i].nome}`)
            .join(" · ")}
        </p>
      ) : null}
    </li>
  );
}

// ------------------------------------------------------------------ incerteza crítica

export function CartaoIncerteza({ i, codigo, detalhada = false }: { i: IncertezaCritica; codigo: string; detalhada?: boolean }) {
  const { focar } = useChatDaAnalise();
  // v4: a incerteza é marcada pela cor de atenção (o mesmo token de hipótese, separada pela forma: ≈) e os dois polos
  // ficam lado a lado em caixas iguais, para a escolha ler como escolha.
  return (
    <li className="flex flex-col gap-4 rounded-[14px] border border-v3-linha bg-v3-superficie p-4 sm:p-5">
      <div className="flex flex-col gap-1.5">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-v3-atencao-suave px-2.5 py-0.5 v3-dados text-v3-atencao">
          <span aria-hidden="true">≈</span>
          {codigo} · incerteza crítica
        </span>
        <span className="v3-subtitulo text-v3-texto">{i.nome}</span>
        {detalhada && <p className="m-0 v3-corpo text-v3-texto-2">{i.pergunta}</p>}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
        <span className="rounded-[10px] border border-v3-linha bg-v3-fundo px-3 py-2 v3-legenda text-v3-texto">{i.polos[0]}</span>
        <span aria-hidden="true" className="self-center v3-dados text-v3-texto-3">
          ou
        </span>
        <span className="rounded-[10px] border border-v3-linha bg-v3-fundo px-3 py-2 v3-legenda text-v3-texto">{i.polos[1]}</span>
      </div>
      {detalhada && (
        <div className="flex flex-col gap-2">
          <p className="m-0 v3-legenda text-v3-texto-2">{i.porQue.texto}</p>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <ChipEpistemico tipo={i.porQue.tipo} />
            {i.porQue.evidencias?.length ? <VerEvidencia evidencias={i.porQue.evidencias} /> : null}
          </span>
        </div>
      )}
      <button type="button" onClick={() => focar({ tipo: "fator", rotulo: `${codigo} ${i.nome}` })} className="mt-auto min-h-11 w-fit v3-legenda font-medium text-v3-acao hover:underline print:hidden">
        Perguntar sobre esta incerteza
      </button>
    </li>
  );
}

// ------------------------------------------------------------------ marcos (linha do tempo hipotética)

/** Marcos hipotéticos: losango âmbar e tracejado (hipótese, não fato). `inflexao` ganha o rótulo. */
export function LinhaDeMarcos({ marcos, cenario, compacta = false }: { marcos: Marco[]; cenario: CenarioId; compacta?: boolean }) {
  if (!marcos.length) return <p className="m-0 v3-legenda text-v3-texto-3">A análise não registrou acontecimentos para este cenário.</p>;
  if (compacta)
    return (
      <ol className="m-0 grid list-none gap-4 border-t border-dashed border-v3-atencao p-0 pt-3 sm:grid-cols-3">
        {marcos.map((m) => (
          <li key={m.id} className="flex flex-col gap-0.5">
            <span className="v3-dados text-v3-atencao">{m.data}</span>
            {m.inflexao && <span className={`v3-legenda font-medium ${COR_CENARIO[cenario].texto}`}>Ponto de inflexão</span>}
            <span className="v3-legenda text-v3-texto">{m.texto}</span>
          </li>
        ))}
      </ol>
    );
  return (
    <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {marcos.map((m) => (
        <li key={m.id} className={`flex flex-col gap-2 rounded-[10px] border border-dashed border-v3-atencao px-4 pt-3.5 pb-4 ${m.inflexao ? "border-[1.5px]" : ""}`}>
          <span className="flex items-center gap-2 v3-dados text-v3-atencao">
            <span aria-hidden="true" className="inline-block size-2 rotate-45 border-[1.5px] border-v3-atencao" />
            {m.data}
          </span>
          {m.inflexao && <span className="w-fit rounded-full bg-v3-recuo px-2 py-px v3-legenda text-v3-texto">Ponto de inflexão</span>}
          <p className="m-0 v3-corpo font-semibold text-v3-texto">{m.texto}</p>
          {m.condicao && <p className="m-0 v3-legenda text-v3-texto-2">Condição: {m.condicao}</p>}
          <p className="m-0 v3-legenda text-v3-texto-3">{m.categoria === "condicional" ? "Condicional" : "Projeção da análise"}</p>
          {m.evidencias?.length ? <VerEvidencia evidencias={m.evidencias} rotulo="Justificativa" /> : null}
        </li>
      ))}
    </ol>
  );
}
