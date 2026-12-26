/**
 * Peças comuns às telas da análise: o painel "Como esta análise foi feita", a evidência que abre no lugar, a confiança
 * da análise e o bloco recolhível.
 */
import { Check, ChevronDown, CircleAlert, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import type { Afirmacao, Fonte } from "../../../types/fonte";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { dataDaFonte } from "../../../utils/data";
import { LinkDaFonte } from "../../common/LinkDaFonte";
import { PainelLateral } from "../../ui/painel-lateral-preguicoso";
import { useResultado } from "../investigacao/contexto";
import { ChipEpistemico } from "../../v3/primitivos";
import { citacaoDaEvidencia, etapasDaInvestigacao, GLOSSARIO, numerosDasFontes } from "./prospectiva";
import { useChatDaAnalise } from "./chatContexto";

// ------------------------------------------------------------------ o método

/**
 * "Como esta análise foi feita" (20:2348): as 6 etapas, o que foi conferido, o que a conferência descartou e o
 * glossário. O número da etapa diz a ordem; o estado só aparece na etapa que não foi feita (§34: o que se repete em
 * toda linha não é escrito em toda linha).
 */
export function PainelMetodo({ r, aberto, aoFechar }: { r: ResultadoDeInvestigacao; aberto: boolean; aoFechar: () => void }) {
  const etapas = etapasDaInvestigacao(r);
  const titulo = useId();
  // Folha que vem da direita (Animate UI · Dialog com data-side): entra e sai animada; foco preso, Esc e véu fecham.
  return (
    <PainelLateral aberto={aberto} aoFechar={aoFechar} lado="right" rotuloPor={titulo} className="flex w-[min(480px,100vw)] flex-col gap-5 overflow-y-auto bg-v3-elevada p-6 shadow-v3-elevada sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titulo} className="m-0 pt-1.5 v3-titulo text-v3-texto">
            Como esta análise foi feita
          </h2>
          <button type="button" onClick={aoFechar} aria-label="Fechar o painel do método" className="grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-recuo">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p className="m-0 v3-corpo text-v3-texto-2">A Iris não adivinha o futuro. Ela segue seis etapas e mostra o caminho. Os cenários são plausíveis, não previstos.</p>
        <ol className="m-0 flex list-none flex-col p-0">
          {etapas.map((e, i) => {
            const feita = e.feito === "feito";
            return (
              <li key={e.titulo} className="flex gap-3 py-2.5">
                <span
                  aria-hidden="true"
                  className={`grid size-6 shrink-0 place-items-center rounded-full border v3-numeral ${feita ? "border-v3-texto text-v3-texto" : "border-dashed border-v3-texto-3 text-v3-texto-3"}`}
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="m-0 v3-corpo font-semibold text-v3-texto">{e.titulo}</p>
                  <p className="m-0 v3-legenda text-v3-texto-2">{feita ? e.oQue : "Esta análise ainda não tem esta etapa."}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {!!r.conferencias?.length && (
          <section aria-labelledby={`${titulo}-conf`} className="flex flex-col gap-2.5">
            <h3 id={`${titulo}-conf`} className="m-0 v3-corpo font-semibold text-v3-texto">
              O que a Iris conferiu
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {r.conferencias.map((x) => (
                <li key={x.texto} className="flex items-start gap-2.5 v3-legenda text-v3-texto-2">
                  {x.ok ? <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-v3-texto-3" /> : <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-v3-atencao" />}
                  <span>
                    {!x.ok && <span className="font-medium text-v3-texto">Atenção: </span>}
                    {x.texto}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {r.descartes && (
          <section aria-labelledby={`${titulo}-desc`} className="flex flex-col gap-2.5">
            <h3 id={`${titulo}-desc`} className="m-0 v3-corpo font-semibold text-v3-texto">
              O que a conferência descartou
            </h3>
            {r.descartes.length === 0 ? (
              <p className="m-0 v3-legenda text-v3-texto-2">Nada foi descartado nesta análise.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {r.descartes.map((d) => (
                  <li key={d.motivo} className="flex items-baseline justify-between gap-3 v3-legenda text-v3-texto-2">
                    <span>{d.motivo}</span>
                    <span className="v3-numeral text-v3-texto">{d.quantidade}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <section aria-labelledby={`${titulo}-glos`} className="flex flex-col gap-2.5">
          <h3 id={`${titulo}-glos`} className="m-0 v3-corpo font-semibold text-v3-texto">
            Palavras do método
          </h3>
          <dl className="m-0 flex flex-col gap-1.5">
            {GLOSSARIO.map((g) => (
              <div key={g.termo} className="v3-legenda text-v3-texto">
                <dt className="inline font-medium">{g.termo}:</dt> <dd className="inline m-0 text-v3-texto-2">{g.def}</dd>
              </div>
            ))}
          </dl>
        </section>
        <p className="m-0 v3-legenda text-v3-texto-3">
          Versão {r.versao} · {r.metodos.filter((m) => m.aplicacao !== "nao-aplicado").length} métodos aplicados. Detalhes em Fundamentos, no bloco “Fontes e método”.
        </p>
    </PainelLateral>
  );
}

// ------------------------------------------------------------------ evidência inline

/** Texto que o servidor grava no lugar da interpretação quando a afirmação é fato (não é inferência). */
const SEM_INTERPRETACAO = new Set(["registrado na fonte.", "registrado na fonte"]);

/**
 * A linha "Inferência: …" só aparece quando há interpretação de verdade: não vazia, não o texto de preenchimento do
 * servidor para fatos e não a própria afirmação repetida (o servidor copia a afirmação, que pode ser hipótese).
 */
export function temInterpretacao(e: { interpretacao?: string; afirmacao?: string }) {
  const t = (e.interpretacao ?? "").trim();
  return !!t && !SEM_INTERPRETACAO.has(t.toLowerCase()) && t !== (e.afirmacao ?? "").trim();
}

/**
 * As evidências por extenso: a citação, de onde ela é e, se houver, a interpretação. Duas afirmações podem usar a mesma
 * prova: a citação repetida aparece uma vez, com as interpretações das duas.
 */
export function ListaDeEvidencias({ evidencias }: { evidencias?: string[] }) {
  const { ix } = useResultado();
  const provas = new Map<string, { descricao?: string; fontes: { n: number; fonte: Fonte; trecho?: string; pagina?: number }[]; leituras: string[] }>();
  for (const id of evidencias ?? []) {
    const e = ix.evidencias.get(id);
    if (!e) continue;
    const fontes = numerosDasFontes(ix, [id]).map(({ n, fonte }) => ({ n, fonte, ...citacaoDaEvidencia(ix.evidencias.values(), e, fonte) }));
    const descricao = fontes.length ? fontes[0].descricao : e.evidencia;
    const chave = JSON.stringify([descricao, fontes.map((f) => [f.n, f.trecho])]);
    const prova = provas.get(chave) ?? { descricao, fontes, leituras: [] };
    if (temInterpretacao(e) && !prova.leituras.includes(e.interpretacao)) prova.leituras.push(e.interpretacao);
    provas.set(chave, prova);
  }
  return [...provas].map(([chave, { descricao, fontes, leituras }]) => (
    <div key={chave} className="flex flex-col gap-2">
      {descricao && (
        <p className="m-0 v3-legenda text-v3-texto">
          <span className="font-medium">O que a fonte mostra: </span>
          {descricao}
        </p>
      )}
      {fontes.map(({ n, fonte, trecho, pagina }) => (
        <div key={fonte.id} className="flex flex-col gap-1">
          {trecho && <blockquote className="m-0 font-serifa text-[1.0625rem] leading-[1.65] text-v3-texto italic">“{trecho}”</blockquote>}
          <p className="m-0 v3-legenda text-v3-texto-2">
            <span className="v3-dados text-v3-acao">[{n}]</span>{" "}
            <LinkDaFonte fonte={{ ...fonte, pagina }} trecho={trecho} className="v3-link" semLink="">
              {fonte.titulo}
            </LinkDaFonte>{" "}
            · {[fonte.veiculo, dataDaFonte(fonte.data), pagina && `página ${pagina}`].filter(Boolean).join(" · ")}
            {fonte.conferencia === "nao-conferido" && " · trecho não conferido"}
            {fonte.demonstrativa && " · referência ilustrativa"}
          </p>
        </div>
      ))}
      {leituras.map((l) => (
        <p key={l} className="m-0 flex flex-wrap items-center gap-2 v3-legenda text-v3-texto-2">
          <ChipEpistemico tipo="inferencia" />
          {l}
        </p>
      ))}
    </div>
  ));
}

/** "Fonte [n]" junto de uma afirmação: abre o que a fonte mostra, o trecho e a interpretação, sem sair do lugar. */
export function VerEvidencia({ evidencias, perguntar }: { evidencias?: string[]; perguntar?: { rotulo: string } }) {
  const { ix } = useResultado();
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const { focar } = useChatDaAnalise();
  const lista = (evidencias ?? []).map((e) => ix.evidencias.get(e)).filter((e): e is NonNullable<typeof e> => !!e);
  if (!lista.length) return <span className="v3-legenda text-v3-texto-3">sem fonte ligada</span>;
  const fontes = numerosDasFontes(ix, evidencias);
  return (
    <>
      <button type="button" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto((v) => !v)} className="hz-alvo inline-flex items-center gap-1 v3-link v3-legenda">
        {fontes.length > 1 ? "Fontes" : "Fonte"}{" "}
        {fontes.length > 0 && <span className="v3-dados">{fontes.map((f) => `[${f.n}]`).join(" ")}</span>}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-150 print:hidden ${aberto ? "rotate-180" : ""}`} />
      </button>
      {aberto && (
        <div id={id} className="v3-entra mt-2 flex w-full basis-full flex-col gap-3 rounded-[10px] bg-v3-recuo p-4">
          <ListaDeEvidencias evidencias={evidencias} />
          {perguntar && (
            <button type="button" className="w-fit v3-link v3-legenda" onClick={() => focar({ tipo: "evidencia", rotulo: perguntar.rotulo })}>
              Perguntar à Iris sobre isto
            </button>
          )}
        </div>
      )}
    </>
  );
}

/**
 * Uma afirmação, o tipo dela e a fonte.
 * `emLinha`: com largura, a fonte fica à direita da frase, na mesma linha (listas longas ocupam metade da altura).
 * `semTipo`: quando o bloco já diz o tipo de todas ("São inferências da análise"), o selo não se repete em cada item.
 */
export function AfirmacaoComEvidencia({ a, numero, semTipo = false, emLinha = false }: { a: Afirmacao; numero?: string; semTipo?: boolean; emLinha?: boolean }) {
  const evidencia = a.evidencias?.length ? <VerEvidencia evidencias={a.evidencias} perguntar={{ rotulo: a.texto.slice(0, 80) }} /> : null;
  if (emLinha && semTipo)
    return (
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p className="m-0 min-w-[min(100%,22rem)] flex-1 v3-corpo text-v3-texto">{a.texto}</p>
        {evidencia}
      </div>
    );
  return (
    <div className="flex gap-3">
      {numero && <span className="w-6 shrink-0 pt-1 v3-numeral text-v3-texto-3">{numero}</span>}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="m-0 v3-corpo text-v3-texto">{a.texto}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {!semTipo && <ChipEpistemico tipo={a.tipo} />}
          {evidencia}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ confiança

/** A confiança na análise, em palavra, com o porquê a um toque. Sem o dado, nada aparece. */
export function ConfiancaDaAnalise({ r }: { r: ResultadoDeInvestigacao }) {
  const [porque, setPorque] = useState(false);
  const id = useId();
  const c = r.confianca;
  if (!c) return null;
  return (
    <div className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-1.5 v3-legenda text-v3-texto-2">
      <p className="m-0 flex flex-wrap items-baseline gap-x-3">
        <span>
          Confiança da análise: <span className="font-medium text-v3-texto">{c.nivel}</span>
        </span>
        <button type="button" className="hz-alvo v3-link" aria-expanded={porque} aria-controls={id} onClick={() => setPorque((v) => !v)}>
          Por quê?
        </button>
      </p>
      {porque && (
        <div id={id} className="v3-entra flex flex-col gap-1">
          <p className="m-0">{c.justificativa}</p>
          {c.criterio && <p className="m-0">Critério: {c.criterio}</p>}
          <p className="m-0 text-v3-texto-3">É a confiança na análise (fontes, cobertura, coerência), não a chance de um cenário acontecer.</p>
        </div>
      )}
    </div>
  );
}

/** Bloco recolhível: <details>, aberto na impressão (utils/impressao.ts). */
export function Expansivel({
  resumo,
  children,
  aberto,
  aoAlternar,
  className = "",
}: {
  resumo: ReactNode;
  children: ReactNode;
  aberto?: boolean;
  aoAlternar?: (aberto: boolean) => void;
  className?: string;
}) {
  return (
    <details className={`v3-expansivel ${className}`} open={aberto} onToggle={(e) => aoAlternar?.((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="flex items-start gap-4 rounded-[10px]">
        <div className="min-w-0 flex-1">{resumo}</div>
        <ChevronDown size={20} aria-hidden="true" className="v3-seta mt-1 shrink-0 text-v3-texto-2" />
      </summary>
      {children}
    </details>
  );
}
