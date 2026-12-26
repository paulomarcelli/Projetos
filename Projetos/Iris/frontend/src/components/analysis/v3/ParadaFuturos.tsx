/**
 * Futuros: a seção principal. Nesta ordem: o desenho dos futuros no cruzamento das incertezas, o que decide o rumo, o
 * que fazer em cada futuro, o que ficou fora deles e, fechada, a comparação por região. As tendências, a premissa-chave,
 * os sinais e as consequências de cada futuro moram na página dele: aqui, só o que serve para comparar.
 */
import { AvisoV3, EstadoV3, Grafismo } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { ComparacaoPorRegiao } from "./ComparacaoPorRegiao";
import { montarMatriz } from "./futuros";
import { FuturosNoCruzamento } from "./MatrizDeFuturos";
import { ForaDosFuturos, OpcoesNosFuturos } from "./OpcoesNosFuturos";
import { cenarioDeReferencia } from "./prospectiva";

export function ParadaFuturos() {
  const { r } = useResultado();
  if (!r.cenarios.length)
    return (
      <EstadoV3 titulo="Os futuros ainda não foram gerados" grafismo={false}>
        <Grafismo nome="cenarios" largura={240} className="mb-2" />
        Esta investigação ainda não tem cenários. Eles aparecem aqui quando a análise cruzar as incertezas críticas.
      </EstadoV3>
    );
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-4">
        <FuturosNoCruzamento m={montarMatriz(r)} />
        {!cenarioDeReferencia(r) && (
          <AvisoV3 tipo="informacao" titulo="Nenhum cenário veio marcado como tendencial">
            A análise não declarou qual futuro continua as tendências pesadas, então nenhum é tratado como referência. A Iris não escolhe um pela letra.
          </AvisoV3>
        )}
      </div>
      <OpcoesNosFuturos />
      {r.curinga && <ForaDosFuturos x={r.curinga} />}
      <ComparacaoPorRegiao />
    </div>
  );
}
