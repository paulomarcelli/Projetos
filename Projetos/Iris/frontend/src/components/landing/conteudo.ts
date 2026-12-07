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
  { rotulo: "Limitação", titulo: "Até onde as fontes vão", texto: "Quando a base não sustenta um ponto, a Iris diz isso em vez de preencher o vazio." },
];

/** O problema: quatro dores reais da rotina de quem estuda ou trabalha com RI (sem número de marketing). */
export const PROBLEMAS = [
  { icone: "espalhada", titulo: "A informação está espalhada", texto: "Relatório, notícia, artigo e discurso oficial, cada um num lugar e com a sua data." },
  { icone: "tempo", titulo: "O tempo é curto", texto: "Entre a aula e o prazo, não dá para ler tudo antes de formar uma opinião." },
  { icone: "fonte", titulo: "A análise vem sem fonte", texto: "Muito texto afirma sem dizer de onde tirou. Sem a fonte, não há como conferir." },
  { icone: "certeza", titulo: "A previsão parece certeza", texto: "Chance em número e “vai acontecer”, sem método, sobre um assunto que ainda está em aberto." },
] as const;

/**
 * Estado real do projeto (README, "O que já existe"). Lista própria da landing: config/metodo.ts descreve as etapas
 * da investigação no app e não o estado da plataforma.
 */
export const ESTADO_PROJETO = [
  { estado: "pronto", titulo: "Análise com marcas e fontes", texto: "O motor gera a análise, os três cenários e as relações no servidor de testes." },
  { estado: "pronto", titulo: "Conversa em tempo real", texto: "As respostas chegam marcadas como fato, inferência, hipótese ou limitação." },
  { estado: "pronto", titulo: "Acervo com origem e licença", texto: "PDF, EPUB, HTML, TXT e legendas. Cada documento tem dono, origem e licença, e passa por quarentena." },
  { estado: "pronto", titulo: "Busca e linha do tempo", texto: "Busca nos documentos do acervo e um grafo que guarda quando cada coisa aconteceu." },
  { estado: "desligado", titulo: "Entrar e criar conta", texto: "Pronto, mas desligado até a plataforma ter onde rodar." },
  { estado: "preparada", titulo: "Hospedagem", texto: "Preparada e ainda não criada. Por isso esta prévia usa uma análise de exemplo." },
  { estado: "a-fazer", titulo: "Privacidade e termos de uso", texto: "Os textos ainda serão escritos, antes da abertura ao público." },
] as const;

export const ROTULO_ESTADO = { pronto: "Pronto", desligado: "Desligado por enquanto", preparada: "Preparada", "a-fazer": "A fazer" } as const;

export const CENARIOS = [
  { id: "A", tipo: "Continuidade", texto: "As tendências de hoje seguem o seu curso, com ajustes." },
  { id: "B", tipo: "Transformação", texto: "Uma força em curso reorganiza as relações entre os atores." },
  { id: "C", tipo: "Ruptura", texto: "Um choque quebra o padrão atual." },
] as const;
