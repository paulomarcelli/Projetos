/**
 * Exploração de um cenário (camadas 2 e 3; spec v3 §7.1, Figma 20:1880 e 11:991). Módulos na ordem do método: origem
 * → o que se rompe (no de referência: tendências que continuam) → premissas → condições e gatilhos → como acontece →
 * consequências por dimensão → atores → indicadores de alerta → evidências a favor e contrárias. Barra de módulos fixa
 * ao rolar. Clicar num ator, sinal ou fator (ou selecionar um trecho) põe o elemento como contexto do chat.
 */
import { ArrowRight, ChevronDown, ChevronLeft } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import type { Cenario, CenarioId } from "../../../types/cenario";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { useResultado } from "../investigacao/contexto";
import { ChipEpistemico, COR_CENARIO, LetraCenario, TituloDeBloco } from "../../v3/primitivos";
import { AnaliseDaInvestigacao } from "./AnaliseDaInvestigacao";
import { CLASSE_CITADO, SeloCitado, useVisao } from "./visao";
import type { Afirmacao } from "../../../types/fonte";
import { IndicadorDeAlerta, LinhaDeMarcos } from "./blocos";
import { useChatDaAnalise } from "./chatContexto";
import { PremissaChave } from "./LeiturasTeoricas";
import { AfirmacaoComEvidencia, Plausibilidade, VerEvidencia } from "./pecas";
import {
  cenarioDeReferencia,
  DIMENSOES,
  ehReferencia,
  geradoPor,
  impactosPorDimensao,
  marcosDoCenario,
  papelDoCenario,
  poloCurto,
  rompeComReferencia,
  sinaisDoCenario,
} from "./prospectiva";


/** Mini-matriz das duas primeiras incertezas: onde cada cenário cai. */
function MiniMatriz({ r, c }: { r: ResultadoDeInvestigacao; c: Cenario }) {
  const [i1, i2] = r.incertezas;
  if (!i1 || !i2) return null;
  const naCelula = (x: 0 | 1, y: 0 | 1) =>
    r.cenarios.filter((k) => (k.posicao[i1.id] === null || k.posicao[i1.id] === x) && (k.posicao[i2.id] === null || k.posicao[i2.id] === y)).map((k) => k.id);
  return (
    <figure className="m-0 flex w-fit flex-col gap-2" aria-label={`Matriz das incertezas ${i1.nome} e ${i2.nome}`}>
      {/* cada eixo leva o próprio polo: não é preciso decifrar "colunas: I1 · linhas: I2" */}
      <div className="grid grid-cols-[auto_5rem_5rem] items-center gap-1.5">
        <span />
        {([0, 1] as const).map((x) => (
          <span key={x} className="v3-legenda text-v3-texto-2">
            {poloCurto(i1.polos[x])}
          </span>
        ))}
        {([0, 1] as const).flatMap((y) => [
          <span key={`l${y}`} className="pr-1.5 v3-legenda text-v3-texto-2">
            {poloCurto(i2.polos[y])}
          </span>,
          ...([0, 1] as const).map((x) => {
            const ids = naCelula(x, y);
            const meu = ids.includes(c.id);
            return (
              <div
                key={`${x}${y}`}
                title={`${i1.polos[x]} · ${i2.polos[y]}`}
                className={`flex h-14 w-20 items-start gap-1 rounded-[10px] border p-1.5 v3-numeral ${meu ? `${COR_CENARIO[c.id].borda} ${COR_CENARIO[c.id].suave}` : "border-transparent bg-v3-recuo"}`}
              >
                {ids.map((id) => (
                  <span key={id} className={COR_CENARIO[id].texto}>
                    {id}
                  </span>
                ))}
              </div>
            );
          }),
        ])}
      </div>
      <figcaption className="v3-legenda text-v3-texto-2">Colunas: I1. Linhas: I2.</figcaption>
    </figure>
  );
}

/**
 * Cabeçalho único de módulo (§22): título (h2, v3-secao) + uma frase de apoio; um fio separa os módulos. O número
 * saiu, como nas partes da análise (§21): a ordem se lê na rolagem.
 */
