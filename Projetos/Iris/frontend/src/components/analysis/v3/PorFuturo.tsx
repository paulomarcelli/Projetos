/**
 * Linhas × futuros (design-system-v3 §34): a peça que compara qualquer coisa nos três futuros. À esquerda, o que é;
 * depois, uma palavra por futuro; a linha abre no lugar e conta o porquê. As opções e as forças usam a mesma peça:
 * quem aprende uma lê a outra.
 *
 * É uma lista de recolhíveis, e não uma tabela, porque cada linha abre um texto. A letra do futuro fica no alto da
 * coluna quando há largura e, no estreito, colada à palavra. Para leitor de tela, cada célula diz o cenário.
 */
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, Waves } from "lucide-react";
import type { ReactNode } from "react";
import type { CenarioId, EstadoDaForca } from "../../../types/cenario";
import type { ResultadoDaProva } from "../../../types/investigacao";
import { COR_CENARIO, LetraCenario } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { ESTADO, letrasDosCenarios, PROVA } from "./futuros";
import "./analise.css";

type Celula = { prova: ResultadoDaProva } | { estado: EstadoDaForca } | null;
export interface LinhaPorFuturo {
  id: string;
  nome: string;
  apoio?: ReactNode;
  /** Sem células, a linha é só o nome: a análise não disse o rumo em cada futuro. */
  celulas?: Partial<Record<CenarioId, Celula>>;
  detalhe: ReactNode;
}

const SETA = { sobe: ArrowUp, cai: ArrowDown, estavel: ArrowRight, oscila: Waves } as const;

function Conteudo({ x }: { x: Celula | undefined }) {
  if (!x) return <span className="text-v3-texto-3">Sem dado</span>;
  if ("prova" in x)
    return (
      <>
        <span aria-hidden="true" className="pf-marca" data-marca={x.prova} />
        {PROVA[x.prova]}
      </>
    );
  const Seta = SETA[x.estado];
  return (
    <>
      <Seta size={14} aria-hidden="true" />
      {ESTADO[x.estado]}
    </>
  );
}

/** `titulo` entra na linha das letras: o nome do grupo e as colunas se leem juntos. */
export function PorFuturo({ rotulo, titulo, linhas }: { rotulo: string; titulo?: ReactNode; linhas: LinhaPorFuturo[] }) {
  const { r } = useResultado();
  const letras = letrasDosCenarios(r);
  const comCelulas = linhas.some((l) => l.celulas);
  return (
    <div className="pf">
      {(comCelulas || titulo) && (
        <div className="pf-topo">
          <div className="min-w-0">{titulo}</div>
          {comCelulas &&
            letras.map((id) => (
              <span key={id} aria-hidden="true" className="pf-coluna">
                <LetraCenario id={id} tamanho={24} />
              </span>
            ))}
        </div>
      )}
      <ul aria-label={rotulo} className="pf-lista">
        {linhas.map((l) => (
          <li key={l.id} data-linha={l.id}>
            <details className="v3-expansivel pf-linha">
              <summary>
                <div className="pf-grade">
                  <div className="pf-nome">
                    <span className="v3-corpo font-medium text-v3-texto">{l.nome}</span>
                    {l.apoio && <span className="v3-legenda text-v3-texto-2">{l.apoio}</span>}
                  </div>
                  {l.celulas &&
                    letras.map((id) => {
                      const x = l.celulas?.[id];
                      return (
                        <span key={id} className="pf-celula" data-fraca={x && "prova" in x && x.prova === "falha" ? "" : undefined}>
                          <span className="sr-only">Cenário {id}: </span>
                          <span aria-hidden="true" className={`pf-letra ${COR_CENARIO[id].texto}`}>
                            {id}
                          </span>
                          <Conteudo x={x} />
                        </span>
                      );
                    })}
                </div>
                <ChevronDown size={18} aria-hidden="true" className="v3-seta pf-seta" />
              </summary>
              <div className="pf-detalhe">{l.detalhe}</div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Uma frase por futuro, com a letra na frente. */
export function PorquePorFuturo({ textos }: { textos: Partial<Record<CenarioId, string>> }) {
  return (
    <dl className="pf-porque">
      {(Object.keys(textos) as CenarioId[]).sort().map((id) => (
        <div key={id} className="contents">
          <dt>
            <span className="sr-only">Cenário </span>
            <span className={`pf-letra ${COR_CENARIO[id].texto}`}>{id}</span>
          </dt>
          <dd>{textos[id]}</dd>
        </div>
      ))}
    </dl>
  );
}
