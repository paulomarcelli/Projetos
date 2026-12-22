/**
 * Páginas sem motor no servidor: Monitoramento (Figma 13:1119) e Ajuda e metodologia.
 *
 * Monitoramento (rev7, Sofia, 09/12/2026). Nada aqui é simulado:
 * - o resumo conta, em números inteiros, as investigações e os sinais que as análises já definiram (dado real);
 * - os sinais vêm agrupados por investigação, cada um com o cenário que reforça (↑) ou enfraquece (↓) e o link para ele;
 * - o estado "ainda não está ligado" diz o que já funciona e o que falta (não há fonte automática de acontecimentos);
 * - "Como cada atualização vai aparecer" é uma linha do tempo de FORMATO, marcada como exemplo, sem acontecimento real.
 * Entrada em sequência só com CSS (.v4-surge, v4.css): a plataforma não carrega a biblioteca Motion.
 */
import { ArrowUpRight, BookOpen, Check, CircleDashed } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { useResultados } from "../../components/research/historico/hooks/useResultados";
import { COR_CENARIO, EstadoV3, TituloDeBloco } from "../../components/v3/primitivos";
import { ROTAS } from "../../config/rotas";
import { METODO } from "../../config/metodo";
import type { CenarioId } from "../../types/cenario";
import type { Sinal } from "../../types/evento";
import type { ResultadoDeInvestigacao } from "../../types/investigacao";

/** Atraso da entrada em sequência (55 ms por item, teto em v4.css). */
const seq = (i: number) => ({ "--i": i }) as CSSProperties;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// ------------------------------------------------------------------ resumo

function Numero({ rotulo, valor, apoio, i }: { rotulo: string; valor: ReactNode; apoio: ReactNode; i: number }) {
  return (
    <div className="v4-surge flex min-w-0 flex-col gap-2 px-4 py-4 sm:px-6 sm:py-5" style={seq(i)}>
      <dt className="v3-legenda font-medium text-v3-texto-2">{rotulo}</dt>
      <dd className="m-0 flex flex-col gap-1.5">
        <span className="v4-numero-resumo text-v3-texto">{valor}</span>
        <span className="v3-legenda text-v3-texto-3">{apoio}</span>
      </dd>
    </div>
  );
}

function Resumo({ investigacoes, sinais, variaveis, carregando }: { investigacoes: number; sinais: number; variaveis: number; carregando: boolean }) {
  const esqueleto = <span aria-hidden="true" className="v3-esqueleto block h-9 w-12 rounded-[8px]" />;
  return (
    <section aria-label="Resumo do monitoramento" className="v4-painel-resumo">
      <dl className="v4-grade-resumo m-0 grid grid-cols-2 sm:grid-cols-3">
        <Numero i={0} rotulo="Investigações" valor={carregando ? esqueleto : investigacoes} apoio="Com sinais para acompanhar" />
        <Numero i={1} rotulo="Sinais definidos" valor={carregando ? esqueleto : sinais} apoio={carregando ? "Lendo as análises…" : sinais ? `Em ${plural(variaveis, "variável", "variáveis")}` : "Nenhum definido ainda"} />
        <Numero
          i={2}
          rotulo="Fonte automática"
          valor={
            <span className="inline-flex items-center gap-2.5">
              <span aria-hidden="true" className="v4-ponto-desligado" />
              Desligada
            </span>
          }
          apoio="Nenhum acontecimento é buscado ainda"
        />
      </dl>
    </section>
  );
}

// ------------------------------------------------------------------ estado honesto

const JA_FUNCIONA = ["Os sinais de cada análise, com o cenário que reforçam ou enfraquecem", "O caminho até o cenário e até os fundamentos da análise"];
const AINDA_NAO = ["Buscar acontecimentos novos em fontes externas", "Avisar quando um sinal se mover"];

