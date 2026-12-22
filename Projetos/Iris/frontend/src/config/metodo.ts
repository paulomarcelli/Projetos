/** Etapas do método do Iris e o estado real de cada uma no projeto. */

/** As etapas são uma sequência real: cada uma depende da anterior. */
export type EstadoEtapa = "disponivel" | "proxima" | "planejada";

/**
 * O fluxo da prospectiva estratégica. O estado diz o que o MOTOR do Iris já faz; a interface de
 * resultados já segue este fluxo (com um exemplo ilustrativo na prévia).
 */
export const METODO: { titulo: string; texto: string; estado: EstadoEtapa }[] = [
  { titulo: "Pergunta prospectiva", texto: "Uma questão sobre a ordem internacional, com horizonte, escopo geográfico e dimensões de análise.", estado: "disponivel" },
  { titulo: "Evidências", texto: "Busca na base científica e nas notícias, com cada trecho ligado à sua fonte e, nos documentos, à página.", estado: "disponivel" },
  { titulo: "Sistema", texto: "Atores e relações extraídos das fontes, em um mapa em que cada ligação mostra a evidência que a sustenta.", estado: "disponivel" },
  { titulo: "Fatores de mudança", texto: "Tendências, variáveis-chave, mecanismos e incertezas críticas.", estado: "disponivel" },
  { titulo: "Cenários", texto: "Futuros alternativos construídos a partir das incertezas, com premissas, condições e evidências contrárias.", estado: "disponivel" },
  { titulo: "Indicadores e revisão", texto: "Sinais observáveis que reforçam ou enfraquecem cada cenário. O acompanhamento automático deles ainda não existe.", estado: "disponivel" },
];

export const ESTADO_ETAPA = {
  disponivel: "Disponível",
  proxima: "Próxima fase",
  planejada: "Planejada",
};


