/**
 * Minhas investigações (Figma 22:2518): cada investigação pela pergunta, pelos três futuros e pelo horizonte. Fontes:
 * análises guardadas na conta (na prévia, o exemplo), conversas com a Iris e rascunhos deste navegador.
 * O endereço antigo de edição de rascunho (?rascunho=) leva à Nova investigação, que retoma a conversa.
 */
import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { removerConversa } from "../../components/analysis/conversa/historico";
import { atualizarAnalisesDaConta, excluirDaConta, useAnalisesDaConta } from "../../components/research/historico/analisesDaConta";
import { useMinhasInvestigacoes } from "../../components/research/historico/hooks/useMinhasInvestigacoes";
import { LinhaDeInvestigacao } from "../../components/v3/LinhaDeInvestigacao";
import { SeletorNativo } from "../../components/ui/native-select";
import { EstadoV3 } from "../../components/v3/primitivos";
import { PREVIA } from "../../config/env";
import { ROTAS } from "../../config/rotas";
import { useRascunhos } from "../../hooks/useArmazenamentoLocal";
import { contar } from "../../utils/formatadores";

const FILTROS = [
  { id: "todas", rotulo: "Mostrar: todas" },
  { id: "andamento", rotulo: "Em andamento" },
  { id: "cenarios", rotulo: "Com cenários" },
  { id: "conversas", rotulo: "Conversas" },
  { id: "rascunhos", rotulo: "Rascunhos" },
] as const;
type Filtro = (typeof FILTROS)[number]["id"];

export function PaginaHistorico() {
  const [params] = useSearchParams();
  const itens = useMinhasInvestigacoes();
  const { estado: conta } = useAnalisesDaConta();
  const { remover } = useRascunhos();
  // ?filtro=andamento chega dos links que antes iam para o bloco "Em andamento" da Visão geral (opção B)
  const [filtro, setFiltro] = useState<Filtro>(() => (FILTROS.some((f) => f.id === params.get("filtro")) ? (params.get("filtro") as Filtro) : "todas"));
  const rascunho = params.get("rascunho");
  if (rascunho) return <Navigate to={ROTAS.rascunho(rascunho)} replace />;
  const passa = (i: (typeof itens)[number], f: Filtro) =>
    f === "todas" ? true : f === "andamento" ? !!i.emAndamento : f === "cenarios" ? !!i.futuros?.length : f === "conversas" ? i.tipo === "conversa" : i.tipo === "rascunho";
  const lista = itens.filter((i) => passa(i, filtro));
  // Só os filtros que separam alguma coisa (e o que estiver ligado); com um item só, nenhum.
  const filtros = FILTROS.filter((f) => {
    const n = itens.filter((i) => passa(i, f.id)).length;
    return f.id === "todas" || f.id === filtro || (n > 0 && n < itens.length);
  });
  return (
    <div className="flex flex-col gap-8">
      <CabecalhoDePagina
        titulo="Minhas investigações"
        acoes={
          // na tela larga o menu lateral já traz "Nova investigação"
          <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-primario lg:hidden">
            Nova investigação
          </Link>
        }
      >
        {PREVIA || conta === "verificando" ? (
          "As perguntas que você fez e os futuros de cada uma."
        ) : conta === "sem-conta" ? (
          <>
            Ficam só neste navegador.{" "}
            <Link to={ROTAS.entrar} className="v3-link">
              Entre numa conta
            </Link>{" "}
            para guardar nela as próximas análises.
          </>
        ) : (
          "As análises ficam na sua conta; as conversas e os rascunhos, neste navegador."
        )}
      </CabecalhoDePagina>
      {conta === "erro" && (
        <p role="alert" className="m-0 v3-legenda text-v3-texto-2">
          Não foi possível ler as análises da sua conta agora.{" "}
          <button type="button" className="v3-link" onClick={() => void atualizarAnalisesDaConta()}>
            Tentar de novo
          </button>
        </p>
      )}
      {filtros.length > 1 && (
        <div className="-mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="m-0 v3-legenda font-medium text-v3-texto" aria-live="polite">
            {contar(lista.length, "investigação", "investigações")}
          </p>
          <SeletorNativo aria-label="Mostrar" value={filtro} onChange={(e) => setFiltro(e.target.value as Filtro)} className="py-2">
            {filtros.map((f) => (
              <option key={f.id} value={f.id}>
                {f.rotulo}
              </option>
            ))}
          </SeletorNativo>
        </div>
      )}
      {lista.length ? (
        <ul className="v3-linhas border-t border-v3-linha" aria-label="Investigações">
          {lista.map((i) => (
            <LinhaDeInvestigacao
              key={`${i.tipo}-${i.id}`}
              item={i}
              aoRemover={i.analiseDaConta ? () => excluirDaConta(i.analiseDaConta!) : i.tipo === "rascunho" ? () => remover(i.id) : i.tipo === "conversa" ? () => removerConversa(i.id) : undefined}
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
            : "Quando você fizer uma pergunta ou salvar um rascunho, ele aparece aqui. As análises prontas também."}
        </EstadoV3>
      )}
    </div>
  );
}

export default PaginaHistorico;