function EstadoDoMonitoramento() {
  return (
    <section aria-labelledby="estado-monitoramento" className="v4-surge v4-cartao-estado flex flex-col gap-4 p-5 sm:p-6" style={seq(3)}>
      <div className="flex items-start gap-3">
        <CircleDashed size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-v3-texto-3" />
        <div className="flex flex-col gap-1">
          <h2 id="estado-monitoramento" className="m-0 v3-subtitulo text-v3-texto">
            O monitoramento ainda não está ligado
          </h2>
          <p className="m-0 v3-legenda text-v3-texto-2">A Iris ainda não recebe acontecimentos de fora. Os sinais aqui são os que as suas análises definiram; quem os confere, por enquanto, é você.</p>
        </div>
      </div>
      <div className="grid gap-4 border-t border-v3-linha pt-4">
        <div className="flex flex-col gap-2">
          <p className="m-0 v3-legenda font-medium text-v3-texto">Já funciona</p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {JA_FUNCIONA.map((t) => (
              <li key={t} className="flex gap-2 v3-legenda text-v3-texto-2">
                <Check size={14} strokeWidth={2.25} aria-hidden="true" className="mt-[3px] shrink-0 text-v3-texto" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <p className="m-0 v3-legenda font-medium text-v3-texto">Ainda não</p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {AINDA_NAO.map((t) => (
              <li key={t} className="flex gap-2 v3-legenda text-v3-texto-2">
                <span aria-hidden="true" className="mt-[5px] size-2.5 shrink-0 rounded-full border border-dashed border-v3-texto-3" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ sinais por investigação

/** Chip de impacto: ↑ cheio (reforça) e ↓ só contorno (enfraquece). A cor é a do cenário; a seta e a palavra dizem o sentido. */
function ChipImpacto({ r, c, sentido }: { r: ResultadoDeInvestigacao; c: CenarioId; sentido: "reforca" | "enfraquece" }) {
  const cen = r.cenarios.find((x) => x.id === c);
  const verbo = sentido === "reforca" ? "Reforça" : "Enfraquece";
  return (
    <Link
      to={ROTAS.cenarioDaInvestigacao(r.id, c)}
      title={cen ? `${verbo} o cenário ${c}: ${cen.nome}` : undefined}
      aria-label={`${verbo} o cenário ${c}${cen ? `, ${cen.arquetipo}: ${cen.nome}` : ""}`}
      data-sentido={sentido}
      className={`v4-chip-impacto ${COR_CENARIO[c].texto} ${COR_CENARIO[c].borda} ${sentido === "reforca" ? COR_CENARIO[c].suave : ""}`}
    >
      <span aria-hidden="true" className="v4-chip-seta">
        {sentido === "reforca" ? "↑" : "↓"}
      </span>
      <span className="v3-numeral">{c}</span>
      {cen && <span className="text-v3-texto-2 max-sm:hidden">{cen.arquetipo}</span>}
    </Link>
  );
}

function Impactos({ r, s }: { r: ResultadoDeInvestigacao; s: Sinal }) {
  if (!s.favorece.length && !s.enfraquece.length)
    return <p className="m-0 pt-0.5 v3-legenda text-v3-texto-3">Termômetro geral: não aponta um cenário.</p>;
  return (
    <dl className="v4-impactos m-0 flex flex-wrap gap-x-4 gap-y-2">
      {([
        ["reforca", "Reforça", s.favorece],
        ["enfraquece", "Enfraquece", s.enfraquece],
      ] as const).map(([sentido, rotulo, lista]) =>
        lista.length ? (
          <div key={sentido} className="flex flex-wrap items-center gap-1.5">
            <dt className="sr-only">{rotulo}</dt>
            {lista.map((c) => (
              <dd key={c} className="m-0">
                <ChipImpacto r={r} c={c} sentido={sentido} />
              </dd>
            ))}
          </div>
        ) : null,
      )}
    </dl>
  );
}

function GrupoDaInvestigacao({ r, i }: { r: ResultadoDeInvestigacao; i: number }) {
  const sinais = [...r.sinais].sort((a, b) => a.variavel.localeCompare(b.variavel, "pt-BR"));
  const idTitulo = `grupo-${r.id}`;
  return (
    <article aria-labelledby={idTitulo} className="v4-surge v4-grupo-sinais" style={seq(i + 4)}>
      <header className="flex flex-col gap-2 border-b border-v3-linha px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-6">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="m-0 v3-legenda text-v3-texto-3">
            Investigação · {plural(sinais.length, "sinal", "sinais")}
          </p>
          <h3 id={idTitulo} className="m-0 v3-corpo font-semibold text-v3-texto [text-wrap:pretty]">
            {r.pergunta}
          </h3>
        </div>
        <Link to={ROTAS.parada(r.id, "fundamentos")} className="v3-link inline-flex min-h-11 shrink-0 items-center gap-1 v3-legenda font-medium sm:min-h-6">
          Abrir os fundamentos <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </header>
      <ul className="m-0 flex list-none flex-col p-0">
        {sinais.map((s) => (
          <li key={s.id} className="v4-linha-sinal">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="m-0 v3-corpo text-v3-texto [text-wrap:pretty]">{s.sinal}</p>
              <p className="m-0 v3-legenda text-v3-texto-3">
                {s.variavel}
                {s.quando && <> · {s.quando}</>}
                {s.ondeAcompanhar && <> · Onde acompanhar: {s.ondeAcompanhar}</>}
              </p>
              {s.naoOcorreu && <p className="m-0 v3-legenda text-v3-texto-3">Não ocorreu se: {s.naoOcorreu}</p>}
            </div>
            <Impactos r={r} s={s} />
          </li>
        ))}
      </ul>
    </article>
  );
}

function CarregandoSinais() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Carregando os sinais das investigações…</span>
      {[0, 1].map((g) => (
        <div key={g} aria-hidden="true" className="v4-grupo-sinais">
          <div className="flex flex-col gap-2 px-5 py-4 sm:px-6">
            <span className="v3-esqueleto h-3 w-28" />
            <span className="v3-esqueleto h-4 w-3/4" />
          </div>
          {[0, 1, 2].map((l) => (
            <div key={l} className="v4-linha-sinal">
              <div className="flex flex-col gap-2">
                <span className="v3-esqueleto h-3.5 w-11/12" />
                <span className="v3-esqueleto h-3 w-1/2" />
              </div>
              <div className="flex gap-1.5">
                <span className="v3-esqueleto h-7 w-16 rounded-full" />
                <span className="v3-esqueleto h-7 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ exemplo de formato (não é dado)

function Especime({ children }: { children: ReactNode }) {
  return <span className="v4-especime">{children}</span>;
}

const PASSOS_EXEMPLO: { titulo: string; texto: string; amostra: ReactNode }[] = [
  {
    titulo: "Acontecimento observado",
    texto: "O que aconteceu, quando e onde foi verificado.",
    amostra: (
      <span className="flex flex-wrap gap-1.5">
        <Especime>data</Especime>
        <Especime>fonte</Especime>
        <Especime>verificado em</Especime>
      </span>
    ),
  },
  {
    titulo: "Impacto avaliado",
    texto: "Em qual cenário pesa e por quê, em palavras, sem número.",
    amostra: (
      <span className="flex flex-wrap items-center gap-1.5">
        <span className={`v4-chip-impacto pointer-events-none ${COR_CENARIO.A.texto} ${COR_CENARIO.A.borda} ${COR_CENARIO.A.suave}`}>
          <span aria-hidden="true">↑</span> <span className="v3-numeral">A</span>
        </span>
        <span className={`v4-chip-impacto pointer-events-none ${COR_CENARIO.C.texto} ${COR_CENARIO.C.borda}`} data-sentido="enfraquece">
          <span aria-hidden="true">↓</span> <span className="v3-numeral">C</span>
        </span>
        <Especime>justificativa</Especime>
      </span>
    ),
  },
  {
    titulo: "Premissa revisada",
    texto: "O que mudou na análise, com a versão anterior guardada.",
    amostra: (
      <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <span className="v4-especime-bloco">
          <span className="v3-legenda text-v3-texto-3">antes</span>
          <span aria-hidden="true" className="v3-esqueleto h-1.5 w-full" />
        </span>
        <span aria-hidden="true" className="text-v3-texto-3">
          →
        </span>
        <span className="v4-especime-bloco">
          <span className="v3-legenda text-v3-texto-3">depois</span>
          <span aria-hidden="true" className="v3-esqueleto h-1.5 w-4/5" />
        </span>
      </span>
    ),
  },
];

function ExemploDeAtualizacao() {
  return (
    <section aria-labelledby="como-aparece" className="v4-surge flex flex-col gap-4" style={seq(5)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="como-aparece" className="m-0 v3-subtitulo text-v3-texto">
          Como cada atualização vai aparecer
        </h2>
        <span className="v4-selo-exemplo">Exemplo de formato</span>
      </div>
      <p className="m-0 v3-legenda text-v3-texto-2">Só a forma de uma atualização. Nada abaixo aconteceu.</p>
      <ol aria-label="Exemplo: as três etapas de uma atualização" className="v4-trilho-exemplo m-0 list-none p-0">
        {PASSOS_EXEMPLO.map((p, i) => (
          <li key={p.titulo} className="v4-surge" style={seq(6 + i)}>
            <span aria-hidden="true" className="v4-no-exemplo v3-numeral">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-2 pb-6">
              <p className="m-0 v3-corpo font-semibold text-v3-texto">{p.titulo}</p>
              <p className="m-0 v3-legenda text-v3-texto-2">{p.texto}</p>
              <div aria-hidden="true">{p.amostra}</div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ------------------------------------------------------------------ a página

export function PaginaMonitoramento() {
  const { resultados, carregando } = useResultados();
  const comSinais = resultados.filter((r) => r.sinais.length > 0);
  const totalSinais = comSinais.reduce((n, r) => n + r.sinais.length, 0);
  const variaveis = new Set(comSinais.flatMap((r) => r.sinais.map((s) => s.variavel))).size;
  const esperando = carregando && !comSinais.length;

  return (
    <>
      <CabecalhoDePagina titulo="Acompanhar o que muda">
        Os sinais que as suas investigações definiram, reunidos num lugar, com o cenário que cada um reforça ou enfraquece. A Iris ainda não busca acontecimentos
        sozinha.
      </CabecalhoDePagina>

      <div className="flex flex-col gap-8">
        <Resumo investigacoes={comSinais.length} sinais={totalSinais} variaveis={variaveis} carregando={esperando} />

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="lg:col-start-2 lg:row-start-1">
            <EstadoDoMonitoramento />
          </div>

          <section aria-labelledby="sinais-por-investigacao" className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <TituloDeBloco id="sinais-por-investigacao" apoio="↑ reforça o cenário · ↓ enfraquece. Toque no cenário para abrir a análise dele.">
              Sinais por investigação
            </TituloDeBloco>
            {esperando ? (
              <CarregandoSinais />
            ) : comSinais.length ? (
              <div className="flex flex-col gap-4">
                {comSinais.map((r, i) => (
                  <GrupoDaInvestigacao key={r.id} r={r} i={i} />
                ))}
              </div>
            ) : (
              <EstadoV3
                titulo="Nenhuma investigação com sinais ainda"
                acao={
                  <Link to={ROTAS.inicio} className="v3-botao v3-botao-secundario">
                    Começar uma investigação
                  </Link>
                }
              >
                Cada análise processada define o que observar e qual cenário cada sinal reforça ou enfraquece. Quando houver uma, os sinais dela aparecem aqui.
              </EstadoV3>
            )}
          </section>

          <div className="lg:col-start-2 lg:row-start-2 lg:sticky lg:top-24">
            <ExemploDeAtualizacao />
          </div>
        </div>
      </div>
    </>
  );
}

const PRINCIPIOS = [
  ["Cenários, não previsões", "Cada futuro é uma trajetória condicional. Nenhuma probabilidade ou porcentagem é mostrada: a plausibilidade vem em palavras."],
  ["Tipo de cada afirmação", "Toda frase da análise diz se é fato, inferência ou hipótese, e mostra as fontes que a sustentam."],
  ["Um cenário de referência e os alternativos", "O tendencial continua as tendências pesadas; os alternativos dizem o que rompem em relação a ele."],
  ["O que contradiz também aparece", "Evidências contrárias e premissas frágeis ficam ao lado das que sustentam o cenário."],
  ["Marcos são hipóteses", "As datas da trajetória de um cenário são hipóteses de desenvolvimento, não eventos previstos."],
] as const;

export function PaginaAjuda() {
  return (
    <>
      <CabecalhoDePagina titulo="Ajuda e metodologia">
        Como a Iris monta uma investigação e as regras que ela segue.
      </CabecalhoDePagina>
      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="principios" className="flex flex-col gap-4">
          <TituloDeBloco id="principios">Princípios</TituloDeBloco>
          <ol className="m-0 flex list-none flex-col p-0">
            {PRINCIPIOS.map(([titulo, texto], i) => (
              <li key={titulo} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-v3-linha py-4">
                <span className="pt-0.5 v3-numeral text-v3-texto-3">{String(i + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-1">
                  <p className="m-0 v3-corpo font-semibold text-v3-texto">{titulo}</p>
                  <p className="m-0 v3-corpo text-v3-texto-2">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="etapas-metodo" className="flex flex-col gap-4">
          <TituloDeBloco id="etapas-metodo">
            <span className="inline-flex items-center gap-2">
              <BookOpen size={20} aria-hidden="true" />O método prospectivo
            </span>
          </TituloDeBloco>
          <ol className="m-0 flex list-none flex-col p-0">
            {METODO.map((m, i) => (
              <li key={m.titulo} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-v3-linha py-4">
                <span className="pt-0.5 v3-numeral text-v3-texto-3">{String(i + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-1">
                  <p className="m-0 v3-corpo font-semibold text-v3-texto">{m.titulo}</p>
                  <p className="m-0 v3-corpo text-v3-texto-2">{m.texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="m-0 v3-legenda text-v3-texto-3">
            Cada investigação mostra o seu caminho em "Como foi feita?".{" "}
            <Link to={ROTAS.investigacoes} className="hz-alvo inline-flex items-center v3-link">
              Ver as investigações
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
