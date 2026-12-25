/**
 * Peças da análise v3: navegação das 3 paradas (isolada: o Paulo ainda pode trocar o segmentado pelo passo-a-passo),
 * etapas do método, painel "Como esta análise foi feita", evidência inline, confiança e horizonte, plausibilidade.
 */
import { LinkExterno } from "../../common/LinkExterno";
import { ChevronDown, X } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Afirmacao } from "../../../types/fonte";
import type { Cenario } from "../../../types/cenario";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { PainelLateral } from "../../ui/painel-lateral-preguicoso";
import { useResultado } from "../investigacao/contexto";
import { ChipEpistemico } from "../../v3/primitivos";
import { etapasDaInvestigacao, GLOSSARIO, numerosDasFontes, PARADAS, type Parada } from "./prospectiva";
import { ESTADO_ETAPA, METODO } from "../../../config/metodo";
import { useChatDaAnalise } from "./chatContexto";

// ------------------------------------------------------------------ paradas (21:176)

/**
 * Segmentado de 3 itens com descrição curta (role="tablist", setas do teclado). No celular vira a barra fixa
 * embaixo (M11, M12). Para trocar pelo passo-a-passo (quadro 21:2890), só este componente muda.
 */
export function NavegacaoParadas({ ativa, aoEscolher, painel = "parada-conteudo" }: { ativa: Parada; aoEscolher: (p: Parada) => void; painel?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const teclado = (e: KeyboardEvent, i: number) => {
    const passo = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const extremo = e.key === "Home" ? 0 : e.key === "End" ? PARADAS.length - 1 : -1;
    if (!passo && extremo < 0) return;
    e.preventDefault();
    const alvo = extremo >= 0 ? extremo : (i + passo + PARADAS.length) % PARADAS.length;
    aoEscolher(PARADAS[alvo].id);
    refs.current[alvo]?.focus();
  };
  const botao = (p: (typeof PARADAS)[number], i: number, barra: boolean) => {
    const sel = p.id === ativa;
    return (
      <button
        key={p.id}
        ref={barra ? undefined : (el) => void (refs.current[i] = el)}
        type="button"
        role="tab"
        id={barra ? undefined : `parada-${p.id}`}
        aria-selected={sel}
        aria-controls={painel}
        tabIndex={sel ? 0 : -1}
        onClick={() => aoEscolher(p.id)}
        onKeyDown={(e) => teclado(e, i)}
        className={
          barra
            ? `flex min-h-14 flex-1 flex-col items-center justify-center rounded-[10px] px-1 v3-legenda leading-tight ${sel ? "bg-v3-primario text-v3-sobre-primario" : "text-v3-texto-2"}`
            : `flex min-h-16 items-center gap-3 rounded-[10px] px-4 py-2.5 text-left transition-colors duration-150 ${sel ? "bg-v3-primario text-v3-sobre-primario" : "text-v3-texto hover:bg-v3-recuo"}`
        }
      >
        {barra ? (
          <>
            <span className="v3-numeral opacity-80">{p.numero}</span>
            <span className="font-medium">{p.nome}</span>
          </>
        ) : (
          <>
            <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full border v3-numeral ${sel ? "border-v3-sobre-primario" : "border-v3-texto-2"}`}>
              {p.numero}
            </span>
            <span className="flex flex-col">
              <span className="v3-corpo font-semibold">{p.nome}</span>
              <span className={`v3-legenda ${sel ? "opacity-85" : "text-v3-texto-3"}`}>{p.descricao}</span>
            </span>
          </>
        )}
      </button>
    );
  };
  return (
    <>
      <div role="tablist" aria-label="Paradas da análise" className="hidden w-fit max-w-full gap-1 rounded-[10px] border border-v3-linha-campo bg-v3-superficie p-1 md:inline-flex print:hidden">
        {PARADAS.map((p, i) => botao(p, i, false))}
      </div>
      {/* Celular: barra fixa embaixo com as 3 paradas (mesmo estado). */}
      <div
        role="tablist"
        aria-label="Paradas da análise"
        className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t border-v3-linha bg-v3-superficie px-2 pt-1.5 md:hidden print:hidden"
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        {PARADAS.map((p, i) => botao(p, i, true))}
      </div>
    </>
  );
}

// ------------------------------------------------------------------ etapas do método (17:287)

export function EtapasDoMetodo({ atual }: { atual: number }) {
  const { r } = useResultado();
  const [aberto, setAberto] = useState(false);
  const etapas = etapasDaInvestigacao(r);
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[10px] border border-v3-linha bg-v3-superficie px-3 py-2">
        <span className="v3-rotulo text-v3-texto-3">Método prospectivo</span>
        <ol aria-label="Etapas do método prospectivo" className="m-0 flex list-none flex-wrap items-center gap-x-1.5 gap-y-1 p-0">
          {etapas.map((e, i) => {
            const n = i + 1;
            const corrente = n === atual;
            return (
              <li key={e.titulo} aria-current={corrente ? "step" : undefined} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true" className="h-px w-3 bg-v3-linha-forte" />}
                <span aria-hidden="true" className={`inline-block size-2 rounded-full ${n <= atual ? (corrente ? "bg-v3-texto" : "bg-v3-texto-3") : "border border-v3-texto-3"}`} />
                <span className={`v3-legenda ${corrente ? "font-semibold text-v3-texto" : n < atual ? "text-v3-texto-2" : "text-v3-texto-3"}`}>
                  {n} {e.curto}
                </span>
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={() => setAberto(true)} className="v3-link v3-legenda" aria-haspopup="dialog">
          Como foi feita?
        </button>
      </div>
      <PainelMetodo r={r} aberto={aberto} aoFechar={() => setAberto(false)} />
    </>
  );
}

/** "Como esta análise foi feita" (20:2348): 6 etapas, o que foi feito em cada uma, estado real e glossário. */
/** Sem `r` (entrada da pergunta): as 6 etapas com o estado real do motor (config/metodo.ts), sem investigação. */
export function PainelMetodo({ r, aberto, aoFechar }: { r?: ResultadoDeInvestigacao; aberto: boolean; aoFechar: () => void }) {
  const etapas = r
    ? etapasDaInvestigacao(r).map((e) => ({ titulo: e.titulo, texto: e.oQue, cheio: e.feito === "feito", estado: e.feito === "feito" ? "Feito" : "Planejado" }))
    : METODO.map((m) => ({ titulo: m.titulo, texto: m.texto, cheio: m.estado === "disponivel", estado: ESTADO_ETAPA[m.estado] }));
  const titulo = useId();
  // Folha que vem da direita (Animate UI · Dialog com data-side): entra e sai animada; foco preso, Esc e véu fecham.
  return (
    <PainelLateral aberto={aberto} aoFechar={aoFechar} lado="right" rotuloPor={titulo} className="flex w-[min(480px,100vw)] flex-col gap-5 overflow-y-auto bg-v3-elevada p-6 shadow-v3-elevada sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="m-0 v3-rotulo text-v3-texto-3">Método prospectivo</p>
            <h2 id={titulo} className="m-0 v3-titulo text-v3-texto">
              Como esta análise foi feita
            </h2>
          </div>
          <button type="button" onClick={aoFechar} aria-label="Fechar o painel do método" className="grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-recuo">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p className="m-0 v3-corpo text-v3-texto-2">A Iris não adivinha o futuro. Ela segue seis etapas e mostra o caminho. Os cenários são plausíveis, não previstos.</p>
        <ol className="m-0 flex list-none flex-col p-0">
          {etapas.map((e, i) => (
            <li key={e.titulo} className="flex gap-3 border-t border-v3-linha py-3.5">
              <span
                aria-hidden="true"
                className={`grid size-6 shrink-0 place-items-center rounded-full border v3-numeral ${e.cheio ? "border-v3-texto text-v3-texto" : "border-dashed border-v3-texto-3 text-v3-texto-3"}`}
              >
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="m-0 flex items-baseline justify-between gap-3">
                  <span className="v3-corpo font-semibold text-v3-texto">{e.titulo}</span>
                  <span className="v3-legenda text-v3-texto-3">{e.estado}</span>
                </p>
                <p className="m-0 v3-legenda text-v3-texto-2">{e.texto}</p>
              </div>
            </li>
          ))}
        </ol>
        {r?.descartes && (
          <section aria-label="O que a conferência descartou" className="rounded-[10px] bg-v3-recuo p-4">
            <h3 className="m-0 mb-2 v3-rotulo text-v3-texto-3">O que a conferência descartou</h3>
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
        <div className="rounded-[10px] bg-v3-recuo p-4">
          <p className="m-0 mb-2 v3-rotulo text-v3-texto-3">Palavras do método</p>
          <dl className="m-0 flex flex-col gap-1.5">
            {GLOSSARIO.map((g) => (
              <div key={g.termo} className="v3-legenda text-v3-texto">
                <dt className="inline font-medium">{g.termo}:</dt> <dd className="inline m-0 text-v3-texto-2">{g.def}</dd>
              </div>
            ))}
          </dl>
        </div>
        {r && <p className="m-0 v3-legenda text-v3-texto-3">
          Versão {r.versao} · {r.metodos.filter((m) => m.aplicacao !== "nao-aplicado").length} métodos aplicados. Detalhes em Fundamentos → Referências e método.
        </p>}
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

/** As evidências por extenso: o que a fonte mostra, o trecho, a referência e, se houver, a interpretação. */
export function ListaDeEvidencias({ evidencias }: { evidencias?: string[] }) {
  const { ix } = useResultado();
  return (evidencias ?? [])
    .map((e) => ix.evidencias.get(e))
    .filter((e): e is NonNullable<typeof e> => !!e)
    .map((e) => (
      <div key={e.id} className="flex flex-col gap-2">
        <p className="m-0 v3-legenda text-v3-texto">
          <span className="font-medium">O que a fonte mostra: </span>
          {e.evidencia}
        </p>
        {numerosDasFontes(ix, [e.id]).map(({ n, fonte }) => (
          <div key={fonte.id} className="flex flex-col gap-1">
            {fonte.trecho && <blockquote className="m-0 font-serifa text-[1.0625rem] leading-[1.65] text-v3-texto italic">“{fonte.trecho}”</blockquote>}
            <p className="m-0 v3-legenda text-v3-texto-2">
              <span className="v3-dados text-v3-acao">[{n}]</span>{" "}
              <LinkExterno href={fonte.url} className="v3-link" semLink="">
                {fonte.titulo}
              </LinkExterno>{" "}
              · {fonte.veiculo} · {fonte.data}
              {fonte.conferencia === "nao-conferido" && " · trecho não conferido"}
              {fonte.demonstrativa && " · referência ilustrativa"}
            </p>
          </div>
        ))}
        {temInterpretacao(e) && (
          <p className="m-0 flex flex-wrap items-center gap-2 v3-legenda text-v3-texto-2">
            <ChipEpistemico tipo="inferencia" />
            {e.interpretacao}
          </p>
        )}
      </div>
    ));
}

/** "Ver evidência" ao lado de uma afirmação: abre a fonte, o trecho e a interpretação, sem sair do lugar. */
export function VerEvidencia({ evidencias, rotulo = "Ver evidência", perguntar }: { evidencias?: string[]; rotulo?: string; perguntar?: { rotulo: string } }) {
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
        {rotulo}
        {fontes.length > 0 && <span className="v3-dados">{fontes.map((f) => `[${f.n}]`).join(" ")}</span>}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-150 ${aberto ? "rotate-180" : ""}`} />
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

/** Uma afirmação com o chip epistêmico e a evidência inline. */
/** `emLinha`: com largura, a evidência fica à direita da frase, na mesma linha (listas longas ocupam metade da altura).
 *  `semTipo`: quando o bloco já diz o tipo de todas (ex.: "são inferências da análise"), o selo não se repete em cada item. */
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

// ------------------------------------------------------------------ confiança e horizonte (3:154)

const NIVEL = { baixa: 1, moderada: 2, alta: 3 } as const;

export function ConfiancaEHorizonte({ r, embutido = false }: { r: ResultadoDeInvestigacao; embutido?: boolean }) {
  const [porque, setPorque] = useState(false);
  const c = r.confianca;
  // dentro da conclusão, sem confiança, sobraria só o horizonte, que já está no topo da análise
  if (embutido && !c) return null;
  return (
    <div className={embutido ? "flex flex-col gap-3 border-t border-v3-linha pt-4" : "flex w-fit max-w-full flex-col gap-3 rounded-[14px] border border-v3-linha bg-v3-superficie px-4 py-3"}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {c && (
          <div className="flex flex-col gap-1">
            <span className="v3-rotulo text-v3-texto-3">Confiança da análise</span>
            <span className="flex items-center gap-2 v3-legenda text-v3-texto">
              <span aria-hidden="true" className="flex gap-1">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={`h-1 w-5 rounded-[1px] ${n <= NIVEL[c.nivel] ? "bg-v3-texto" : "bg-v3-areia"}`} />
                ))}
              </span>
              {c.nivel[0].toUpperCase() + c.nivel.slice(1)}
            </span>
          </div>
        )}
        <div className={`flex flex-col gap-1 ${c ? "border-l border-v3-linha pl-6" : ""}`}>
          <span className="v3-rotulo text-v3-texto-3">Horizonte</span>
          <span className="v3-dados text-v3-texto">
            {r.horizonte.inicio} – {r.horizonte.fim}
          </span>
        </div>
        {c && (
          <button type="button" className="v3-link v3-legenda" aria-expanded={porque} onClick={() => setPorque((v) => !v)}>
            Por quê?
          </button>
        )}
      </div>
      {c && porque && (
        <div className="v3-entra flex max-w-[60ch] flex-col gap-1 v3-legenda text-v3-texto-2">
          <p className="m-0">{c.justificativa}</p>
          {c.criterio && <p className="m-0 text-v3-texto-3">Critério: {c.criterio}</p>}
          <p className="m-0 text-v3-texto-3">É a confiança na análise (fontes, cobertura, coerência), não a chance de um cenário acontecer.</p>
        </div>
      )}
    </div>
  );
}

export function Plausibilidade({ c, curta = false }: { c: Cenario; curta?: boolean }) {
  if (!c.plausibilidade) return <span className="v3-legenda text-v3-texto-3">{curta ? "Plausibilidade não informada" : "Plausibilidade: a análise não atribuiu"}</span>;
  return (
    <span className="v3-legenda font-medium text-v3-texto" title={c.plausibilidade.justificativa}>
      Plausibilidade: {c.plausibilidade.nivel}
    </span>
  );
}

/** Bloco recolhível de Fundamentos e das secundárias: <details>, aberto na impressão (utils/impressao.ts). */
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
