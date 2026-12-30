/**
 * Histórico das conversas, neste navegador (como os rascunhos). O servidor guarda as análises de quem tem conta
 * (research/historico/analisesDaConta.ts), não o texto das conversas, e a interface diz isso. Funções puras de leitura e escrita, usadas pelo motor (fora do React), e dois
 * hooks para os componentes.
 */
import { useSyncExternalStore } from "react";
import { armazenamentoLocal, esquecerSinais, type Horizonte } from "../../../hooks/useArmazenamentoLocal";
import type { ContextoDoTurno, Conversa, Delimitacao, Resposta, Turno } from "../../../types/conversa";

const CHAVE = armazenamentoLocal.chaves.conversas;
const LIMITE = 40;
const NENHUMA: Conversa[] = [];

const todas = () => armazenamentoLocal.ler<Conversa[]>(CHAVE, NENHUMA);
const salvar = (lista: Conversa[]) => armazenamentoLocal.gravar(CHAVE, lista.slice(0, LIMITE));
const agora = () => new Date().toISOString();

export function lerConversa(id: string) {
  return todas().find((c) => c.id === id);
}

/** Cria a conversa com a primeira pergunta e devolve os ids da conversa e do turno. */
export function criarConversa(
  pergunta: string,
  horizonte?: Horizonte,
  extra: { investigacaoId?: string; canal?: "analise"; delimitacao?: Delimitacao; contexto?: ContextoDoTurno } = {},
) {
  const turno = novoTurno(pergunta, extra.contexto);
  const conversa: Conversa = {
    id: crypto.randomUUID(),
    titulo: pergunta,
    criadaEm: turno.criadoEm,
    atualizadaEm: turno.criadoEm,
    horizonte,
    investigacaoId: extra.investigacaoId,
    canal: extra.canal,
    delimitacao: extra.delimitacao,
    turnos: [turno],
  };
  salvar([conversa, ...todas()]);
  return { conversaId: conversa.id, turnoId: turno.id };
}

export function adicionarPergunta(conversaId: string, pergunta: string, contexto?: ContextoDoTurno) {
  const turno = novoTurno(pergunta, contexto);
  alterar(conversaId, (c) => ({ ...c, turnos: [...c.turnos, turno] }));
  return turno.id;
}

export function definirResposta(conversaId: string, turnoId: string, resposta: Resposta) {
  alterar(conversaId, (c) => ({
    ...c,
    // a primeira análise abre a investigação da conversa; as perguntas seguintes a usam como contexto
    investigacaoId: c.investigacaoId ?? (resposta.tipo === "analise" ? resposta.investigacaoId : undefined),
    turnos: c.turnos.map((t) => (t.id === turnoId ? { ...t, resposta } : t)),
  }));
}

export const lerConversas = todas;

/** Até que ano a conversa olha: o escolhido ou, nas antigas, o prazo contado do ano em que ela foi feita. */
export function anoDoHorizonte(c: Pick<Conversa, "criadaEm" | "horizonte" | "delimitacao">): number | undefined {
  return c.delimitacao?.ano ?? (c.horizonte ? new Date(c.criadaEm).getFullYear() + c.horizonte : undefined);
}

/** Tudo o que é de uma análise: a conversa que a gerou e o chat lateral dela. */
export function removerConversasDaInvestigacao(investigacaoId: string) {
  salvar(todas().filter((c) => c.investigacaoId !== investigacaoId));
  esquecerSinais(investigacaoId);
}

export function removerConversa(id: string) {
  const analise = lerConversa(id)?.investigacaoId;
  salvar(todas().filter((c) => c.id !== id));
  if (analise && !todas().some((c) => c.investigacaoId === analise)) esquecerSinais(analise);
}

function alterar(id: string, f: (c: Conversa) => Conversa) {
  const lista = todas();
  const atual = lista.find((c) => c.id === id);
  if (!atual) return;
  // a conversa alterada sobe para o topo do histórico
  salvar([{ ...f(atual), atualizadaEm: agora() }, ...lista.filter((c) => c.id !== id)]);
}

function novoTurno(pergunta: string, contexto?: ContextoDoTurno): Turno {
  return { id: crypto.randomUUID(), pergunta, criadoEm: agora(), resposta: { tipo: "processando" }, ...(contexto ? { contexto } : {}) };
}

export function useConversas() {
  return useSyncExternalStore(armazenamentoLocal.assinar, todas, () => NENHUMA);
}

export function useConversa(id: string | undefined) {
  const lista = useConversas();
  return id ? lista.find((c) => c.id === id) : undefined;
}
