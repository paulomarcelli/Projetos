/**
 * As 3 paradas da análise (decisão do Paulo, 01/12/2026; spec v3 §7): Entender → Futuros (a principal) → Fundamentos.
 * Compreender primeiro, explorar depois, investigar quando necessário.
 */
import { ArrowRight, ChevronRight } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import type { Cenario } from "../../../types/cenario";
import { useResultado } from "../investigacao/contexto";
import { montarDiagnostico } from "../investigacao/estrutura";
import { AvisoV3, ChipEpistemico, COR_CENARIO, EstadoV3, Grafismo, LetraCenario, MarcaCenario, TituloDeBloco } from "../../v3/primitivos";
import { CartaoIncerteza, CartaoVariavel, IndicadorDeAlerta, LinhaDeMarcos } from "./blocos";
import { useChatDaAnalise } from "./chatContexto";
import { CLASSE_CITADO, SeloCitado, useCitado, useVisao } from "./visao";
import { ArrowUp } from "lucide-react";
import { AfirmacaoComEvidencia, ConfiancaEHorizonte, EtapasDoMetodo, Expansivel, Plausibilidade, VerEvidencia } from "./pecas";
import {
  cenarioDeReferencia,
  cenariosAlternativos,
  contarSinais,
  descobertas,
  geradoPor,
  marcosResumidos,
  papelDoCenario,
  poloCurto,
  rompeComReferencia,
  type Parada,
} from "./prospectiva";

// O mapa (área protegida) é pesado: só carrega quando o bloco "Sistema e atores" abre.
const MapaGeopolitico = lazy(() => import("../../relations/MapaGeopolitico").then((m) => ({ default: m.MapaGeopolitico })));

// ================================================================== 1 · Entender

