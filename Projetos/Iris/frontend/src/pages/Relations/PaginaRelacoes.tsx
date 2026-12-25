/**
 * Mapa de relações (/app/relacoes/:id?; Figma "09 · Página de relações", Sofia, 07/12/2026): só o mapa de relações
 * entre países, o mesmo da seção Conjuntura da análise (Hoje, A, B e C).
 *
 * No topo, o seletor escolhe uma das análises do histórico de conversas (useResultados, o mesmo caminho da Linha do
 * tempo): excluir a conversa tira a análise do seletor. O id na rota guarda a escolha (links e favoritos); um id que
 * não está mais no histórico cai na primeira análise. Sem nenhuma análise, um estado vazio honesto com o link para
 * começar. O mapa detalhado antigo (MapaGeopolitico) saiu.
 */
import { lazy, Suspense } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ProvedorDoResultado } from "../../components/analysis/investigacao/contexto";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { rotuloCurto, useResultados } from "../../components/research/historico/hooks/useResultados";
import { SeletorNativo } from "../../components/ui/native-select";
import { EstadoV3 } from "../../components/v3/primitivos";
import { ROTAS } from "../../config/rotas";

const MapaDeRelacoes = lazy(() => import("../../components/relations/motor/MapaDeRelacoes").then((m) => ({ default: m.MapaDeRelacoes })));

export function PaginaRelacoes() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { resultados, carregando } = useResultados();
  const r = resultados.find((x) => x.id === id) ?? resultados[0];
  return (
    <>
      <CabecalhoDePagina
        rotulo="Mapa de relações"
        titulo="Mapa de relações"
        acoes={
          r && (
            <label className="flex w-full min-w-0 flex-col sm:w-auto">
              <span className="sr-only">Análise</span>
              <SeletorNativo value={r.id} onChange={(e) => navegar(ROTAS.relacoesDe(e.target.value), { replace: true })} className="py-2 sm:max-w-[24rem]">
                {resultados.map((x) => (
                  <option key={x.id} value={x.id}>
                    Análise: {rotuloCurto(x)}
                  </option>
                ))}
              </SeletorNativo>
            </label>
          )
        }
      />
      {carregando && !r ? (
        <EstadoV3 tipo="carregando" titulo="Buscando as suas análises" moldura={false} />
      ) : !r ? (
        <EstadoV3
          titulo="O mapa se monta a partir das suas análises"
          acao={
            <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              Começar uma investigação
            </Link>
          }
        >
          Ainda não há análise pronta no seu histórico de conversas. Quando houver, escolha uma aqui e veja quem se relaciona com quem, hoje e em cada cenário. Se
          você excluir a conversa, a análise sai daqui também.
        </EstadoV3>
      ) : (
        <ProvedorDoResultado key={r.id} r={r}>
          <div data-largura="ampla">
            <Suspense fallback={<p className="m-0 v3-legenda text-v3-texto-3">Carregando o mapa de relações…</p>}>
              <MapaDeRelacoes nivel={2} />
            </Suspense>
          </div>
        </ProvedorDoResultado>
      )}
    </>
  );
}

export default PaginaRelacoes;
