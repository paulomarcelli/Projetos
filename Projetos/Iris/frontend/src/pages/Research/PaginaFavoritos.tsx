import { Link } from "react-router";
import { ListaDeDocumentos } from "../../components/research/base-cientifica/ListaDeDocumentos";
import { ErroDeCarregamento } from "../../components/common/ErroDeCarregamento";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { EstadoV3 } from "../../components/v3/primitivos";
import { useFavoritos } from "../../hooks/useArmazenamentoLocal";
import { useDados } from "../../hooks/useDados";
import { ROTAS } from "../../config/rotas";
import { obterDocumento } from "../../services/api";
import { type DocumentoDetalhe } from "../../types/api";

async function carregarFavoritos(ids: string[]): Promise<{ achados: DocumentoDetalhe[]; perdidos: string[] }> {
  const resultados = await Promise.allSettled(ids.map((id) => obterDocumento(id)));
  const achados: DocumentoDetalhe[] = [];
  const perdidos: string[] = [];
  resultados.forEach((r, i) => {
    if (r.status === "fulfilled") achados.push(r.value);
    else if ((r.reason as { status?: number })?.status === 404) perdidos.push(ids[i]);
    else throw r.reason;
  });
  return { achados, perdidos };
}

export function PaginaFavoritos() {
  const { favoritos, remover } = useFavoritos();
  const chave = favoritos.join(",");
  const dados = useDados(() => carregarFavoritos(favoritos), [chave]);
  const perdidos = dados.dados?.perdidos ?? [];
  return (
    <div>
      <CabecalhoDePagina titulo="Favoritos">
        Os documentos que você marcou com a estrela. Ficam salvos neste navegador.
      </CabecalhoDePagina>
      {favoritos.length === 0 ? (
        <EstadoV3
          titulo="Nenhum favorito ainda"
          acao={
            <Link to={ROTAS.base} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              Ir para a Base de conhecimento
            </Link>
          }
        >
          Abra um documento da base e toque na estrela ao lado do título para encontrá-lo aqui.
        </EstadoV3>
      ) : dados.tipo === "erro" ? (
        <ErroDeCarregamento erro={dados.erro} aoTentarDeNovo={dados.recarregar} />
      ) : (
        <div className="flex flex-col gap-4">
          {perdidos.length > 0 && (
            <p className="m-0 flex flex-wrap items-center gap-3 v3-legenda text-v3-texto-2">
              {perdidos.length === 1 ? "1 favorito não existe mais no acervo." : `${perdidos.length} favoritos não existem mais no acervo.`}
              <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={() => perdidos.forEach(remover)}>
                Limpar
              </button>
            </p>
          )}
          <ListaDeDocumentos itens={dados.dados?.achados ?? []} carregando={dados.tipo === "carregando"} fim="favorito" />
        </div>
      )}
    </div>
  );
}

export default PaginaFavoritos;
