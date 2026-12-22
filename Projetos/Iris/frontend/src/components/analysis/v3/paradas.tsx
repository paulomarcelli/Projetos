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
import { CartaoIncerteza, CartaoVariavel, IndicadorDeAlerta } from "./blocos";
import { useChatDaAnalise } from "./chatContexto";
import { CLASSE_CITADO, SeloCitado, useCitado, useVisao } from "./visao";
import { atoresCentrais } from "../conversa/complementos";
import { rolarAte } from "../../../utils/movimento";
import { ComparacaoPorRegiao } from "./ComparacaoPorRegiao";
import { LeiturasTeoricas, Precedentes, PremissaChave } from "./LeiturasTeoricas";
import { SegundaLeitura, resumoDaSegundaLeitura } from "./SegundaLeitura";
import { AfirmacaoComEvidencia, ConfiancaEHorizonte, Expansivel, Plausibilidade, VerEvidencia } from "./pecas";
import {
  cenarioDeReferencia,
  cenariosAlternativos,
  descobertas,
  geradoPor,
  papelDoCenario,
  poloCurto,
  regioesComparaveis,
  rompeComReferencia,
} from "./prospectiva";

// O mapa de relações entre países (§23) abre os Fundamentos; carrega à parte para não pesar a abertura.
const MapaDeRelacoes = lazy(() => import("../../relations/motor/MapaDeRelacoes").then((m) => ({ default: m.MapaDeRelacoes })));

// ================================================================== 1 · Entender

