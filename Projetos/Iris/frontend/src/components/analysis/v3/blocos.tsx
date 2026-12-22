/**
 * Blocos reaproveitados entre as paradas e a exploração do cenário: indicador de alerta antecipado (17:310), cartão de
 * variável estratégica (3:81), cartão de incerteza crítica e linha de marcos (linha do tempo hipotética).
 */
import { ArrowDown, ArrowUp, Minus, TrendingDown, TrendingUp, Waves } from "lucide-react";
import type { Cenario, CenarioId, IncertezaCritica, Variavel } from "../../../types/cenario";
import type { Sinal } from "../../../types/evento";
import { useResultado } from "../investigacao/contexto";
import { ChipEpistemico, LetraCenario, MarcaCenario } from "../../v3/primitivos";
import { useChatDaAnalise } from "./chatContexto";
import { NIVEL_DE_ANALISE } from "../../../lib/teorias";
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
  // §22: um sinal é uma linha da lista (fio embaixo), não uma caixa com ícone de alerta; o efeito no cenário é texto.
  return (
    <li
      className={`flex gap-3 border-b border-v3-linha py-3.5 first:border-t ${ativo ? "bg-v3-acao-suave px-3" : ""} ${n ? `${CLASSE_CITADO} px-3` : ""}`}
      data-sinal={s.id}
      data-citado={n ?? undefined}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 flex items-start justify-between gap-2 v3-corpo font-medium text-v3-texto">
          <span>{s.sinal}</span>
          {n && <SeloCitado n={n} />}
        </p>
        <p className="m-0 v3-legenda text-v3-texto-2">{s.leitura}</p>
        {s.naoOcorreu && <p className="m-0 v3-legenda text-v3-texto-2">Não ocorreu se: {s.naoOcorreu}</p>}
        <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 v3-legenda text-v3-texto-3">
          {reforca.map((c) => (
            <span key={`r${c}`} className="inline-flex items-center gap-1 font-medium text-v3-texto">
              <ArrowUp size={13} aria-hidden="true" />
              Reforça o cenário {c}
            </span>
          ))}
          {enfraquece.map((c) => (
            <span key={`e${c}`} className="inline-flex items-center gap-1 font-medium text-v3-texto-2">
              <ArrowDown size={13} aria-hidden="true" />
              Enfraquece o cenário {c}
            </span>
          ))}
          <span>Variável: {s.variavel}</span>
          {s.quando && <span>{s.quando}</span>}
          <span>Onde verificar: {s.ondeAcompanhar}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => focar({ tipo: "sinal", rotulo: s.sinal, cenario })}
        aria-pressed={ativo}
        className="h-fit min-h-11 shrink-0 rounded-[10px] px-2 v3-legenda text-v3-texto-3 hover:bg-v3-recuo hover:text-v3-acao print:hidden"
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
      {(T || v.influencia || v.incerteza || v.nivel) && (
        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          {T && (
            <span className="inline-flex items-center gap-1.5 v3-legenda text-v3-texto-3">
              <T.icone size={15} aria-hidden="true" className="text-v3-texto" />
              Tendência {T.texto}
            </span>
          )}
          {v.influencia && <Marcas nivel={v.influencia} rotulo="Influência" />}
          {v.incerteza && <Marcas nivel={v.incerteza} rotulo="Incerteza" />}
          {v.nivel && <span className="v3-legenda text-v3-texto-3">Nível: {NIVEL_DE_ANALISE[v.nivel]}</span>}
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

/** Um polo da incerteza e, embaixo, os cenários que nascem dele: a escolha e o futuro que ela abre na mesma caixa. */
function Polo({ texto, cenarios }: { texto: string; cenarios: Cenario[] }) {
  return (
    <div className="flex flex-col justify-between gap-2.5 rounded-[10px] bg-v3-recuo px-3 py-2.5">
      <span className="v3-legenda font-medium text-v3-texto">{texto}</span>
      {cenarios.length > 0 && (
        <span className="flex items-center gap-1.5">
          <span className="sr-only">Leva ao cenário </span>
          {cenarios.map((c) => (
            <span key={c.id} title={`Cenário ${c.id}: ${c.nome}`}>
              <LetraCenario id={c.id} tamanho={24} />
              <span className="sr-only">{c.id} </span>
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

export function CartaoIncerteza({ i, codigo, detalhada = false }: { i: IncertezaCritica; codigo: string; detalhada?: boolean }) {
  const { focar } = useChatDaAnalise();
  const { r } = useResultado();
  const no = (polo: 0 | 1) => r.cenarios.filter((c) => c.posicao[i.id] === polo);
  const soltos = r.cenarios.filter((c) => c.posicao[i.id] === null);
  // v4: a incerteza é marcada pela cor de atenção (o mesmo token de hipótese, separada pela forma: ≈) e os dois polos
  // ficam lado a lado em caixas iguais, para a escolha ler como escolha.
  return (
    <li className="flex flex-col gap-3 rounded-[14px] border border-v3-linha bg-v3-superficie p-4 sm:p-5">
      {/* FutuRI (04/12/2026): o código da incerteza vira texto quieto ao lado do nome (sem selo âmbar), e o tipo da
          justificativa sai: a fonte continua a um clique. */}
      <div className="flex flex-col gap-1.5">
        <p className="m-0 flex items-baseline gap-2">
          <span className="v3-dados text-v3-texto-3">{codigo}</span>
          <span className="v3-subtitulo text-v3-texto">{i.nome}</span>
        </p>
        {detalhada && <p className="m-0 v3-corpo text-v3-texto-2">{i.pergunta}</p>}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
        <Polo texto={i.polos[0]} cenarios={no(0)} />
        <span aria-hidden="true" className="self-center v3-dados text-v3-texto-3">
          ou
        </span>
        <Polo texto={i.polos[1]} cenarios={no(1)} />
      </div>
      {soltos.length > 0 && (
        <p className="m-0 v3-legenda text-v3-texto-2">
          {soltos.length === 1 ? `O cenário ${soltos[0].id} não depende desta escolha.` : `Os cenários ${soltos.map((c) => c.id).join(" e ")} não dependem desta escolha.`}
        </p>
      )}
      {detalhada && (
        <p className="m-0 v3-legenda text-v3-texto-2">{i.porQue.texto}</p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1">
        {detalhada && i.porQue.evidencias?.length ? <VerEvidencia evidencias={i.porQue.evidencias} rotulo="Fonte" /> : null}
        <button type="button" onClick={() => focar({ tipo: "fator", rotulo: `${codigo} ${i.nome}` })} className="hz-alvo v3-legenda text-v3-texto-2 hover:text-v3-acao hover:underline print:hidden">
          Perguntar sobre esta incerteza
        </button>
      </div>
    </li>
  );
}

// ------------------------------------------------------------------ marcos (linha do tempo hipotética)

/**
 * Marcos hipotéticos numa linha do tempo vertical e neutra (§22): fio `linha-forte`, ponto vazado em cada marco, ano
 * em `v3-dados`. O tracejado âmbar saiu; o caráter hipotético é dito no apoio do módulo e na linha "Projeção da
 * análise" / "Condicional" de cada marco. O ponto de inflexão ganha ponto cheio e o rótulo em texto.
 */
export function LinhaDeMarcos({ marcos, compacta = false }: { marcos: Marco[]; cenario?: CenarioId; compacta?: boolean }) {
  if (!marcos.length) return <p className="m-0 v3-legenda text-v3-texto-3">A análise não registrou acontecimentos para este cenário.</p>;
  return (
    <ol className="m-0 flex list-none flex-col border-l border-v3-linha-forte p-0 pl-5">
      {marcos.map((m) => (
        <li key={m.id} className={`relative flex flex-col gap-1 ${compacta ? "pb-3" : "pb-5"} last:pb-0`}>
          <span
            aria-hidden="true"
            className={`absolute top-[0.4rem] -left-[1.5625rem] size-2.5 rounded-full border-[1.5px] border-v3-texto-3 ${m.inflexao ? "bg-v3-texto-3" : "bg-v3-fundo"}`}
          />
          <span className="v3-dados text-v3-texto-3">
            {m.data}
            {m.inflexao && <span className="font-medium text-v3-texto-2"> · ponto de inflexão</span>}
          </span>
          <p className={`m-0 ${compacta ? "v3-legenda" : "v3-corpo font-medium"} text-v3-texto`}>{m.texto}</p>
          {!compacta && m.condicao && <p className="m-0 v3-legenda text-v3-texto-2">Condição: {m.condicao}</p>}
          {!compacta && (
            <p className="m-0 flex flex-wrap items-center gap-x-3 v3-legenda text-v3-texto-3">
              {m.categoria === "condicional" ? "Condicional" : "Projeção da análise"}
              {m.evidencias?.length ? <VerEvidencia evidencias={m.evidencias} rotulo="Justificativa" /> : null}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
