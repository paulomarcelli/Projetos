/**
 * Página de uma investigação (`/app/investigacoes/:id?parada=`): carrega a investigação (useInvestigacao) e entrega o
 * resultado à análise v3, em 3 paradas. `?area=` (endereços antigos) continua valendo: abre Fundamentos no bloco certo.
 */
import { useCallback } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { ROTAS } from "../../config/rotas";
import { useInvestigacao } from "../../components/analysis/investigacao/hooks/useInvestigacao";
import { AnaliseDaInvestigacao } from "../../components/analysis/v3/AnaliseDaInvestigacao";
import { paradaDoEndereco, type Parada } from "../../components/analysis/v3/prospectiva";
import { EstadoDaAnalise } from "../../components/analysis/v3/EstadoDaAnalise";
import { useTrilha } from "../../store/interface";
import { useTituloDaPagina } from "../../utils/tituloDaPagina";

/** Na prévia há a investigação de exemplo: um endereço errado não quer dizer que o motor está desligado. */
export const NAO_CORRESPONDE = "Este endereço não corresponde a nenhuma das suas investigações. O link pode estar incompleto, ou a investigação foi removida.";

/** Os estados que não são "pronto" (carregando, gerando, não encontrada, sem motor, sem evidência, falha, erro). */
function SemAnalise({ estado }: { estado: Exclude<ReturnType<typeof useInvestigacao>, { tipo: "pronto" }> }) {
  const titulo = {
    carregando: "Abrindo a investigação",
    gerando: "Análise em geração",
    ausente: "Análise não encontrada",
    "sem-motor": "Investigação não encontrada",
    insuficiente: "Sem evidência na base",
    falhou: "Análise não terminou",
    erro: "Análise indisponível",
  }[estado.tipo];
  useTrilha(estado.tipo === "carregando" ? null : [{ rotulo: "Minhas investigações", para: ROTAS.investigacoes }, { rotulo: titulo }]);
  return (
    <EstadoDaAnalise
      estado={estado}
      nivel={1}
      acaoAusente={
        <Link to={ROTAS.investigacoes} className="v3-botao v3-botao-secundario v3-botao-pequeno">
          Voltar às investigações
        </Link>
      }
    />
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
  if (estado.tipo === "pronto")
    return <AnaliseDaInvestigacao key={estado.r.id} r={estado.r} paradaPedida={paradaDoEndereco(params.get("parada"))} area={params.get("area")} aoTrocar={aoTrocar} />;
  return <SemAnalise estado={estado} />;
}

export default PaginaAnalise;
