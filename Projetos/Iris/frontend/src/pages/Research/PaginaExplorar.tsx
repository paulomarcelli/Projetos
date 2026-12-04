/**
 * Base de conhecimento (Figma 14:1337): ambiente de pesquisa, não tabela administrativa. Busca nos metadados (título,
 * autoria, ano), facetas SÓ com o que a API devolve (situação do processamento, idioma, ano) e a lista editorial de
 * fontes (título, autoria, ano, páginas, idioma, Indexado/Processando). Tudo vem da API real (GET /documents); enviar e
 * remover ficam na gestão do acervo. `?q=` chega da busca da barra superior.
 */
import { ChevronDown, CirclePlus, FileText, FileX, Loader2, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { PainelBase } from "../../components/research/base-cientifica/PainelBase";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { EstadoV3 } from "../../components/v3/primitivos";
import { CaixaDeMarcar } from "../../components/ui/checkbox";
import { useDados } from "../../hooks/useDados";
import { ROTAS } from "../../config/rotas";
import { listarDocumentos } from "../../services/api";
import type { DocumentoResumo, StatusDocumento } from "../../types/api";
import { autores, idioma, numero, tituloDoDocumento } from "../../utils/formatadores";

function normalizar(t: string) {
  return t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

const SITUACAO: Record<StatusDocumento, { rotulo: string; ponto: string }> = {
  completed: { rotulo: "Indexado", ponto: "bg-v3-sucesso" },
  processing: { rotulo: "Processando", ponto: "" },
  pending: { rotulo: "Na fila", ponto: "border border-v3-texto-3" },
  failed: { rotulo: "Falhou", ponto: "bg-v3-erro" },
};

function Situacao({ s }: { s: StatusDocumento }) {
  const x = SITUACAO[s];
  return (
    <span className="inline-flex items-center gap-1.5 v3-legenda text-v3-texto-2 whitespace-nowrap">
      {s === "processing" ? <Loader2 size={13} className="v3-gira" aria-hidden="true" /> : <span aria-hidden="true" className={`inline-block size-2 rounded-full ${x.ponto}`} />}
      {x.rotulo}
    </span>
  );
}

function Fonte({ d }: { d: DocumentoResumo }) {
  const { texto, ehNomeDeArquivo } = tituloDoDocumento(d);
  const quem = autores(d.authors, 3);
  const meta = [quem, d.publication_year ? String(d.publication_year) : null].filter(Boolean).join(" · ");
  const extras = [d.page_count ? (d.page_count === 1 ? "1 página" : `${numero(d.page_count)} páginas`) : null, d.language ? idioma(d.language) : null].filter(Boolean) as string[];
  return (
    <li className="border-b border-v3-linha">
      <Link to={ROTAS.fonte(d.id)} className="group grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-4 hover:bg-v3-recuo/50 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto] sm:px-2">
        {d.text_extractable === false ? (
          <FileX size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 text-v3-texto-3" />
        ) : (
          <FileText size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 text-v3-texto-2" />
        )}
        <span className="flex min-w-0 flex-col gap-1">
          <span className={`text-v3-texto group-hover:underline [overflow-wrap:anywhere] ${ehNomeDeArquivo ? "v3-dados" : "v3-corpo font-semibold"}`}>{texto}</span>
          <span className="v3-legenda text-v3-texto-2">{meta || (ehNomeDeArquivo ? "Sem título nem autoria identificados" : "Autoria não identificada")}</span>
          <span className="flex flex-wrap items-center gap-2">
            {extras.map((x) => (
              <span key={x} className="rounded-full bg-v3-recuo px-2 py-px v3-legenda text-v3-texto-2 first-letter:uppercase">
                {x}
              </span>
            ))}
            {d.text_extractable === false && <span className="v3-legenda text-v3-atencao">sem texto extraível</span>}
          </span>
        </span>
        <span className="col-start-2 sm:col-start-3">
          <Situacao s={d.status} />
        </span>
      </Link>
    </li>
  );
}

type Faceta = { chave: "status" | "idioma" | "ano"; titulo: string; valores: { id: string; rotulo: string; n: number }[] };

function facetas(itens: DocumentoResumo[]): Faceta[] {
  const contar = (f: (d: DocumentoResumo) => string | null, rotulo: (v: string) => string) => {
    const m = new Map<string, number>();
    for (const d of itens) {
      const v = f(d);
      if (v) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return [...m].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, rotulo: rotulo(id), n }));
  };
  return [
    { chave: "status" as const, titulo: "Situação", valores: contar((d) => d.status, (v) => SITUACAO[v as StatusDocumento].rotulo) },
    { chave: "idioma" as const, titulo: "Idioma", valores: contar((d) => d.language, (v) => idioma(v)) },
    { chave: "ano" as const, titulo: "Ano", valores: contar((d) => (d.publication_year ? String(d.publication_year) : null), (v) => v).sort((a, b) => b.id.localeCompare(a.id)) },
  ].filter((f) => f.valores.length > 1);
}

