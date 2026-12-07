/**
 * Textos da landing num lugar só. Regra: nada de número de marketing nem promessa do que ainda não existe. O que a
 * Iris faz hoje: o motor existe no servidor de testes, ainda não hospedado (config/metodo.ts diz o estado de cada parte).
 */

export const TEMAS = [
  "Geopolítica",
  "Diplomacia",
  "Comércio internacional",
  "Segurança internacional",
  "Organizações multilaterais",
  "Política externa",
  "Geoeconomia",
  "Conflitos",
  "Ordem mundial",
  "Energia e clima",
];

/** As três camadas de toda resposta: o que se sabe, o que se deduz e o que pode acontecer. */
export const CAMADAS = [
  { rotulo: "Fato", titulo: "O que as fontes registram", texto: "Datado e ligado ao documento que o sustenta. É o chão da análise." },
  { rotulo: "Inferência", titulo: "O que se deduz delas", texto: "Uma leitura que vai além do que está escrito, sempre dizendo de quais fatos parte." },
  { rotulo: "Hipótese", titulo: "O que pode acontecer", texto: "Cenários condicionais, nunca previsões. Nenhum futuro recebe probabilidade inventada." },
];

export const CENARIOS = [
  { id: "A", tipo: "Continuidade", texto: "As tendências de hoje seguem o seu curso, com ajustes." },
  { id: "B", tipo: "Transformação", texto: "Uma força em curso reorganiza as relações entre os atores." },
  { id: "C", tipo: "Ruptura", texto: "Um choque quebra o padrão atual." },
] as const;
