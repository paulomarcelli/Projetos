/**
 * Gestão do acervo (Configurações): enviar, acompanhar o processamento e, na página de cada documento, remover. Quem
 * pesquisa usa a Base de conhecimento; aqui a lista vem do servidor por página e por estado.
 */
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { ErroDeCarregamento } from "../../components/common/ErroDeCarregamento";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { EnvioDeDocumento } from "../../components/research/base-cientifica/EnvioDeDocumento";
import { ListaDeDocumentos } from "../../components/research/base-cientifica/ListaDeDocumentos";
import { PainelBase } from "../../components/research/base-cientifica/PainelBase";
import { SeletorNativo } from "../../components/ui/native-select";
import { ROTAS } from "../../config/rotas";
import { useDados } from "../../hooks/useDados";
import { listarDocumentos } from "../../services/api";
import type { StatusDocumento } from "../../types/api";
import { contar, numero } from "../../utils/formatadores";

const POR_PAGINA = 20;
const ESTADOS: Record<StatusDocumento, string> = { completed: "Processados", processing: "Processando", pending: "Na fila", failed: "Com falha" };

export function PaginaAcervo() {
  const [params, setParams] = useSearchParams();
  const [numeros, setNumeros] = useState(false);
  const pedido = params.get("status") ?? "";
  const status = pedido in ESTADOS ? (pedido as StatusDocumento) : undefined;
  const pagina = Math.max(1, Math.trunc(Number(params.get("pagina"))) || 1);
  const offset = (pagina - 1) * POR_PAGINA;
  const lista = useDados(() => listarDocumentos({ limit: POR_PAGINA, offset, status }), [status, offset]);
  const total = lista.dados?.total ?? 0;

  const ir = (mudancas: Record<string, string>) => {
    const novo = new URLSearchParams(params);
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novo.set(k, v);
      else novo.delete(k);
    }
    setParams(novo);
  };

  return (
    <div className="flex flex-col gap-10">
      <CabecalhoDePagina titulo="Gestão do acervo">Envie documentos para a Base de conhecimento e acompanhe o processamento. Para remover um, abra o documento.</CabecalhoDePagina>

      <section aria-labelledby="titulo-envio">
        <h2 id="titulo-envio" className="sr-only">
          Enviar documento
        </h2>
        <EnvioDeDocumento aoConcluir={() => lista.recarregar()} />
      </section>

      <section aria-labelledby="titulo-lista" className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="titulo-lista" className="m-0 v3-legenda font-medium text-v3-texto" aria-live="polite">
            {lista.tipo === "ok" ? contar(total, "documento", "documentos") : "Documentos"}
          </h2>
          <SeletorNativo aria-label="Situação" value={status ?? ""} onChange={(e) => ir({ status: e.target.value, pagina: "" })} className="py-2">
            <option value="">Situação: todas</option>
            {Object.entries(ESTADOS).map(([v, rotulo]) => (
              <option key={v} value={v}>
                {rotulo}
              </option>
            ))}
          </SeletorNativo>
        </div>
        {lista.tipo === "erro" ? (
          <ErroDeCarregamento erro={lista.erro} aoTentarDeNovo={lista.recarregar} />
        ) : lista.tipo === "ok" && lista.dados.items.length === 0 ? (
          <p className="m-0 py-6 v3-corpo text-v3-texto-2">{status ? "Nenhum documento nesta situação." : "Nenhum documento ainda. O primeiro que você enviar aparece aqui."}</p>
        ) : (
          <ListaDeDocumentos itens={lista.dados?.items ?? []} carregando={lista.tipo === "carregando"} destino={ROTAS.acervoDocumento} fim="envio" />
        )}
        {total > POR_PAGINA && (
          <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 v3-legenda text-v3-texto-3 tabular-nums">
              {numero(offset + 1)}–{numero(Math.min(offset + POR_PAGINA, total))} de {numero(total)}
            </p>
            <div className="flex gap-2">
              <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" disabled={pagina <= 1} onClick={() => ir({ pagina: String(pagina - 1) })}>
                <ChevronLeft size={16} aria-hidden="true" />
                Anterior
              </button>
              <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" disabled={offset + POR_PAGINA >= total} onClick={() => ir({ pagina: String(pagina + 1) })}>
                Próxima
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}
      </section>

      <details className="v3-expansivel border-t border-v3-linha pt-3" onToggle={(e) => setNumeros(e.currentTarget.open)}>
        <summary className="flex min-h-11 w-fit items-center gap-2 v3-corpo font-medium text-v3-texto-2 hover:text-v3-texto">
          Números do acervo
          <ChevronDown size={18} aria-hidden="true" className="v3-seta" />
        </summary>
        {/* os números pedem quatro consultas ao servidor: só quando a pessoa abre */}
        <div className="pt-4">{numeros && <PainelBase />}</div>
      </details>
    </div>
  );
}

export default PaginaAcervo;
