/**
 * Sinais a observar (design-system-v3 §34): uma linha por sinal, com o que ele diz e que futuro reforça ou enfraquece.
 * Aberta, conta onde verificar, até quando e, se a análise disse, como ler e o que conta como "não ocorreu".
 *
 * - `Sinais`: dentro da análise. O sinal citado pela conversa já vem aberto. `cenario` mostra os sinais de um futuro só:
 *   aí o efeito é o título do grupo, e a linha não o repete.
 * - `AgendaDeSinais`: na página Monitoramento (§35), em ordem de prazo e com o prazo na frente. A Iris ainda não confere
 *   sozinha, então é a pessoa que marca o que viu; a marca aparece também dentro da análise.
 */
import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useSinaisVistos, type SinalVisto } from "../../../hooks/useArmazenamentoLocal";
import type { CenarioId } from "../../../types/cenario";
import type { Sinal } from "../../../types/evento";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { dataDaFonte } from "../../../utils/data";
import { diaDe, lerPrazo } from "../../../utils/periodo";
import { Segmentado } from "../../ui/segmentado";
import { COR_CENARIO } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { useChatDaAnalise } from "./chatContexto";
import { CLASSE_CITADO, marcaDeCitado, SeloCitado, useCitado } from "./visao";
import "./analise.css";

function Letras({ ids }: { ids: CenarioId[] }) {
  return (
    <>
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && (i === ids.length - 1 ? " e " : ", ")}
          <span className={`v3-numeral ${COR_CENARIO[id].texto}`}>{id}</span>
        </span>
      ))}
    </>
  );
}

/** "Reforça A e B, enfraquece C." Sem efeito declarado, não diz nada. */
function Efeito({ s }: { s: Sinal }) {
  if (!s.favorece.length && !s.enfraquece.length) return null;
  return (
    <span className="v3-legenda text-v3-texto-2">
      {s.favorece.length > 0 && (
        <>
          Reforça <Letras ids={s.favorece} />
        </>
      )}
      {s.favorece.length > 0 && s.enfraquece.length > 0 && ", "}
      {s.enfraquece.length > 0 && (
        <>
          {s.favorece.length ? "enfraquece " : "Enfraquece "}
          <Letras ids={s.enfraquece} />
        </>
      )}
    </span>
  );
}

const VISTO: Record<SinalVisto["estado"], string> = { ocorreu: "Aconteceu", nao: "Não aconteceu" };
function Marca({ visto }: { visto?: SinalVisto }) {
  if (!visto) return null;
  return (
    <span className="v3-legenda text-v3-texto">
      <span className="font-medium">{VISTO[visto.estado]}</span>, você marcou em {dataDaFonte(visto.em.slice(0, 10))}
    </span>
  );
}

/** O que a linha conta quando abre. */
function Detalhe({ r, s, prazo = true, children }: { r: ResultadoDeInvestigacao; s: Sinal; prazo?: boolean; children?: ReactNode }) {
  // o motor guarda o id da força; a análise antiga, o nome dela
  const forca = r.variaveis.find((v) => v.id === s.variavel)?.nome ?? s.variavel;
  return (
    <div className="flex max-w-leitura flex-col gap-1.5 pb-5 v3-legenda text-v3-texto-2">
      {s.leitura && <p className="m-0 v3-corpo text-v3-texto-2">{s.leitura}</p>}
      <p className="m-0">
        Onde verificar: {s.ondeAcompanhar}
        {prazo && s.quando ? ` · ${s.quando}` : ""}
      </p>
      {s.naoOcorreu && <p className="m-0">Não ocorreu se: {s.naoOcorreu}</p>}
      {forca && <p className="m-0">Ligado a: {forca}</p>}
      {children}
    </div>
  );
}

// ------------------------------------------------------------------ dentro da análise

