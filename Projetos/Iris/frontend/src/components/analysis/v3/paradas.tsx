/**
 * As 3 seções da leitura contínua (antes "paradas"; direção v4, design-system-v3 §18.3): Entender → Futuros (a
 * principal) → Fundamentos, uma depois da outra na mesma rolagem. Compreender primeiro, explorar depois, investigar
 * quando necessário. Cada conteúdo aparece uma vez só: as incertezas e os futuros moram em Futuros; Entender traz a
 * conclusão e o que ela muda; Fundamentos traz o porquê.
 */
import { LinkExterno } from "../../common/LinkExterno";
import { ChevronRight } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import type { Cenario } from "../../../types/cenario";
import { useResultado } from "../investigacao/contexto";
import { montarDiagnostico } from "../investigacao/estrutura";
import { AvisoV3, ChipEpistemico, COR_CENARIO, EstadoV3, Grafismo, LetraCenario, TituloDeBloco } from "../../v3/primitivos";
import { CartaoIncerteza, CartaoVariavel, IndicadorDeAlerta, LinhaDeMarcos } from "./blocos";
import { useChatDaAnalise } from "./chatContexto";
import { CLASSE_CITADO, SeloCitado, useCitado, useVisao } from "./visao";
import { ArrowUp } from "lucide-react";
import { AfirmacaoComEvidencia, ConfiancaEHorizonte, Expansivel, Plausibilidade, VerEvidencia } from "./pecas";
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
} from "./prospectiva";

// O mapa (área protegida) é pesado: só carrega quando o bloco "Sistema e atores" abre.
const MapaGeopolitico = lazy(() => import("../../relations/MapaGeopolitico").then((m) => ({ default: m.MapaGeopolitico })));

// ================================================================== 1 · Entender

