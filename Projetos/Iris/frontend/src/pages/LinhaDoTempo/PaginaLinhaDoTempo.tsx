/**
 * Linha do tempo (/app/linha-do-tempo; refeita em 25/12/2026): os fatos de uma análise chegam até hoje e dali saem os
 * três futuros, ano a ano (components/tempo). No topo, o seletor escolhe uma das análises do histórico de conversas
 * (useResultados, o mesmo caminho do Mapa de relações): excluir a conversa tira a análise daqui também.
 */
import { useState } from "react";
import { Link } from "react-router";
import { ProvedorDoResultado } from "../../components/analysis/investigacao/contexto";
import { VerEvidencia } from "../../components/analysis/v3/pecas";
import { cenarioDeReferencia } from "../../components/analysis/v3/prospectiva";
import { CabecalhoComAnalise } from "../../components/research/historico/CabecalhoComAnalise";
import { useResultados } from "../../components/research/historico/hooks/useResultados";
import { LinhaDoTempo } from "../../components/tempo/LinhaDoTempo";
import { montarTempo, resumoDoTempo } from "../../components/tempo/tempo";
import { EstadoV3 } from "../../components/v3/primitivos";
import { ROTAS } from "../../config/rotas";
import type { ResultadoDeInvestigacao } from "../../types/investigacao";

/** O que já está em curso e segue no cenário de referência. Não tem data: por isso fica fora do desenho. */
function EmCurso({ r }: { r: ResultadoDeInvestigacao }) {
  const ref = cenarioDeReferencia(r);
  if (!ref?.tendencias.length) return null;
  return (
    <section aria-labelledby="em-curso" className="flex max-w-[46rem] flex-col gap-3">
      <h2 id="em-curso" className="m-0 v3-subtitulo text-v3-texto">
        Já está em curso e deve seguir
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {ref.tendencias.map((x) => (
          <li key={x.texto} className="v3-corpo text-v3-texto-2">
            {x.texto} {x.evidencias?.length ? <VerEvidencia evidencias={x.evidencias} /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PaginaLinhaDoTempo() {
  const { resultados, carregando } = useResultados();
  const [escolhida, setEscolhida] = useState("");
  const r = resultados.find((x) => x.id === escolhida) ?? resultados[0];
  return (
    <>
      <CabecalhoComAnalise titulo="Linha do tempo" resultados={resultados} escolhida={r} aoEscolher={setEscolhida} />
      {carregando && !r ? (
        <EstadoV3 tipo="carregando" titulo="Montando a linha do tempo" moldura={false} />
      ) : !r ? (
        <EstadoV3
          titulo="A linha do tempo se monta a partir das suas análises"
          acao={
            <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              Começar uma investigação
            </Link>
          }
        >
          Ainda não há análise pronta no seu histórico de conversas. Quando houver, o que já aconteceu e o que cada futuro projeta aparecem aqui, em ordem. Se você
          excluir a conversa, a análise sai daqui também.
        </EstadoV3>
      ) : (
        <ProvedorDoResultado key={r.id} r={r}>
          <div data-largura="ampla" className="flex flex-col gap-10">
            <p className="m-0 v3-corpo text-v3-texto-2">
              {resumoDoTempo(montarTempo(r))} <span className="print:hidden">Toque num acontecimento para ver a fonte.</span>
            </p>
            <LinhaDoTempo />
            <EmCurso r={r} />
          </div>
        </ProvedorDoResultado>
      )}
    </>
  );
}

export default PaginaLinhaDoTempo;