function SinalNaLista({ s, cenario }: { s: Sinal; cenario?: CenarioId }) {
  const { r } = useResultado();
  const { focar } = useChatDaAnalise();
  const { vistos } = useSinaisVistos(r.id);
  const citado = useCitado("sinal", s.id);
  const [aberto, setAberto] = useState(!!citado);
  useEffect(() => {
    if (citado) setAberto(true);
  }, [citado]);
  return (
    <li data-sinal={s.id} data-citado={marcaDeCitado(citado)} className={`rounded-[10px] border border-transparent ${citado ? `${CLASSE_CITADO} px-3` : ""}`}>
      {/* no papel, o detalhe do sinal sai uma vez só, na lista geral dos Fundamentos */}
      <details className="v3-expansivel an-linha" data-papel={cenario && "fechado"} open={aberto} onToggle={(e) => setAberto((e.currentTarget as HTMLDetailsElement).open)}>
        <summary className="flex items-start gap-3 rounded-[10px]">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="v3-corpo text-v3-texto">{s.sinal}</span>
            {!cenario && <Efeito s={s} />}
            <Marca visto={vistos[s.id]} />
          </span>
          {citado && <SeloCitado n={citado.n} />}
          <ChevronDown size={18} aria-hidden="true" className="v3-seta mt-1 shrink-0 text-v3-texto-3" />
        </summary>
        <Detalhe r={r} s={s}>
          <button type="button" onClick={() => focar({ tipo: "sinal", rotulo: s.sinal, cenario })} className="hz-alvo v3-link self-start print:hidden">
            Perguntar sobre este sinal
          </button>
        </Detalhe>
      </details>
    </li>
  );
}

export function Sinais({ sinais, cenario, rotulo }: { sinais: Sinal[]; cenario?: CenarioId; rotulo: string }) {
  return (
    <ul aria-label={rotulo} className="an-sinais m-0 flex list-none flex-col p-0">
      {sinais.map((s) => (
        <SinalNaLista key={s.id} s={s} cenario={cenario} />
      ))}
    </ul>
  );
}

// ------------------------------------------------------------------ na página Monitoramento

/** Os sinais em ordem de prazo. O que não tem ano ("Anual") fica no fim: vale o tempo todo. */
export function agenda(sinais: Sinal[], agora = new Date()): { s: Sinal; vencido: boolean }[] {
  const hoje = diaDe(agora);
  return sinais
    .map((s) => ({ s, p: lerPrazo(s.quando) }))
    .sort((a, b) => (a.p && b.p ? a.p.ordem - b.p.ordem || a.p.ate - b.p.ate : Number(!a.p) - Number(!b.p)))
    .map(({ s, p }) => ({ s, vencido: !!p && p.ate < hoje }));
}

export function AgendaDeSinais({ r }: { r: ResultadoDeInvestigacao }) {
  const { vistos, marcar } = useSinaisVistos(r.id);
  const itens = useMemo(() => agenda(r.sinais), [r.sinais]);
  return (
    <ul aria-label="Sinais a observar" className="an-sinais an-agenda m-0 flex list-none flex-col p-0">
      {itens.map(({ s, vencido }) => {
        const visto = vistos[s.id];
        return (
          <li key={s.id} data-sinal={s.id}>
            <details className="v3-expansivel an-linha">
              <summary className="an-agenda-linha rounded-[10px]">
                <span className="an-agenda-prazo v3-legenda text-v3-texto-2">{s.quando || "Sem prazo"}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="v3-corpo font-medium text-v3-texto">{s.sinal}</span>
                  <Efeito s={s} />
                  <Marca visto={visto} />
                  {vencido && !visto && <span className="v3-legenda text-v3-atencao">O prazo passou. Aconteceu?</span>}
                </span>
                <ChevronDown size={18} aria-hidden="true" className="v3-seta mt-1 shrink-0 text-v3-texto-3" />
              </summary>
              <div className="an-agenda-detalhe">
                <Detalhe r={r} s={s} prazo={false}>
                  <div className="mt-2 flex flex-col items-start gap-1.5 print:hidden">
                    <p className="m-0 font-medium text-v3-texto">O que você viu ao conferir?</p>
                    <Segmentado<"espera" | SinalVisto["estado"]>
                      rotulo={`O que você viu: ${s.sinal}`}
                      valor={visto?.estado ?? "espera"}
                      onMudar={(v) => marcar(s.id, v === "espera" ? null : v)}
                      classe="v3-escolha"
                      opcoes={[
                        { id: "espera", conteudo: "Nada ainda" },
                        { id: "ocorreu", conteudo: VISTO.ocorreu },
                        { id: "nao", conteudo: VISTO.nao },
                      ]}
                    />
                  </div>
                </Detalhe>
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
