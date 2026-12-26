/**
 * Um documento do acervo: primeiro o texto, depois a ficha. Na Base de conhecimento a página é só de leitura; em
 * `gestao` (Configurações → Gestão do acervo) aparece a remoção e os dados técnicos vêm abertos.
 */
import { ChevronLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useNotificar } from "../../app/provedores/ProvedorDeNotificacoes";
import { Esqueleto, LinhasEsqueleto } from "../../components/common/Carregando";
import { ErroDeCarregamento } from "../../components/common/ErroDeCarregamento";
import { LinkExterno } from "../../components/common/LinkExterno";
import { FichaDoDocumento } from "../../components/research/base-cientifica/FichaDoDocumento";
import { LeitorDeDocumento } from "../../components/research/base-cientifica/LeitorDeDocumento";
import { BotaoFavorito } from "../../components/research/base-cientifica/ListaDeDocumentos";
import { AvisoV3, EstadoV3 } from "../../components/v3/primitivos";
import { ROTAS } from "../../config/rotas";
import { useFavoritos } from "../../hooks/useArmazenamentoLocal";
import { useDados } from "../../hooks/useDados";
import { ErroApi, obterDocumento, removerDocumento } from "../../services/api";
import { useTrilha } from "../../store/interface";
import type { DocumentoDetalhe } from "../../types/api";
import { contar, numero, tituloDoDocumento } from "../../utils/formatadores";
import { useTituloDaPagina } from "../../utils/tituloDaPagina";

/** Ex.: "pages_without_text: 2, 3, 4" → frase, com lista longa resumida. */
export function avisoLegivel(aviso: string): string {
  const [codigo, resto = ""] = aviso.split(/:\s*/, 2);
  const n = resto.split(",").map((s) => s.trim()).filter(Boolean);
  const uma = n.length === 1;
  const quais = uma ? `a página ${n[0]}` : `${numero(n.length)} páginas (${n.slice(0, 12).join(", ")}${n.length > 12 ? "…" : ""})`;
  if (codigo === "pages_without_text") return `Sem texto para ler: ${quais}.`;
  if (codigo === "pages_with_errors") return `Não deu para tirar o texto: ${quais}.`;
  return aviso;
}

function Remocao({ doc }: { doc: DocumentoDetalhe }) {
  const [etapa, setEtapa] = useState<"parado" | "confirmando" | "removendo">("parado");
  const navegar = useNavigate();
  const notificar = useNotificar();
  const { remover } = useFavoritos();
  if (doc.status === "processing") return null;
  if (etapa === "parado") {
    return (
      <button type="button" className="v3-botao v3-botao-perigo v3-botao-pequeno w-fit" onClick={() => setEtapa("confirmando")}>
        <Trash2 size={16} aria-hidden="true" />
        Remover do acervo
      </button>
    );
  }
  const removendo = etapa === "removendo";
  return (
    <div role="group" aria-label="Remover o documento" className="flex flex-wrap items-center gap-2">
      <span className="basis-full v3-legenda text-v3-texto-2">Apaga o registro, o texto e o arquivo, sem volta.</span>
      <button
        type="button"
        className="v3-botao v3-botao-perigo v3-botao-pequeno"
        disabled={removendo}
        onClick={async () => {
          setEtapa("removendo");
          try {
            await removerDocumento(doc.id);
            remover(doc.id);
            notificar("sucesso", "Documento removido do acervo.");
            navegar(ROTAS.acervo);
          } catch (e) {
            notificar("erro", e instanceof ErroApi ? e.message : "Não foi possível remover.");
            setEtapa("parado");
          }
        }}
      >
        {removendo ? "Removendo…" : "Remover de vez"}
      </button>
      <button type="button" autoFocus className="v3-botao v3-botao-fantasma v3-botao-pequeno" disabled={removendo} onClick={() => setEtapa("parado")}>
        Cancelar
      </button>
    </div>
  );
}

