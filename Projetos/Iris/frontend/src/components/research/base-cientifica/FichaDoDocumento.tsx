/**
 * O que a Iris sabe sobre um documento além do que o topo da página já diz. Primeiro o que ajuda a citar (tipo,
 * instituição, licença); depois, em uma frase por origem, de onde veio cada dado e o que não foi identificado; o que é
 * de máquina (arquivo, SHA-256, identificador) fica guardado em "Dados técnicos", aberto só na gestão do acervo.
 */
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import type { DocumentoDetalhe } from "../../../types/api";
import { dataComHora, dataDaFonte } from "../../../utils/data";
import { cortarNoMeio, idioma, tamanho } from "../../../utils/formatadores";
import { LinkExterno } from "../../common/LinkExterno";
import { Copiar } from "./Copiar";
import { LICENCAS, TIPOS } from "./documento";

/** Os campos que têm origem registrada em `metadata_sources`, com o nome no meio de uma frase. */
const CAMPOS: [keyof DocumentoDetalhe, string][] = [
  ["title", "título"],
  ["authors", "autoria"],
  ["publication_year", "ano"],
  ["journal", "periódico"],
  ["publisher", "editora"],
  ["institution", "instituição"],
  ["language", "idioma"],
  ["doi", "DOI"],
  ["source_url", "endereço"],
];
/** De onde um dado pode ter vindo, na ordem em que aparece. Os outros códigos (`xmp`, `pdf_info`, `epub`, `html`…) são o próprio arquivo. */
const ORIGENS = ["Informado no envio", "Lido no arquivo", "Deduzido do texto"] as const;
const origem = (codigo: string | undefined) => codigo && (codigo === "user" ? ORIGENS[0] : codigo === "heuristic" ? ORIGENS[2] : ORIGENS[1]);

/** O que o próprio PDF traz escrito dentro dele ("/Title", "/Author"…). */
const DENTRO_DO_PDF: Record<string, string> = {
  Title: "Título no PDF",
  Author: "Autor no PDF",
  Subject: "Assunto no PDF",
  Keywords: "Termos no PDF",
  Creator: "Criado com",
  Producer: "Exportado com",
  CreationDate: "Criado em",
  ModDate: "Alterado em",
};

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });
const vazio = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

/** "Lido no arquivo: título e autoria. Informado no envio: ano. Não identificado: editora e DOI." */
export function origemDosDados(d: DocumentoDetalhe): string[] {
  const fontes = d.metadata_sources ?? {};
  const com = (f: (c: keyof DocumentoDetalhe) => boolean) => CAMPOS.filter(([c]) => f(c)).map(([, nome]) => nome);
  return [
    ...ORIGENS.map((texto) => [texto, com((c) => !vazio(d[c]) && origem(fontes[c]) === texto)] as const),
    ["Não identificado", com((c) => vazio(d[c]))] as const,
  ]
    .filter(([, nomes]) => nomes.length)
    .map(([texto, nomes]) => `${texto}: ${lista.format(nomes)}.`);
}

function Itens({ itens }: { itens: [string, ReactNode][] }) {
  return (
    <dl className="bc-ficha">
      {itens
        .filter(([, v]) => !vazio(v))
        .map(([rotulo, v]) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  );
}

/** `children`: o que se pode fazer com o documento (na gestão do acervo, remover), depois dos dados. */
export function FichaDoDocumento({ d, gestao, children }: { d: DocumentoDetalhe; gestao: boolean; children?: ReactNode }) {
  const lingua = d.language && idioma(d.language).replace(/^./, (c) => c.toLocaleUpperCase("pt-BR"));
  const licenca = d.license && (d.license === "licenca_aberta" ? (d.license_name ?? LICENCAS.licenca_aberta) : d.license === "nao_sei" ? "Ainda sem confirmação" : LICENCAS[d.license]);
  return (
    <aside aria-labelledby="titulo-ficha" className="flex min-w-0 flex-col gap-4">
      <h2 id="titulo-ficha" className="m-0 v3-subtitulo text-v3-texto">
        Sobre o documento
      </h2>
      <Itens
        itens={[
          ["Tipo", d.item_type && (TIPOS[d.item_type] ?? d.item_type)],
          ["Instituição", d.institution],
          ["Editora", d.publisher],
          ["Idioma", lingua],
          ["Data do fato", d.event_date && dataDaFonte(d.event_date)],
          ["Publicação", d.publication_date && dataDaFonte(d.publication_date)],
          ["Origem", d.origin && <LinkExterno href={d.origin} className="v3-link" semLink="">{d.origin}</LinkExterno>],
          ["Endereço", d.source_url && d.source_url !== d.origin && <LinkExterno href={d.source_url} className="v3-link" semLink="">{d.source_url}</LinkExterno>],
          ["Licença", licenca],
        ]}
      />
      <p className="m-0 flex flex-col gap-0.5 v3-legenda text-v3-texto-3">
        {origemDosDados(d).map((x) => (
          <span key={x}>{x}</span>
        ))}
      </p>
      <details className="v3-expansivel border-t border-v3-linha pt-2 print:hidden" open={gestao}>
        <summary className="flex min-h-11 w-fit items-center gap-2 v3-legenda text-v3-texto-2 hover:text-v3-texto">
          Dados técnicos
          <ChevronDown size={16} aria-hidden="true" className="v3-seta" />
        </summary>
        <Itens
          itens={[
            ["Arquivo", d.original_filename],
            ["Tamanho", tamanho(d.size_bytes)],
            ["Enviado em", dataComHora(d.created_at)],
            ["Processado em", d.processed_at && dataComHora(d.processed_at)],
            [
              "SHA-256",
              <span key="sha" className="inline-flex items-center gap-1">
                <code className="v3-dados whitespace-nowrap" title={d.sha256}>
                  {cortarNoMeio(d.sha256, 17)}
                </code>
                <Copiar texto={d.sha256} oQue="o SHA-256 do arquivo" />
              </span>,
            ],
            [
              "Identificador",
              <span key="id" className="inline-flex items-center gap-1">
                <code className="v3-dados whitespace-nowrap" title={d.id}>
                  {cortarNoMeio(d.id, 17)}
                </code>
                <Copiar texto={d.id} oQue="o identificador" />
              </span>,
            ],
            ...Object.entries(d.pdf_metadata ?? {}).map(([k, v]): [string, ReactNode] => [DENTRO_DO_PDF[k.replace(/^\//, "")] ?? k.replace(/^\//, ""), v]),
          ]}
        />
      </details>
      {children}
    </aside>
  );
}
