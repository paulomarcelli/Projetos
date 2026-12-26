/**
 * Os números do acervo, para quem cuida dele (Gestão do acervo). Os totais vêm do banco; anos, idiomas e dados
 * preenchidos são contados nos 100 documentos mais recentes, e o painel diz isso quando o acervo é maior.
 */
import { useDados } from "../../../hooks/useDados";
import { resumoDaBase } from "../../../services/api";
import type { DocumentoResumo } from "../../../types/api";
import { idioma, numero } from "../../../utils/formatadores";
import { Esqueleto } from "../../common/Carregando";
import { ErroDeCarregamento } from "../../common/ErroDeCarregamento";
import { situacaoDoDocumento } from "./documento";

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h3 className="m-0 v3-legenda font-medium text-v3-texto">{titulo}</h3>
      {children}
    </section>
  );
}

/** Uma barra por item. O número fica escrito: a barra só ajuda a comparar. */
function Barras({ linhas, total }: { linhas: [string, number][]; total: number }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {linhas.map(([rotulo, n]) => (
        <li key={rotulo} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 v3-legenda">
          <span className="text-v3-texto-2 first-letter:uppercase">{rotulo}</span>
          <span aria-hidden="true" className="h-1.5 rounded-full bg-v3-recuo">
            <span className="block h-full rounded-full bg-v3-texto-3" style={{ width: `${(n / total) * 100}%` }} />
          </span>
          <span className="text-right text-v3-texto tabular-nums">{numero(n)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Quantos documentos por ano; num acervo de muitas décadas, por faixa de cinco anos. */
function Anos({ amostra }: { amostra: DocumentoResumo[] }) {
  const anos = amostra.map((d) => d.publication_year).filter((a): a is number => typeof a === "number");
  if (!anos.length) return <p className="m-0 v3-legenda text-v3-texto-2">Nenhum ano identificado ainda.</p>;
  const [min, max] = [Math.min(...anos), Math.max(...anos)];
  const passo = max - min > 11 ? 5 : 1;
  const inicio = Math.floor(min / passo) * passo;
  const faixas = Array.from({ length: Math.floor((max - inicio) / passo) + 1 }, (_, i) => ({ de: inicio + i * passo, n: 0 }));
  for (const a of anos) faixas[Math.floor((a - inicio) / passo)].n += 1;
  const maior = Math.max(...faixas.map((f) => f.n));
  const sem = amostra.length - anos.length;
  const nome = (de: number) => (passo === 1 ? `${de}` : `${de}–${String(de + 4).slice(2)}`);
  return (
    <figure className="m-0 flex flex-col gap-2">
      <ol aria-label="Documentos por ano de publicação" className="m-0 flex h-28 list-none items-end gap-1 border-b border-v3-linha-forte p-0">
        {faixas.map((f) => (
          <li key={f.de} aria-label={`${nome(f.de)}: ${f.n}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            {f.n > 0 && (
              <>
                <span aria-hidden="true" className="v3-legenda text-v3-texto-2 tabular-nums">
                  {f.n}
                </span>
                <span aria-hidden="true" className="w-full max-w-7 rounded-t-[4px] bg-v3-texto-3" style={{ height: `${(f.n / maior) * 72}%` }} />
              </>
            )}
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className="flex justify-between v3-legenda text-v3-texto-3 tabular-nums">
        <span>{nome(faixas[0].de)}</span>
        {faixas.length > 1 && <span>{nome(faixas[faixas.length - 1].de)}</span>}
      </div>
      {sem > 0 && <figcaption className="v3-legenda text-v3-texto-3">{sem === 1 ? "1 documento sem ano identificado." : `${numero(sem)} documentos sem ano identificado.`}</figcaption>}
    </figure>
  );
}

export function PainelBase() {
  const { tipo, dados, erro, recarregar } = useDados(resumoDaBase, []);
  if (tipo === "carregando") {
    return (
      <div className="flex flex-col gap-6" role="status" aria-label="Carregando os números do acervo">
        <Esqueleto className="h-14 w-full max-w-md" />
        <Esqueleto className="h-32 w-full" />
      </div>
    );
  }
  if (tipo === "erro") return <ErroDeCarregamento erro={erro} aoTentarDeNovo={recarregar} />;
  if (dados.total === 0) return <p className="m-0 v3-corpo text-v3-texto-2">O acervo está vazio. Os números aparecem com o primeiro documento.</p>;

  const a = dados.amostra;
  const idiomas = new Map<string, number>();
  for (const d of a) {
    const nome = d.language ? idioma(d.language) : "Não identificado";
    idiomas.set(nome, (idiomas.get(nome) ?? 0) + 1);
  }
  const quantos = (f: (d: DocumentoResumo) => unknown) => a.filter(f).length;
  const semLeitura = quantos(situacaoDoDocumento);
  const numeros: [string, number][] = [
    ["Documentos", dados.total],
    ["Páginas", a.reduce((s, d) => s + (d.page_count ?? 0), 0)],
    ["Sem leitura", semLeitura],
  ];
  return (
    <div className="flex flex-col gap-8">
      <dl aria-label="Números do acervo" className="m-0 flex flex-wrap gap-x-12 gap-y-4">
        {numeros.map(([rotulo, n]) => (
          <div key={rotulo} className="flex flex-col-reverse gap-0.5">
            <dt className="v3-legenda text-v3-texto-2">{rotulo}</dt>
            <dd className={`m-0 v3-secao tabular-nums ${rotulo === "Sem leitura" && n > 0 ? "text-v3-atencao" : "text-v3-texto"}`}>{numero(n)}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-3">
        <Bloco titulo="Anos de publicação">
          <Anos amostra={a} />
        </Bloco>
        <Bloco titulo="Idiomas">
          <Barras total={a.length} linhas={[...idiomas].sort((x, y) => y[1] - x[1]).slice(0, 6)} />
        </Bloco>
        <Bloco titulo="Documentos com cada dado">
          <Barras
            total={a.length}
            linhas={[
              ["Título", quantos((d) => d.title)],
              ["Autoria", quantos((d) => d.authors?.length)],
              ["Ano", quantos((d) => d.publication_year)],
              ["Idioma", quantos((d) => d.language)],
            ]}
          />
        </Bloco>
      </div>
      {!dados.amostraCompleta && <p className="m-0 v3-legenda text-v3-texto-3">Fora o total, os números são dos {numero(a.length)} documentos mais recentes.</p>}
    </div>
  );
}