function Modulo({ id, titulo, apoio, children }: { id: string; titulo: string; apoio?: string; children: React.ReactNode }) {
  return (
    <section id={`mod-${id}`} aria-labelledby={`mod-${id}-t`} className="flex scroll-mt-[calc(var(--altura-topo,0px)+4rem)] flex-col gap-4 border-t border-v3-linha pt-8">
      <header className="flex flex-col gap-1">
        <h2 id={`mod-${id}-t`} tabIndex={-1} className="m-0 v3-secao text-v3-texto outline-none">
          {titulo}
        </h2>
        {apoio && <p className="m-0 max-w-[62ch] v3-legenda text-v3-texto-3">{apoio}</p>}
      </header>
      {children}
    </section>
  );
}

/** O tipo comum a todas as afirmações de uma lista, ou null se variam: com tipo único, ele é dito uma vez no apoio. */
function tipoUnico(lista: { tipo: string }[]) {
  return lista.length > 0 && lista.every((a) => a.tipo === lista[0].tipo) ? lista[0].tipo : null;
}
const NOME_DO_TIPO: Record<string, string> = { fato: "fatos", inferencia: "inferências", hipotese: "hipóteses", incerteza: "incertezas", limitacao: "limitações" };
const apoioComTipo = (base: string, t: string | null) => (t && NOME_DO_TIPO[t] ? `${base} Todas são ${NOME_DO_TIPO[t]}; cada uma leva à sua fonte.` : base);

