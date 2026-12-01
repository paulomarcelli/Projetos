/**
 * Resposta curta do chat a partir de um complemento (conversa/complementos.ts): só campos do resultado, filtrados pelo
 * contexto em que a pergunta foi feita (cenário aberto, ator, sinal ou fator escolhido). Função pura.
 */
import type { CenarioId } from "../../../types/cenario";
import type { ContextoDoTurno, Intencao } from "../../../types/conversa";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { montarComplemento } from "../conversa/complementos";
import type { FocoDoChat } from "./chatContexto";

export interface RespostaCompacta {
  abertura: string;
  linhas: string[];
  evidencias: string[];
  nota?: string;
}

export function respostaCompacta(r: ResultadoDeInvestigacao, intencao: Intencao, { cenario, foco }: { cenario?: CenarioId; foco?: ContextoDoTurno }): RespostaCompacta {
  const c = cenario ? r.cenarios.find((x) => x.id === cenario) : undefined;
  const neste = c ? ` no cenário ${c.id} (${c.nome})` : "";
  const comp = montarComplemento(r, intencao);
  switch (comp.intencao) {
    case "brasil": {
      const lista = comp.consequencias.filter((q) => !c || q.cenario.id === c.id);
      const implic = comp.ator ? (c ? [comp.ator.implicacoes[c.id]] : (Object.entries(comp.ator.implicacoes) as [CenarioId, string][]).map(([id, t]) => `Cenário ${id}: ${t}`)) : [];
      const linhas = [...implic, ...lista.map((q) => (c ? q.texto : `Cenário ${q.cenario.id}, ${q.regiao}: ${q.texto}`))].filter(Boolean);
      return linhas.length
        ? { abertura: `O que a análise registra para o Brasil${neste}:`, linhas, evidencias: comp.ator?.caracteristicas.flatMap((a) => a.evidencias ?? []) ?? [] }
        : { abertura: `A análise não registra consequências para o Brasil${neste}.`, linhas: [], evidencias: [] };
    }
    case "interesses": {
      if (c) {
        const atores = c.atoresDecisivos.map((id) => r.atores.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a);
        return {
          abertura: `Quem decide${neste} e o que muda para cada um:`,
          linhas: atores.map((a) => `${a.nome}: ${a.implicacoes[c.id]}`),
          evidencias: atores.flatMap((a) => a.caracteristicas.flatMap((x) => x.evidencias ?? [])),
        };
      }
      return {
        abertura: "Os interesses dos atores mais envolvidos, segundo as fontes:",
        linhas: comp.atores.map((a) => `${a.nome}: ${a.caracteristicas[0]?.texto ?? a.papel}`),
        evidencias: comp.atores.flatMap((a) => a.caracteristicas[0]?.evidencias ?? []),
      };
    }
    case "alteracoes": {
      if (c)
        return {
          abertura: `O que poderia abrir ou impedir${neste}:`,
          linhas: [...c.gatilhos.map((g) => `Gatilho: ${g}`), ...c.revisao.map((g) => `Obrigaria a rever: ${g}`)],
          evidencias: c.contrarias.flatMap((a) => a.evidencias ?? []),
          nota: "São condições observáveis, não previsões.",
        };
      return {
        abertura: "O que decide o rumo são as incertezas críticas:",
        linhas: comp.incertezas.map((i) => `${i.nome}: ${i.pergunta}`),
        evidencias: comp.incertezas.flatMap((i) => i.porQue.evidencias ?? []),
      };
    }
    case "historia":
      return {
        abertura: "Como a situação chegou até aqui (fatos verificados):",
        linhas: comp.eventos.slice(-6).map((e) => `${e.data}: ${e.texto}`),
        evidencias: comp.eventos.flatMap((e) => e.evidencias ?? []),
      };
    case "indicadores": {
      const sinais = comp.sinais.filter((s) => !c || s.favorece.includes(c.id) || s.enfraquece.includes(c.id));
      return {
        abertura: c ? `Sinais para acompanhar${neste}:` : "Sinais para acompanhar:",
        linhas: sinais.map((s) => {
          const efeito = c ? (s.favorece.includes(c.id) ? "reforça" : "enfraquece") : `reforça ${s.favorece.join(", ") || "nenhum"}`;
          return `${s.sinal} (${efeito}; onde verificar: ${s.ondeAcompanhar})`;
        }),
        evidencias: [],
      };
    }
    default:
      return respostaLivre(r, foco, c?.id);
  }
}

/** Pergunta livre: só responde quando há um elemento escolhido com dados na análise; senão, diz o que pode fazer. */
function respostaLivre(r: ResultadoDeInvestigacao, foco: ContextoDoTurno | undefined, cenario?: CenarioId): RespostaCompacta {
  if (foco?.tipo === "ator") {
    const a = r.atores.find((x) => x.nome === foco.rotulo);
    if (a)
      return {
        abertura: `${a.nome}: ${a.papel}`,
        linhas: [...a.caracteristicas.map((x) => x.texto), ...(cenario ? [`No cenário ${cenario}: ${a.implicacoes[cenario]}`] : [])],
        evidencias: a.caracteristicas.flatMap((x) => x.evidencias ?? []),
      };
  }
  if (foco?.tipo === "sinal") {
    const s = r.sinais.find((x) => x.sinal === foco.rotulo);
    if (s)
      return {
        abertura: s.leitura,
        linhas: [`Reforça: ${s.favorece.join(", ") || "nenhum cenário"}`, `Enfraquece: ${s.enfraquece.join(", ") || "nenhum cenário"}`, `Onde verificar: ${s.ondeAcompanhar}`],
        evidencias: [],
      };
  }
  if (foco?.tipo === "fator") {
    const v = r.variaveis.find((x) => foco.rotulo.endsWith(x.nome));
    if (v) return { abertura: v.porQueImporta, linhas: [`Estado atual: ${v.estadoAtual.texto}`, ...Object.entries(v.direcao).map(([id, t]) => `Cenário ${id}: ${t}`)], evidencias: v.estadoAtual.evidencias ?? [] };
    const i = r.incertezas.find((x) => foco.rotulo.endsWith(x.nome));
    if (i) return { abertura: i.pergunta, linhas: [`Polos: ${i.polos[0]} ou ${i.polos[1]}`, i.porQue.texto], evidencias: i.porQue.evidencias ?? [] };
  }
  return {
    abertura: "Esta pergunta ainda não pode ser respondida aqui.",
    linhas: [],
    evidencias: [],
    nota: "Sem o motor de linguagem no servidor, a Iris só monta respostas a partir da análise: use uma das sugestões, ou escolha um ator, sinal ou fator e pergunte sobre ele.",
  };
}

/** Sugestões que a demonstração reconhece (conversa/complementos.ts), na voz do contexto. */
export function sugestoesDoContexto(contexto: FocoDoChat | null): string[] {
  // Sempre prospectivas: o que faria um futuro ganhar força, que sinal o antecipa, quem o move.
  if (contexto?.cenario || contexto?.tipo === "cenario")
    return [
      contexto.cenario ? `O que faria o cenário ${contexto.cenario} ficar mais plausível?` : "O que faria este cenário ficar mais plausível?",
      "Que sinal antecipa a ruptura?",
      "Quais interesses movem os atores deste cenário?",
      "Como este cenário afeta o Brasil?",
    ];
  return ["Que sinal antecipa a ruptura?", "O que faria um cenário alternativo ficar mais plausível?", "Quais atores têm interesse em cada futuro?", "Como os futuros afetam o Brasil?"];
}
