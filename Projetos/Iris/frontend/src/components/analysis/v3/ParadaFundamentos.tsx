/**
 * Fundamentos: de onde veio cada coisa. O mapa de relações abre a seção; o resto é uma lista de blocos fechados, na
 * ordem do "por quê": as forças que decidem, quem está em jogo, o que já aconteceu, as lentes teóricas, a segunda leitura,
 * os sinais e, no fim, as fontes e o método.
 */
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { dataDaFonte } from "../../../utils/data";
import { contar } from "../../../utils/formatadores";
import { rolarAte } from "../../../utils/movimento";
import { LinkDaFonte } from "../../common/LinkDaFonte";
import { LinkExterno } from "../../common/LinkExterno";
import { Protecao } from "../../common/Protecao";
import { FatosNoTempo } from "../../tempo/LinhaDoTempo";
import { fatosDaAnalise } from "../../tempo/tempo";
import { useResultado } from "../investigacao/contexto";
import { useChatDaAnalise } from "./chatContexto";
import { ForcasDoCaso } from "./ForcasDoCaso";
import { LeiturasTeoricas, Precedentes } from "./LeiturasTeoricas";
import { AfirmacaoComEvidencia, Expansivel } from "./pecas";
import { rumosDaForca } from "./prospectiva";
import { SegundaLeitura, resumoDaSegundaLeitura } from "./SegundaLeitura";
import { Sinais } from "./Sinais";

// O mapa de relações entre países (§23) abre os Fundamentos; carrega à parte para não pesar a abertura.
const MapaDeRelacoes = lazy(() => import("../../relations/motor/MapaDeRelacoes").then((m) => ({ default: m.MapaDeRelacoes })));

/**
 * O mapa de relações entre países. Vem DEPOIS dos futuros, abrindo os Fundamentos (Paulo, 22/12/2026): com os filtros, ele
 * ocupa quase uma tela e meia, e empurrava os futuros para a quarta.
 */
export function MapaDaAnalise() {
  return (
    <Protecao nome="O mapa de relações">
      <Suspense fallback={<p className="m-0 v3-legenda text-v3-texto-3">Carregando o mapa de relações…</p>}>
        <MapaDeRelacoes />
      </Suspense>
    </Protecao>
  );
}

export type BlocoFundamento = "contexto" | "sistema" | "fatores" | "leituras" | "rival" | "indicadores" | "referencias";
interface Bloco {
  id: BlocoFundamento;
  titulo: string;
  resumo: string;
  conteudo: ReactNode;
}

