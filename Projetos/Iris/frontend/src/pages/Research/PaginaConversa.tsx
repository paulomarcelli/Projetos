import { useParams } from "react-router";
import { VisaoDaInvestigacao } from "../../components/analysis/v3/AnaliseDaInvestigacao";
import { EstadoV3 } from "../../components/v3/primitivos";
import { Link } from "react-router";
import { useConversa } from "../../components/analysis/conversa/historico";
import { ROTAS } from "../../config/rotas";
import { useTrilha } from "../../store/interface";

/** Uma conversa (`/app/conversas/:id`): a visão conversa + painel (spec v3 §14), com o motor e o histórico de sempre. */
export function PaginaConversa() {
  const { id = "" } = useParams();
  const conversa = useConversa(id);
  useTrilha([{ rotulo: "Minhas investigações", para: ROTAS.investigacoes }, { rotulo: conversa?.titulo ?? "Conversa" }]);
  if (!conversa)
    return (
      <EstadoV3
        titulo="Conversa não encontrada"
        acao={
          <Link to={ROTAS.inicio} className="v3-botao v3-botao-secundario v3-botao-pequeno">
            Nova investigação
          </Link>
        }
      >
        O histórico das conversas fica neste navegador. Ela pode ter sido apagada ou aberta em outro aparelho. As análises da sua conta estão em Minhas investigações.
      </EstadoV3>
    );
  return <VisaoDaInvestigacao key={id} conversa={conversa} />;
}

export default PaginaConversa;
