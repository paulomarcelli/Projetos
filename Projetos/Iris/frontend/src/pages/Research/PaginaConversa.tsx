import { useParams } from "react-router";
import { Conversa } from "../../components/analysis/conversa/Conversa";
import { useConversa } from "../../components/analysis/conversa/historico";
import { ROTAS } from "../../config/rotas";
import { useTrilha } from "../../store/interface";

/** Uma conversa do histórico (`/app/conversas/:id`): o motor e o histórico de sempre, na moldura v3. */
export function PaginaConversa() {
  const { id = "" } = useParams();
  const conversa = useConversa(id);
  useTrilha([{ rotulo: "Minhas investigações", para: ROTAS.investigacoes }, { rotulo: conversa?.titulo ?? "Conversa" }]);
  return <Conversa key={id} id={id} />;
}