export function PaginaDocumento({ gestao = false }: { gestao?: boolean }) {
  const { id = "" } = useParams();
  const doc = useDados(() => obterDocumento(id), [id]);
  const d = doc.dados;
  const titulo = d ? tituloDoDocumento(d).texto : null;
  const acima = gestao ? { rotulo: "Gestão do acervo", para: ROTAS.acervo } : { rotulo: "Base de conhecimento", para: ROTAS.base };
  useTituloDaPagina(titulo);
  useTrilha([acima, { rotulo: titulo ?? "Documento" }]);

  // na tela larga a trilha do topo já leva de volta; no celular ela só mostra onde a pessoa está
  const volta = (
    <Link to={acima.para} className="-ml-1 inline-flex min-h-11 w-fit items-center gap-1 v3-legenda text-v3-texto-2 hover:text-v3-texto md:hidden">
      <ChevronLeft size={16} aria-hidden="true" />
      {acima.rotulo}
    </Link>
  );

  if (doc.tipo === "carregando") {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label="Carregando documento">
        <Esqueleto className="h-9 w-3/4" />
        <Esqueleto className="h-4 w-1/2" />
        <LinhasEsqueleto linhas={6} />
      </div>
    );
  }
  if (!d) {
    return (
      <div className="flex flex-col gap-4">
        {volta}
        {doc.erro?.status === 404 ? (
          <EstadoV3
            nivel={1}
            titulo="Documento não encontrado"
            acao={
              <Link to={acima.para} className="v3-botao v3-botao-secundario v3-botao-pequeno">
                Ir para {gestao ? "a gestão do acervo" : "a Base de conhecimento"}
              </Link>
            }
          >
            Ele pode ter sido removido do acervo.
          </EstadoV3>
        ) : (
          doc.erro && <ErroDeCarregamento erro={doc.erro} aoTentarDeNovo={doc.recarregar} />
        )}
      </div>
    );
  }

  const publicado = [d.journal ?? d.publisher, d.publication_year].filter(Boolean).join(", ");
  const paginas = d.page_count ? contar(d.page_count, "página", "páginas") : null;
  const meio = [publicado, paginas].filter(Boolean).join(" · ");
  const esperando = d.status === "pending" || d.status === "processing";
  const semTexto = d.status === "completed" && d.text_extractable === false;
  const temLeitura = Boolean(d.page_count) && d.status === "completed" && !semTexto;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        {volta}
        <div className="flex items-start gap-2 max-md:justify-between">
          <h1 className="m-0 max-w-[44ch] v3-titulo hz-titulo-pagina text-v3-texto [overflow-wrap:anywhere]">{titulo}</h1>
          {!gestao && <BotaoFavorito id={d.id} titulo={titulo!} />}
        </div>
        <div className="flex flex-col gap-1 v3-corpo text-v3-texto-2">
          {d.authors?.length ? <p className="m-0">{d.authors.join("; ")}</p> : null}
          {(meio || d.doi) && (
            <p className="m-0 v3-legenda text-v3-texto-3">
              {meio}
              {meio && d.doi && " · "}
              {d.doi && (
                <LinkExterno href={`https://doi.org/${encodeURIComponent(d.doi).replace(/%2F/gi, "/")}`} className="v3-link [overflow-wrap:anywhere]">
                  DOI {d.doi}
                </LinkExterno>
              )}
            </p>
          )}
        </div>
        {d.status === "failed" ? (
          <AvisoV3 tipo="erro" titulo="O processamento falhou">
            {d.error?.message ?? "O servidor não disse o motivo."}
          </AvisoV3>
        ) : esperando ? (
          <AvisoV3 tipo="informacao" titulo={d.status === "pending" ? "Na fila para processar" : "Processando"}>
            O texto e os dados aparecem quando terminar.{" "}
            <button type="button" className="v3-link" onClick={doc.recarregar}>
              Atualizar
            </button>
          </AvisoV3>
        ) : semTexto ? (
          <AvisoV3 titulo="Este documento não tem texto para ler">
            O arquivo parece escaneado: é só imagem. A Iris ainda não reconhece texto em imagem, então não consegue citar este documento.
          </AvisoV3>
        ) : (
          d.review_status === "quarentena" && (
            <AvisoV3 titulo="Em quarentena">Fica fora da busca e das análises até um administrador confirmar a licença.</AvisoV3>
          )
        )}
      </header>

      <div className="grid gap-x-10 gap-y-10 xl:grid-cols-[minmax(0,1fr)_320px]">
        {temLeitura && (
          <div className="flex min-w-0 flex-col gap-3">
            <LeitorDeDocumento key={d.id} doc={d} />
            {d.warnings.length > 0 && <p className="m-0 v3-legenda text-v3-texto-3">{d.warnings.map(avisoLegivel).join(" ")}</p>}
          </div>
        )}
        <FichaDoDocumento d={d} gestao={gestao}>
          {gestao && <Remocao doc={d} />}
        </FichaDoDocumento>
      </div>
    </div>
  );
}

export default PaginaDocumento;
/** O mesmo documento, aberto pela Gestão do acervo: com o que só quem cuida da base usa. */
export const PaginaDocumentoDoAcervo = () => <PaginaDocumento gestao />;
