/**
 * A página de um futuro (design-system-v3 §34). Cinco partes, na ordem de quem quer entender e depois duvidar:
 *   1. Como esse futuro acontece · 2. O que muda · 3. Do que depende · 4. O que observar · 5. Evidências.
 * No alto, o nome, a síntese e uma matriz pequena, que diz onde este futuro nasce e leva aos outros dois. Nada se repete
 * entre as partes: a comparação com a referência fica na linha que muda, e o tipo da afirmação é dito uma vez.
 */
import { ArrowRight, ChevronDown, ChevronLeft } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import type { Cenario, CenarioId } from "../../../types/cenario";
import type { Afirmacao } from "../../../types/fonte";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { LinhaDoTempo } from "../../tempo/LinhaDoTempo";
import { COR_CENARIO, LetraCenario } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { AnaliseDaInvestigacao } from "./AnaliseDaInvestigacao";
import { useChatDaAnalise } from "./chatContexto";
import { montarMatriz } from "./futuros";
import { LinkCenario } from "./LinkCenario";
import { AfirmacaoComEvidencia, Expansivel, VerEvidencia } from "./pecas";
import { atoresNoCenario, cenarioDeReferencia, ehReferencia, geradoPor, mudancasPorDimensao, noMeio, papelDoCenario, poloCurto, sinaisDoCenario, type MudancaNoCenario } from "./prospectiva";
import { Sinais } from "./Sinais";
import { CLASSE_CITADO, marcaDeCitado, SeloCitado, useVisao } from "./visao";
import "./analise.css";

/** Na impressão, os três futuros entram dentro da análise: os títulos descem dois níveis. */
type Nivel = 1 | 3;

function Parte({ id, nivel, titulo, apoio, children }: { id: string; nivel: Nivel; titulo: string; apoio?: string; children: ReactNode }) {
  const Titulo = `h${nivel + 1}` as "h2" | "h4";
  return (
    <section id={`mod-${id}`} aria-labelledby={`mod-${id}-t`} className="flex scroll-mt-4 flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Titulo id={`mod-${id}-t`} className="m-0 v3-secao text-v3-texto">
          {titulo}
        </Titulo>
        {apoio && <p className="m-0 max-w-[62ch] v3-legenda text-v3-texto-3">{apoio}</p>}
      </header>
      <div className="flex flex-col gap-8">{children}</div>
    </section>
  );
}

function Bloco({ titulo, apoio, nivel, children }: { titulo: string; apoio?: string; nivel: Nivel; children: ReactNode }) {
  const Titulo = `h${nivel + 2}` as "h3" | "h5";
  const id = useId();
  return (
    <section aria-labelledby={id} data-bloco className="flex min-w-0 flex-col gap-2.5">
      <Titulo id={id} className="m-0 flex flex-wrap items-baseline gap-x-3 v3-corpo font-semibold text-v3-texto">
        {titulo}
        {apoio && <span className="v3-legenda font-normal text-v3-texto-3">{apoio}</span>}
      </Titulo>
      {children}
    </section>
  );
}