export function ParadaEntender({ irPara }: { irPara: (p: Parada) => void }) {
  const { r } = useResultado();
  const diag = montarDiagnostico(r);
  const ref = cenarioDeReferencia(r);
  const ordem = [ref, ...cenariosAlternativos(r)].filter((c): c is Cenario => !!c);
  // Entender fala do que está em jogo e do que decide o rumo, não resume o presente: as descobertas são as implicações
  // para o futuro (o retrato do presente fica em Fundamentos → Contexto).
  const achados = descobertas({ situacao: [], implicacoes: diag.implicacoes });
  const alertas = r.limitacoes.slice(0, 2);
  return (
    <div className="flex max-w-[47rem] flex-col gap-10">
      <section aria-labelledby="em-jogo" className="flex flex-col gap-4">
        <p className="m-0 flex flex-wrap items-center gap-3">
          <span id="em-jogo" className="v3-rotulo text-v3-texto-3">
            O que está em jogo até {r.horizonte.fim}
          </span>
          {r.conclusaoPrincipal && <ChipEpistemico tipo={r.conclusaoPrincipal.tipo} />}
        </p>
        <p className="m-0 v3-sintese text-v3-texto">{r.conclusaoPrincipal?.texto ?? r.sintese}</p>
        {r.conclusaoPrincipal?.evidencias?.length ? <VerEvidencia evidencias={r.conclusaoPrincipal.evidencias} /> : null}
      </section>

      {r.incertezas.length > 0 && (
        <section aria-labelledby="decide-entender" className="flex flex-col gap-3">
          <h2 id="decide-entender" className="m-0 v3-rotulo text-v3-texto-3">
            As incertezas que decidem o rumo
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {r.incertezas.map((i, n) => (
              <li key={i.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 v3-corpo text-v3-texto">
                <span className="v3-numeral text-v3-acao">I{n + 1}</span>
                <span className="font-semibold">{i.nome}:</span>
                <span className="text-v3-texto-2">
                  {i.polos[0]} <span className="text-v3-texto-3">ou</span> {i.polos[1]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ordem.length > 0 && (
        <section aria-label="Os futuros possíveis em uma linha">
          <ul className="m-0 grid list-none overflow-hidden rounded-[8px] border border-v3-linha bg-v3-superficie p-0 sm:grid-cols-3">
            {ordem.map((c, i) => (
              <li key={c.id} className={`${i > 0 ? "border-t border-v3-linha sm:border-t-0 sm:border-l" : ""}`}>
                <LinkCenario c={c} className="flex h-full w-full flex-col gap-1 p-4 text-left hover:bg-v3-recuo">
                  <MarcaCenario id={c.id} />
                  <span className="v3-corpo font-semibold text-v3-texto">{c.nome}</span>
                  <span className="v3-legenda text-v3-texto-3">{c.id === ref?.id ? "referência" : `alternativo · ${c.arquetipo.toLowerCase()}`}</span>
                </LinkCenario>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfiancaEHorizonte r={r} />

      {achados.length > 0 && (
        <section aria-labelledby="achados" className="flex flex-col gap-1">
          <h2 id="achados" className="m-0 mb-3 v3-subtitulo text-v3-texto">
            O que isso muda no futuro
          </h2>
          <ol className="m-0 list-none p-0">
            {achados.map((a, i) => (
              <li key={a.texto} className="border-b border-v3-linha py-4 first:pt-0">
                <AfirmacaoComEvidencia a={a} numero={String(i + 1).padStart(2, "0")} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {alertas.map((a) => (
        <AvisoV3 key={a.texto} titulo="Alerta da análise">
          {a.texto}
        </AvisoV3>
      ))}

      <div className="flex flex-wrap items-center gap-4 print:hidden">
        <button type="button" className="v3-botao v3-botao-primario" onClick={() => irPara("futuros")}>
          Ver os futuros possíveis
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        <span className="v3-legenda text-v3-texto-3">Leitura de menos de 1 minuto</span>
      </div>
    </div>
  );
}

// ================================================================== 2 · Futuros (principal)

/** Dentro da visão conversa + painel, abre o cenário no próprio painel; fora dela, vai à página do cenário. */
function LinkCenario({ c, className, children, rotulo }: { c: Cenario; className: string; children: React.ReactNode; rotulo?: string }) {
  const { r } = useResultado();
  const visao = useVisao();
  if (visao)
    return (
      <button type="button" className={className} aria-label={rotulo} onClick={() => visao.abrirCenario(c.id)}>
        {children}
      </button>
    );
  return (
    <Link to={ROTAS.cenarioDaInvestigacao(r.id, c.id)} className={className} aria-label={rotulo}>
      {children}
    </Link>
  );
}

function LinkExplorar({ c, texto = "Explorar" }: { c: Cenario; texto?: string }) {
  return (
    <LinkCenario c={c} className="inline-flex items-center gap-1 v3-link v3-legenda" rotulo={`${texto}: cenário ${c.id}, ${c.nome}`}>
      {texto}
      <ChevronRight size={16} aria-hidden="true" />
    </LinkCenario>
  );
}

/** Os sinais que reforçam o cenário, uma linha cada (até 2, mais o citado). Um sinal citado pela conversa fica destacado. */
function SinaisDoCartao({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const visao = useVisao();
  const citado = visao?.destaque?.tipo === "sinal" ? visao.destaque : null;
  const lista = r.sinais.filter((s) => s.favorece.includes(c.id));
  const mostrar = lista.filter((s, i) => i < 2 || s.id === citado?.id);
  if (!mostrar.length) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {mostrar.map((s) => {
        const n = citado?.id === s.id ? citado.n : null;
        return (
          <li
            key={s.id}
            data-sinal={s.id}
            data-citado={n ?? undefined}
            className={`flex items-start gap-2 rounded-[4px] border border-transparent px-2 py-1.5 v3-legenda text-v3-texto-2 ${n ? CLASSE_CITADO : ""}`}
          >
            <ArrowUp size={14} aria-hidden="true" className="mt-1 shrink-0" />
            <span className="flex-1">Sinal: {s.sinal} reforça</span>
            {n && <SeloCitado n={n} />}
          </li>
        );
      })}
    </ul>
  );
}

function CartaoReferencia({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const n = useCitado("cenario", c.id);
  return (
    <article
      aria-labelledby={`cen-${c.id}`}
      className={`flex flex-col gap-5 rounded-[8px] border-[1.5px] bg-v3-superficie p-5 sm:p-6 ${COR_CENARIO[c.id].borda} ${n ? CLASSE_CITADO : ""}`}
      data-cenario={c.id}
      data-referencia
      data-citado={n ?? undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 flex flex-wrap items-center gap-2.5">
          <LetraCenario id={c.id} />
          <span className={`v3-rotulo ${COR_CENARIO[c.id].texto}`}>{papelDoCenario(r, c)}</span>
          <ChipEpistemico tipo="hipotese" />
        </p>
        {n ? <SeloCitado n={n} /> : <Plausibilidade c={c} />}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col gap-2">
          <h3 id={`cen-${c.id}`} className="m-0 v3-titulo text-v3-texto">
            {c.nome}
          </h3>
          <p className="m-0 v3-leitura text-v3-texto-2">{c.ideia}</p>
        </div>
        {c.tendencias.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="m-0 v3-rotulo text-v3-texto-3">Tendências pesadas que continuam</p>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {c.tendencias.map((t) => (
                <li key={t.texto} className="flex gap-1.5 v3-legenda text-v3-texto">
                  <span aria-hidden="true">—</span>
                  {t.texto}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <LinhaDeMarcos marcos={marcosResumidos(r, c)} cenario={c.id} compacta />
      <SinaisDoCartao c={c} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="v3-legenda text-v3-texto-2">Sinais de alerta: {contarSinais(r, c.id)}</span>
        <LinkExplorar c={c} texto="Explorar o cenário de referência" />
      </div>
    </article>
  );
}

function CartaoAlternativo({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const origem = geradoPor(r, c).filter((g) => g.polo);
  const rompe = rompeComReferencia(r, c);
  const principal = rompe.find((x) => x.tipo === "incerteza") ?? rompe[0];
  const n = useCitado("cenario", c.id);
  return (
    <article
      aria-labelledby={`cen-${c.id}`}
      className={`flex flex-col gap-4 rounded-[8px] border border-v3-linha bg-v3-superficie p-5 sm:p-6 ${n ? CLASSE_CITADO : ""}`}
      data-cenario={c.id}
      data-citado={n ?? undefined}
    >
      <span aria-hidden="true" className={`h-[2px] w-full ${COR_CENARIO[c.id].fundo}`} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 flex items-center gap-2.5">
          <LetraCenario id={c.id} tamanho={26} />
          <span className={`v3-rotulo ${COR_CENARIO[c.id].texto}`}>{papelDoCenario(r, c)}</span>
        </p>
        {n ? <SeloCitado n={n} /> : <Plausibilidade c={c} curta />}
      </div>
      <h3 id={`cen-${c.id}`} className="m-0 v3-secao text-v3-texto">
        {c.nome}
      </h3>
      <p className="m-0 v3-legenda text-v3-texto-2">{c.ideia}</p>
      {origem.length > 0 && (
        <p className="m-0 v3-dados text-v3-acao">
          Gerado por: {origem.map((g) => `${g.codigo} ${poloCurto(g.polo!)}`).join(" + ")}
        </p>
      )}
      {principal && (
        <div className={`rounded-[4px] px-3 py-2.5 ${COR_CENARIO[c.id].suave}`}>
          <p className={`m-0 v3-rotulo ${COR_CENARIO[c.id].texto}`}>Rompe com a referência</p>
          <p className="m-0 v3-legenda text-v3-texto">
            <span className="font-medium">{principal.elemento}</span> → {principal.cenario}
          </p>
        </div>
      )}
      <LinhaDeMarcos marcos={marcosResumidos(r, c)} cenario={c.id} compacta />
      <SinaisDoCartao c={c} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <span className="v3-legenda text-v3-texto-2">Sinais de alerta: {contarSinais(r, c.id)}</span>
        <LinkExplorar c={c} />
      </div>
    </article>
  );
}

export function ParadaFuturos({ irPara }: { irPara: (p: Parada) => void }) {
  const { r } = useResultado();
  const ref = cenarioDeReferencia(r);
  const alternativos = cenariosAlternativos(r);
  if (!ref)
    return (
      <EstadoV3 titulo="Os futuros ainda não foram gerados" grafismo={false}>
        <Grafismo nome="cenarios" largura={240} className="mb-2" />
        Esta investigação ainda não tem cenários. Eles aparecem aqui quando a análise cruzar as incertezas críticas.
      </EstadoV3>
    );
  return (
    <div className="flex flex-col gap-10">
      <EtapasDoMetodo atual={5} />

      {r.incertezas.length > 0 && (
        <section aria-labelledby="decide-rumo" className="flex flex-col gap-4">
          <TituloDeBloco id="decide-rumo" apoio={`${r.incertezas.length === 2 ? "Duas" : r.incertezas.length} incertezas críticas estruturam os cenários. Cada futuro é uma combinação de hipóteses sobre elas.`}>
            O que decide o rumo
          </TituloDeBloco>
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
            {r.incertezas.map((i, n) => (
              <CartaoIncerteza key={i.id} i={i} codigo={`I${n + 1}`} />
            ))}
          </ul>
        </section>
      )}

      <CartaoReferencia c={ref} />

      {alternativos.length > 0 && (
        <section aria-labelledby="alternativos" className="flex flex-col gap-4">
          <TituloDeBloco id="alternativos">Futuros alternativos: o que rompe com a referência</TituloDeBloco>
          <div className="grid gap-5 lg:grid-cols-2">
            {alternativos.map((c) => (
              <CartaoAlternativo key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => irPara("fundamentos")}
        className="flex items-center justify-between gap-4 rounded-[8px] border border-v3-linha bg-v3-superficie px-5 py-4 text-left hover:bg-v3-recuo print:hidden"
      >
        <span className="flex flex-col gap-0.5">
          <span className="v3-corpo font-semibold text-v3-texto">Quer saber por que estes futuros?</span>
          <span className="v3-legenda text-v3-texto-2">Os fundamentos mostram o sistema, os fatores de mudança e as fontes que geram as incertezas.</span>
        </span>
        <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-v3-texto-2" />
      </button>
    </div>
  );
}

// ================================================================== 3 · Fundamentos

export type BlocoFundamento = "contexto" | "sistema" | "fatores" | "indicadores" | "referencias";

function CabecaDoBloco({ etapa, titulo, resumo, serve }: { etapa: string; titulo: string; resumo: string; serve: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="v3-rotulo text-v3-texto-3">{etapa}</span>
      <span className="v3-subtitulo text-v3-texto">{titulo}</span>
      <span className="v3-legenda text-v3-texto-2">{resumo}</span>
      <span className="v3-legenda text-v3-acao">Serve aos cenários: {serve}</span>
    </div>
  );
}

function MapaEmbutido() {
  // O mapa recebe o espaço e a moldura que tinha antes; .escopo-mapa devolve os tokens antigos.
  return (
    <div className="escopo-mapa fundo-cartografico overflow-hidden rounded-[8px] p-3 sm:p-4" data-mapa-protegido>
      <div className="h-[max(520px,calc(100dvh-var(--altura-topo,0px)-10rem))]">
        <Suspense fallback={<p className="text-legenda text-texto-3">Carregando o mapa…</p>}>
          <MapaGeopolitico painelProprio={false} />
        </Suspense>
      </div>
    </div>
  );
}

export function ParadaFundamentos({ inicial }: { inicial?: BlocoFundamento | null }) {
  const { r, ix } = useResultado();
  const { focar } = useChatDaAnalise();
  const [abertos, setAbertos] = useState<Set<BlocoFundamento>>(() => new Set(inicial ? [inicial] : []));
  const alternar = (b: BlocoFundamento, aberto: boolean) =>
    setAbertos((s) => {
      const n = new Set(s);
      if (aberto) n.add(b);
      else n.delete(b);
      return n;
    });
  useEffect(() => {
    if (!inicial) return;
    document.getElementById(`fund-${inicial}`)?.scrollIntoView?.({ block: "start" });
  }, [inicial]);
  const codigos = r.incertezas.map((_, n) => `I${n + 1}`).join(" e ");
  const observados = r.linhaDoTempo.filter((e) => e.categoria === "observado").sort((a, b) => a.ano - b.ano);
  const cartao = "rounded-[8px] border border-v3-linha bg-v3-superficie p-5 sm:p-6 scroll-mt-[calc(var(--altura-topo,0px)+1rem)]";

  return (
    <div className="flex flex-col gap-6">
      <TituloDeBloco apoio="Cada bloco sustenta os cenários. Fechados por padrão: abra só o que quiser conferir.">Por que chegamos aqui</TituloDeBloco>

      <section id="fund-contexto" className={cartao}>
        <Expansivel
          aberto={abertos.has("contexto")}
          aoAlternar={(a) => alternar("contexto", a)}
          resumo={<CabecaDoBloco etapa="Etapa 2 · Evidências" titulo="Contexto: o que já aconteceu" resumo={`${observados.length} acontecimentos verificados, em ordem.`} serve="é o ponto de partida do cenário de referência." />}
        >
          <ol className="m-0 mt-5 flex list-none flex-col p-0">
            {observados.map((e) => (
              <li key={e.id} className="grid gap-x-5 gap-y-1 border-t border-v3-linha py-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                <span className="v3-dados text-v3-texto-3">{e.data}</span>
                <div className="flex flex-col gap-1.5">
                  <span className="v3-corpo text-v3-texto">{e.texto}</span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <ChipEpistemico tipo="fato" />
                    {e.evidencias?.length ? <VerEvidencia evidencias={e.evidencias} rotulo="Ver fonte e trecho" /> : null}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </Expansivel>
      </section>

      <section id="fund-sistema" className={cartao}>
        <Expansivel
          aberto={abertos.has("sistema")}
          aoAlternar={(a) => alternar("sistema", a)}
          resumo={
            <CabecaDoBloco
              etapa="Etapa 3 · Sistema"
              titulo="Sistema e atores"
              resumo={`${r.atores.length} atores e ${r.relacoes.length} relações com evidência.`}
              serve={`mostra quem pode mover as incertezas ${codigos}.`}
            />
          }
        >
          <div className="mt-5 flex flex-col gap-5">
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {r.atores.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => focar({ tipo: "ator", rotulo: a.nome })} className="flex h-full w-full flex-col gap-1 rounded-[4px] border border-v3-linha p-3.5 text-left hover:bg-v3-recuo">
                    <span className="v3-corpo font-semibold text-v3-texto">{a.nome}</span>
                    <span className="line-clamp-2 v3-legenda text-v3-texto-2">{a.papel}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="m-0 v3-legenda text-v3-texto-3">Mapa de relações atual, sem nenhuma mudança:</p>
            {abertos.has("sistema") && <MapaEmbutido />}
          </div>
        </Expansivel>
      </section>

      <section id="fund-fatores" className={cartao}>
        <Expansivel
          aberto={abertos.has("fatores")}
          aoAlternar={(a) => alternar("fatores", a)}
          resumo={
            <CabecaDoBloco
              etapa="Etapa 4 · Fatores de mudança"
              titulo="Fatores de mudança"
              resumo={`${r.variaveis.length} variáveis-chave, ${r.incertezas.length} incertezas críticas e ${r.premissas.length} premissas gerais.`}
              serve={`estes fatores geram as incertezas ${codigos}.`}
            />
          }
        >
          <div className="mt-5 flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <h3 className="m-0 v3-rotulo text-v3-texto-3">Incertezas críticas</h3>
              <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
                {r.incertezas.map((i, n) => (
                  <CartaoIncerteza key={i.id} i={i} codigo={`I${n + 1}`} detalhada />
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="m-0 v3-rotulo text-v3-texto-3">Variáveis estratégicas</h3>
              <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
                {r.variaveis.map((v, n) => (
                  <CartaoVariavel key={v.id} v={v} codigo={`V${n + 1}`} todas={r.variaveis} />
                ))}
              </ul>
              {r.variaveis.length > 0 && !r.variaveis.some((v) => v.tendencia || v.influencia || v.incerteza) && (
                <p className="m-0 v3-legenda text-v3-texto-3">Tendência, influência e grau de incerteza de cada variável ainda não vêm na análise: quando vierem, aparecem aqui em palavras.</p>
              )}
            </div>
            {r.premissas.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="m-0 v3-rotulo text-v3-texto-3">Premissas gerais</h3>
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {r.premissas.map((p) => (
                    <li key={p.texto}>
                      <AfirmacaoComEvidencia a={p} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Expansivel>
      </section>

      <section id="fund-indicadores" className={cartao}>
        <Expansivel
          aberto={abertos.has("indicadores")}
          aoAlternar={(a) => alternar("indicadores", a)}
          resumo={
            <CabecaDoBloco
              etapa="Etapa 6 · Indicadores"
              titulo="Indicadores de alerta"
              resumo={`${r.sinais.length} sinais, cada um ligado a uma variável e aos cenários que reforça ou enfraquece.`}
              serve="diz o que observar para saber qual futuro ganha força."
            />
          }
        >
          <ul className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
            {r.sinais.map((s) => (
              <IndicadorDeAlerta key={s.id} s={s} />
            ))}
          </ul>
        </Expansivel>
      </section>

      <section id="fund-referencias" className={cartao}>
        <Expansivel
          aberto={abertos.has("referencias")}
          aoAlternar={(a) => alternar("referencias", a)}
          resumo={
            <CabecaDoBloco
              etapa="Etapas 1 e 2 · Pergunta e evidências"
              titulo="Referências e método"
              resumo={`${r.fontes.length} fontes e como a análise foi feita.`}
              serve="toda afirmação leva a uma fonte; o método explica o caminho."
            />
          }
        >
          <div className="mt-5 flex flex-col gap-6">
            <ol className="m-0 flex list-none flex-col p-0">
              {r.fontes.map((f) => (
                <li key={f.id} id={`fonte-${f.id}`} className="grid gap-x-4 border-t border-v3-linha py-3 sm:grid-cols-[3rem_minmax(0,1fr)]">
                  <span className="v3-dados text-v3-acao">[{ix.numero.get(f.id)}]</span>
                  <div className="flex flex-col gap-1">
                    {f.url ? (
                      <a href={f.url} target="_blank" rel="noreferrer" className="v3-corpo text-v3-texto hover:underline">
                        {f.titulo}
                      </a>
                    ) : (
                      <span className="v3-corpo text-v3-texto">{f.titulo}</span>
                    )}
                    <span className="v3-legenda text-v3-texto-3">
                      {[f.autor, f.veiculo, f.data, f.genero, f.natureza === "primaria" ? "fonte primária" : f.natureza === "secundaria" ? "fonte secundária" : "fonte terciária"].filter(Boolean).join(" · ")}
                    </span>
                    {f.trecho && <blockquote className="m-0 border-l-2 border-v3-areia pl-3 font-serifa text-[1rem] leading-[1.6] text-v3-texto-2 italic">“{f.trecho}”</blockquote>}
                    <span className="v3-legenda text-v3-texto-3">
                      {f.conferencia === "conferido" ? "Trecho conferido no texto da fonte." : "Trecho não conferido."}
                      {f.limitacoes ? ` ${f.limitacoes}` : ""}
                      {f.demonstrativa ? " Referência ilustrativa." : ""}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex flex-col gap-2">
              <h3 className="m-0 v3-rotulo text-v3-texto-3">Métodos</h3>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {r.metodos.map((m) => (
                  <li key={m.nome} className="v3-legenda text-v3-texto-2">
                    <span className="font-medium text-v3-texto">{m.nome}</span> ·{" "}
                    {m.aplicacao === "aplicado" ? "aplicado" : m.aplicacao === "parcial" ? "aplicado em parte" : "não aplicado"}: {m.como}
                  </li>
                ))}
              </ul>
            </div>
            {r.limitacoes.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="m-0 v3-rotulo text-v3-texto-3">Limitações</h3>
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {r.limitacoes.map((l) => (
                    <li key={l.texto} className="flex flex-wrap items-center gap-2 v3-legenda text-v3-texto-2">
                      <ChipEpistemico tipo={l.tipo} />
                      {l.texto}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {r.revisoes.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="m-0 v3-rotulo text-v3-texto-3">Revisões</h3>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {r.revisoes.map((v) => (
                    <li key={v.data + v.texto} className="v3-legenda text-v3-texto-2">
                      <span className="v3-dados text-v3-texto-3">{v.data}</span> · {v.texto}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="m-0 v3-legenda text-v3-texto-3">Origem: {r.origem}</p>
          </div>
        </Expansivel>
      </section>
    </div>
  );
}
