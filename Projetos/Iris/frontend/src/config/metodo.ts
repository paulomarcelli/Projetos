/** Etapas do método do Iris e o estado real de cada uma no projeto. */

/** As etapas são uma sequência real: cada uma depende da anterior. */
export type EstadoEtapa = "disponivel" | "proxima" | "planejada";

/**
 * O fluxo da prospectiva estratégica. O estado diz o que o MOTOR do Iris já faz; a interface de
 * resultados já segue este fluxo (com um exemplo ilustrativo na prévia).
 */
export const METODO: { titulo: string; texto: string; estado: EstadoEtapa }[] = [
  { titulo: "Pergunta prospectiva", texto: "Uma questão sobre a ordem internacional, com região, atores e horizonte.", estado: "disponivel" },
  { titulo: "Evidências", texto: "Trechos da base de conhecimento e das notícias, cada um ligado à fonte e, nos documentos, à página.", estado: "disponivel" },
  { titulo: "Sistema", texto: "Atores e relações tirados das fontes, num mapa em que cada ligação mostra a evidência.", estado: "disponivel" },
  { titulo: "Fatores de mudança", texto: "O que já está dado, o que ainda pode ir para lados diferentes e como uma força mexe com a outra.", estado: "disponivel" },
  { titulo: "Cenários", texto: "Três futuros tirados das incertezas, com premissas e evidências contrárias, e as opções postas à prova em cada um.", estado: "disponivel" },
  { titulo: "Indicadores e revisão", texto: "O que observar, até quando e onde, para saber que futuro ganha força. Quem confere ainda é você, em Monitoramento.", estado: "disponivel" },
];

export const ESTADO_ETAPA = {
  disponivel: "Disponível",
  proxima: "Próxima fase",
  planejada: "Planejada",
};


