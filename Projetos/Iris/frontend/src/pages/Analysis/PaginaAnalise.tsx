/**
 * Página de uma investigação (`/app/investigacoes/:id?parada=`): carrega a investigação (useInvestigacao) e entrega o
 * resultado à análise v3, em 3 paradas. `?area=` (endereços antigos) continua valendo: abre Fundamentos no bloco certo.
 */
import { useCallback } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { PREVIA } from "../../config/env";
import { ROTAS } from "../../config/rotas";
import { useInvestigacao } from "../../components/analysis/investigacao/hooks/useInvestigacao";
import { AnaliseDaInvestigacao } from "../../components/analysis/v3/AnaliseDaInvestigacao";
import { paradaDoEndereco, type Parada } from "../../components/analysis/v3/prospectiva";
import { EstadoV3 } from "../../components/v3/primitivos";
import { useTrilha } from "../../store/interface";
import { useTituloDaPagina } from "../../utils/tituloDaPagina";

/** Na prévia há a investigação de exemplo: um endereço errado não quer dizer que o motor está desligado. */
export const NAO_CORRESPONDE = "Este endereço não corresponde a nenhuma das suas investigações. O link pode estar incompleto, ou a investigação foi removida.";

function NaoEncontrada() {
  useTrilha([{ rotulo: "Minhas investigações", para: ROTAS.investigacoes }, { rotulo: "Investigação não encontrada" }]);
  return (
    <EstadoV3
      titulo="Investigação não encontrada"
      nivel={1}
      acao={
        <Link to={ROTAS.investigacoes} className="v3-botao v3-botao-secundario v3-botao-pequeno">
          Voltar às investigações
        </Link>
      }
    >
      {PREVIA ? NAO_CORRESPONDE : "Ainda não há investigações processadas: o motor de investigação não está ligado no servidor. Quando estiver, cada resultado terá um endereço próprio como este."}
    </EstadoV3>
  );
}

export function PaginaAnalise() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const estado = useInvestigacao(id);
  useTituloDaPagina(estado.tipo === "pronto" ? estado.r.pergunta : null);
  const aoTrocar = useCallback(
    (p: Parada) =>
      setParams(
        (atual) => {
          const novo = new URLSearchParams(atual);
          novo.set("parada", p);
          novo.delete("area");
          return novo;
        },
        { replace: true },
      ),
    [setParams],
  );
  if (estado.tipo === "carregando") return <EstadoV3 tipo="carregando" titulo="Abrindo a investigação" moldura={false} />;
  if (estado.tipo === "pronto")
    return <AnaliseDaInvestigacao key={estado.r.id} r={estado.r} paradaPedida={paradaDoEndereco(params.get("parada"))} area={params.get("area")} aoTrocar={aoTrocar} />;
  return <NaoEncontrada />;
}

export default PaginaAnalise;
