/**
 * Base de conhecimento (Figma 14:1337): ambiente de pesquisa, não tabela administrativa. Um campo só busca nos metadados (título,
 * autoria, ano) e dentro dos textos (GET /search), facetas SÓ com o que a API devolve (situação do processamento, idioma, ano) e a lista editorial de
 * fontes (título, autoria, ano, páginas, idioma, Indexado/Processando). Tudo vem da API real (GET /documents); enviar e
 * remover ficam na gestão do acervo. `?q=` chega da busca da barra superior.
 */
import { ChevronDown, CirclePlus, FileText, FileX, Loader2, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { BuscaNosTextos } from "../../components/research/base-cientifica/BuscaNosTextos";
import { PainelBase } from "../../components/research/base-cientifica/PainelBase";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { EstadoV3 } from "../../components/v3/primitivos";
import { CaixaDeMarcar } from "../../components/ui/checkbox";
import { useDados } from "../../hooks/useDados";
import { PREVIA } from "../../config/env";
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

/**
 * A situação que importa a quem pesquisa: a Iris consegue ler e citar este documento? Um PDF escaneado termina o
 * processamento ("completed") sem texto, e um em quarentena fica fora da busca: nenhum dos dois é "Indexado".
 */
export function situacaoDaFonte(d: Pick<DocumentoResumo, "status" | "text_extractable" | "review_status">): { rotulo: string; ponto: string } {
  if (d.status === "completed" && d.text_extractable === false) return { rotulo: "Sem texto", ponto: "bg-v3-atencao" };
  if (d.status === "completed" && d.review_status === "quarentena") return { rotulo: "Em quarentena", ponto: "bg-v3-atencao" };
  return SITUACAO[d.status];
}
const indexado = (d: DocumentoResumo) => situacaoDaFonte(d) === SITUACAO.completed;

function Situacao({ d }: { d: DocumentoResumo }) {
  const s = d.status;
  const x = situacaoDaFonte(d);
  return (
    <span className="inline-flex items-center gap-1.5 v3-legenda text-v3-texto-2 whitespace-nowrap">
      {s === "processing" ? <Loader2 size={13} className="v3-gira" aria-hidden="true" /> : <span aria-hidden="true" className={`inline-block size-2 rounded-full ${x.ponto}`} />}
      {x.rotulo}
    </span>
  );
}

/**
 * Uma fonte (v4): linha de tabela no desktop — documento, ano, idioma, páginas e situação em colunas alinhadas, para a
 * lista ser lida de cima a baixo como um acervo — e cartão empilhado no celular. Os metadados que antes eram pílulas
 * viraram colunas de texto (menos ruído, comparação mais fácil).
 */
function Fonte({ d }: { d: DocumentoResumo }) {
  const { texto, ehNomeDeArquivo } = tituloDoDocumento(d);
  const quem = autores(d.authors, 3);
  const paginas = d.page_count ? (d.page_count === 1 ? "1 página" : `${numero(d.page_count)} páginas`) : null;
  const lingua = d.language ? idioma(d.language) : null;
  const semTexto = d.text_extractable === false;
  return (
    <li className="border-b border-v3-linha last:border-b-0">
      <Link
        to={ROTAS.fonte(d.id)}
        className="group grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 rounded-[10px] px-2 py-3.5 hover:bg-v3-recuo md:grid-cols-[2.25rem_minmax(0,1fr)_4rem_6.5rem_5.5rem_7rem] md:items-center md:gap-x-4"
      >
        <span aria-hidden="true" className={`grid size-9 place-items-center rounded-[10px] border ${semTexto ? "border-v3-atencao/40 bg-v3-atencao-suave text-v3-atencao" : "border-v3-linha bg-v3-recuo text-v3-texto-2"}`}>
          {semTexto ? <FileX size={17} strokeWidth={1.75} /> : <FileText size={17} strokeWidth={1.75} />}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={`text-v3-texto group-hover:text-v3-acao [overflow-wrap:anywhere] ${ehNomeDeArquivo ? "v3-dados" : "v3-corpo font-semibold"}`}>{texto}</span>
          <span className="truncate v3-legenda text-v3-texto-2">{quem || (ehNomeDeArquivo ? "Sem título nem autoria identificados" : "Autoria não identificada")}</span>
          {semTexto && <span className="v3-legenda text-v3-atencao">Sem texto extraível: precisa de OCR</span>}
          {/* no celular, os metadados vêm numa linha só */}
          <span className="flex flex-wrap gap-x-2 v3-legenda text-v3-texto-3 md:hidden">
            {[d.publication_year ? String(d.publication_year) : null, lingua, paginas].filter(Boolean).join(" · ")}
          </span>
        </span>
        <span className="hidden v3-legenda text-v3-texto-2 tabular-nums md:block">{d.publication_year ?? "—"}</span>
        <span className="hidden v3-legenda text-v3-texto-2 first-letter:uppercase md:block">{lingua ?? "—"}</span>
        <span className="hidden v3-legenda text-v3-texto-2 tabular-nums md:block">{d.page_count ? numero(d.page_count) : "—"}</span>
        <span className="col-start-2 md:col-start-auto">
          <Situacao d={d} />
        </span>
      </Link>
    </li>
  );
}

/** Resumo do acervo em uma linha (contagens reais da lista carregada). Zero não é notícia: só "Indexados" aparece sempre. */
function Resumo({ itens }: { itens: DocumentoResumo[] }) {
  const conta = (f: (d: DocumentoResumo) => boolean) => itens.filter(f).length;
  const partes: [string, number, string][] = [
    ["indexados", conta(indexado), "bg-v3-sucesso"],
    ["em processamento", conta((d) => d.status === "processing" || d.status === "pending"), "border border-v3-texto-3"],
    ["com falha", conta((d) => d.status === "failed"), "bg-v3-erro"],
    ["sem texto extraível", conta((d) => d.text_extractable === false), "bg-v3-atencao"],
  ];
  return (
    <ul aria-label="Situação do acervo" className="m-0 -mt-4 flex list-none flex-wrap gap-x-6 gap-y-1.5 p-0 v3-legenda text-v3-texto-2">
      {partes
        .filter(([, n], i) => i === 0 || n > 0)
        .map(([rotulo, n, ponto]) => (
          <li key={rotulo} className="flex items-center gap-2">
            <span aria-hidden="true" className={`inline-block size-2 rounded-full ${ponto}`} />
            <span>
              <span className="font-semibold text-v3-texto tabular-nums">{numero(n)}</span> {n === 1 ? rotulo.replace("indexados", "indexado") : rotulo}
            </span>
          </li>
        ))}
    </ul>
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

/** Um campo só: na hora, os títulos; em seguida, os trechos dentro dos textos (na prévia, sem servidor, só os títulos). */
const ROTULO_DA_BUSCA = PREVIA ? "Buscar por título, autor ou ano" : "Buscar por título, autor, ano ou dentro dos textos";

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
        titulo="Base de conhecimento"
        acoes={
          <Link to={ROTAS.acervo} className="v3-botao v3-botao-secundario">
            <CirclePlus size={18} aria-hidden="true" />
            Enviar documento
          </Link>
        }
      >
        Documentos, fontes e autores que sustentam as investigações. A Iris cita estes documentos e as notícias coletadas.
      </CabecalhoDePagina>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-v3-texto-2" />
        <label htmlFor="busca-fontes" className="sr-only">
          {ROTULO_DA_BUSCA}
        </label>
        <input
          id="busca-fontes"
          type="search"
          className="v3-campo min-h-14 pl-12"
          placeholder={ROTULO_DA_BUSCA}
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
        <div className="flex flex-col gap-8">
        <Resumo itens={itens} />
        <div className={grupos.length ? "grid gap-8 xl:grid-cols-[11rem_minmax(0,1fr)]" : "grid"}>
          {grupos.length > 0 && (
            <aside aria-label="Filtros" className="grid grid-cols-2 content-start gap-x-6 gap-y-5 md:grid-cols-3 xl:flex xl:flex-col">
              {Object.values(marcados).some((x) => x.size > 0) && (
                <button type="button" className="col-span-full w-fit v3-link v3-legenda font-medium" onClick={() => setMarcados({})}>
                  Limpar filtros
                </button>
              )}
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
          )}
          <section aria-labelledby="titulo-fontes" className="min-w-0">
            <div className="flex items-center justify-between gap-3 border-b border-v3-linha pb-2">
              <h2 id="titulo-fontes" className="m-0 v3-legenda font-medium text-v3-texto" aria-live="polite">
                {achados.length === 1 ? "1 documento" : `${numero(achados.length)} documentos`}
                {lista.dados && lista.dados.total > itens.length ? ` (entre os ${itens.length} mais recentes de ${numero(lista.dados.total)})` : ""}
              </h2>
              <span className="v3-legenda text-v3-texto-3">Mais recentes primeiro</span>
            </div>
            {achados.length > 0 && (
              <div aria-hidden="true" className="hidden grid-cols-[2.25rem_minmax(0,1fr)_4rem_6.5rem_5.5rem_7rem] gap-x-4 px-2 pt-3 pb-1 v3-legenda text-v3-texto-3 md:grid">
                <span />
                <span>Documento</span>
                <span>Ano</span>
                <span>Idioma</span>
                <span>Páginas</span>
                <span>Situação</span>
              </div>
            )}
            {achados.length ? (
              <ul className="m-0 list-none p-0">
                {achados.slice(0, 50).map((d) => (
                  <Fonte key={d.id} d={d} />
                ))}
              </ul>
            ) : (
              <p className="m-0 py-6 v3-corpo text-v3-texto-2">
                {consulta.trim() && !PREVIA
                  ? "Nenhum título, autor ou ano corresponde à busca e aos filtros. Veja abaixo se os textos falam disso."
                  : "Nenhum documento corresponde à busca e aos filtros. Tente outro termo, um sobrenome ou um ano."}
              </p>
            )}
            {PREVIA ? (
              <p className="m-0 mt-3 v3-legenda text-v3-texto-3">Na prévia, a busca olha título, autoria e ano. A busca dentro dos textos precisa do servidor.</p>
            ) : (
              <BuscaNosTextos consulta={consulta} />
            )}
          </section>
        </div>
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