/** `semConversa`: a conversa não está ao lado (celular, tela cheia); os três futuros entram junto da conclusão. */
export function ParadaEntender({ semConversa = false }: { semConversa?: boolean }) {
  const { r } = useResultado();
  const diag = montarDiagnostico(r);
  // Ordem de quem lê para escrever o policy brief (FutuRI Lab, 04/12/2026): a conclusão, depois a conjuntura e os
  // atores (o ponto de partida), e só então o que isso muda no futuro, que leva aos cenários.
  const achados = descobertas({ situacao: [], implicacoes: diag.implicacoes });
  const tipoUnico = achados.length > 0 && achados.every((a) => a.tipo === achados[0].tipo) ? achados[0].tipo : null;
  const alertas = r.limitacoes.slice(0, 2);
  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <section aria-labelledby="em-jogo" className="v3-destaque-conclusao flex flex-col gap-4 rounded-[16px] border border-v3-linha-forte bg-v3-superficie p-5 sm:p-7">
        <p className="m-0 flex flex-wrap items-center gap-3">
          <span id="em-jogo" className="v3-rotulo text-v3-acao">
            Conclusão · o que está em jogo até {r.horizonte.fim}
          </span>
        </p>
        <p className="m-0 v3-sintese text-v3-texto">{r.conclusaoPrincipal?.texto ?? r.sintese}</p>
        {r.conclusaoPrincipal?.evidencias?.length ? (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <ChipEpistemico tipo={r.conclusaoPrincipal.tipo} />
            <VerEvidencia evidencias={r.conclusaoPrincipal.evidencias} />
          </span>
        ) : null}
        <ConfiancaEHorizonte r={r} embutido />
        {semConversa && r.cenarios.length > 0 && (
          <div className="flex flex-col gap-1 border-t border-v3-linha pt-4 print:hidden">
            <p className="m-0 v3-rotulo text-v3-texto-3">Os futuros possíveis</p>
            <ul className="m-0 flex list-none flex-col p-0">
              {r.cenarios.map((c) => (
                <li key={c.id}>
                  <LinkCenario c={c} className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-[10px] px-2 text-left hover:bg-v3-recuo" rotulo={`Abrir o cenário ${c.id}: ${c.nome}`}>
                    <LetraCenario id={c.id} tamanho={24} />
                    <span className="min-w-0 flex-1 v3-corpo font-medium text-v3-texto">{c.nome}</span>
                    <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-v3-texto-3" />
                  </LinkCenario>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <ConjunturaEAtores />

      {achados.length > 0 && (
        <section aria-labelledby="achados" className="flex flex-col gap-4">
          <TituloDeBloco
            id="achados"
            nivel={3}
            apoio={tipoUnico === "inferencia" ? "São inferências da análise; cada uma leva à sua fonte." : "Cada efeito com o seu tipo e a sua fonte."}
          >
            O que isso muda no futuro
          </TituloDeBloco>
          <ol className="m-0 flex list-none flex-col divide-y divide-v3-linha border-y border-v3-linha p-0">
            {achados.map((a) => (
              <li key={a.texto} className="py-3.5">
                <AfirmacaoComEvidencia a={a} semTipo={tipoUnico === "inferencia"} emLinha />
              </li>
            ))}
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
 * Conjuntura e atores (FutuRI Lab): o retrato do presente que o policy brief pede em "Contexto", só com o que a
 * análise já tem — o aviso de contexto, os acontecimentos verificados mais recentes e os atores mais envolvidos (os de
 * mais relações registradas, não "os mais importantes"). O detalhe continua em Fundamentos.
 */
function ConjunturaEAtores() {
  const { r } = useResultado();
  const recentes = r.linhaDoTempo
    .filter((e) => e.categoria === "observado")
    .sort((a, b) => a.ano - b.ano)
    .slice(-3);
  const atores = atoresCentrais(r, 5);
  const abrirSistema = () => {
    const bloco = document.getElementById("fund-sistema");
    const det = bloco?.querySelector("details");
    if (det && !det.open) det.open = true;
    rolarAte(bloco);
  };
  if (!r.avisoDeContexto?.texto && !recentes.length && !atores.length) return null;
  return (
    <section aria-labelledby="conjuntura" className="flex flex-col gap-4">
      <TituloDeBloco id="conjuntura" nivel={3} apoio="O ponto de partida: o que já aconteceu e quem pode mudar o rumo.">
        Conjuntura e atores
      </TituloDeBloco>
      {r.avisoDeContexto?.texto && (
        <div className="flex max-w-[var(--v4-leitura,68ch)] flex-col items-start gap-1">
          <p className="m-0 v3-leitura text-v3-texto">{r.avisoDeContexto.texto}</p>
          {r.avisoDeContexto.evidencias?.length ? <VerEvidencia evidencias={r.avisoDeContexto.evidencias} rotulo="Fonte" /> : null}
        </div>
      )}
      {/* Datas e atores na mesma grade: o que identifica à esquerda, o que se lê à direita, uma linha por item. */}
      {recentes.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="m-0 v3-rotulo text-v3-texto-2">Acontecimentos recentes</p>
          <ol aria-label="Acontecimentos recentes" className="m-0 flex list-none flex-col p-0">
            {recentes.map((e) => (
              <li key={e.id} className="hz-linha-par">
                <span className="v3-legenda text-v3-texto-2 tabular-nums">{e.data}</span>
                <span className="v3-corpo text-v3-texto">{e.texto}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {atores.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-end justify-between gap-4">
            <p className="m-0 v3-rotulo text-v3-texto-2">Atores mais envolvidos</p>
            {r.atores.length > atores.length && (
              <button type="button" className="hz-alvo v3-link v3-legenda print:hidden" onClick={abrirSistema}>
                Ver os {r.atores.length} atores
              </button>
            )}
          </div>
          <ul className="m-0 flex list-none flex-col p-0">
            {atores.map((a) => (
              <li key={a.id} className="hz-linha-par">
                <span className="v3-corpo font-medium text-v3-texto">{a.nome}</span>
                <span className="line-clamp-2 v3-corpo text-v3-texto-2">{a.papel}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * O mapa de relações entre países. Vem DEPOIS dos futuros, abrindo os Fundamentos (Paulo, 22/12/2026): com os filtros, ele
 * ocupa quase uma tela e meia, e empurrava os futuros para a quarta.
 */
export function MapaDaAnalise() {
  return (
    <Suspense fallback={<p className="m-0 v3-legenda text-v3-texto-3">Carregando o mapa de relações…</p>}>
      <MapaDeRelacoes />
    </Suspense>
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
    <LinkCenario c={c} className="hz-alvo inline-flex items-center gap-1 v3-link v3-corpo" rotulo={`${texto}: cenário ${c.id}, ${c.nome}`}>
      {texto}
      <ChevronRight size={16} aria-hidden="true" />
    </LinkCenario>
  );
}

/**
 * Um cenário, sempre com a mesma anatomia (FutuRI Lab, 04/12/2026), para os três se compararem em sequência:
 * o papel (referência ou alternativo) e a plausibilidade em palavras · o nome e a narrativa · por que este caminho
 * (as tendências que continuam, ou o que rompe com a referência) · sinais a observar · implicações.
 * Quando dois ou mais cenários falam das mesmas regiões, os efeitos por região saem do cartão e vão para a comparação
 * no fim de Futuros (ComparacaoPorRegiao): lado a lado se comparam; em três cartões, não.
 * Saíram do cartão: o selo de hipótese (a legenda da seção já diz que são caminhos, não previsões), a linha do tempo
 * (mora no cenário aberto), a borda colorida e os ícones de seta.
 */
function CartaoCenario({ c, referencia = false }: { c: Cenario; referencia?: boolean }) {
  const { r } = useResultado();
  const visao = useVisao();
  const n = useCitado("cenario", c.id);
  const citado = visao?.destaque?.tipo === "sinal" ? visao.destaque : null;
  const rompe = rompeComReferencia(r, c);
  const principal = rompe.find((x) => x.tipo === "incerteza") ?? rompe[0];
  const origem = geradoPor(r, c).filter((g) => g.polo);
  const sinais = r.sinais.filter((s) => s.favorece.includes(c.id));
  const sinaisVisiveis = sinais.filter((s, i) => i < 3 || s.id === citado?.id);
  const implicacoes = regioesComparaveis(r).length ? [] : c.consequencias.slice(0, 3);
  return (
    <article
      aria-labelledby={`cen-${c.id}`}
      className={`flex flex-col gap-5 rounded-[14px] border border-v3-linha bg-v3-superficie p-5 sm:p-6 ${n ? CLASSE_CITADO : ""}`}
      data-cenario={c.id}
      data-referencia={referencia || undefined}
      data-citado={n ?? undefined}
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="m-0 flex items-center gap-2.5">
            <LetraCenario id={c.id} tamanho={26} />
            <span className={`v3-rotulo ${COR_CENARIO[c.id].texto}`}>{papelDoCenario(r, c)}</span>
          </p>
          {n ? <SeloCitado n={n} /> : c.plausibilidade ? <Plausibilidade c={c} /> : null}
        </div>
        <h3 id={`cen-${c.id}`} className="m-0 hz-nome-cenario text-v3-texto">
          {c.nome}
        </h3>
        <p className="m-0 max-w-[var(--v4-leitura,68ch)] v3-leitura text-v3-texto">{c.sintese || c.ideia}</p>
      </div>

      {referencia && c.tendencias.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="m-0 v3-rotulo text-v3-texto-2">Tendências pesadas que continuam</p>
          <ul className="m-0 flex list-disc flex-col gap-0.5 pl-4 v3-corpo text-v3-texto marker:text-v3-texto-3">
            {c.tendencias.map((t) => (
              <li key={t.texto}>{t.texto}</li>
            ))}
          </ul>
        </div>
      ) : principal ? (
        <p className="m-0 v3-corpo text-v3-texto">
          <span className="mb-1 block v3-rotulo text-v3-texto-2">Rompe com a referência</span>
          <span className="font-medium">{principal.elemento}</span> → {principal.cenario}
        </p>
      ) : origem.length > 0 ? (
        <p className="m-0 v3-legenda text-v3-texto-3">
          Gerado por: <span className="font-medium text-v3-texto-2">{origem.map((g) => `${g.codigo} ${poloCurto(g.polo!)}`).join(" + ")}</span>
        </p>
      ) : null}

      {c.premissaChave && <PremissaChave p={c.premissaChave} />}

      <div className="grid gap-x-8 gap-y-5 border-t border-v3-linha pt-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <p className="m-0 v3-rotulo text-v3-texto-2">Sinais a observar</p>
          {sinaisVisiveis.length ? (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {sinaisVisiveis.map((s) => {
                const m = citado?.id === s.id ? citado.n : null;
                return (
                  <li
                    key={s.id}
                    data-sinal={s.id}
                    data-citado={m ?? undefined}
                    className={`-mx-2 flex items-start gap-2 rounded-[10px] border border-transparent px-2 py-1 v3-corpo text-v3-texto ${m ? CLASSE_CITADO : ""}`}
                  >
                    <span className="flex-1">{s.sinal}</span>
                    {m && <SeloCitado n={m} />}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-3">A análise não ligou sinais a este cenário.</p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="m-0 v3-rotulo text-v3-texto-2">Implicações</p>
          <p className="m-0 py-1 v3-corpo text-v3-texto">{c.impacto}</p>
          {implicacoes.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
              {implicacoes.map((q) => (
                <li key={q.regiao} className="v3-legenda text-v3-texto-2">
                  <span className="font-medium text-v3-texto">{q.regiao}:</span> {q.texto}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <LinkExplorar c={c} texto={referencia ? "Explorar o cenário de referência" : "Explorar este futuro"} />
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
    <div className="flex flex-col gap-10">
      <p className="m-0 -mt-4 v3-legenda text-v3-texto-2">
        São caminhos possíveis, não previsões.{semPlausibilidade ? " A análise não atribuiu plausibilidade a nenhum cenário." : ""}
      </p>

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
          <TituloDeBloco id="se-continuar" nivel={3} discreto apoio="O cenário de referência: o ponto de partida para comparar os outros.">
            Se as tendências continuarem
          </TituloDeBloco>
          <CartaoCenario c={ref} referencia />
        </section>
      ) : (
        <AvisoV3 tipo="informacao" titulo="Nenhum cenário veio marcado como tendencial">
          A análise não declarou qual futuro continua as tendências pesadas, então nenhum é tratado como referência e
          nenhum diz o que rompe. A Iris não escolhe um pela letra.
        </AvisoV3>
      )}

      {alternativos.length > 0 && (
        <section aria-labelledby="alternativos" className="flex flex-col gap-4">
          <TituloDeBloco id="alternativos" nivel={3} discreto apoio={ref ? "Cada um nasce de uma incerteza que vira para o outro lado." : undefined}>
            {ref ? "Se algo romper: os futuros alternativos" : "Os futuros possíveis"}
          </TituloDeBloco>
          <div className="flex flex-col gap-5">
            {alternativos.map((c) => (
              <CartaoCenario key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}

      <ComparacaoPorRegiao />
    </div>
  );
}

// ================================================================== 3 · Fundamentos

export type BlocoFundamento = "contexto" | "sistema" | "fatores" | "leituras" | "rival" | "indicadores" | "referencias";

/** Cabeça de cada bloco de Fundamentos: o título, o que ele tem e para que serve. O rótulo "Etapa N" saiu (FutuRI
 *  Lab): o número da etapa do método não ajuda quem lê; o método inteiro está em "Como foi feita?". */
function CabecaDoBloco({ titulo, resumo, serve }: { titulo: string; resumo: string; serve: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="v3-subtitulo text-v3-texto">{titulo}</span>
      {/* O que o bloco tem e para que serve aos cenários, numa linha só. */}
      <span className="v3-legenda text-v3-texto-2">
        {resumo} <span className="text-v3-texto-3">{serve.charAt(0).toUpperCase() + serve.slice(1)}</span>
      </span>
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
    rolarAte(document.getElementById(`fund-${inicial}`), { suave: false });
  }, [inicial]);
  const codigos = r.incertezas.map((_, n) => `I${n + 1}`).join(" e ");
  const leituras = r.leiturasTeoricas ?? [];
  const precedentes = r.precedentes ?? [];
  const observados = r.linhaDoTempo.filter((e) => e.categoria === "observado").sort((a, b) => a.ano - b.ano);
  // FutuRI Lab (04/12/2026): os blocos viram uma lista com fios entre eles, não cinco caixas empilhadas.
  const cartao = "border-b border-v3-linha py-4 first:border-t scroll-mt-[calc(var(--altura-topo,0px)+1rem)]";

  return (
    <div className="flex flex-col">
      <section id="fund-contexto" className={cartao}>
        <Expansivel
          aberto={abertos.has("contexto")}
          aoAlternar={(a) => alternar("contexto", a)}
          resumo={<CabecaDoBloco titulo="Contexto: o que já aconteceu" resumo={`${observados.length} acontecimentos verificados, em ordem.`} serve="é o ponto de partida do cenário de referência." />}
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
          </div>
        </Expansivel>
      </section>

      <section id="fund-fatores" className={cartao}>
        <Expansivel
          aberto={abertos.has("fatores")}
          aoAlternar={(a) => alternar("fatores", a)}
          resumo={
            <CabecaDoBloco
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

      {(leituras.length > 0 || precedentes.length > 0) && (
        <section id="fund-leituras" className={cartao}>
          <Expansivel
            aberto={abertos.has("leituras")}
            aoAlternar={(a) => alternar("leituras", a)}
            resumo={
              <CabecaDoBloco
                titulo="Leituras teóricas e precedentes"
                resumo={[leituras.length ? `${leituras.length} teorias de RI leem o mesmo caso` : "", precedentes.length ? `${precedentes.length} ${precedentes.length === 1 ? "precedente" : "precedentes"} com fonte` : ""].filter(Boolean).join("; ") + "."}
                serve="mostra o que cada lente vê e o que deixa de fora."
              />
            }
          >
            <div className="mt-5 flex flex-col gap-8">
              {leituras.length > 0 && <LeiturasTeoricas leituras={leituras} />}
              <Precedentes precedentes={precedentes} />
            </div>
          </Expansivel>
        </section>
      )}

      {r.leituraRival && (
        <section id="fund-rival" className={cartao}>
          <Expansivel
            aberto={abertos.has("rival")}
            aoAlternar={(a) => alternar("rival", a)}
            resumo={<CabecaDoBloco titulo="Onde outra leitura discorda" resumo={resumoDaSegundaLeitura(r.leituraRival)} serve="mostra o que a análise pode ter deixado passar." />}
          >
            <div className="mt-5">
              <SegundaLeitura x={r.leituraRival} />
            </div>
          </Expansivel>
        </section>
      )}

      <section id="fund-indicadores" className={cartao}>
        <Expansivel
          aberto={abertos.has("indicadores")}
          aoAlternar={(a) => alternar("indicadores", a)}
          resumo={
            <CabecaDoBloco
              titulo="Indicadores de alerta"
              resumo={`${r.sinais.length} sinais, cada um ligado a uma variável e aos cenários que reforça ou enfraquece.`}
              serve="diz o que observar para saber qual futuro ganha força."
            />
          }
        >
          <ul className="m-0 mt-5 flex list-none flex-col p-0">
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
              titulo="Referências (fontes) e método"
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
