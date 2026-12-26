/**
 * A lista de documentos, a mesma na Base de conhecimento, nos Favoritos e na Gestão do acervo. O título é a linha; ano,
 * idioma e páginas ficam em colunas para comparar. "Indexado" em toda linha não informa nada: a situação só aparece
 * quando algo impede a Iris de ler e citar o documento.
 */
import { Star } from "lucide-react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import { useFavoritos } from "../../../hooks/useArmazenamentoLocal";
import type { DocumentoResumo } from "../../../types/api";
import { dataCompacta } from "../../../utils/data";
import { autores, contar, idioma, numero, tituloDoDocumento } from "../../../utils/formatadores";
import { situacaoDoDocumento, type Situacao } from "./documento";
import "./base.css";

export function BotaoFavorito({ id, titulo }: { id: string; titulo: string }) {
  const { eFavorito, alternar } = useFavoritos();
  const ativo = eFavorito(id);
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={ativo ? `Remover dos favoritos: ${titulo}` : `Adicionar aos favoritos: ${titulo}`}
      title={ativo ? "Remover dos favoritos" : "Favoritar (salvo neste navegador)"}
      onClick={() => alternar(id)}
      className="relative z-10 grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto-3 transition-colors duration-150 hover:bg-v3-recuo hover:text-v3-texto print:hidden"
    >
      <Star size={18} strokeWidth={1.6} aria-hidden="true" fill={ativo ? "currentColor" : "none"} className={ativo ? "text-v3-acao" : undefined} />
    </button>
  );
}

const TOM: Record<Situacao["tom"], string> = { espera: "text-v3-texto-2", atencao: "text-v3-atencao", erro: "text-v3-erro" };

export function SituacaoDoDocumento({ d }: { d: DocumentoResumo }) {
  const s = situacaoDoDocumento(d);
  return s && <span className={`v3-legenda ${TOM[s.tom]}`}>{s.texto}</span>;
}

type Props = {
  itens: DocumentoResumo[];
  carregando?: boolean;
  /** Para onde cada linha leva: o leitor (padrão) ou o documento na gestão do acervo. */
  destino?: (id: string) => string;
  /** O que a última coluna traz: a estrela (Favoritos) ou a data do envio (Gestão do acervo). */
  fim?: "favorito" | "envio";
};

function Linha({ d, destino, fim }: { d: DocumentoResumo } & Required<Pick<Props, "destino">> & Pick<Props, "fim">) {
  const { eFavorito } = useFavoritos();
  const { texto: titulo, ehNomeDeArquivo } = tituloDoDocumento(d);
  const lingua = d.language ? idioma(d.language) : null;
  const curto = [d.publication_year && String(d.publication_year), lingua, d.page_count ? contar(d.page_count, "página", "páginas") : null].filter(Boolean);
  return (
    <li className="bc-linha">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="v3-corpo font-medium text-v3-texto [overflow-wrap:anywhere]">
          <Link to={destino(d.id)} className="v3-abre">
            {titulo}
          </Link>
          {!fim && eFavorito(d.id) && <Star size={14} strokeWidth={1.6} fill="currentColor" role="img" aria-label="Nos favoritos" className="ml-1.5 inline-block align-[-0.1em] text-v3-acao" />}
        </span>
        <span className="v3-legenda text-v3-texto-2">{autores(d.authors, 3) ?? (ehNomeDeArquivo ? "Sem título nem autoria identificados" : "Autoria não identificada")}</span>
        <SituacaoDoDocumento d={d} />
        {curto.length > 0 && <span className="bc-curto v3-legenda text-v3-texto-3">{curto.join(" · ")}</span>}
      </div>
      <span className="bc-coluna">{d.publication_year}</span>
      <span className="bc-coluna first-letter:uppercase">{lingua}</span>
      <span className="bc-coluna">{d.page_count ? numero(d.page_count) : null}</span>
      {fim === "envio" && <span className="bc-coluna">{dataCompacta(d.created_at)}</span>}
      {fim === "favorito" && <BotaoFavorito id={d.id} titulo={titulo} />}
    </li>
  );
}

export function ListaDeDocumentos({ itens, carregando, destino = ROTAS.fonte, fim }: Props) {
  if (carregando) {
    return (
      <ul aria-label="Carregando documentos" className="v3-linhas">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="flex flex-col gap-2 py-4">
            <span aria-hidden="true" className="v3-esqueleto h-4 w-3/4" />
            <span aria-hidden="true" className="v3-esqueleto h-3 w-1/3" />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="bc-lista" data-fim={fim}>
      <div className="bc-cabeca v3-legenda text-v3-texto-3" aria-hidden="true">
        <span>Documento</span>
        <span>Ano</span>
        <span>Idioma</span>
        <span>Páginas</span>
        {fim && <span>{fim === "envio" ? "Enviado em" : ""}</span>}
      </div>
      <ul aria-label="Documentos" className="v3-linhas">
        {itens.map((d) => (
          <Linha key={d.id} d={d} destino={destino} fim={fim} />
        ))}
      </ul>
    </div>
  );
}
