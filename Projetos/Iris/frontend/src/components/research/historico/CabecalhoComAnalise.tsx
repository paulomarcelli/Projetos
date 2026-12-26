/**
 * O cabeçalho do Mapa de relações e da Linha do tempo: o nome da página e, à direita, qual análise do histórico ela
 * mostra. No papel não há o que escolher: a pergunta da análise sai por extenso, embaixo do título.
 */
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { CabecalhoDePagina } from "../../layout/CabecalhoDePagina";
import { SeletorNativo } from "../../ui/native-select";
import { rotuloCurto } from "./hooks/useResultados";

export function CabecalhoComAnalise({
  titulo,
  resultados,
  escolhida,
  aoEscolher,
}: {
  titulo: string;
  resultados: ResultadoDeInvestigacao[];
  escolhida?: ResultadoDeInvestigacao;
  aoEscolher: (id: string) => void;
}) {
  if (!escolhida) return <CabecalhoDePagina titulo={titulo} />;
  return (
    <>
      <CabecalhoDePagina
        titulo={titulo}
        acoes={
          <label className="flex w-full min-w-0 flex-col sm:w-auto print:hidden">
            <span className="sr-only">Análise</span>
            <SeletorNativo value={escolhida.id} onChange={(e) => aoEscolher(e.target.value)} className="py-2 sm:max-w-[24rem]">
              {resultados.map((x) => (
                <option key={x.id} value={x.id}>
                  Análise: {rotuloCurto(x)}
                </option>
              ))}
            </SeletorNativo>
          </label>
        }
      />
      <p aria-hidden="true" className="m-0 hidden v3-corpo text-v3-texto-2 print:mb-6 print:block">
        {escolhida.pergunta}
      </p>
    </>
  );
}
