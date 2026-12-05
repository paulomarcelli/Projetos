/**
 * Contrato do POLICY BRIEF gerado a partir de uma análise da Iris (formato das entregas do FutuRI Lab).
 * Tudo vem dos campos da análise. O que ela não tem vira `Pendente`: um campo explícito para o grupo preencher, nunca
 * texto inventado. A plausibilidade dos cenários vai só em palavras.
 */
import type { CenarioId } from "../../types/cenario";
import type { ReferenciaAbnt } from "./abnt";

export const A_PREENCHER = "A preencher pelo grupo";

export interface Pendente {
  pendente: true;
  /** O que o grupo deve escrever ali. */
  dica: string;
}

/** Item de lista: um título curto e o texto. */
export interface Item {
  titulo: string;
  texto: string;
}

export type ListaOuPendente = Item[] | Pendente;

export type Arquetipo = "Continuidade" | "Transformação" | "Ruptura";

export interface CenarioDoBrief {
  /** Letra do dado (no exemplo, A = Continuidade). Sem cenário na análise, a letra convencional do arquétipo. */
  id: CenarioId;
  arquetipo: Arquetipo;
  /** Nome dado pela análise; ausente quando a análise não desenvolveu este arquétipo. */
  nome?: string;
  narrativa: string[] | Pendente;
  sinais: ListaOuPendente;
  implicacoes: ListaOuPendente;
  /** Só em palavras ("moderada"), com a justificativa sem números; ou pendente. */
  plausibilidade: string | Pendente;
}

export interface PolicyBrief {
  /** Nome sugerido do arquivo, sem extensão (vai para o document.title e para o download do .md). */
  arquivo: string;
  capa: {
    titulo: string;
    tema: string | Pendente;
    regiao: string | Pendente;
    atores: string | Pendente;
    horizonte: string | Pendente;
    natureza?: string;
    /** Data em que o brief foi gerado ("4 de dezembro de 2026"). */
    data: string;
    /** "Análise da Iris, versão 2, atualizada em 27 out. 2026". */
    origem: string;
    autoria: string | Pendente;
    /** "Em parceria com…": só texto, desligado por padrão (sem logo nem cor de outra instituição). */
    parceria?: string;
  };
  sumario: string[] | Pendente;
  contexto: {
    /** O recorte que o grupo definiu na delimitação; campo vazio fica para o grupo. */
    recorte: { regiao: string | Pendente; horizonte: string | Pendente; atores: string | Pendente };
    forcas: ListaOuPendente;
    atores: ListaOuPendente;
    incertezas: ListaOuPendente;
  };
  cenarios: CenarioDoBrief[];
  implicacoes: ListaOuPendente;
  recomendacoes: ListaOuPendente;
  referencias: ReferenciaAbnt[];
  anexo: {
    declaracao: string[];
    metodos: Item[];
    limitacoes: string[];
    fontes: { titulo: string; veiculo: string; conferencia: string }[];
    validacao: { pergunta: string; campo: string | Pendente }[];
  };
}

export const ehPendente = (x: unknown): x is Pendente => typeof x === "object" && x !== null && (x as Pendente).pendente === true;
