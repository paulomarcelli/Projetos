/**
 * Resposta curta do chat a partir de um complemento (conversa/complementos.ts): só campos do resultado, filtrados pelo
 * contexto em que a pergunta foi feita (cenário aberto, ator, sinal ou fator escolhido). Função pura.
 */
import type { Ator } from "../../../types/ator";
import type { CenarioId } from "../../../types/cenario";
import type { ContextoDoTurno, Intencao } from "../../../types/conversa";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { montarComplemento } from "../conversa/complementos";
import type { FocoDoChat } from "./chatContexto";
import type { Alvo } from "./visao";
import { implicacaoDoAtor, type Parada } from "./prospectiva";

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
      const implic = implicacoesDescritas(comp.ator, c ? [c.id] : r.cenarios.map((x) => x.id)).map(({ id, texto }) => (c ? texto : `Cenário ${id}: ${texto}`));
      const linhas = [...implic, ...lista.map((q) => (c ? q.texto : `Cenário ${q.cenario.id}, ${q.regiao}: ${q.texto}`))];
      return linhas.length
        ? { abertura: `O que a análise registra para o Brasil${neste}:`, linhas, evidencias: comp.ator?.caracteristicas.flatMap((a) => a.evidencias ?? []) ?? [] }
        : { abertura: `A análise não registra consequências para o Brasil${neste}.`, linhas: [], evidencias: [] };
    }
    case "interesses": {
      if (c) {
        const atores = c.atoresDecisivos.map((id) => r.atores.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a);
        return {
          abertura: `Quem decide${neste} e o que muda para cada um:`,
          linhas: atores.map((a) => `${a.nome}: ${implicacaoDoAtor(a, c.id) ?? a.papel}`),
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

/** O que muda para o ator em cada cenário, só onde a análise disse. */
function implicacoesDescritas(a: Ator | undefined, cenarios: CenarioId[]): { id: CenarioId; texto: string }[] {
  return cenarios.flatMap((id) => {
    const texto = a && implicacaoDoAtor(a, id);
    return texto ? [{ id, texto }] : [];
  });
}

/** Pergunta livre: só responde quando há um elemento escolhido com dados na análise; senão, diz o que pode fazer. */
function respostaLivre(r: ResultadoDeInvestigacao, foco: ContextoDoTurno | undefined, cenario?: CenarioId): RespostaCompacta {
  if (foco?.tipo === "ator") {
    const a = r.atores.find((x) => x.nome === foco.rotulo);
    if (a)
      return {
        abertura: `${a.nome}: ${a.papel}`,
        linhas: [...a.caracteristicas.map((x) => x.texto), ...implicacoesDescritas(a, cenario ? [cenario] : []).map(({ id, texto }) => `No cenário ${id}: ${texto}`)],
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
    nota: "Sem o motor de linguagem no servidor, a Iris só monta respostas com o que está na análise: escolha nela um ator, um sinal ou um fator e pergunte sobre ele.",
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

// ------------------------------------------------------------------ referências [n] (spec v3 §14.4)

/**
 * O alvo de cada linha da resposta curta, na mesma ordem de `respostaCompacta(...).linhas`: o cenário, o sinal ou a
 * evidência que o painel destaca quando a pessoa clica em [n]. Linha sem alvo no painel fica sem referência.
 */
export function alvosDaResposta(r: ResultadoDeInvestigacao, intencao: Intencao, { cenario }: { cenario?: CenarioId; foco?: ContextoDoTurno }): (Alvo | null)[] {
  const c = cenario ? r.cenarios.find((x) => x.id === cenario) : undefined;
  const comp = montarComplemento(r, intencao);
  const aCenario = (id: CenarioId): Alvo => {
    const k = r.cenarios.find((x) => x.id === id);
    return { tipo: "cenario", id, rotulo: `Cenário ${id}${k ? ` · ${k.nome}` : ""}` };
  };
  switch (comp.intencao) {
    case "brasil": {
      const lista = comp.consequencias.filter((q) => !c || q.cenario.id === c.id);
      const implic = implicacoesDescritas(comp.ator, c ? [c.id] : r.cenarios.map((x) => x.id));
      return [...implic.map(({ id }) => aCenario(id)), ...lista.map((q) => aCenario(q.cenario.id))];
    }
    case "interesses":
      return c ? c.atoresDecisivos.filter((id) => r.atores.some((a) => a.id === id)).map(() => aCenario(c.id)) : comp.atores.map(() => null);
    case "alteracoes":
      return c ? [...c.gatilhos, ...c.revisao].map(() => aCenario(c.id)) : comp.incertezas.map(() => null);
    case "historia":
      return comp.eventos.slice(-6).map((e) => {
        const ev = e.evidencias?.[0];
        return ev ? { tipo: "evidencia" as const, id: ev, rotulo: `Evidência · ${e.data}` } : null;
      });
    case "indicadores":
      return comp.sinais.filter((s) => !c || s.favorece.includes(c.id) || s.enfraquece.includes(c.id)).map((s) => ({ tipo: "sinal" as const, id: s.id, rotulo: `Sinal · ${s.sinal}` }));
    default:
      return [];
  }
}

/** Sugestões prospectivas que mudam com a parada aberta no painel (spec v3 §14.4, item 5). Todas são reconhecidas pela
 *  demonstração (conversa/complementos.ts). */
export function sugestoesDaParada(r: ResultadoDeInvestigacao | null, parada: Parada, cenario: CenarioId | null): string[] {
  const c = cenario && r ? r.cenarios.find((x) => x.id === cenario) : undefined;
  if (c) return [`O que impediria ${c.nome.charAt(0).toLowerCase()}${c.nome.slice(1)}?`, `Que sinal antecipa ${c.id}?`];
  if (parada === "futuros") {
    // A referência vem do dado (o tendencial), nunca da letra; sem ela, compara os dois primeiros cenários.
    const ref = r?.cenarios.find((x) => x.arquetipo === "Continuidade");
    const ids = r ? r.cenarios.map((x) => x.id) : [];
    const base = ref?.id ?? ids[0];
    const outros = ids.filter((x) => x !== base);
    if (!base || !outros.length) return ["Que sinal aparece primeiro?", "O que decide o rumo?"];
    return [`O que separa ${base} de ${outros[0]}?`, "Que sinal aparece primeiro?", `O que tornaria ${outros.at(-1)} menos plausível?`];
  }
  if (parada === "fundamentos") return ["Que evidência contraria a referência?", "Quais interesses movem os atores?"];
  return [`O que mais pode mudar o rumo até ${r?.horizonte.fim ?? "o horizonte"}?`, "Que sinal de hoje favorece cada futuro?"];
}
