/**
 * A conversa com a Iris: uma investigação conduzida por perguntas. A primeira pergunta abre a investigação (análise +
 * cenários); as seguintes a aprofundam, no mesmo contexto, até a pessoa começar uma nova.
 *
 * O que fica guardado é só a referência ao resultado (`investigacaoId` + `versao`), nunca o resultado inteiro: ele é
 * carregado de onde vem (hoje, na prévia, o exemplo; quando houver API, o servidor).
 */

import type { Horizonte } from "../hooks/useArmazenamentoLocal";

/** Pergunta complementar: o que a pessoa quer aprofundar na investigação aberta. */
export type Intencao = "brasil" | "interesses" | "alteracoes" | "historia" | "indicadores" | "livre";

/** Etapas mostradas enquanto a Iris processa (as mesmas, na mesma ordem, para toda investigação). */
export type Etapa = "pergunta" | "evidencias" | "atores" | "cenarios";

/** Situação dos cenários de uma análise: podem chegar depois do texto. */
export type EstadoDosCenarios = "gerando" | "prontos";

export type Resposta =
  /** Com o id assim que a análise existe no servidor: se a página fechar ou a conexão cair, a conversa a acompanha. */
  | { tipo: "processando"; investigacaoId?: string }
  | {
      tipo: "analise";
      investigacaoId: string;
      versao: number;
      cenarios: EstadoDosCenarios;
      /** Dado de demonstração (prévia): a interface avisa e mostra qual pergunta o exemplo responde. */
      demonstracao: boolean;
    }
  | {
      tipo: "complemento";
      investigacaoId: string;
      intencao: Intencao;
      demonstracao: boolean;
      /**
       * A resposta do servidor (POST /conversation/ask), afirmação por afirmação, cada uma com o seu tipo e os ids de
       * evidência do ResultadoDeInvestigacao. Ausente na demonstração (que monta a resposta com os campos da análise).
       */
      afirmacoes?: AfirmacaoDaResposta[];
    }
  /** Sem motor de investigação no servidor: a pergunta não foi processada. */
  | { tipo: "indisponivel" }
  | { tipo: "erro"; mensagem: string };

/**
 * Uma afirmação da resposta a uma pergunta seguinte. "limitacao": a base desta análise não sustenta o ponto (não é
 * erro; o desenho é neutro). Fato sempre tem evidência; nenhuma traz probabilidade em número.
 */
export interface AfirmacaoDaResposta {
  tipo: "fato" | "inferencia" | "hipotese" | "limitacao";
  texto: string;
  evidencias: string[];
}

/** Em que parte da análise a pergunta foi feita (chat contextual, camada 3): parada, cenário ou elemento. */
export interface ContextoDoTurno {
  tipo: "parada" | "cenario" | "ator" | "sinal" | "fator" | "evidencia" | "trecho";
  rotulo: string;
  cenario?: "A" | "B" | "C";
}

export interface Turno {
  id: string;
  pergunta: string;
  contexto?: ContextoDoTurno;
  criadoEm: string;
  resposta: Resposta;
}

export interface Conversa {
  id: string;
  /** A primeira pergunta. */
  titulo: string;
  criadaEm: string;
  atualizadaEm: string;
  /** A investigação aberta pela primeira resposta; as perguntas seguintes a aprofundam. */
  investigacaoId?: string;
  /** Até onde olhar, em anos a partir de hoje: escolhido junto com a primeira pergunta. */
  horizonte?: Horizonte;
  /** "analise": o chat lateral de uma investigação (não aparece como investigação própria em Minhas investigações). */
  canal?: "analise";
  /** O que a pessoa delimitou na Nova investigação (recorte, atores, objetivo), quando houve. */
  delimitacao?: Delimitacao;
  turnos: Turno[];
}

export interface Delimitacao {
  /** Região ou recorte espacial (Global, Brasil, América do Sul…). Opcional. */
  recorte?: string;
  /** Atores principais, estatais e não estatais, como lista de tags. Opcional. */
  atores?: string[];
  objetivo?: string;
  /** Ano-alvo, ou o fim do intervalo (o `horizonte` da conversa é o prazo em anos mais próximo dele). Opcional. */
  ano?: number;
  /** Início do intervalo, quando o horizonte é um intervalo (2026–2035). */
  inicio?: number;
  /** Documentos da base que a pessoa anexou à pergunta (ids de GET /documents): entram primeiro na análise. */
  documentos?: string[];
}

/** O que acontece enquanto uma pergunta é processada (contrato entre o serviço e o motor). */
export type EventoDaPergunta = { tipo: "etapa"; etapa: Etapa; investigacaoId?: string } | { tipo: "resposta"; resposta: Resposta };

/** Contexto enviado com cada pergunta: é o que faz a seguinte continuar a investigação, e não começar outra. */
export interface ContextoDaPergunta {
  investigacaoId?: string;
  anteriores: string[];
  /** Horizonte da investigação, em anos (vale para a conversa inteira). */
  horizonte?: Horizonte;
  /** Recorte, atores e objetivo definidos na Nova investigação. */
  delimitacao?: Delimitacao;
  /** Onde a pergunta foi feita, no chat da análise (parada, cenário ou elemento selecionado). */
  foco?: ContextoDoTurno;
}
