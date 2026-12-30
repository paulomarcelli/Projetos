/**
 * Os futuros no cruzamento das incertezas (design-system-v3 §34): a figura principal da análise. As duas incertezas são
 * os eixos, cada futuro mora no quadrante que o gera e diz ali mesmo o nome e a ideia. Tocar num futuro abre a página
 * dele; tocar no nome de um eixo abre, logo abaixo, a pergunta, os atores que puxam para cada lado e a fonte.
 *
 * Duas disposições, pela largura do bloco (consulta de contêiner, sem medir nada em JS):
 *   - ≥ 640 px: os eixos em cima e ao lado; cada quadrante traz tudo;
 *   - menor: os quadrantes levam só a letra e o nome, e as ideias descem para uma legenda embaixo.
 * O futuro que não depende de uma incerteza ocupa os dois lados dela. Quadrante sem futuro fica vazio, e diz isso.
 */
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState, type CSSProperties } from "react";
import type { Cenario, IncertezaCritica, PosicaoDoAtor } from "../../../types/cenario";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { LetraCenario, TituloDeBloco } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { useChatDaAnalise } from "./chatContexto";
import { ladosDaIncerteza, papelCurto, type LugarNaMatriz, type Matriz } from "./futuros";
import { LinkCenario, LinkExplorar } from "./LinkCenario";
import { Expansivel, VerEvidencia } from "./pecas";
import { noMeio, poloCurto } from "./prospectiva";
import { marcaDeCitado, SeloCitado, useCitado } from "./visao";
import "./analise.css";

/** Onde cada peça cai nas duas disposições: "linha / coluna / linha final / coluna final". */
function lugares(m: Matriz, l: Pick<LugarNaMatriz, "coluna" | "linha">, ordem: number): CSSProperties {
  const col = m.y ? 2 : 1;
  const estreita = (linha: 0 | 1) => (m.y ? 3 + linha * 2 : 2 + linha);
  const legenda = (m.y ? 6 : 3) + ordem;
  return {
    "--mz-larga": `${2 + l.linha.de} / ${col + l.coluna.de} / ${3 + l.linha.ate} / ${col + 1 + l.coluna.ate}`,
    "--mz-estreita": `${estreita(l.linha.de)} / ${1 + l.coluna.de} / ${estreita(l.linha.ate) + 1} / ${2 + l.coluna.ate}`,
    "--mz-legenda": `${legenda} / 1 / ${legenda + 1} / 3`,
  } as CSSProperties;
}

/** O cruzamento em palavras, para quem não vê o desenho: "Alinhamento: limitado. Conflito: contido." */
const emPalavras = (r: ResultadoDeInvestigacao, c: Cenario, eixos: IncertezaCritica[]) =>
  eixos
    .map((i) => {
      const p = c.posicao[i.id];
      return p === 0 || p === 1 ? `${i.nome}: ${noMeio(r, poloCurto(i.polos[p]))}.` : `Não depende de ${noMeio(r, i.nome)}.`;
    })
    .join(" ");

function Futuro({ c, eixos, estilo }: { c: Cenario; eixos: IncertezaCritica[]; estilo?: CSSProperties }) {
  const { r } = useResultado();
  const citado = useCitado("cenario", c.id);
  const referencia = c.arquetipo === "Continuidade";
  return (
    <article aria-labelledby={`cen-${c.id}`} className="mz-futuro" data-cenario={c.id} data-referencia={referencia || undefined} data-destacado={citado ? "" : undefined} style={estilo}>
      <div className="mz-cabeca" data-citado={marcaDeCitado(citado)}>
        <p className="mz-papel">
          <LetraCenario id={c.id} tamanho={24} />
          <span className="mz-papel-texto">{papelCurto(c)}</span>
          {citado && <SeloCitado n={citado.n} />}
          <ChevronRight size={16} aria-hidden="true" className="mz-seta" />
        </p>
        <h3 id={`cen-${c.id}`} className="mz-nome">
          <LinkCenario c={c} className="mz-abrir">
            {c.nome}
          </LinkCenario>
        </h3>
      </div>
      <div className="mz-corpo">
        <span aria-hidden="true" className="mz-letra">
          {c.id}
        </span>
        <p className="mz-ideia">{c.ideia || c.sintese}</p>
        {eixos.length > 0 && <span className="sr-only">{emPalavras(r, c, eixos)}</span>}
        <p className="mz-pe">
          {c.plausibilidade && <span title={c.plausibilidade.justificativa}>Plausibilidade: {c.plausibilidade.nivel}</span>}
          <LinkExplorar c={c} className="mz-explorar" />
        </p>
      </div>
    </article>
  );
}

