/**
 * Minhas investigações (Figma 22:2518): cada investigação pela pergunta, pelo horizonte e pelos três futuros. Fontes:
 * análises processadas (na prévia, o exemplo), conversas com a Iris e rascunhos deste navegador. Filtros simples.
 * O endereço antigo de edição de rascunho (?rascunho=) leva à Nova investigação, que retoma a conversa.
 */
import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { removerConversa } from "../../components/analysis/conversa/historico";
import { useMinhasInvestigacoes } from "../../components/research/historico/hooks/useMinhasInvestigacoes";
import { LinhaDeInvestigacao } from "../../components/v3/LinhaDeInvestigacao";
import { EstadoV3 } from "../../components/v3/primitivos";
import { ROTAS } from "../../config/rotas";
import { useRascunhos } from "../../hooks/useArmazenamentoLocal";

const FILTROS = [
  { id: "todas", rotulo: "Todas" },
  { id: "andamento", rotulo: "Em andamento" },
  { id: "cenarios", rotulo: "Com cenários" },
  { id: "conversas", rotulo: "Conversas" },
  { id: "rascunhos", rotulo: "Rascunhos" },
] as const;
type Filtro = (typeof FILTROS)[number]["id"];

export function PaginaHistorico() {
  const [params] = useSearchParams();
  const itens = useMinhasInvestigacoes();
  const { remover } = useRascunhos();
  // ?filtro=andamento chega dos links que antes iam para o bloco "Em andamento" da Visão geral (opção B)
  const [filtro, setFiltro] = useState<Filtro>(() => (FILTROS.some((f) => f.id === params.get("filtro")) ? (params.get("filtro") as Filtro) : "todas"));
  const rascunho = params.get("rascunho");
  if (rascunho) return <Navigate to={ROTAS.rascunho(rascunho)} replace />;
  const lista = itens.filter((i) =>
    filtro === "todas" ? true : filtro === "andamento" ? !!i.emAndamento : filtro === "cenarios" ? !!i.futuros?.length : filtro === "conversas" ? i.tipo === "conversa" : i.tipo === "rascunho",
  );
  return (
    <div className="flex flex-col gap-8">
      <CabecalhoDePagina
        rotulo="Minhas investigações"
        titulo="Minhas investigações"
        acoes={
          <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-primario">
            Nova investigação prospectiva
          </Link>
        }
      >
        Cada investigação aparece pela pergunta, pelo horizonte e pelos três futuros. Ficam neste navegador enquanto não há contas.
      </CabecalhoDePagina>
      <div role="group" aria-label="Filtrar investigações" className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" className="v3-pilula" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
            {f.rotulo}
          </button>
        ))}
      </div>
      {lista.length ? (
        <ul className="m-0 list-none border-t border-v3-linha p-0" aria-label="Investigações">
          {lista.map((i) => (
            <LinhaDeInvestigacao
              key={`${i.tipo}-${i.id}`}
              item={i}
              aoRemover={i.tipo === "rascunho" ? () => remover(i.id) : i.tipo === "conversa" ? () => removerConversa(i.id) : undefined}
            />
          ))}
        </ul>
      ) : (
        <EstadoV3
          titulo={filtro === "andamento" ? "Nada em andamento" : itens.length ? "Nada neste filtro" : "Nenhuma investigação ainda"}
          acao={
            !itens.length && (
              <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-secundario v3-botao-pequeno">
                Começar uma investigação
              </Link>
            )
          }
        >
          {filtro === "andamento"
            ? "Nada em processamento agora. Quando você gerar uma análise, o andamento dela aparece aqui."
            : itens.length
              ? "Troque o filtro para ver as outras investigações."
            : "Quando você fizer uma pergunta ou salvar um rascunho, ele aparece aqui. As análises processadas pelo motor entram aqui quando ele estiver ligado."}
        </EstadoV3>
      )}
    </div>
  );
}