function Consequencias({ r, c }: { r: ResultadoDeInvestigacao; c: Cenario }) {
  const impactos = impactosPorDimensao(r, c);
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {DIMENSOES.map((d) => {
        const lista = impactos[d.id];
        const [principal, ...resto] = lista;
        const linha = (
          <div className="grid items-baseline gap-x-6 gap-y-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
            <span className="v3-legenda font-medium text-v3-texto-2">{d.nome}</span>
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
                    ativo ? "bg-v3-acao-suave" : "hover:bg-v3-recuo"
                  }`}
                >
                  <span className="v3-corpo font-medium text-v3-texto">{a.nome}</span>
                  <span className="v3-legenda text-v3-texto-2 sm:pt-0.5">{a.papel}</span>
                  <span className="v3-corpo text-v3-texto">{a.implicacoes[c.id]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="m-0 v3-legenda text-v3-texto-2">Escolha um ator para perguntar sobre ele no chat.</p>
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

  const fav = c.favoraveis;
  const contra = c.contrarias;
  return (
    <article className="flex flex-col gap-8" data-cenario={c.id}>
      <nav aria-label="Trilha do cenário" className="flex flex-wrap items-center gap-2 v3-legenda">
        {visao ? (
          <button type="button" onClick={visao.voltarFuturos} className="inline-flex min-h-11 items-center gap-1 v3-link md:min-h-6">
            <ChevronLeft size={16} aria-hidden="true" />
            Futuros
          </button>
        ) : (
          <Link to={ROTAS.parada(r.id, "futuros")} className="inline-flex min-h-11 items-center gap-1 v3-link md:min-h-6">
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
      {/* FutuRI Lab (04/12/2026): saíram daqui a faixa das etapas do método (o mesmo "Como foi feita?" da barra), o
          traço colorido e o selo de hipótese; a frase sob a síntese diz o papel do cenário em palavras. */}
      <header className="flex max-w-[48rem] flex-col gap-3">
        <p className="m-0 flex flex-wrap items-center gap-2.5">
          <LetraCenario id={c.id} />
          <span className={`v3-rotulo ${COR_CENARIO[c.id].texto}`}>
            {papelDoCenario(r, c)}
          </span>
        </p>
        {/* h1 desta visão (M6): no lugar do cenário, o cabeçalho editorial da investigação não aparece. */}
        <h1 tabIndex={-1} data-titulo-cenario className="m-0 hz-titulo-secao text-v3-texto outline-none">
          <span className="sr-only">Cenário {c.id} ·</span> {c.nome}
        </h1>
        <p className="m-0 max-w-[var(--v4-leitura,68ch)] v3-leitura text-v3-texto">{c.sintese}</p>
        {/* O papel do cenário numa frase (antes, uma caixa com fio lateral repetia o rótulo de cima). */}
        <p className="m-0 max-w-[var(--v4-leitura,68ch)] v3-corpo text-v3-texto-2">
          {referencia
            ? "Os cenários alternativos partem daqui e mostram o que se rompe."
            : `${ref ? `Rompe com o cenário de referência (${ref.id} · ${ref.nome}). ` : ""}É uma hipótese construída a partir das incertezas críticas, não uma previsão.`}
        </p>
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

      <div ref={corpo} className="flex flex-col gap-8 sm:gap-9">
        <Modulo id="origem" titulo="De onde vem este cenário" apoio="Combinação de hipóteses sobre as incertezas críticas.">
          <div className="flex flex-col gap-5 md:flex-row md:items-start">
            <ul className="m-0 flex flex-1 list-none flex-col gap-2 p-0">
              {origem.map((g) => (
                <li key={g.incerteza.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-v3-linha py-2.5 first:border-t">
                  <span className="v3-legenda text-v3-texto-2">
                    <span className="v3-dados text-v3-texto-3">{g.codigo}</span> {g.incerteza.nome}
                  </span>
                  <span className="v3-legenda font-medium text-v3-texto">{g.polo ? `Hipótese: ${g.polo}` : "Indiferente neste cenário"}</span>
                </li>
              ))}
            </ul>
            <MiniMatriz r={r} c={c} />
          </div>
        </Modulo>

        <Modulo id="rompe" apoio={referencia ? apoioComTipo("O que segue igual no cenário de referência.", tipoUnico(c.tendencias)) : undefined} titulo={referencia ? "Tendências pesadas que continuam" : ref ? `O que se rompe em relação ao tendencial (${ref.id})` : "O que se rompe: sem cenário tendencial marcado"}>
          {referencia ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {c.tendencias.map((t) => (
                <li key={t.texto}>
                  <AfirmacaoComEvidencia a={t} semTipo={!!tipoUnico(c.tendencias)} emLinha />
                </li>
              ))}
            </ul>
          ) : rompe.length ? (
            <div className="@container">
              {/* mesma peça da comparação por região: no painel estreito, as linhas viram blocos e a coluna deste cenário
                  não fica escondida atrás da rolagem lateral */}
              <table role="table" className="hz-comparacao">
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">
                      Elemento
                    </th>
                    <th role="columnheader" scope="col">
                      No tendencial ({ref?.id})
                    </th>
                    <th role="columnheader" scope="col">
                      <span className={COR_CENARIO[c.id].texto}>Neste cenário ({c.id})</span>
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {rompe.map((x) => (
                    <tr key={x.elemento + x.cenario} role="row">
                      <th role="rowheader" scope="row">
                        {x.elemento}
                      </th>
                      <td role="cell" className="hz-comparacao-base">
                        <span aria-hidden="true" className={`hz-comparacao-letra ${ref ? COR_CENARIO[ref.id].texto : ""}`}>
                          {ref?.id}
                        </span>
                        {x.referencia}
                      </td>
                      <td role="cell">
                        <span aria-hidden="true" className={`hz-comparacao-letra ${COR_CENARIO[c.id].texto}`}>
                          {c.id}
                        </span>
                        {x.cenario}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-3">A análise não registra diferenças em relação ao cenário de referência.</p>
          )}
        </Modulo>

        <Modulo id="premissas" titulo="Premissas" apoio={apoioComTipo("O que este cenário supõe verdadeiro.", tipoUnico(c.premissas))}>
          {c.premissaChave && (
            <div className="mb-4">
              <PremissaChave p={c.premissaChave} />
            </div>
          )}
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {c.premissas.map((p) => (
              <li key={p.texto}>
                <AfirmacaoComEvidencia a={p} semTipo={!!tipoUnico(c.premissas)} emLinha />
              </li>
            ))}
          </ul>
        </Modulo>
        <Modulo id="gatilhos" titulo="Condições e gatilhos" apoio="O que precisa acontecer para o cenário se abrir.">
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
            {c.gatilhos.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="m-0 v3-rotulo text-v3-texto-3">Gatilhos</p>
                <ul className="m-0 flex list-disc flex-col gap-1 pl-4 v3-corpo text-v3-texto marker:text-v3-texto-3">
                  {c.gatilhos.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
            {c.condicoes.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="m-0 v3-rotulo text-v3-texto-3">Condições</p>
                <ul className="m-0 flex list-disc flex-col gap-1 pl-4 v3-corpo text-v3-texto marker:text-v3-texto-3">
                  {c.condicoes.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Modulo>

        <Modulo id="acontece" titulo="Como esse futuro acontece" apoio="Linha do tempo hipotética, derivada da análise. Ponto de inflexão = muda o rumo. Nada aqui é previsão.">
          <LinhaDeMarcos marcos={marcosDoCenario(r, c)} cenario={c.id} />
          {c.mecanismos.length > 0 && (
            <ul aria-label="Encadeamentos" className="m-0 flex list-none flex-col gap-2 border-t border-v3-linha p-0 pt-4">
              {tipoUnico(c.mecanismos) && NOME_DO_TIPO[tipoUnico(c.mecanismos)!] && (
                <li className="v3-rotulo text-v3-texto-3">Encadeamentos · {NOME_DO_TIPO[tipoUnico(c.mecanismos)!]}</li>
              )}
              {c.mecanismos.map((m) => (
                <li key={m.mecanismo} className="flex flex-wrap items-center gap-x-2 gap-y-1 v3-legenda text-v3-texto-2">
                  <span className="text-v3-texto">{m.condicao}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                  <span>{m.mecanismo}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                  <span className="font-medium text-v3-texto">{m.consequencia}</span>
                  {!tipoUnico(c.mecanismos) && <ChipEpistemico tipo={m.tipo} />}
                  {m.evidencias?.length ? <VerEvidencia evidencias={m.evidencias} /> : null}
                </li>
              ))}
            </ul>
          )}
        </Modulo>

        <Modulo id="consequencias" titulo="Consequências por dimensão" apoio="Principais primeiro; as secundárias abrem na linha. É aqui que ficam os impactos.">
          <Consequencias r={r} c={c} />
        </Modulo>

        <Modulo id="atores" titulo="Atores envolvidos">
          <Atores r={r} c={c} />
        </Modulo>

        <Modulo id="indicadores" titulo="Indicadores de alerta antecipado" apoio="Cada sinal se liga a uma variável e diz se reforça ou enfraquece este cenário.">
          {sinais.reforcam.length + sinais.enfraquecem.length ? (
            <ul className="m-0 flex list-none flex-col p-0">
              {[...sinais.reforcam, ...sinais.enfraquecem.filter((s) => !sinais.reforcam.includes(s))].map((s) => (
                <IndicadorDeAlerta key={s.id} s={s} cenario={c.id} />
              ))}
            </ul>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-3">A análise não definiu sinais para este cenário.</p>
          )}
        </Modulo>

        <Modulo id="evidencias" titulo="Evidências" apoio="As contrárias ficam à vista: um cenário sem objeção não foi testado.">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <p className="m-0 v3-rotulo text-v3-texto-3">Sustentam{tipoUnico(fav) && NOME_DO_TIPO[tipoUnico(fav)!] ? ` · ${NOME_DO_TIPO[tipoUnico(fav)!]}` : ""}</p>
              <ul className="m-0 flex list-none flex-col p-0">
                {fav.map((a) => (
                  <ItemDeEvidencia key={a.texto} a={a} semTipo={!!tipoUnico(fav)} />
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <p className="m-0 v3-rotulo text-v3-texto-3">Contrariam{tipoUnico(contra) && NOME_DO_TIPO[tipoUnico(contra)!] ? ` · ${NOME_DO_TIPO[tipoUnico(contra)!]}` : ""}</p>
              <ul className="m-0 flex list-none flex-col p-0">
                {contra.map((a) => (
                  <ItemDeEvidencia key={a.texto} a={a} semTipo={!!tipoUnico(contra)} />
                ))}
              </ul>
            </div>
          </div>
          {c.limitacoes.length > 0 && (
            <div className="flex flex-col gap-2">
              <TituloDeBloco nivel={3}>Limites deste cenário</TituloDeBloco>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-4 v3-legenda text-v3-texto-2 marker:text-v3-texto-3">
                {c.limitacoes.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          )}
        </Modulo>
      </div>

    </article>
  );
}

/** Evidência a favor ou contrária; destacada quando a conversa a cita. */
function ItemDeEvidencia({ a, semTipo = false }: { a: Afirmacao; semTipo?: boolean }) {
  const visao = useVisao();
  const d = visao?.destaque;
  const n = d?.tipo === "evidencia" && a.evidencias?.includes(d.id) ? d.n : null;
  return (
    <li data-citado={n ?? undefined} className={`flex flex-col gap-1 rounded-[10px] border-b border-v3-linha py-3 first:border-t ${n ? `${CLASSE_CITADO} px-3` : ""}`}>
      {n && <SeloCitado n={n} />}
      <AfirmacaoComEvidencia a={a} semTipo={semTipo} />
    </li>
  );
}

/** A exploração de um cenário: a visão conversa + painel com o painel já no cenário (rota /cenarios/:cenario). */
export function ExploracaoDoCenario({ r, id }: { r: ResultadoDeInvestigacao; id: CenarioId }) {
  return <AnaliseDaInvestigacao r={r} paradaPedida="futuros" cenarioInicial={id} />;
}