function Atores() {
  const { r } = useResultado();
  const { focar } = useChatDaAnalise();
  return (
    <ul className="m-0 grid list-none gap-x-10 gap-y-1 p-0 sm:grid-cols-2">
      {r.atores.map((a) => (
        <li key={a.id}>
          <button type="button" onClick={() => focar({ tipo: "ator", rotulo: a.nome })} title="Perguntar sobre este ator" className="-mx-2.5 flex w-[calc(100%+1.25rem)] flex-col rounded-[10px] px-2.5 py-2 text-left hover:bg-v3-recuo">
            <span className="v3-corpo font-medium text-v3-texto">{a.nome}</span>
            <span className="v3-legenda text-v3-texto-2">{a.papel}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const APLICACAO = { aplicado: "", parcial: " (em parte)", "nao-aplicado": " (não aplicado)" } as const;
const NATUREZA = { primaria: "fonte primária", secundaria: "fonte secundária", terciaria: "fonte terciária" } as const;

/** A imprensa é o comum e fica sem rótulo; governo, organismo e centro de análise dizem o que são. */
const QUEM_FALA = { imprensa: "", oficial: "posição oficial", analise: "centro de análise" } as const;

function Lista({ titulo, nota, children }: { titulo: string; nota?: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="flex max-w-leitura flex-col gap-2">
      <h4 className="m-0 v3-corpo font-semibold text-v3-texto">{titulo}</h4>
      {nota && <p className="m-0 v3-legenda text-v3-texto-2">{nota}</p>}
      <ul className="m-0 flex list-none flex-col gap-2 p-0 v3-legenda text-v3-texto-2">{children}</ul>
    </section>
  );
}

function Referencias() {
  const { r, ix } = useResultado();
  const conferidas = r.fontes.filter((f) => f.conferencia === "conferido").length;
  return (
    <div className="flex flex-col gap-9">
      <section aria-label="Fontes" className="flex flex-col gap-4">
        <p className="m-0 v3-legenda text-v3-texto-2">
          {conferidas === r.fontes.length ? "Todos os trechos foram conferidos no texto da fonte." : conferidas ? `${conferidas} de ${r.fontes.length} fontes tiveram o trecho conferido; as outras dizem isso.` : "Nenhum trecho foi conferido no texto da fonte."}
        </p>
        <ol className="m-0 flex list-none flex-col gap-5 p-0">
          {r.fontes.map((f) => (
            <li key={f.id} id={`fonte-${f.id}`} className="grid grid-cols-[2.25rem_minmax(0,1fr)]">
              <span className="v3-dados text-v3-texto-3">[{ix.numero.get(f.id)}]</span>
              <div className="flex max-w-leitura flex-col gap-1">
                <LinkDaFonte fonte={f} trecho={f.trecho} className="v3-corpo text-v3-texto hover:underline" semLink="v3-corpo text-v3-texto">
                  {f.titulo}
                </LinkDaFonte>
                <span className="v3-legenda text-v3-texto-3">{[f.autor, f.veiculo, dataDaFonte(f.data), f.pagina && `página ${f.pagina}`, f.genero, NATUREZA[f.natureza]].filter(Boolean).join(" · ")}</span>
                {f.trecho && <blockquote className="m-0 mt-1 v3-corpo font-serifa text-v3-texto-2 italic">“{f.trecho}”</blockquote>}
                {(f.conferencia !== "conferido" && conferidas > 0) || f.limitacoes || f.demonstrativa ? (
                  <span className="v3-legenda text-v3-texto-3">
                    {[f.conferencia !== "conferido" && conferidas > 0 ? "Trecho não conferido." : "", f.limitacoes ?? "", f.demonstrativa ? "Referência ilustrativa." : ""].filter(Boolean).join(" ")}
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>
      {!!r.noticiasRecentes?.length && (
        <Lista titulo="Notícias da semana" nota="Lidas como contexto quando a análise foi feita. Nenhuma afirmação se apoia nelas.">
          {r.noticiasRecentes.map((n) => (
            <li key={n.url} className="flex flex-col">
              <LinkExterno href={n.url} className="w-fit text-v3-texto hover:underline">
                {n.titulo}
              </LinkExterno>
              <span className="text-v3-texto-3">{[n.veiculo, n.tipo && QUEM_FALA[n.tipo], dataDaFonte(n.data)].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </Lista>
      )}
      <Lista titulo="Métodos">
        {r.metodos.map((m) => (
          <li key={m.nome}>
            <span className="font-medium text-v3-texto">
              {m.nome}
              {APLICACAO[m.aplicacao]}:
            </span>{" "}
            {m.como}
          </li>
        ))}
      </Lista>
      {r.limitacoes.length > 0 && (
        <Lista titulo="Limitações">
          {r.limitacoes.map((l) => (
            <li key={l.texto}>{l.texto}</li>
          ))}
        </Lista>
      )}
      {r.revisoes.length > 0 && (
        <Lista titulo="Revisões">
          {r.revisoes.map((v) => (
            <li key={v.data + v.texto}>
              <span className="text-v3-texto">{v.data}.</span> {v.texto}
            </li>
          ))}
        </Lista>
      )}
      <p className="m-0 max-w-leitura v3-legenda text-v3-texto-3">Origem: {r.origem}</p>
    </div>
  );
}

export function ParadaFundamentos({ inicial }: { inicial?: BlocoFundamento | null }) {
  const { r } = useResultado();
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
  const leituras = r.leiturasTeoricas ?? [];
  const precedentes = r.precedentes ?? [];
  const observados = fatosDaAnalise(r);

  const blocos: (Bloco | false)[] = [
    // o motor não deixa mais sair análise sem força; as guardadas antes disso (30/12) ainda abrem
    r.variaveis.length + r.premissas.length > 0 && {
      id: "fatores",
      titulo: "Fatores de mudança",
      resumo: r.variaveis.length ? `${contar(r.variaveis.length, "força", "forças")}${r.variaveis.some((v) => v.estados || rumosDaForca(v)) ? " e o rumo de cada uma nos três futuros" : ""}` : "As premissas que valem para os três futuros",
      conteudo: (
        <div className="flex flex-col gap-9">
          <ForcasDoCaso />
          {r.premissas.length > 0 && (
            <section aria-label="Premissas gerais" className="flex flex-col gap-3">
              <h4 className="m-0 v3-corpo font-semibold text-v3-texto">Premissas gerais</h4>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {r.premissas.map((p) => (
                  <li key={p.texto}>
                    <AfirmacaoComEvidencia a={p} semTipo emLinha />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ),
    },
    { id: "sistema", titulo: "Sistema e atores", resumo: `${contar(r.atores.length, "ator", "atores")} e o papel de cada um`, conteudo: <Atores /> },
    { id: "contexto", titulo: "O que já aconteceu", resumo: `${contar(observados.length, "acontecimento verificado", "acontecimentos verificados")}, em ordem`, conteudo: <FatosNoTempo marcos={observados} /> },
    (leituras.length > 0 || precedentes.length > 0) && {
      id: "leituras",
      titulo: "Leituras teóricas e precedentes",
      resumo: [leituras.length ? `O caso por ${contar(leituras.length, "teoria", "teorias")} de RI` : "", precedentes.length ? contar(precedentes.length, "precedente", "precedentes") : ""].filter(Boolean).join(" e "),
      conteudo: (
        <div className="flex flex-col gap-8">
          {leituras.length > 0 && <LeiturasTeoricas leituras={leituras} />}
          <Precedentes precedentes={precedentes} />
        </div>
      ),
    },
    !!r.leituraRival && { id: "rival", titulo: "Onde outra leitura discorda", resumo: resumoDaSegundaLeitura(r.leituraRival).replace(/\.$/, ""), conteudo: <SegundaLeitura x={r.leituraRival} /> },
    { id: "indicadores", titulo: "Sinais a observar", resumo: `${contar(r.sinais.length, "sinal", "sinais")} e o futuro que cada um reforça`, conteudo: <Sinais sinais={r.sinais} rotulo="Sinais a observar" /> },
    { id: "referencias", titulo: "Fontes e método", resumo: `${contar(r.fontes.length, "fonte", "fontes")} e como a análise foi feita`, conteudo: <Referencias /> },
  ];

  return (
    <div className="flex flex-col">
      {blocos
        .filter((b): b is Bloco => !!b)
        .map((b) => (
          <section key={b.id} id={`fund-${b.id}`} className="an-bloco">
            <Expansivel
              aberto={abertos.has(b.id)}
              aoAlternar={(a) => alternar(b.id, a)}
              resumo={
                <div className="flex flex-col gap-0.5">
                  <h3 className="m-0 v3-secao text-v3-texto">{b.titulo}</h3>
                  <span className="v3-legenda text-v3-texto-2">{b.resumo}</span>
                </div>
              }
            >
              <div className="pt-4 pb-10">{b.conteudo}</div>
            </Expansivel>
          </section>
        ))}
    </div>
  );
}
