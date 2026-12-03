/**
 * Progresso da análise pelo método (direção v4, design-system-v3 §18.4). Três formas, um só dado (as etapas emitidas
 * pelo motor), sempre em palavras e nunca em porcentagem:
 *   - `PilulaPensando`: a linha "Criando a análise · <etapa>" que abre e fecha a lista (padrão "thinking" de chat de IA,
 *     referência 21st.dev thinking-prompt-input, reescrita com os tokens v3);
 *   - `ListaDeEtapas`: a lista vertical ligada por um trilho (o que foi feito, o que está em andamento, o que falta);
 *   - `PipelineDoMetodo`: as 5 etapas em nós ligados por um fio pontilhado, com um ponto que corre só na etapa em
 *     andamento (referência 21st.dev ai-agent-pipeline). Fica no lugar da análise enquanto ela não existe.
 * O ponto que corre e o brilho do texto param com prefers-reduced-motion (v3.css).
 */
import { Check, ChevronDown, Loader2, Sparkles, X } from "lucide-react";
import { useId, useState } from "react";
import type { Etapa } from "../../../types/conversa";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";

export type EstadoEtapa = "feita" | "andamento" | "aguardando" | "proxima" | "planejada" | "falhou";
export interface ItemDeEtapa {
  titulo: string;
  achado: string;
  estado: EstadoEtapa;
}
export const PALAVRA_DA_ETAPA: Record<EstadoEtapa, string> = { feita: "feita", andamento: "em andamento", aguardando: "aguardando", proxima: "próxima fase", planejada: "planejada", falhou: "falhou" };

/** As 5 etapas depois da pergunta, com o estado vindo do motor (etapas emitidas). Nunca porcentagem. */
export function etapasDoProgresso(etapas: Etapa[], r: ResultadoDeInvestigacao | null, falhou: boolean): ItemDeEtapa[] {
  const ultima = etapas.at(-1);
  // onde o motor está: pergunta/evidências → 0, atores → 1, cenários → 3 (fatores e cenários saem juntos)
  const atual = ultima === "atores" ? 1 : ultima === "cenarios" ? 3 : 0;
  const nomes = [
    { titulo: "Evidências", andamento: "Buscando trechos na base, cada um ligado ao documento e à página.", feita: r ? `${r.evidencias.length} evidências de ${r.fontes.length} fontes, cada uma ligada à fonte.` : "Trechos reunidos, cada um ligado ao documento e à página." },
    { titulo: "Sistema e atores", andamento: "Extraindo atores e relações das fontes.", feita: r ? `${r.atores.length} atores e ${r.relacoes.length} relações, cada ligação com a evidência.` : "Atores e relações extraídos, cada ligação com a evidência." },
    { titulo: "Fatores de mudança", andamento: "Tendências pesadas e incertezas críticas.", feita: r ? `${r.variaveis.length} variáveis-chave e ${r.incertezas.length} incertezas críticas.` : "Tendências pesadas e incertezas críticas." },
    { titulo: "Cenários", andamento: "Saem da combinação de hipóteses sobre as incertezas críticas.", feita: "Um de referência e os alternativos." },
    { titulo: "Indicadores", andamento: "Sinais que reforçam ou enfraquecem cada futuro.", feita: "Sinais que reforçam ou enfraquecem cada futuro." },
  ];
  return nomes.map((n, i): ItemDeEtapa => {
    const em = i === atual || (atual === 3 && i === 2 && !r);
    const estado: EstadoEtapa = i < atual && !(atual === 3 && i === 2 && !r) ? "feita" : em ? (falhou ? "falhou" : "andamento") : "aguardando";
    return { titulo: n.titulo, achado: estado === "feita" ? n.feita : estado === "falhou" ? "Parou aqui. O que já foi feito não se perdeu." : n.andamento, estado };
  });
}

function Glifo({ e }: { e: EstadoEtapa }) {
  const base = "relative z-[1] grid size-6 shrink-0 place-items-center rounded-full border";
  if (e === "feita")
    return (
      <span aria-hidden="true" className={`${base} border-v3-texto bg-v3-texto text-v3-fundo`}>
        <Check size={13} strokeWidth={2.5} />
      </span>
    );
  if (e === "andamento")
    return (
      <span aria-hidden="true" className={`${base} border-v3-acao bg-v3-acao-suave text-v3-acao`}>
        <Loader2 size={14} className="v3-gira" />
      </span>
    );
  if (e === "falhou")
    return (
      <span aria-hidden="true" className={`${base} border-v3-erro bg-v3-erro-suave text-v3-erro`}>
        <X size={13} strokeWidth={2.5} />
      </span>
    );
  return <span aria-hidden="true" className={`${base} bg-v3-fundo ${e === "aguardando" ? "border-v3-linha-campo" : "border-dashed border-v3-linha-campo"}`} />;
}