function Eixo({ i, lado, aberta, aoAbrir }: { i: IncertezaCritica; lado: "x" | "y"; aberta: boolean; aoAbrir: () => void }) {
  return (
    <div className="mz-eixo" data-lado={lado}>
      <span className="mz-polo">{poloCurto(i.polos[0])}</span>
      <span aria-hidden="true" className="mz-fio" data-ponta="inicio" />
      <button type="button" className="mz-eixo-nome" aria-expanded={aberta} aria-controls={`incerteza-${i.id}`} onClick={aoAbrir}>
        {i.nome}
        <ChevronDown size={14} aria-hidden="true" className="print:hidden" />
      </button>
      <span aria-hidden="true" className="mz-fio" data-ponta="fim" />
      <span className="mz-polo">{poloCurto(i.polos[1])}</span>
    </div>
  );
}

function Desenho({ m, abertas, aoAbrir }: { m: Matriz; abertas: Set<string>; aoAbrir: (id: string) => void }) {
  const { r } = useResultado();
  const eixos = m.y ? [m.x, m.y] : [m.x];
  const { y } = m;
  return (
    <div className="mz-caixa">
      <div className="mz" data-eixos={eixos.length} role="group" aria-label="Os futuros no cruzamento das incertezas">
        <Eixo i={m.x} lado="x" aberta={abertas.has(m.x.id)} aoAbrir={() => aoAbrir(m.x.id)} />
        {y && <Eixo i={y} lado="y" aberta={abertas.has(y.id)} aoAbrir={() => aoAbrir(y.id)} />}
        {/* na disposição estreita, o eixo do lado vira uma linha sobre cada fileira */}
        {y &&
          ([0, 1] as const).map((l) => (
            <p key={l} aria-hidden="true" className="mz-fileira" style={{ gridArea: `${2 + l * 2} / 1 / ${3 + l * 2} / 3` }}>
              {y.nome}: <span>{noMeio(r, poloCurto(y.polos[l]))}</span>
            </p>
          ))}
        {m.lugares.map((l, n) => (
          <Futuro key={l.c.id} c={l.c} eixos={eixos} estilo={lugares(m, l, n)} />
        ))}
        {m.vazios.map((v) => (
          <p key={`${v.coluna}${v.linha}`} className="mz-vazio" style={lugares(m, { coluna: { de: v.coluna, ate: v.coluna }, linha: { de: v.linha, ate: v.linha } }, 0)}>
            Sem futuro descrito
          </p>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ o que decide o rumo

function Ator({ p }: { p: PosicaoDoAtor }) {
  const { ix } = useResultado();
  return (
    <li className="flex flex-col gap-0.5">
      <span className="v3-corpo font-medium text-v3-texto">
        {ix.atores.get(p.ator)?.nome ?? p.ator} <span className="v3-legenda font-normal text-v3-texto-3">capacidade {p.capacidade}</span>
      </span>
      <span className="v3-legenda text-v3-texto-2">{p.porQue}</span>
    </li>
  );
}

function DetalheDaIncerteza({ i }: { i: IncertezaCritica }) {
  const { r } = useResultado();
  const { focar } = useChatDaAnalise();
  const lados = ladosDaIncerteza(i, poloCurto);
  const forcas = (i.fatores ?? []).map((id) => r.variaveis.find((v) => v.id === id)?.nome).filter((x): x is string => !!x);
  return (
    <div className="flex flex-col gap-5 pt-1 pb-6">
      <div className="flex max-w-leitura flex-col items-start gap-1">
        <p className="m-0 v3-corpo text-v3-texto">{i.porQue.texto}</p>
        {i.porQue.evidencias?.length ? <VerEvidencia evidencias={i.porQue.evidencias} /> : null}
      </div>
      <div className="@container">
        <div className="grid gap-x-10 gap-y-5 @min-[34rem]:grid-cols-2">
          {([0, 1] as const).map((lado) => (
            <div key={lado} className="flex flex-col gap-3">
              <p className="m-0 border-b border-v3-linha-forte pb-2 v3-legenda font-medium text-v3-texto-2">{i.polos[lado]}</p>
              {lados &&
                (lados.lados[lado].length ? (
                  <ul aria-label={`Quem puxa para “${poloCurto(i.polos[lado])}”`} className="m-0 flex list-none flex-col gap-3 p-0">
                    {lados.lados[lado].map((p) => (
                      <Ator key={p.ator} p={p} />
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 v3-legenda text-v3-texto-3">Nenhum ator da análise puxa para este lado.</p>
                ))}
            </div>
          ))}
        </div>
      </div>
      {lados && lados.semLado.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="m-0 v3-legenda font-medium text-v3-texto-2">Sem lado definido</p>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {lados.semLado.map((p) => (
              <Ator key={p.ator} p={p} />
            ))}
          </ul>
        </div>
      )}
      <p className="m-0 flex flex-wrap items-baseline gap-x-5 gap-y-1 v3-legenda text-v3-texto-2">
        {lados?.balanco && <span>{lados.balanco}</span>}
        {forcas.length > 0 && <span>Vem de: {forcas.map((f, n) => (n ? noMeio(r, f) : f)).join("; ")}.</span>}
        <button type="button" onClick={() => focar({ tipo: "fator", rotulo: i.nome })} className="hz-alvo v3-link print:hidden">
          Perguntar sobre esta incerteza
        </button>
      </p>
    </div>
  );
}

/**
 * O bloco inteiro: o desenho e, embaixo, uma linha por incerteza, que abre no lugar. Sem desenho possível (nenhuma
 * incerteza, ou dois futuros no mesmo quadrante), os futuros aparecem em lista.
 */
export function FuturosNoCruzamento({ m }: { m: Matriz | null }) {
  const { r } = useResultado();
  const [abertas, setAbertas] = useState<Set<string>>(() => new Set());
  const definir = (id: string, aberta: boolean) =>
    setAbertas((s) => {
      if (s.has(id) === aberta) return s;
      const n = new Set(s);
      if (aberta) n.add(id);
      else n.delete(id);
      return n;
    });
  const fora = r.incertezas.slice(m?.y ? 2 : m ? 1 : r.incertezas.length);
  return (
    <div className="flex flex-col gap-10">
      {m ? (
        <Desenho m={m} abertas={abertas} aoAbrir={(id) => definir(id, !abertas.has(id))} />
      ) : (
        <div className="mz-caixa">
          <div className="mz mz-lista">
            {r.cenarios.map((c) => (
              <Futuro key={c.id} c={c} eixos={r.incertezas} />
            ))}
          </div>
        </div>
      )}
      {r.incertezas.length > 0 && (
        <section aria-labelledby="decide-rumo" className="flex flex-col gap-2">
          <TituloDeBloco id="decide-rumo" nivel={3}>
            O que decide o rumo
          </TituloDeBloco>
          <div className="flex flex-col">
            {r.incertezas.map((i) => (
              <div key={i.id} id={`incerteza-${i.id}`} className="scroll-mt-4">
                <Expansivel
                  aberto={abertas.has(i.id)}
                  aoAlternar={(a) => definir(i.id, a)}
                  className="an-linha"
                  resumo={
                    <span className="flex flex-col gap-0.5">
                      <span className="v3-corpo font-medium text-v3-texto">{i.pergunta}</span>
                      <span className="v3-legenda text-v3-texto-2">
                        {i.nome}: {noMeio(r, poloCurto(i.polos[0]))} ou {noMeio(r, poloCurto(i.polos[1]))}
                        {fora.includes(i) ? " · fora do desenho" : ""}
                      </span>
                    </span>
                  }
                >
                  <DetalheDaIncerteza i={i} />
                </Expansivel>
              </div>
            ))}
            {r.quadranteNaoDesenvolvido && (
              <Expansivel
                className="an-linha"
                resumo={<span className="v3-corpo font-medium text-v3-texto">Por que são {["zero", "um", "dois", "três"][r.cenarios.length] ?? r.cenarios.length} futuros, e não quatro?</span>}
              >
                <p className="m-0 max-w-leitura pb-5 v3-corpo text-v3-texto-2">{r.quadranteNaoDesenvolvido}</p>
              </Expansivel>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