export function PaginaExplorar() {
  const [params] = useSearchParams();
  const [consulta, setConsulta] = useState(params.get("q") ?? "");
  const [marcados, setMarcados] = useState<Record<string, Set<string>>>({});
  const lista = useDados(() => listarDocumentos({ limit: 100 }), []);
  const itens = useMemo(() => lista.dados?.items ?? [], [lista.dados]);
  const grupos = useMemo(() => facetas(itens), [itens]);
  const achados = useMemo(() => {
    const q = normalizar(consulta.trim());
    return itens.filter((d) => {
      if (q && !normalizar([d.title, d.original_filename, ...(d.authors ?? []), d.publication_year].filter(Boolean).join(" ")).includes(q)) return false;
      const val = { status: d.status, idioma: d.language ?? "", ano: d.publication_year ? String(d.publication_year) : "" };
      return Object.entries(marcados).every(([k, s]) => s.size === 0 || s.has(val[k as keyof typeof val]));
    });
  }, [consulta, itens, marcados]);
  const alternar = (k: string, v: string) =>
    setMarcados((m) => {
      const s = new Set(m[k] ?? []);
      if (s.has(v)) s.delete(v);
      else s.add(v);
      return { ...m, [k]: s };
    });

  return (
    <div className="flex flex-col gap-8">
      <CabecalhoDePagina
        rotulo="Base de conhecimento"
        titulo="Base de conhecimento"
        acoes={
          <Link to={ROTAS.acervo} className="v3-botao v3-botao-primario">
            <CirclePlus size={18} aria-hidden="true" />
            Enviar documento
          </Link>
        }
      >
        Documentos, fontes e autores que sustentam as investigações. Tudo o que a Iris cita vem daqui.
      </CabecalhoDePagina>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-v3-texto-3" />
        <label htmlFor="busca-fontes" className="sr-only">
          Buscar por título, autor ou ano
        </label>
        <input
          id="busca-fontes"
          type="search"
          className="v3-campo min-h-12 pl-11"
          placeholder="Buscar por título, autor ou ano"
          value={consulta}
          onChange={(e) => setConsulta(e.target.value)}
        />
      </div>

      {lista.tipo === "carregando" ? (
        <EstadoV3 tipo="carregando" titulo="Consultando a base" moldura={false} />
      ) : lista.tipo === "erro" ? (
        <EstadoV3
          tipo="erro"
          titulo="Não foi possível consultar a base"
          acao={
            <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={lista.recarregar}>
              Tentar de novo
            </button>
          }
        >
          {lista.erro.message} Nada foi perdido: a busca volta assim que a API responder.
        </EstadoV3>
      ) : itens.length === 0 ? (
        <EstadoV3
          titulo="A base ainda está vazia"
          acao={
            <Link to={ROTAS.acervo} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              Enviar o primeiro documento
            </Link>
          }
        >
          As análises só citam o que estiver aqui. Envie PDFs em Configurações → Acervo.
        </EstadoV3>
      ) : (
        <div className="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
          <aside aria-label="Filtros" className="grid grid-cols-2 content-start gap-x-6 gap-y-5 md:flex md:flex-col">
            {grupos.length === 0 && <p className="col-span-2 m-0 v3-legenda text-v3-texto-3">Sem filtros: os documentos ainda não têm metadados que os separem.</p>}
            {grupos.map((g) => (
              <fieldset key={g.chave} className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
                <legend className="mb-1.5 v3-rotulo text-v3-texto-3">{g.titulo}</legend>
                {g.valores.slice(0, 8).map((v) => (
                  <label key={v.id} className="flex min-h-8 cursor-pointer items-center gap-2 v3-legenda text-v3-texto-2">
                    <CaixaDeMarcar checked={marcados[g.chave]?.has(v.id) ?? false} onChange={() => alternar(g.chave, v.id)} />
                    <span className="first-letter:uppercase">{v.rotulo}</span>
                    <span className="text-v3-texto-3">· {v.n}</span>
                  </label>
                ))}
              </fieldset>
            ))}
          </aside>
          <section aria-labelledby="titulo-fontes" className="min-w-0">
            <div className="flex items-center justify-between gap-3 border-b border-v3-linha pb-2">
              <h2 id="titulo-fontes" className="m-0 v3-legenda font-medium text-v3-texto" aria-live="polite">
                {achados.length === 1 ? "1 documento" : `${numero(achados.length)} documentos`}
                {lista.dados && lista.dados.total > itens.length ? ` (entre os ${itens.length} mais recentes de ${numero(lista.dados.total)})` : ""}
              </h2>
              <span className="v3-legenda text-v3-texto-3">Mais recentes primeiro</span>
            </div>
            {achados.length ? (
              <ul className="m-0 list-none p-0">
                {achados.slice(0, 50).map((d) => (
                  <Fonte key={d.id} d={d} />
                ))}
              </ul>
            ) : (
              <p className="m-0 py-6 v3-corpo text-v3-texto-2">Nenhum documento corresponde à busca e aos filtros. Tente outro termo, um sobrenome ou um ano.</p>
            )}
            <p className="m-0 mt-3 v3-legenda text-v3-texto-3">Busca nos metadados. A busca no texto completo e por evidências chega com a próxima fase (RAG híbrido).</p>
          </section>
        </div>
      )}

      <details className="v3-expansivel rounded-[14px] border border-v3-linha bg-v3-superficie p-5">
        <summary className="flex items-center justify-between gap-3">
          <span className="flex flex-col gap-0.5">
            <span className="v3-subtitulo text-v3-texto">Números do acervo</span>
            <span className="v3-legenda text-v3-texto-2">Totais do banco, por situação e por idioma, com a origem de cada número.</span>
          </span>
          <ChevronDown size={20} aria-hidden="true" className="v3-seta text-v3-texto-2" />
        </summary>
        <div className="mt-5">
          <PainelBase />
        </div>
      </details>
    </div>
  );
}
