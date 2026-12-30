/**
 * Motor da conversa: envia cada pergunta pelo serviço e grava o que chega no histórico. Fica fora do React de
 * propósito: a primeira pergunta muda o endereço (de /app para /app/conversas/:id), a página é trocada, e o
 * processamento não pode morrer junto com ela.
 *
 * As etapas em andamento (o que está sendo feito agora) não vão para o histórico: só interessam enquanto a
 * pergunta processa, e ficam aqui, com assinatura para os componentes. O id da análise vai: ela leva minutos, segue no
 * servidor sem esta página, e é por ele que a conversa a encontra depois.
 */
import { useSyncExternalStore } from "react";
import { acompanharPeloId, perguntar } from "../../../services/conversa";
import { adicionarPergunta, criarConversa, definirResposta, lerConversa } from "./historico";
import { atualizarAnalisesDaConta } from "../../research/historico/analisesDaConta";
import type { ContextoDoTurno, Delimitacao, Etapa, Resposta } from "../../../types/conversa";
import type { Horizonte } from "../../../hooks/useArmazenamentoLocal";

interface Andamento {
  conversaId: string;
  controle: AbortController;
  etapas: Etapa[];
  /** O id da análise, assim que ela existe no servidor. */
  analise?: string;
}
const emAndamento = new Map<string, Andamento>();
const ouvintes = new Set<() => void>();
let versaoEtapas = 0;
const avisar = () => {
  versaoEtapas++;
  ouvintes.forEach((f) => f());
};

const erro = (mensagem: string): Resposta => ({ tipo: "erro", mensagem });
const INTERROMPIDA = erro("A pergunta foi interrompida antes da resposta.");
const SEGUE_NO_SERVIDOR = erro("Você parou de esperar. O servidor termina a análise, e ela aparece em Minhas investigações.");
/** A página foi embora: a resposta já foi gravada no `pagehide`. */
const SAIU = "saiu";
/** "Processando" há mais que isso, sem id e sem ninguém lendo: a página morreu antes de a análise existir. */
const ABANDONADA_MS = 5 * 60_000;

/** Começa uma conversa nova, com o horizonte escolhido; devolve o id para a página ir até ela. */
export function iniciarConversa(pergunta: string, horizonte?: Horizonte, delimitacao?: Delimitacao) {
  const { conversaId, turnoId } = criarConversa(pergunta, horizonte, { delimitacao });
  void processar(conversaId, turnoId, pergunta);
  return conversaId;
}

/**
 * Chat lateral da análise (camada 3): a primeira pergunta abre uma conversa já ligada à investigação, com o contexto
 * (parada, cenário ou elemento) em que foi feita. Devolve o id da conversa.
 */
export function iniciarChatDaInvestigacao(investigacaoId: string, pergunta: string, contexto?: ContextoDoTurno) {
  const { conversaId, turnoId } = criarConversa(pergunta, undefined, { investigacaoId, canal: "analise", contexto });
  void processar(conversaId, turnoId, pergunta);
  return conversaId;
}

/** Pergunta seguinte, no contexto da investigação já aberta. */
export function continuarConversa(conversaId: string, pergunta: string, contexto?: ContextoDoTurno) {
  const turnoId = adicionarPergunta(conversaId, pergunta, contexto);
  void processar(conversaId, turnoId, pergunta);
}

/** Refaz uma pergunta que falhou ou foi interrompida. */
export function tentarDeNovo(conversaId: string, turnoId: string) {
  const turno = lerConversa(conversaId)?.turnos.find((t) => t.id === turnoId);
  if (!turno) return;
  definirResposta(conversaId, turnoId, { tipo: "processando" });
  void processar(conversaId, turnoId, turno.pergunta);
}

export function interromper(turnoId: string) {
  emAndamento.get(turnoId)?.controle.abort();
}

/**
 * Ao abrir a conversa: uma pergunta que ficou "processando" sem ninguém lendo aqui (a aba fechou, o celular encerrou o
 * navegador). Com o id, a conversa acompanha a análise; sem ele, só a antiga é dada por interrompida, porque a recente
 * pode estar rodando noutra aba.
 */
export function retomar(conversaId: string) {
  for (const t of lerConversa(conversaId)?.turnos ?? []) {
    if (t.resposta.tipo !== "processando" || emAndamento.has(t.id)) continue;
    if (t.resposta.investigacaoId) definirResposta(conversaId, t.id, acompanharPeloId(t.resposta.investigacaoId));
    else if (Date.now() - Date.parse(t.criadoEm) > ABANDONADA_MS) definirResposta(conversaId, t.id, INTERROMPIDA);
  }
}

async function processar(conversaId: string, turnoId: string, pergunta: string) {
  const conversa = lerConversa(conversaId);
  const anteriores = conversa?.turnos.filter((t) => t.id !== turnoId).map((t) => t.pergunta) ?? [];
  const foco = conversa?.turnos.find((t) => t.id === turnoId)?.contexto;
  const controle = new AbortController();
  const andamento: Andamento = { conversaId, controle, etapas: [] };
  emAndamento.set(turnoId, andamento);
  avisar();
  try {
    for await (const ev of perguntar(pergunta, { investigacaoId: conversa?.investigacaoId, anteriores, horizonte: conversa?.horizonte, delimitacao: conversa?.delimitacao, foco }, controle.signal)) {
      if (ev.tipo === "etapa") {
        andamento.etapas = [...andamento.etapas, ev.etapa];
        if (ev.investigacaoId && ev.investigacaoId !== andamento.analise) {
          andamento.analise = ev.investigacaoId;
          definirResposta(conversaId, turnoId, { tipo: "processando", investigacaoId: ev.investigacaoId });
        }
        avisar();
      } else definirResposta(conversaId, turnoId, ev.resposta);
    }
  } catch (e) {
    const interrompida = e instanceof DOMException && e.name === "AbortError";
    if (controle.signal.reason !== SAIU)
      definirResposta(conversaId, turnoId, !interrompida ? erro("Não foi possível falar com a Iris agora.") : andamento.analise ? SEGUE_NO_SERVIDOR : INTERROMPIDA);
  } finally {
    emAndamento.delete(turnoId);
    avisar();
    // uma análise nova (ou interrompida aqui, que o servidor termina) já está na conta
    if (!conversa?.investigacaoId) void atualizarAnalisesDaConta();
  }
}

// Quem sai (fecha a aba, recarrega, vai para outro site) para a leitura do fluxo. A resposta é gravada aqui mesmo, porque
// depois do `pagehide` a página pode não rodar mais nada: a análise que já existe fica apontada pelo id (o servidor a
// termina), e a pergunta que ainda não virou análise fica interrompida, em vez de "processando" para sempre.
if (typeof window !== "undefined")
  window.addEventListener("pagehide", (e) => {
    if ((e as PageTransitionEvent).persisted) return;
    for (const [turnoId, { conversaId, controle, analise }] of emAndamento) {
      definirResposta(conversaId, turnoId, analise ? acompanharPeloId(analise) : INTERROMPIDA);
      controle.abort(SAIU);
    }
  });

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

/** Etapas já alcançadas por uma pergunta em andamento (vazio quando ela não está processando). */
export function useEtapas(turnoId: string): { processando: boolean; etapas: Etapa[] } {
  useSyncExternalStore(assinar, () => versaoEtapas, () => 0);
  const atual = emAndamento.get(turnoId);
  return { processando: !!atual, etapas: atual?.etapas ?? [] };
}
