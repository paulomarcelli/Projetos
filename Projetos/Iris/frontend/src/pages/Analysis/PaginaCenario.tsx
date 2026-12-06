/**
 * Exploração de um cenário (`/app/investigacoes/:id/cenarios/:cenario`): camadas 2 e 3, ligada à investigação de
 * origem. Carrega a mesma investigação da análise e entrega um cenário dela à exploração v3.
 */
import { Link, useParams } from "react-router";
import { ExploracaoDoCenario } from "../../components/analysis/v3/ExploracaoDoCenario";
import { useInvestigacao } from "../../components/analysis/investigacao/hooks/useInvestigacao";
import { EstadoV3 } from "../../components/v3/primitivos";
import { EstadoDaAnalise, TEXTO_NAO_ENCONTRADA } from "../../components/analysis/v3/EstadoDaAnalise";
import { PREVIA } from "../../config/env";
import { ROTAS } from "../../config/rotas";
import { NAO_CORRESPONDE } from "./PaginaAnalise";
import { useTrilha } from "../../store/interface";
import { useTituloDaPagina } from "../../utils/tituloDaPagina";

function CenarioAusente({ id, pronta, motor }: { id: string; pronta: boolean; motor: boolean }) {
  useTrilha([{ rotulo: "Minhas investigações", para: ROTAS.investigacoes }, { rotulo: "Cenário não encontrado" }]);
  return (
    <EstadoV3
      titulo="Cenário não encontrado"
      nivel={1}
      acao={
        <Link to={pronta ? ROTAS.parada(id, "futuros") : ROTAS.investigacoes} className="v3-botao v3-botao-secundario v3-botao-pequeno">
          {pronta ? "Voltar à investigação" : "Voltar às investigações"}
        </Link>
      }
    >
      {pronta
        ? "Este endereço não corresponde a um cenário desta investigação."
        : PREVIA
          ? NAO_CORRESPONDE
          : motor
            ? TEXTO_NAO_ENCONTRADA
            : "Ainda não há investigações processadas: o motor de investigação não está ligado no servidor."}
    </EstadoV3>
  );
}

export function PaginaCenario() {
  const { id = "", cenario = "" } = useParams();
  const estado = useInvestigacao(id);
  const c = estado.tipo === "pronto" ? estado.r.cenarios.find((x) => x.id === cenario.toUpperCase()) : undefined;
  useTituloDaPagina(c ? `Cenário ${c.id} · ${c.nome}` : null);
  if (estado.tipo === "carregando") return <EstadoV3 tipo="carregando" titulo="Abrindo o cenário" moldura={false} />;
  if (estado.tipo === "pronto" && c) return <ExploracaoDoCenario key={`${estado.r.id}-${c.id}`} r={estado.r} id={c.id} />;
  if (estado.tipo === "gerando" || estado.tipo === "erro" || estado.tipo === "falhou" || estado.tipo === "insuficiente") return <EstadoDaAnalise estado={estado} nivel={1} />;
  return <CenarioAusente id={id} pronta={estado.tipo === "pronto"} motor={estado.tipo !== "sem-motor"} />;
}

export default PaginaCenario;