/** Lista vertical: um trilho liga os glifos; a etapa em andamento tem aria-current="step". */
export function ListaDeEtapas({ itens }: { itens: ItemDeEtapa[] }) {
  return (
    <ul role="list" aria-label="Etapas do método prospectivo" aria-live="polite" className="v3-trilho m-0 flex list-none flex-col gap-0 p-0">
      {itens.map((x) => (
        <li key={x.titulo} aria-current={x.estado === "andamento" ? "step" : undefined} className="relative flex gap-3 py-2">
          <Glifo e={x.estado} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className={`v3-corpo font-semibold ${x.estado === "aguardando" || x.estado === "planejada" ? "text-v3-texto-2" : "text-v3-texto"}`}>{x.titulo}</span>
              <span className={`v3-dados ${x.estado === "andamento" ? "text-v3-acao" : x.estado === "falhou" ? "text-v3-erro" : "text-v3-texto-3"}`}>{PALAVRA_DA_ETAPA[x.estado]}</span>
            </span>
            <span className="v3-legenda text-v3-texto-2">{x.achado}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** "Criando a análise · <etapa>": a pílula que resume o trabalho e abre a lista (aberta por padrão enquanto roda). */
export function PilulaPensando({ itens, rotulo = "Criando a análise", aberta: inicial = true }: { itens: ItemDeEtapa[]; rotulo?: string; aberta?: boolean }) {
  const [aberta, setAberta] = useState(inicial);
  const id = useId();
  const atual = itens.find((x) => x.estado === "andamento" || x.estado === "falhou");
  const feitas = itens.filter((x) => x.estado === "feita").length;
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={aberta}
        aria-controls={id}
        onClick={() => setAberta((v) => !v)}
        className="inline-flex min-h-11 w-fit max-w-full items-center gap-2 rounded-full border border-v3-linha-forte bg-v3-superficie py-1.5 pr-3 pl-3 text-left v3-legenda text-v3-texto-2 hover:bg-v3-recuo"
      >
        <Sparkles size={15} aria-hidden="true" className="shrink-0 text-v3-acao" />
        <span className={`truncate font-medium ${atual?.estado === "andamento" ? "v3-brilho-texto" : ""}`}>
          {rotulo}
          {atual ? ` · ${atual.titulo.toLowerCase()}` : ""}
        </span>
        <span className="shrink-0 v3-dados text-v3-texto-3">
          {feitas} de {itens.length} etapas
        </span>
        <ChevronDown size={15} aria-hidden="true" className={`shrink-0 transition-transform ${aberta ? "rotate-180" : ""}`} />
      </button>
      <div id={id} hidden={!aberta} className="pl-1">
        <ListaDeEtapas itens={itens} />
      </div>
    </div>
  );
}

/** As etapas em nós ligados (horizontal a partir de 640 px; vertical abaixo). O ponto corre só para a etapa em andamento. */
export function PipelineDoMetodo({ itens }: { itens: ItemDeEtapa[] }) {
  return (
    <ol aria-label="Etapas do método, em andamento" className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-5 sm:gap-0">
      {itens.map((x, i) => {
        const ativo = x.estado === "andamento";
        return (
          <li key={x.titulo} aria-current={ativo ? "step" : undefined} className="relative flex items-center gap-3 sm:flex-col sm:items-stretch sm:gap-2 sm:px-1.5">
            {i > 0 && <span aria-hidden="true" className={`v3-fio-pipeline max-sm:hidden ${itens[i - 1].estado === "feita" && ativo ? "v3-fio-ativo" : ""}`} />}
            <span
              className={`relative z-[1] flex min-h-[60px] flex-1 flex-col justify-center gap-0.5 rounded-[12px] border px-3 py-2 ${
                ativo ? "border-v3-acao bg-v3-acao-suave shadow-v3-cartao" : x.estado === "feita" ? "border-v3-linha-forte bg-v3-superficie" : x.estado === "falhou" ? "border-v3-erro bg-v3-erro-suave" : "border-dashed border-v3-linha-forte bg-transparent"
              }`}
            >
              <span className={`v3-dados ${ativo ? "text-v3-acao" : x.estado === "falhou" ? "text-v3-erro" : "text-v3-texto-3"}`}>{PALAVRA_DA_ETAPA[x.estado]}</span>
              <span className={`v3-legenda font-semibold ${x.estado === "aguardando" ? "text-v3-texto-2" : "text-v3-texto"}`}>{x.titulo}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