export function ParadaEntender() {
  const { r } = useResultado();
  const diag = montarDiagnostico(r);
  // Entender fala do que está em jogo e do que decide o rumo, não resume o presente: as descobertas são as implicações
  // para o futuro (o retrato do presente fica em Fundamentos → Contexto).
  const achados = descobertas({ situacao: [], implicacoes: diag.implicacoes });
  const alertas = r.limitacoes.slice(0, 2);
  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="em-jogo" className="v3-destaque-conclusao flex flex-col gap-4 rounded-[16px] border border-v3-linha-forte bg-v3-superficie p-5 shadow-v3-cartao sm:p-7">
        <p className="m-0 flex flex-wrap items-center gap-3">
          <span id="em-jogo" className="v3-rotulo text-v3-acao">
            Conclusão · o que está em jogo até {r.horizonte.fim}
          </span>
          {r.conclusaoPrincipal && <ChipEpistemico tipo={r.conclusaoPrincipal.tipo} />}
        </p>
        <p className="m-0 v3-sintese text-v3-texto">{r.conclusaoPrincipal?.texto ?? r.sintese}</p>
        {r.conclusaoPrincipal?.evidencias?.length ? <VerEvidencia evidencias={r.conclusaoPrincipal.evidencias} /> : null}
        <ConfiancaEHorizonte r={r} embutido />
      </section>

      {achados.length > 0 && (
        <section aria-labelledby="achados" className="flex flex-col gap-4">
          <TituloDeBloco id="achados" nivel={3} apoio="Cada efeito leva a um dos futuros da parte 2; a letra mostra qual.">
            O que isso muda no futuro
          </TituloDeBloco>
          <ol className="m-0 flex list-none flex-col divide-y divide-v3-linha rounded-[16px] border border-v3-linha bg-v3-superficie p-0">
            {achados.map((a) => {
              const letras = cenariosCitados(a.texto, r.cenarios.map((c) => c.id));
              return (
                <li key={a.texto} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 px-4 py-4 sm:px-5">
                  <span className="flex flex-wrap content-start gap-1 pt-0.5" aria-label={letras.length ? `Leva ao${letras.length > 1 ? "s cenários" : " cenário"} ${letras.join(" e ")}` : undefined}>
                    {letras.map((l) => (
                      <LetraCenario key={l} id={l} tamanho={24} />
                    ))}
                  </span>
                  <AfirmacaoComEvidencia a={a} />
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {alertas.length > 0 && (
        <AvisoV3 titulo="Limites desta análise">
          <ul className="m-0 flex list-disc flex-col gap-1 pl-4">
            {alertas.map((a) => (
              <li key={a.texto}>{a.texto}</li>
            ))}
          </ul>
        </AvisoV3>
      )}
    </div>
  );
}

/**
 * Que cenários (A, B, C) uma frase cita: "Sustenta o cenário A…; B exigiria…" → A e B. Só para mostrar a letra.
 * B e C soltos no meio da frase são letras de cenário; "A" só conta se a frase fala de cenário (senão é o artigo).
 */
export function cenariosCitados<T extends string>(texto: string, ids: T[]): T[] {
  const falaDeCenario = /cen[aá]rio/i.test(texto);
  const achados: T[] = [];
  for (const m of texto.matchAll(/(^|[^.!?]\s)([A-Z])(?=[\s.,;:!?)]|$)/g)) {
    const l = m[2] as T;
    if (m.index === 0 && m[1] === "") continue;
    if (l === "A" && !falaDeCenario) continue;
    if (ids.includes(l) && !achados.includes(l)) achados.push(l);
  }
  return achados;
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
    <div className="flex flex-col gap-1">
    <p className="m-0 v3-legenda font-medium text-v3-texto-2">Sinais que reforçam este futuro</p>
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {mostrar.map((s) => {
        const n = citado?.id === s.id ? citado.n : null;
        return (
          <li
            key={s.id}
            data-sinal={s.id}
            data-citado={n ?? undefined}
            className={`flex items-start gap-2 rounded-[10px] border border-transparent px-2 py-1.5 v3-legenda text-v3-texto-2 ${n ? CLASSE_CITADO : ""}`}
          >
            <ArrowUp size={14} aria-hidden="true" className="mt-1 shrink-0 text-v3-sucesso" />
            <span className="flex-1">{s.sinal}</span>
            {n && <SeloCitado n={n} />}
          </li>
        );
      })}
    </ul>
    </div>
  );
}

function CartaoReferencia({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const n = useCitado("cenario", c.id);
  return (
    <article
      aria-labelledby={`cen-${c.id}`}
      className={`flex flex-col gap-5 rounded-[14px] border-[1.5px] bg-v3-superficie p-5 sm:p-6 ${COR_CENARIO[c.id].borda} ${n ? CLASSE_CITADO : ""}`}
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
        {n ? <SeloCitado n={n} /> : c.plausibilidade ? <Plausibilidade c={c} /> : null}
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-v3-linha pt-4">
        <span className="v3-legenda text-v3-texto-3">Sinais de alerta: {contarSinais(r, c.id)}</span>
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
      className={`flex flex-col gap-4 rounded-[14px] border border-v3-linha bg-v3-superficie p-5 sm:p-6 ${n ? CLASSE_CITADO : ""}`}
      data-cenario={c.id}
      data-citado={n ?? undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 flex items-center gap-2.5">
          <LetraCenario id={c.id} tamanho={26} />
          <span className={`v3-rotulo ${COR_CENARIO[c.id].texto}`}>{papelDoCenario(r, c)}</span>
        </p>
        {n ? <SeloCitado n={n} /> : c.plausibilidade ? <Plausibilidade c={c} curta /> : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 id={`cen-${c.id}`} className="m-0 v3-secao text-v3-texto">
          {c.nome}
        </h3>
        <p className="m-0 v3-corpo text-v3-texto-2">{c.ideia}</p>
      </div>
      {origem.length > 0 && (
        <p className="m-0 v3-legenda text-v3-texto-3">
          Gerado por: <span className="font-medium text-v3-texto-2">{origem.map((g) => `${g.codigo} ${poloCurto(g.polo!)}`).join(" + ")}</span>
        </p>
      )}
      {principal && (
        <div className={`rounded-[10px] px-3 py-2.5 ${COR_CENARIO[c.id].suave}`}>
          <p className={`m-0 v3-rotulo ${COR_CENARIO[c.id].texto}`}>Rompe com a referência</p>
          <p className="m-0 v3-legenda text-v3-texto">
            <span className="font-medium">{principal.elemento}</span> → {principal.cenario}
          </p>
        </div>
      )}
      <LinhaDeMarcos marcos={marcosResumidos(r, c)} cenario={c.id} compacta />
      <SinaisDoCartao c={c} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-v3-linha pt-4">
        <span className="v3-legenda text-v3-texto-3">Sinais de alerta: {contarSinais(r, c.id)}</span>
        <LinkExplorar c={c} />
      </div>
    </article>
  );
}

export function ParadaFuturos() {
  const { r } = useResultado();
  const ref = cenarioDeReferencia(r);
  const alternativos = cenariosAlternativos(r);
  if (!r.cenarios.length)
    return (
      <EstadoV3 titulo="Os futuros ainda não foram gerados" grafismo={false}>
        <Grafismo nome="cenarios" largura={240} className="mb-2" />
        Esta investigação ainda não tem cenários. Eles aparecem aqui quando a análise cruzar as incertezas críticas.
      </EstadoV3>
    );
  const semPlausibilidade = r.cenarios.every((c) => !c.plausibilidade);
  return (
    <div className="flex flex-col gap-12">
      <ComoLerOsFuturos referencia={ref?.id ?? null} alternativos={alternativos.map((c) => c.id)} semPlausibilidade={semPlausibilidade} />

      {r.incertezas.length > 0 && (
        <section aria-labelledby="decide-rumo" className="flex flex-col gap-4">
          <TituloDeBloco id="decide-rumo" nivel={3} apoio={`${r.incertezas.length === 2 ? "Duas" : r.incertezas.length} incertezas críticas estruturam os cenários. Cada futuro é uma combinação de hipóteses sobre elas.`}>
            O que decide o rumo
          </TituloDeBloco>
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
            {r.incertezas.map((i, n) => (
              <CartaoIncerteza key={i.id} i={i} codigo={`I${n + 1}`} detalhada />
            ))}
          </ul>
        </section>
      )}

      {ref ? (
        <section aria-labelledby="se-continuar" className="flex flex-col gap-4">
          <TituloDeBloco id="se-continuar" nivel={3} apoio="O cenário de referência: o ponto de partida para comparar os outros.">
            Se as tendências continuarem
          </TituloDeBloco>
          <CartaoReferencia c={ref} />
        </section>
      ) : (
        <AvisoV3 tipo="informacao" titulo="Nenhum cenário veio marcado como tendencial">
          A análise não declarou qual futuro continua as tendências pesadas, então nenhum é tratado como referência e
          nenhum diz o que rompe. A Iris não escolhe um pela letra.
        </AvisoV3>
      )}

      {alternativos.length > 0 && (
        <section aria-labelledby="alternativos" className="flex flex-col gap-4">
          <TituloDeBloco id="alternativos" nivel={3} apoio={ref ? "Cada um nasce de uma incerteza que vira para o outro lado." : undefined}>
            {ref ? "Se algo romper: os futuros alternativos" : "Os futuros possíveis"}
          </TituloDeBloco>
          <div className="grid gap-5 lg:grid-cols-2">
            {alternativos.map((c) => (
              <CartaoAlternativo key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}

/** Como ler esta parte, em uma faixa: quem é a referência, quem são os alternativos, e que nenhum é previsão. */
function ComoLerOsFuturos({ referencia, alternativos, semPlausibilidade }: { referencia: Cenario["id"] | null; alternativos: Cenario["id"][]; semPlausibilidade: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-[14px] border border-v3-linha px-4 py-3.5 sm:px-5">
      <p className="m-0 v3-legenda font-semibold text-v3-texto">Como ler os futuros</p>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {referencia && (
          <li className="flex items-start gap-2.5 v3-legenda text-v3-texto-2">
            <LetraCenario id={referencia} tamanho={22} />
            <span>
              <span className="font-medium text-v3-texto">Referência:</span> o que acontece se as tendências de hoje continuarem.
            </span>
          </li>
        )}
        {alternativos.length > 0 && (
          <li className="flex items-start gap-2.5 v3-legenda text-v3-texto-2">
            <span className="flex gap-1">
              {alternativos.map((id) => (
                <LetraCenario key={id} id={id} tamanho={22} />
              ))}
            </span>
            <span>
              <span className="font-medium text-v3-texto">Alternativos:</span> o que acontece se uma incerteza romper com a referência.
            </span>
          </li>
        )}
      </ul>
      <p className="m-0 v3-legenda text-v3-texto-3">
        São caminhos possíveis, não previsões.{semPlausibilidade ? " Plausibilidade: a análise não atribuiu a nenhum cenário." : ""}
      </p>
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
      <span className="mt-1 v3-legenda text-v3-texto-2">
        <span className="font-medium text-v3-texto">Serve aos cenários:</span> {serve}
      </span>
    </div>
  );
}

function MapaEmbutido() {
  // O mapa recebe o espaço e a moldura que tinha antes; .escopo-mapa devolve os tokens antigos.
  return (
    <div className="escopo-mapa fundo-cartografico overflow-hidden rounded-[14px] p-3 sm:p-4" data-mapa-protegido>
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
  const visao = useVisao();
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
  const cartao = "rounded-[14px] border border-v3-linha bg-v3-superficie p-5 sm:p-6 scroll-mt-[calc(var(--altura-topo,0px)+1rem)]";

  return (
    <div className="flex flex-col gap-6">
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
                  <button type="button" onClick={() => focar({ tipo: "ator", rotulo: a.nome })} className="flex h-full w-full flex-col gap-1 rounded-[10px] border border-v3-linha p-3.5 text-left hover:bg-v3-recuo">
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
            <p className="m-0 v3-legenda text-v3-texto-2">
              As incertezas críticas ({codigos}) que estes fatores geram estão em{" "}
              {visao ? (
                <button type="button" className="v3-link" onClick={() => visao.irPara("futuros")}>
                  Futuros possíveis
                </button>
              ) : (
                "Futuros possíveis"
              )}
              , com a pergunta, os polos e o porquê de cada uma.
            </p>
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
                    <LinkExterno href={f.url} className="v3-corpo text-v3-texto hover:underline" semLink="v3-corpo text-v3-texto">
                      {f.titulo}
                    </LinkExterno>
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
