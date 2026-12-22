/**
 * As análises guardadas na conta (`GET /prospective/analyses`): o que faz as investigações aparecerem em qualquer
 * aparelho. Só com sessão: sem conta, o servidor separa as pessoas pelo endereço de rede, e a lista poderia trazer a
 * pergunta de outra. O texto das conversas e os rascunhos continuam só neste navegador.
 *
 * Uma leitura serve o menu e a página (o pedido em andamento é dividido). Quando nenhuma tela usa a lista (a pessoa
 * saiu da plataforma), ela é esvaziada: quem entrar depois nunca vê a de antes.
 */
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { PREVIA } from "../../../config/env";
import { excluirAnalise, listarAnalises, type ResumoDaAnalise } from "../../../services/analises";
import { situacao } from "../../../services/autenticacao";
import { lerConversas, removerConversasDaInvestigacao } from "../../analysis/conversa/historico";

export interface AnalisesDaConta {
  /** "sem-conta": sem sessão ou sem servidor de login. "erro": há conta, mas a lista não veio (vale a última lida). */
  estado: "verificando" | "sem-conta" | "pronta" | "erro";
  itens: ResumoDaAnalise[];
}

const INICIAL: AnalisesDaConta = { estado: "verificando", itens: [] };
const SEM_CONTA: AnalisesDaConta = { estado: "sem-conta", itens: [] };
let atual = PREVIA ? SEM_CONTA : INICIAL;
let emVoo: Promise<void> | null = null;
/** Muda quando a lista é esvaziada: uma resposta que chega depois disso é descartada. */
let geracao = 0;
const ouvintes = new Set<() => void>();

function definir(novo: AnalisesDaConta) {
  atual = novo;
  ouvintes.forEach((f) => f());
}

export function atualizarAnalisesDaConta(): Promise<void> {
  if (PREVIA || !ouvintes.size) return Promise.resolve();
  if (emVoo) return emVoo;
  const minha = geracao;
  const pedido = (async () => {
    const s = await situacao();
    let novo = SEM_CONTA;
    if (s?.usuario) {
      try {
        novo = { estado: "pronta", itens: await listarAnalises() };
      } catch {
        novo = { estado: "erro", itens: atual.itens };
      }
    }
    if (minha === geracao) definir(novo);
  })().finally(() => {
    if (emVoo === pedido) emVoo = null;
  });
  emVoo = pedido;
  return pedido;
}

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
    if (ouvintes.size || PREVIA) return;
    geracao++;
    emVoo = null;
    atual = INICIAL;
  };
}

export function useAnalisesDaConta(): AnalisesDaConta {
  const valor = useSyncExternalStore(assinar, useCallback(() => atual, []), () => INICIAL);
  useEffect(() => {
    void atualizarAnalisesDaConta();
  }, []);
  return valor;
}

/** Apaga a análise no servidor e, só se deu certo, as conversas deste navegador que eram dela. */
export async function excluirDaConta(id: string): Promise<void> {
  await excluirAnalise(id);
  removerConversasDaInvestigacao(id);
  definir({ ...atual, itens: atual.itens.filter((x) => x.id !== id) });
}

const comparavel = (t: string) => t.trim().slice(0, 500);

/**
 * As análises da conta que ainda não aparecem por uma conversa deste navegador. As que falharam ficam de fora (não há o
 * que abrir), e a que está sendo gerada por uma conversa daqui também (a conversa já a mostra).
 */
export function soNaConta(itens: ResumoDaAnalise[], conversas: ReturnType<typeof lerConversas>): ResumoDaAnalise[] {
  const proprias = conversas.filter((c) => c.canal !== "analise");
  const ids = new Set(proprias.map((c) => c.investigacaoId));
  const processando = new Set(proprias.filter((c) => c.turnos.at(-1)?.resposta.tipo === "processando").map((c) => comparavel(c.titulo)));
  return itens.filter((x) => x.estado !== "falhou" && !ids.has(x.id) && !(x.estado === "gerando" && processando.has(comparavel(x.pergunta))));
}
