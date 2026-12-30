/**
 * Peças básicas do design system (docs/redesign-v3/design-system-v3.md §5): chip epistêmico, estado (vazio, carregando,
 * erro), aviso, título de bloco, grafismos e letra de cenário.
 */
import { AlertTriangle, Check, Info, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import type { CenarioId } from "../../types/cenario";
import type { TipoEpistemico } from "../../types/fonte";
import { usePreferencias } from "../../store/preferencias";
import vazioClaro from "../../assets/grafismos/grafismo-estado-vazio-claro.svg";
import vazioEscuro from "../../assets/grafismos/grafismo-estado-vazio-escuro.svg";
import cenariosClaro from "../../assets/grafismos/grafismo-cenarios-claro.svg";
import cenariosEscuro from "../../assets/grafismos/grafismo-cenarios-escuro.svg";

// ------------------------------------------------------------------ chip epistêmico (2:130)

/** Os cinco estatutos do v3. Evidência documental conta como fato; cenário condicional, como hipótese (a forma diz o
 *  estatuto, a palavra também). Limitação (06/12/2026, Figma página 08): a base não sustenta o ponto. É neutra de
 *  propósito, nem âmbar (atenção) nem vermelha (erro), com o glifo "fim da base": uma barra e três pontos. */
type Estatuto = "fato" | "inferencia" | "hipotese" | "incerteza" | "limitacao";
const ESTATUTO: Record<TipoEpistemico, Estatuto> = {
  fato: "fato",
  evidencia: "fato",
  inferencia: "inferencia",
  hipotese: "hipotese",
  cenario: "hipotese",
  incerteza: "incerteza",
  limitacao: "limitacao",
};
const ROTULO: Record<TipoEpistemico, string> = {
  fato: "Fato",
  evidencia: "Evidência",
  inferencia: "Inferência",
  hipotese: "Hipótese",
  cenario: "Hipótese",
  incerteza: "Incerteza",
  limitacao: "Limitação",
};
export const SENTIDO_DO_ESTATUTO: Record<Estatuto, string> = {
  fato: "Registrado pela fonte, sem interpretação.",
  inferencia: "Conclusão tirada das evidências; pode ser revista.",
  hipotese: "Proposição plausível, não comprovada.",
  incerteza: "Ponto em que as evidências divergem ou faltam.",
  limitacao: "A base desta análise não sustenta este ponto. Não é erro: é até onde as fontes vão.",
};

function GlifoV3({ estatuto, tamanho = 8 }: { estatuto: Estatuto; tamanho?: number }) {
  if (estatuto === "fato") return <span aria-hidden="true" className="inline-block shrink-0 rounded-full bg-v3-texto" style={{ width: tamanho, height: tamanho }} />;
  if (estatuto === "inferencia")
    return <span aria-hidden="true" className="inline-block shrink-0 rounded-full border border-dashed border-v3-texto-2" style={{ width: tamanho + 1, height: tamanho + 1 }} />;
  if (estatuto === "hipotese")
    return <span aria-hidden="true" className="inline-block shrink-0 rotate-45 border-[1.5px] border-v3-atencao" style={{ width: tamanho - 1, height: tamanho - 1 }} />;
  if (estatuto === "limitacao")
    return (
      <svg aria-hidden="true" width={tamanho + 4} height={tamanho + 2} viewBox="0 0 12 10" className="shrink-0 text-v3-texto-2" data-glifo="limitacao">
        <rect x="1" y="0.5" width="1.5" height="9" rx="0.75" fill="currentColor" />
        <circle cx="5" cy="5" r="0.85" fill="currentColor" />
        <circle cx="7.75" cy="5" r="0.85" fill="currentColor" />
        <circle cx="10.5" cy="5" r="0.85" fill="currentColor" />
      </svg>
    );
  return (
    <svg aria-hidden="true" width={tamanho + 4} height={tamanho} viewBox="0 0 12 8" className="shrink-0 text-v3-atencao">
      <path d="M1 3c1.5-2 3-2 4.5 0S8.5 5 10 3M1 6.5c1.5-2 3-2 4.5 0s3 2 4.5 0" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function ChipEpistemico({ tipo, compacto = false }: { tipo: TipoEpistemico; compacto?: boolean }) {
  const e = ESTATUTO[tipo];
  const ambar = e === "hipotese" || e === "incerteza";
  return (
    <span
      title={SENTIDO_DO_ESTATUTO[e]}
      data-estatuto={e}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border py-[2px] pr-2.5 pl-2 v3-legenda font-medium whitespace-nowrap ${
        ambar
          ? "border-v3-atencao bg-v3-atencao-suave text-v3-atencao"
          : e === "limitacao"
            ? "border-v3-linha-forte bg-v3-recuo text-v3-texto-2"
            : e === "inferencia" ? "border-dashed border-v3-linha-forte text-v3-texto" : "border-v3-linha-forte text-v3-texto"
      } ${e === "incerteza" ? "border-dashed" : ""} ${compacto ? "py-0" : ""}`}
    >
      <GlifoV3 estatuto={e} />
      {ROTULO[tipo]}
    </span>
  );
}

// ------------------------------------------------------------------ cenário: letra e cores (só em fio, letra e rótulo)

export const COR_CENARIO: Record<CenarioId, { texto: string; borda: string; fundo: string; suave: string }> = {
  A: { texto: "text-v3-cenario-a", borda: "border-v3-cenario-a", fundo: "bg-v3-cenario-a", suave: "bg-v3-cenario-a-suave" },
  B: { texto: "text-v3-cenario-b", borda: "border-v3-cenario-b", fundo: "bg-v3-cenario-b", suave: "bg-v3-cenario-b-suave" },
  C: { texto: "text-v3-cenario-c", borda: "border-v3-cenario-c", fundo: "bg-v3-cenario-c", suave: "bg-v3-cenario-c-suave" },
};

export function LetraCenario({ id, tamanho = 28 }: { id: CenarioId; tamanho?: number }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center border v3-numeral ${COR_CENARIO[id].borda} ${COR_CENARIO[id].texto}`}
      style={{ width: tamanho, height: tamanho, borderRadius: Math.round(tamanho / 3) }}
    >
      {id}
    </span>
  );
}

// ------------------------------------------------------------------ grafismos (Affinity, versões claro e escuro)

const GRAFISMOS = {
  vazio: { claro: vazioClaro, escuro: vazioEscuro, w: 160, h: 96 },
  cenarios: { claro: cenariosClaro, escuro: cenariosEscuro, w: 320, h: 120 },
} as const;

export function Grafismo({ nome, largura, className = "" }: { nome: keyof typeof GRAFISMOS; largura?: number; className?: string }) {
  const { temaEfetivo } = usePreferencias();
  const g = GRAFISMOS[nome];
  const w = largura ?? g.w;
  return <img src={g[temaEfetivo]} width={w} height={Math.round((w * g.h) / g.w)} alt="" aria-hidden="true" draggable={false} className={`block max-w-full ${className}`} />;
}

// ------------------------------------------------------------------ estado (3:274)

/** Vazio honesto: o que falta e o próximo passo. Nunca dado simulado. */
export function EstadoV3({
  tipo = "vazio",
  titulo,
  children,
  acao,
  grafismo = true,
  moldura = true,
  nivel,
}: {
  tipo?: "vazio" | "carregando" | "erro";
  titulo: string;
  /** Quando o estado é a página inteira (404), o título vira o h1 dela. */
  nivel?: 1;
  children?: ReactNode;
  acao?: ReactNode;
  grafismo?: boolean;
  moldura?: boolean;
}) {
  const papel = tipo === "carregando" ? { role: "status" as const } : tipo === "erro" ? { role: "alert" as const } : {};
  return (
    <div
      {...papel}
      className={`flex flex-col items-start gap-3 ${moldura ? `rounded-[14px] border border-dashed p-6 sm:p-8 ${tipo === "erro" ? "border-v3-erro bg-v3-erro-suave" : "border-v3-linha-forte"}` : ""}`}
    >
      {tipo === "vazio" && grafismo && <Grafismo nome="vazio" largura={64} />}
      {tipo === "carregando" && (
        <span className="inline-flex items-center gap-2 v3-legenda text-v3-texto-3">
          <Loader2 size={16} className="v3-gira" aria-hidden="true" />
          Carregando…
        </span>
      )}
      {tipo === "erro" && <AlertTriangle size={18} className="text-v3-erro" aria-hidden="true" />}
      {nivel === 1 ? <h1 className="m-0 v3-subtitulo text-v3-texto">{titulo}</h1> : <p className="m-0 v3-subtitulo text-v3-texto">{titulo}</p>}
      {children && <div className="max-w-[60ch] v3-corpo text-v3-texto-2">{children}</div>}
      {acao && <div className="pt-1">{acao}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ aviso (3:289)

const AVISO = {
  alerta: { papel: "note", caixa: "border-v3-atencao/40 bg-v3-atencao-suave", cor: "text-v3-atencao", Icone: AlertTriangle },
  informacao: { papel: "note", caixa: "border-v3-acao/30 bg-v3-acao-suave", cor: "text-v3-acao", Icone: Info },
  erro: { papel: "alert", caixa: "border-v3-erro/40 bg-v3-erro-suave", cor: "text-v3-erro", Icone: AlertTriangle },
  sucesso: { papel: "status", caixa: "border-v3-sucesso/40 bg-v3-sucesso-suave", cor: "text-v3-sucesso", Icone: Check },
} as const;

export function AvisoV3({ tipo = "alerta", titulo, children }: { tipo?: keyof typeof AVISO; titulo: string; children?: ReactNode }) {
  const { papel, caixa, cor, Icone } = AVISO[tipo];
  return (
    <div role={papel} className={`flex gap-3 rounded-[12px] border px-4 py-3.5 ${caixa}`}>
      <Icone size={18} className={`mt-0.5 shrink-0 ${cor}`} aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="m-0 font-semibold v3-corpo text-v3-texto">{titulo}</p>
        {children && <div className="v3-legenda text-v3-texto-2">{children}</div>}
      </div>
    </div>
  );
}

/** Título de bloco dentro de uma página (Inter 20, v4), com uma linha de apoio quando ela diz algo a mais. */
export function TituloDeBloco({ children, id, apoio, nivel = 2 }: { children: ReactNode; id?: string; apoio?: ReactNode; nivel?: 2 | 3 }) {
  const H = nivel === 2 ? "h2" : "h3";
  return (
    <div className="flex flex-col gap-1">
      <H id={id} className="m-0 v3-secao text-v3-texto">
        {children}
      </H>
      {apoio && <p className="m-0 v3-legenda text-v3-texto-3">{apoio}</p>}
    </div>
  );
}