const Frases = ({ itens }: { itens: string[] }) => (
  <ul className="m-0 flex list-none flex-col gap-2 p-0 v3-corpo text-v3-texto">
    {itens.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

/** Lado a lado quando há largura; um embaixo do outro quando não há. */
const Par = ({ children }: { children: ReactNode }) => (
  <div className="@container">
    <div className="grid gap-x-12 gap-y-8 @min-[36rem]:grid-cols-2">{children}</div>
  </div>
);

// ------------------------------------------------------------------ o alto: onde este futuro nasce

/** A mesma matriz da seção Futuros, só com as letras: diz onde este nasce e leva aos outros. */
function MatrizPequena({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const m = montarMatriz(r);
  const lugares = m?.lugares ?? r.cenarios.map((x, i) => ({ c: x, coluna: { de: i, ate: i }, linha: { de: 0, ate: 0 } }));
  return (
    <nav aria-label="Outros cenários" className="mm print:hidden" data-colunas={m ? 2 : r.cenarios.length}>
      {lugares.map((l) => {
        const estilo = { gridArea: `${l.linha.de + 1} / ${l.coluna.de + 1} / ${l.linha.ate + 2} / ${l.coluna.ate + 2}` };
        return (
          <span key={l.c.id} className="contents">
            {l.c.id === c.id ? (
              <span aria-current="page" className="mm-lugar" data-cenario={l.c.id} style={estilo}>
                {l.c.id}
              </span>
            ) : (
              <span style={estilo} className="flex">
                <LinkCenario c={l.c} className="mm-lugar" rotulo={`Cenário ${l.c.id}: ${l.c.nome}`}>
                  {l.c.id}
                </LinkCenario>
              </span>
            )}
          </span>
        );
      })}
      {m?.vazios.map((v) => <span key={`${v.coluna}${v.linha}`} aria-hidden="true" className="mm-vazio" style={{ gridArea: `${v.linha + 1} / ${v.coluna + 1}` }} />)}
    </nav>
  );
}

/** As hipóteses que geram o futuro. No alternativo, diz também o que era na referência. */
function Hipoteses({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const ref = cenarioDeReferencia(r);
  const daReferencia = ref && ref.id !== c.id ? geradoPor(r, ref) : [];
  return (
    <dl aria-label="De onde vem este cenário" className="m-0 flex flex-col gap-2.5">
      {geradoPor(r, c).map((g, n) => {
        const antes = daReferencia[n]?.polo;
        return (
          <div key={g.incerteza.id} className="flex flex-col">
            <dt className="v3-legenda text-v3-texto-3">{g.incerteza.nome}</dt>
            <dd className="m-0 v3-legenda font-medium text-v3-texto">
              {g.polo ? poloCurto(g.polo) : "Vale para os dois lados"}
              {g.polo && antes && antes !== g.polo && <span className="font-normal text-v3-texto-2"> (na referência: {noMeio(r, poloCurto(antes))})</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

// ------------------------------------------------------------------ o que muda

function Mudanca({ x, letraDaReferencia }: { x: MudancaNoCenario; letraDaReferencia?: CenarioId }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="v3-corpo text-v3-texto">{x.texto}</span>
      <span className="v3-legenda text-v3-texto-2">
        {x.entre}
        {x.naReferencia && (
          <>
            {" · na referência"}
            {letraDaReferencia && ` (${letraDaReferencia})`}: {x.naReferencia}
          </>
        )}
      </span>
    </span>
  );
}

function Mudancas({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const letra = cenarioDeReferencia(r)?.id;
  return (
    <ul aria-label="O que muda, por dimensão" className="an-linhas">
      {mudancasPorDimensao(r, c).map(({ nome, itens: [principal, ...resto] }) => {
        const linha = (
          <span className="an-dimensao">
            <span className="v3-legenda font-medium text-v3-texto-2">{nome}</span>
            <Mudanca x={principal} letraDaReferencia={letra} />
          </span>
        );
        return (
          <li key={nome}>
            {resto.length || principal.evidencias?.length ? (
              <details className="v3-expansivel">
                <summary className="flex items-start gap-3 rounded-[10px] py-3">
                  <span className="min-w-0 flex-1">{linha}</span>
                  <span className="flex shrink-0 items-center gap-1 pt-0.5 v3-legenda text-v3-texto-3 print:hidden">
                    {resto.length > 0 && (
                      <>
                        <span aria-hidden="true">+{resto.length}</span>
                        <span className="sr-only">Mais {resto.length}</span>
                      </>
                    )}
                    <ChevronDown size={18} aria-hidden="true" className="v3-seta" />
                  </span>
                </summary>
                <ul className="an-dimensao-resto">
                  {principal.evidencias?.length ? (
                    <li>
                      <VerEvidencia evidencias={principal.evidencias} />
                    </li>
                  ) : null}
                  {resto.map((x) => (
                    <li key={x.entre + x.texto} className="flex flex-col items-start">
                      <Mudanca x={x} letraDaReferencia={letra} />
                      {x.evidencias?.length ? <VerEvidencia evidencias={x.evidencias} /> : null}
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <span className="block py-3">{linha}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function PorRegiao({ c }: { c: Cenario }) {
  return (
    <ul aria-label="Por região" className="an-linhas" data-calma>
      {c.consequencias.map((q) => (
        <li key={q.regiao + q.texto}>
          <span className="an-dimensao py-1.5">
            <span className="v3-legenda font-medium text-v3-texto-2">{q.regiao}</span>
            <span className="v3-corpo text-v3-texto">{q.texto}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Atores({ c }: { c: Cenario }) {
  const { r } = useResultado();
  const { focar, foco } = useChatDaAnalise();
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {atoresNoCenario(r, c).map(({ ator, texto, descrito }) => {
        const ativo = foco?.tipo === "ator" && foco.rotulo === ator.nome;
        return (
          <li key={ator.id}>
            <button
              type="button"
              aria-pressed={ativo}
              title="Perguntar sobre este ator"
              onClick={() => focar({ tipo: "ator", rotulo: ator.nome, cenario: c.id })}
              className={`an-dimensao -mx-2.5 w-[calc(100%+1.25rem)] rounded-[10px] px-2.5 py-2 text-left ${ativo ? "bg-v3-acao-suave" : "hover:bg-v3-recuo"}`}
            >
              <span className="v3-corpo font-medium text-v3-texto">{ator.nome}</span>
              <span className={`v3-corpo ${descrito ? "text-v3-texto" : "text-v3-texto-2"}`}>{texto}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ------------------------------------------------------------------ evidências

/** Evidência a favor ou contrária; destacada quando a conversa a cita. A fonte vale pelo selo: sem ela, o tipo é dito. */
function ItemDeEvidencia({ a }: { a: Afirmacao }) {
  const visao = useVisao();
  const d = visao?.destaque;
  const citado = d?.tipo === "evidencia" && a.evidencias?.includes(d.id) ? d : null;
  return (
    <li data-citado={marcaDeCitado(citado)} className={`flex flex-col gap-1 rounded-[10px] border border-transparent ${citado ? `${CLASSE_CITADO} p-3` : ""}`}>
      {citado && <SeloCitado n={citado.n} />}
      <AfirmacaoComEvidencia a={a} semTipo={!!a.evidencias?.length} />
    </li>
  );
}

// ------------------------------------------------------------------ a página

/**
 * As partes de um futuro, sem moldura: a visão conversa + painel (§14) as mostra dentro do painel, com o caminho de volta
 * para os futuros. O contexto do chat (o cenário aberto) é dado pela visão. `nivel={3}`: dentro da análise impressa.
 */
export function ModulosDoCenario({ id, nivel = 1 }: { id: CenarioId; nivel?: Nivel }) {
  const { r } = useResultado();
  const visao = useVisao();
  const c = r.cenarios.find((x) => x.id === id)!;
  const referencia = ehReferencia(r, c);
  const sinais = sinaisDoCenario(r, c.id);
  const enfraquecem = sinais.enfraquecem.filter((s) => !sinais.reforcam.includes(s));
  const mudancas = mudancasPorDimensao(r, c);
  const atores = atoresNoCenario(r, c);
  const Nome = `h${nivel}` as "h1" | "h3";
  const p = (nome: string) => `${c.id}-${nome}`;
  const tendencias = referencia ? c.tendencias : [];
  const temMudanca = tendencias.length + mudancas.length + c.consequencias.length + atores.length > 0;
  return (
    <article className="flex flex-col gap-14" data-cenario={c.id} data-pagina-do-cenario>
      <header className="flex flex-col gap-4">
        <nav aria-label="Trilha do cenário" className="v3-legenda print:hidden">
          {visao ? (
            <button type="button" onClick={visao.voltarFuturos} className="-ml-1 inline-flex hz-alvo min-h-11 items-center gap-1 v3-link md:min-h-6">
              <ChevronLeft size={16} aria-hidden="true" />
              Futuros
            </button>
          ) : (
            <Link to={ROTAS.parada(r.id, "futuros")} className="-ml-1 inline-flex hz-alvo min-h-11 items-center gap-1 v3-link md:min-h-6">
              <ChevronLeft size={16} aria-hidden="true" />
              Futuros
            </Link>
          )}
        </nav>
        <div className="@container">
          <div className="an-alto">
            <div className="flex min-w-0 flex-col gap-3">
              <p className="m-0 flex items-center gap-2.5">
                <LetraCenario id={c.id} />
                <span className={`v3-legenda font-medium ${COR_CENARIO[c.id].texto}`}>{papelDoCenario(r, c)}</span>
              </p>
              {/* h1 desta visão (M6): no lugar do cenário, o cabeçalho editorial da investigação não aparece */}
              <Nome tabIndex={nivel === 1 ? -1 : undefined} data-titulo-cenario={nivel === 1 ? "" : undefined} className="m-0 hz-titulo-secao text-v3-texto outline-none">
                <span className="sr-only">Cenário {c.id} ·</span> {c.nome}
              </Nome>
              <p className="m-0 max-w-leitura v3-leitura text-v3-texto">{c.sintese}</p>
              {c.plausibilidade && (
                <p className="m-0 max-w-leitura v3-legenda text-v3-texto-2">
                  <span className="font-medium text-v3-texto">Plausibilidade: {c.plausibilidade.nivel}.</span> {c.plausibilidade.justificativa}
                </p>
              )}
            </div>
            <div className="an-alto-lado">
              <MatrizPequena c={c} />
              <Hipoteses c={c} />
            </div>
          </div>
        </div>
      </header>

      <Parte id={p("acontece")} nivel={nivel} titulo="Como esse futuro acontece" apoio="Ano a ano, segundo a análise. É hipótese, não previsão.">
        <LinhaDoTempo so={c.id} nivel={3} />
        {c.gatilhos.length + c.condicoes.length > 0 && (
          <Par>
            {c.gatilhos.length > 0 && (
              <Bloco nivel={nivel} titulo={c.arquetipo === "Continuidade" ? "O que mantém este futuro" : "O que abre este futuro"}>
                <Frases itens={c.gatilhos} />
              </Bloco>
            )}
            {c.condicoes.length > 0 && (
              <Bloco nivel={nivel} titulo="O que precisa se manter">
                <Frases itens={c.condicoes} />
              </Bloco>
            )}
          </Par>
        )}
        {c.mecanismos.length > 0 && (
          <Bloco nivel={nivel} titulo="Por que uma coisa leva à outra" apoio={c.mecanismos.every((m) => m.tipo === "inferencia") ? "São inferências da análise." : undefined}>
            <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
              {c.mecanismos.map((m) => (
                <li key={m.mecanismo} className="flex max-w-leitura flex-col items-start">
                  <span className="v3-corpo text-v3-texto">{m.consequencia}</span>
                  <span className="v3-legenda text-v3-texto-2">
                    {m.condicao} <ArrowRight size={13} aria-label="leva a" className="mx-0.5 inline align-[-1px]" /> {m.mecanismo}
                  </span>
                  {m.evidencias?.length ? <VerEvidencia evidencias={m.evidencias} /> : null}
                </li>
              ))}
            </ul>
          </Bloco>
        )}
      </Parte>

      {temMudanca && (
        <Parte id={p("muda")} nivel={nivel} titulo={tendencias.length ? "O que continua e o que muda" : "O que muda"}>
          {tendencias.length > 0 && (
            <Bloco nivel={nivel} titulo="Tendências pesadas que continuam">
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {tendencias.map((t) => (
                  <li key={t.texto}>
                    <AfirmacaoComEvidencia a={t} semTipo emLinha />
                  </li>
                ))}
              </ul>
            </Bloco>
          )}
          {mudancas.length > 0 &&
            (tendencias.length ? (
              <Bloco nivel={nivel} titulo="O que muda">
                <Mudancas c={c} />
              </Bloco>
            ) : (
              <Mudancas c={c} />
            ))}
          {c.consequencias.length > 0 &&
            (mudancas.length ? (
              <Expansivel className="an-linha" resumo={<span className="v3-corpo font-semibold text-v3-texto">Por região</span>}>
                <div className="pb-2">
                  <PorRegiao c={c} />
                </div>
              </Expansivel>
            ) : (
              <PorRegiao c={c} />
            ))}
          {atores.length > 0 && (
            <Bloco nivel={nivel} titulo="Atores que decidem">
              <Atores c={c} />
            </Bloco>
          )}
        </Parte>
      )}

      {(c.premissaChave || c.premissas.length > 0 || c.tensoes) && (
        <Parte id={p("premissas")} nivel={nivel} titulo="Do que depende" apoio="O que este futuro supõe. São hipóteses.">
          {c.premissaChave && (
            <div className="flex max-w-leitura flex-col gap-1" data-premissa-chave>
              <p className="m-0 v3-legenda font-medium text-v3-texto-3">Premissa-chave</p>
              <p className="m-0 v3-subtitulo text-v3-texto">{c.premissaChave.texto}</p>
              <p className="m-0 v3-corpo text-v3-texto-2">
                <span className="text-v3-texto">Se cair:</span> {c.premissaChave.seCair}
              </p>
            </div>
          )}
          {c.premissas.length > 0 && (
            <Bloco nivel={nivel} titulo={c.premissaChave ? "Também supõe" : "Supõe"}>
              <Frases itens={c.premissas.map((x) => x.texto)} />
            </Bloco>
          )}
          {c.tensoes &&
            (c.tensoes.length ? (
              <Bloco nivel={nivel} titulo="O que este futuro ainda precisa explicar">
                <Frases itens={c.tensoes.map((t) => t.texto)} />
              </Bloco>
            ) : (
              <p className="m-0 v3-legenda text-v3-texto-3">Conferido com as influências entre as forças: nenhuma contradição.</p>
            ))}
        </Parte>
      )}

      <Parte id={p("indicadores")} nivel={nivel} titulo="O que observar">
        {sinais.reforcam.length + enfraquecem.length ? (
          <div className="flex flex-col gap-8">
            {sinais.reforcam.length > 0 && (
              <Bloco nivel={nivel} titulo="Reforçam este futuro">
                <Sinais sinais={sinais.reforcam} cenario={c.id} rotulo="Sinais que reforçam este futuro" />
              </Bloco>
            )}
            {enfraquecem.length > 0 && (
              <Bloco nivel={nivel} titulo="Enfraquecem este futuro">
                <Sinais sinais={enfraquecem} cenario={c.id} rotulo="Sinais que enfraquecem este futuro" />
              </Bloco>
            )}
          </div>
        ) : (
          <p className="m-0 v3-legenda text-v3-texto-3">A análise não definiu sinais para este cenário.</p>
        )}
      </Parte>

      <Parte id={p("evidencias")} nivel={nivel} titulo="Evidências">
        <Par>
          {([["Sustentam", c.favoraveis], ["Contrariam", c.contrarias]] as const).map(([titulo, lista]) => (
            <Bloco key={titulo} nivel={nivel} titulo={titulo}>
              {lista.length ? (
                <ul className="m-0 flex list-none flex-col gap-4 p-0">
                  {lista.map((a) => (
                    <ItemDeEvidencia key={a.texto} a={a} />
                  ))}
                </ul>
              ) : (
                <p className="m-0 v3-legenda text-v3-texto-3">{titulo === "Contrariam" ? "A análise não achou objeção. Um futuro sem objeção não foi testado." : "Nenhuma evidência ligada a este futuro."}</p>
              )}
            </Bloco>
          ))}
        </Par>
        {c.limitacoes.length > 0 && (
          <div className="flex max-w-leitura flex-col gap-1 v3-legenda text-v3-texto-2">
            <p className="m-0 font-medium text-v3-texto">Limites deste cenário</p>
            {c.limitacoes.map((l) => (
              <p key={l} className="m-0">
                {l}
              </p>
            ))}
          </div>
        )}
      </Parte>
    </article>
  );
}

/** A exploração de um cenário: a visão conversa + painel com o painel já no cenário (rota /cenarios/:cenario). */
export function ExploracaoDoCenario({ r, id }: { r: ResultadoDeInvestigacao; id: CenarioId }) {
  return <AnaliseDaInvestigacao r={r} paradaPedida="futuros" cenarioInicial={id} />;
}
