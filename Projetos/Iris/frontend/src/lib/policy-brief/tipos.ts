/**
 * Contrato do POLICY BRIEF gerado a partir de uma análise da Iris, nos dois formatos das entregas do FutuRI Lab:
 *   - "cenarios": o de Avaliação de Cenários (sumário, conjuntura, contrafactuais, recomendações);
 *   - "politica": o de Elaboração de Projetos Internacionais, em oito seções (Ndihokubwayo, 2023), dirigido a quem
 *     decide: resumo, introdução, problema, opções, recomendações, implementação, conclusão e referências.
 * O conteúdo é um só; o formato escolhe o que aparece e em que ordem. Assim a edição de um campo comum vale nos dois.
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

/** Item de lista: um título curto (vazio quando não há o que rotular) e o texto. */
export interface Item {
  titulo: string;
  texto: string;
}

export type ListaOuPendente = Item[] | Pendente;

export type Arquetipo = "Continuidade" | "Transformação" | "Ruptura";

export type FormatoDoBrief = "cenarios" | "politica";

/**
 * Uma opção de política. As que a análise pôs à prova chegam com a descrição e o resultado em cada cenário; vantagens,
 * desvantagens e a escolha são do grupo. Sem opções na análise, a Iris só abre o espaço e lembra o teste.
 */
export interface OpcaoDePolitica {
  rotulo: string;
  descricao: string | Pendente;
  vantagens: ListaOuPendente;
  desvantagens: ListaOuPendente;
  /** Como a opção se sai em cada cenário: é o que liga a análise prospectiva à recomendação. */
  nosCenarios: ListaOuPendente;
}

export interface CenarioDoBrief {
  /** Letra do dado (no exemplo, A = Continuidade). Sem cenário na análise, a letra convencional do arquétipo. */
  id: CenarioId;
  arquetipo: Arquetipo;
  /** Nome dado pela análise; ausente quando a análise não desenvolveu este arquétipo. */
  nome?: string;
  narrativa: string[] | Pendente;
  sinais: ListaOuPendente;
  implicacoes: ListaOuPendente;
  /** A premissa que derruba o cenário se cair; ausente quando a análise não a traz. */
  premissaChave?: string;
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
    /** A quem o brief se dirige (formato "politica"). */
    destinatario: string | Pendente;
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
  /** Como cada teoria de RI leria o caso; vazio quando a análise não traz leituras. */
  leituras: Item[];
  /** Obras de base das teorias acima: indicação de leitura, não fonte da análise. */
  paraLer: string[];
  precedentes: Item[];
  /** Os caminhos de ação postos à prova nos cenários, com o resultado; vazio quando a análise não os traz. */
  opcoesTestadas: Item[];
  /** O acontecimento fora dos cenários que mudaria tudo; vazio quando a análise não o traz. */
  foraDosCenarios: Item[];
  politica: {
    introducao: string[] | Pendente;
    objetivo: string[] | Pendente;
    problema: string[] | Pendente;
    causas: ListaOuPendente;
    teoria: string[] | Pendente;
    futuros: ListaOuPendente;
    /** De onde vieram as opções, quando alguma veio da análise. */
    notaDasOpcoes?: string;
    opcoes: OpcaoDePolitica[];
    etapas: ListaOuPendente;
    barreiras: ListaOuPendente;
    acompanhamento: ListaOuPendente;
    conclusao: string[] | Pendente;
  };
  implicacoes: ListaOuPendente;
  /** Diz uma vez o tipo dos itens sem rótulo. */
  notaDasImplicacoes?: string;
  recomendacoes: ListaOuPendente;
  referencias: ReferenciaAbnt[];
  anexo: {
    declaracao: string[];
    metodos: Item[];
    /** O que a Iris conferiu sozinha no conjunto dos cenários; o que não passou vem marcado. */
    conferencias: string[];
    limitacoes: string[];
    fontes: { titulo: string; veiculo: string; conferencia: string }[];
    validacao: { pergunta: string; campo: string | Pendente }[];
  };
}

export const ehPendente = (x: unknown): x is Pendente => typeof x === "object" && x !== null && (x as Pendente).pendente === true;
