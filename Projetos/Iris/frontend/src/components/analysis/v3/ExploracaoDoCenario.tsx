/**
 * Exploração de um cenário (camadas 2 e 3; spec v3 §7.1, Figma 20:1880 e 11:991). Módulos na ordem do método: origem
 * → o que se rompe (no de referência: tendências que continuam) → premissas → condições e gatilhos → como acontece →
 * consequências por dimensão → atores → indicadores de alerta → evidências a favor e contrárias. Barra de módulos fixa
 * ao rolar. Clicar num ator, sinal ou fator (ou selecionar um trecho) põe o elemento como contexto do chat.
 */
import { ArrowRight, ChevronDown, ChevronLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import type { Cenario, CenarioId } from "../../../types/cenario";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { reduzirMovimento } from "../../../utils/movimento";
import { useResultado } from "../investigacao/contexto";
import { ChipEpistemico, COR_CENARIO, LetraCenario, TituloDeBloco } from "../../v3/primitivos";
import { AnaliseDaInvestigacao } from "./AnaliseDaInvestigacao";
import { CLASSE_CITADO, SeloCitado, useVisao } from "./visao";
import type { Afirmacao } from "../../../types/fonte";
import { IndicadorDeAlerta, LinhaDeMarcos } from "./blocos";
import { useChatDaAnalise } from "./chatContexto";
import { AfirmacaoComEvidencia, EtapasDoMetodo, Plausibilidade, VerEvidencia } from "./pecas";
import {
  cenarioDeReferencia,
  DIMENSOES,
  ehReferencia,
  geradoPor,
  impactosPorDimensao,
  marcosDoCenario,
  papelDoCenario,
  rompeComReferencia,
  sinaisDoCenario,
} from "./prospectiva";

const MODULOS = [
  { id: "origem", nome: "Origem" },
  { id: "rompe", nome: "O que se rompe" },
  { id: "premissas", nome: "Premissas" },
  { id: "gatilhos", nome: "Gatilhos" },
  { id: "acontece", nome: "Como acontece" },
  { id: "consequencias", nome: "Consequências" },
  { id: "atores", nome: "Atores" },
  { id: "indicadores", nome: "Indicadores" },
  { id: "evidencias", nome: "Evidências" },
] as const;

function BarraDeModulos({ ativo, noPainel }: { ativo: string; noPainel: boolean }) {
  const ir = (id: string) => {
    const el = document.getElementById(`mod-${id}`);
    el?.scrollIntoView?.({ behavior: reduzirMovimento() ? "auto" : "smooth", block: "start" });
    el?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };
  return (
    <nav aria-label="Módulos do cenário" className="sticky z-10 -mx-1 bg-v3-fundo px-1 py-2 print:hidden" style={{ top: noPainel ? 0 : "var(--altura-topo, 64px)" }}>
      <ul className="m-0 flex list-none gap-2 overflow-x-auto p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-md:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] md:flex-wrap md:overflow-visible">
        {MODULOS.map((m) => (
          <li key={m.id} className="shrink-0">
            <button type="button" className="v3-pilula" aria-current={ativo === m.id ? "true" : undefined} onClick={() => ir(m.id)}>
              {m.nome}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Mini-matriz das duas primeiras incertezas: onde cada cenário cai. */
function MiniMatriz({ r, c }: { r: ResultadoDeInvestigacao; c: Cenario }) {
  const [i1, i2] = r.incertezas;
  if (!i1 || !i2) return null;
  const naCelula = (x: 0 | 1, y: 0 | 1) =>
    r.cenarios.filter((k) => (k.posicao[i1.id] === null || k.posicao[i1.id] === x) && (k.posicao[i2.id] === null || k.posicao[i2.id] === y)).map((k) => k.id);
  return (
    <figure className="m-0 flex flex-col gap-1.5" aria-label={`Matriz das incertezas ${i1.nome} e ${i2.nome}`}>
      <div className="grid grid-cols-2 gap-1.5">
        {([0, 1] as const).flatMap((y) =>
          ([0, 1] as const).map((x) => {
            const ids = naCelula(x, y);
            const meu = ids.includes(c.id);
            return (
              <div
                key={`${x}${y}`}
                title={`${i1.polos[x]} · ${i2.polos[y]}`}
                className={`flex h-14 w-20 items-start gap-1 rounded-[10px] border p-1.5 v3-numeral ${meu ? `${COR_CENARIO[c.id].borda} ${COR_CENARIO[c.id].suave}` : "border-dashed border-v3-linha-forte"}`}
              >
                {ids.map((id) => (
                  <span key={id} className={COR_CENARIO[id].texto}>
                    {id}
                  </span>
                ))}
              </div>
            );
          }),
        )}
      </div>
      <figcaption className="max-w-[10.5rem] v3-legenda text-v3-texto-3">
        Colunas: I1 · linhas: I2. Cenário que ignora um eixo ocupa a linha ou coluna inteira.
      </figcaption>
    </figure>
  );
}

function Modulo({ id, numero, titulo, apoio, children }: { id: string; numero: string; titulo: string; apoio?: string; children: React.ReactNode }) {
  return (
    <section id={`mod-${id}`} aria-labelledby={`mod-${id}-t`} className="flex scroll-mt-[calc(var(--altura-topo,0px)+4rem)] flex-col gap-4">
      <h2 id={`mod-${id}-t`} tabIndex={-1} className="m-0 flex items-baseline gap-2.5 v3-secao text-v3-texto outline-none">
        <span className="v3-numeral text-v3-texto-3">{numero}</span>
        {titulo}
      </h2>
      {apoio && <p className="-mt-3 m-0 v3-legenda text-v3-texto-3">{apoio}</p>}
      {children}
    </section>
  );
}

function Consequencias({ r, c }: { r: ResultadoDeInvestigacao; c: Cenario }) {
  const impactos = impactosPorDimensao(r, c);
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {DIMENSOES.map((d) => {
        const lista = impactos[d.id];
        const [principal, ...resto] = lista;
        const linha = (
          <div className="grid items-baseline gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
            <span className="v3-rotulo text-v3-texto-3">{d.nome}</span>
            <span className="v3-corpo text-v3-texto">{principal ? principal.texto : <span className="text-v3-texto-3">Sem mudança identificada na análise.</span>}</span>
            {resto.length > 0 && (
              <span className="flex items-center gap-1 v3-legenda text-v3-texto-3">
                + {resto.length}
                <ChevronDown size={16} className="v3-seta" aria-hidden="true" />
              </span>
            )}
          </div>
        );
        return (
          <li key={d.id} className="border-b border-v3-linha">
            {resto.length ? (
              <details className="v3-expansivel">
                <summary aria-label={`${d.nome}: ${principal?.texto}. Mais ${resto.length} consequências`}>{linha}</summary>
                <ul className="m-0 flex list-none flex-col gap-2 p-0 pb-4 sm:pl-[13.5rem]">
                  {resto.map((x) => (
                    <li key={x.texto} className="flex flex-col gap-0.5 v3-legenda text-v3-texto-2">
                      <span>
                        Secundária: {x.texto}
                        {x.detalhe && <span className="text-v3-texto-3"> ({x.detalhe})</span>}
                      </span>
                      {x.evidencias?.length ? <VerEvidencia evidencias={x.evidencias} /> : null}
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              linha
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Atores({ r, c }: { r: ResultadoDeInvestigacao; c: Cenario }) {
  const { focar, foco } = useChatDaAnalise();
  const atores = c.atoresDecisivos.map((id) => r.atores.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a);
  if (!atores.length) return <p className="m-0 v3-legenda text-v3-texto-3">A análise não indicou atores decisivos para este cenário.</p>;
  return (
    <>
      <div className="overflow-hidden rounded-[14px] border border-v3-linha">
        <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)] gap-4 bg-v3-recuo px-4 py-2.5 sm:grid">
          <span className="v3-rotulo text-v3-texto-3">Ator</span>
          <span className="v3-rotulo text-v3-texto-3">Papel</span>
          <span className="v3-rotulo text-v3-texto-3">Neste cenário</span>
        </div>
        <ul className="m-0 list-none p-0">
          {atores.map((a) => {
            const ativo = foco?.tipo === "ator" && foco.rotulo === a.nome;
            return (
              <li key={a.id} className="border-t border-v3-linha first:border-t-0 sm:first:border-t">
                <button
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => focar({ tipo: "ator", rotulo: a.nome, cenario: c.id })}
                  className={`grid w-full gap-x-4 gap-y-1 px-4 py-3 text-left sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)] ${
                    ativo ? "border-l-[3px] border-v3-acao bg-v3-acao-suave" : "hover:bg-v3-recuo"
                  }`}
                >
                  <span className="v3-legenda font-medium text-v3-texto">{a.nome}</span>
                  <span className="v3-legenda text-v3-texto-2">{a.papel}</span>
                  <span className="v3-legenda text-v3-texto">{a.implicacoes[c.id]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="m-0 v3-legenda text-v3-texto-3">Clique numa linha para levá-la ao chat como contexto.</p>
    </>
  );
}

/**
 * Os módulos da exploração de um cenário, sem moldura: a visão conversa + painel (§14) os mostra dentro do painel, com a
 * trilha "← Futuros". O contexto do chat (o cenário aberto) é dado pela visão.
 */
export function ModulosDoCenario({ id }: { id: CenarioId }) {
  const { r } = useResultado();
  const visao = useVisao();
  const c = r.cenarios.find((x) => x.id === id)!;
  const ref = cenarioDeReferencia(r);
  const referencia = ehReferencia(r, c);
  const rompe = rompeComReferencia(r, c);
  const origem = geradoPor(r, c);
  const sinais = sinaisDoCenario(r, c.id);
  const corpo = useRef<HTMLDivElement>(null);
  const [ativo, setAtivo] = useState("origem");
  // módulo em leitura acende na barra
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (es) => {
        const visivel = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visivel) setAtivo(visivel.target.id.replace("mod-", ""));
      },
      { rootMargin: "-20% 0px -60% 0px" },
    );
    MODULOS.forEach((m) => {
      const el = document.getElementById(`mod-${m.id}`);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [c.id]);

  const fav = c.favoraveis;
  const contra = c.contrarias;
  return (
    <article className="flex flex-col gap-8" data-cenario={c.id}>
      <nav aria-label="Trilha do cenário" className="flex flex-wrap items-center gap-2 v3-legenda">
        {visao ? (
          <button type="button" onClick={visao.voltarFuturos} className="inline-flex min-h-11 items-center gap-1 v3-link md:min-h-0">
            <ChevronLeft size={16} aria-hidden="true" />
            Futuros
          </button>
        ) : (
          <Link to={ROTAS.parada(r.id, "futuros")} className="inline-flex items-center gap-1 v3-link">
            <ChevronLeft size={16} aria-hidden="true" />
            Futuros
          </Link>
        )}
        <span aria-hidden="true" className="text-v3-texto-3">
          /
        </span>
        <span aria-current="page" className="text-v3-texto-2">
          {c.id} · {c.nome}
        </span>
      </nav>
      <EtapasDoMetodo atual={5} />

      <header className="flex max-w-[48rem] flex-col gap-3">
        <span aria-hidden="true" className={`h-[3px] w-12 ${COR_CENARIO[c.id].fundo}`} />
        <p className="m-0 flex flex-wrap items-center gap-2.5">
          <LetraCenario id={c.id} />
          <span className={`v3-rotulo ${COR_CENARIO[c.id].texto}`}>
            Cenário {c.id} · {papelDoCenario(r, c)}
          </span>
          <ChipEpistemico tipo="hipotese" />
        </p>
        {/* h1 desta visão (M6): no lugar do cenário, o cabeçalho editorial da investigação não aparece. */}
        <h1 tabIndex={-1} data-titulo-cenario className="m-0 v3-titulo text-v3-texto outline-none">
          <span className="sr-only">Cenário {c.id} ·</span> {c.nome}
        </h1>
        <p className="m-0 v3-leitura text-v3-texto-2">{c.sintese}</p>
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-1">
          <Plausibilidade c={c} />
          {c.incertezas.length > 0 && <span className="v3-legenda text-v3-texto-2">Depende de: {c.incertezas.join("; ")}</span>}
        </p>
        <nav aria-label="Outros cenários" className="flex flex-wrap gap-2 pt-1 print:hidden">
          {r.cenarios
            .filter((x) => x.id !== c.id)
            .map((x) => (
              visao ? (
                <button key={x.id} type="button" onClick={() => visao.abrirCenario(x.id)} className="v3-pilula">
                  <span className={`v3-numeral ${COR_CENARIO[x.id].texto}`}>{x.id}</span>
                  {x.nome}
                </button>
              ) : (
                <Link key={x.id} to={ROTAS.cenarioDaInvestigacao(r.id, x.id)} className="v3-pilula">
                  <span className={`v3-numeral ${COR_CENARIO[x.id].texto}`}>{x.id}</span>
                  {x.nome}
                </Link>
              )
            ))}
        </nav>
      </header>

      {referencia ? (
        <div className={`rounded-[10px] border-l-[3px] px-4 py-3 ${COR_CENARIO[c.id].borda} ${COR_CENARIO[c.id].suave}`}>
          <p className="m-0 v3-corpo font-semibold text-v3-texto">Cenário de referência · continuidade das tendências</p>
          <p className="m-0 v3-legenda text-v3-texto-2">Os cenários alternativos partem daqui e mostram o que se rompe.</p>
        </div>
      ) : (
        ref && (
          <div className={`rounded-[10px] border-l-[3px] px-4 py-3 ${COR_CENARIO[c.id].borda} ${COR_CENARIO[c.id].suave}`}>
            <p className="m-0 v3-corpo font-semibold text-v3-texto">Futuro alternativo: rompe com o cenário de referência ({ref.id} · {ref.nome})</p>
            <p className="m-0 v3-legenda text-v3-texto-2">É uma hipótese construída a partir das incertezas críticas, não uma previsão.</p>
          </div>
        )
      )}

      <BarraDeModulos ativo={ativo} noPainel={!!visao} />

      <div ref={corpo} className="flex flex-col gap-12">
        <Modulo id="origem" numero="1" titulo="De onde vem este cenário" apoio="Combinação de hipóteses sobre as incertezas críticas.">
          <div className="flex flex-col gap-5 md:flex-row md:items-start">
            <ul className="m-0 flex flex-1 list-none flex-col gap-2 p-0">
              {origem.map((g) => (
                <li key={g.incerteza.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-[10px] border border-v3-linha bg-v3-superficie px-3 py-2.5">
                  <span className="v3-legenda text-v3-texto-2">
                    <span className="v3-numeral text-v3-acao">{g.codigo}</span> {g.incerteza.nome}
                  </span>
                  <span className="v3-legenda font-medium text-v3-texto">{g.polo ? `Hipótese: ${g.polo}` : "Indiferente neste cenário"}</span>
                </li>
              ))}
            </ul>
            <MiniMatriz r={r} c={c} />
          </div>
        </Modulo>

        <Modulo id="rompe" numero="2" titulo={referencia ? "Tendências pesadas que continuam" : ref ? `O que se rompe em relação ao tendencial (${ref.id})` : "O que se rompe: sem cenário tendencial marcado"}>
          {referencia ? (
            <ul className="m-0 flex list-none flex-col gap-4 p-0">
              {c.tendencias.map((t) => (
                <li key={t.texto}>
                  <AfirmacaoComEvidencia a={t} />
                </li>
              ))}
            </ul>
          ) : rompe.length ? (
            <div className="overflow-x-auto rounded-[14px] border border-v3-linha">
              <table className="w-full min-w-[34rem] border-collapse text-left">
                <thead className="bg-v3-recuo">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 v3-rotulo font-medium text-v3-texto-3">
                      Elemento
                    </th>
                    <th scope="col" className="px-4 py-2.5 v3-rotulo font-medium text-v3-texto-3">
                      No tendencial ({ref?.id})
                    </th>
                    <th scope="col" className={`px-4 py-2.5 v3-rotulo font-medium ${COR_CENARIO[c.id].texto}`}>
                      Neste cenário ({c.id})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rompe.map((x) => (
                    <tr key={x.elemento + x.cenario} className="border-t border-v3-linha align-top">
                      <th scope="row" className="px-4 py-3 v3-legenda font-normal text-v3-texto">
                        {x.elemento}
                      </th>
                      <td className="px-4 py-3 v3-legenda text-v3-texto-2">{x.referencia}</td>
                      <td className="px-4 py-3 v3-legenda font-medium text-v3-texto">{x.cenario}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-3">A análise não registra diferenças em relação ao cenário de referência.</p>
          )}
        </Modulo>

        <div className="grid gap-12 lg:grid-cols-2">
          <Modulo id="premissas" numero="3" titulo="Premissas" apoio="O que este cenário supõe verdadeiro.">
            <ul className="m-0 flex list-none flex-col gap-4 p-0">
              {c.premissas.map((p) => (
                <li key={p.texto}>
                  <AfirmacaoComEvidencia a={p} />
                </li>
              ))}
            </ul>
          </Modulo>
          <Modulo id="gatilhos" numero="4" titulo="Condições e gatilhos" apoio="O que precisa acontecer para o cenário se abrir.">
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {c.gatilhos.map((g) => (
                <li key={g} className="flex gap-2 v3-corpo text-v3-texto">
                  <ArrowRight size={16} className="mt-1 shrink-0 text-v3-acao" aria-hidden="true" />
                  <span>
                    <span className="sr-only">Gatilho: </span>
                    {g}
                  </span>
                </li>
              ))}
              {c.condicoes.map((g) => (
                <li key={g} className="flex gap-2 v3-corpo text-v3-texto-2">
                  <span aria-hidden="true" className="mt-0.5 shrink-0">
                    —
                  </span>
                  <span>Condição: {g}</span>
                </li>
              ))}
            </ul>
          </Modulo>
        </div>

        <Modulo id="acontece" numero="5" titulo="Como esse futuro acontece" apoio="Linha do tempo hipotética, derivada da análise. Ponto de inflexão = muda o rumo. Nada aqui é previsão.">
          <LinhaDeMarcos marcos={marcosDoCenario(r, c)} cenario={c.id} />
          {c.mecanismos.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {c.mecanismos.map((m) => (
                <li key={m.mecanismo} className="flex flex-wrap items-center gap-x-2 gap-y-1 v3-legenda text-v3-texto-2">
                  <span className="text-v3-texto">{m.condicao}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                  <span>{m.mecanismo}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                  <span className="font-medium text-v3-texto">{m.consequencia}</span>
                  <ChipEpistemico tipo={m.tipo} />
                  {m.evidencias?.length ? <VerEvidencia evidencias={m.evidencias} /> : null}
                </li>
              ))}
            </ul>
          )}
        </Modulo>

        <Modulo id="consequencias" numero="6" titulo="Consequências por dimensão" apoio="Principais primeiro; as secundárias abrem na linha. É aqui que ficam os impactos.">
          <Consequencias r={r} c={c} />
        </Modulo>

        <Modulo id="atores" numero="7" titulo="Atores envolvidos">
          <Atores r={r} c={c} />
        </Modulo>

        <Modulo id="indicadores" numero="8" titulo="Indicadores de alerta antecipado" apoio="Cada sinal se liga a uma variável e diz se reforça ou enfraquece este cenário.">
          {sinais.reforcam.length + sinais.enfraquecem.length ? (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {[...sinais.reforcam, ...sinais.enfraquecem.filter((s) => !sinais.reforcam.includes(s))].map((s) => (
                <IndicadorDeAlerta key={s.id} s={s} cenario={c.id} />
              ))}
            </ul>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-3">A análise não definiu sinais para este cenário.</p>
          )}
        </Modulo>

        <Modulo id="evidencias" numero="9" titulo="Evidências" apoio="As contrárias ficam à vista: um cenário sem objeção não foi testado.">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <p className="m-0 v3-rotulo text-v3-texto-3">Sustentam</p>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {fav.map((a) => (
                  <ItemDeEvidencia key={a.texto} a={a} classe="border-v3-linha" />
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <p className="m-0 v3-rotulo text-v3-texto-3">Contrariam</p>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {contra.map((a) => (
                  <ItemDeEvidencia key={a.texto} a={a} classe="border-dashed border-v3-atencao" />
                ))}
              </ul>
            </div>
          </div>
          {c.limitacoes.length > 0 && (
            <div className="flex flex-col gap-2">
              <TituloDeBloco nivel={3}>Limites deste cenário</TituloDeBloco>
              {c.limitacoes.map((l) => (
                <p key={l} className="m-0 flex flex-wrap items-center gap-2 v3-legenda text-v3-texto-2">
                  <ChipEpistemico tipo="limitacao" />
                  {l}
                </p>
              ))}
            </div>
          )}
        </Modulo>
      </div>

    </article>
  );
}

/** Evidência a favor ou contrária; destacada quando a conversa a cita. */
function ItemDeEvidencia({ a, classe }: { a: Afirmacao; classe: string }) {
  const visao = useVisao();
  const d = visao?.destaque;
  const n = d?.tipo === "evidencia" && a.evidencias?.includes(d.id) ? d.n : null;
  return (
    <li data-citado={n ?? undefined} className={`flex flex-col gap-1 rounded-[10px] border bg-v3-superficie p-3 ${classe} ${n ? CLASSE_CITADO : ""}`}>
      {n && <SeloCitado n={n} />}
      <AfirmacaoComEvidencia a={a} />
    </li>
  );
}

/** A exploração de um cenário: a visão conversa + painel com o painel já no cenário (rota /cenarios/:cenario). */
export function ExploracaoDoCenario({ r, id }: { r: ResultadoDeInvestigacao; id: CenarioId }) {
  return <AnaliseDaInvestigacao r={r} paradaPedida="futuros" cenarioInicial={id} />;
}
