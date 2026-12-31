/**
 * O presente de uma análise: o diagnóstico e o retrato do caso.
 *
 * Quando o motor escreve o diagnóstico (`r.diagnostico`), ele é usado como vem. Sem ele, é MONTADO a partir de campos que
 * o resultado já tem, sem acrescentar nada: o aviso de contexto (o que está acontecendo), a incerteza principal (o
 * problema central e por que importa) e as implicações prospectivas declaradas nas evidências. Cada afirmação mantém o
 * tipo epistêmico e as evidências de origem: nada vira fato por ter sido reorganizado.
 */
import type { Afirmacao } from "../../../types/fonte";
import type { Diagnostico, ResultadoDeInvestigacao } from "../../../types/investigacao";

const IMPLICACOES = 3;

export function montarDiagnostico(r: ResultadoDeInvestigacao): Diagnostico & { problemaPolos?: [string, string] } {
  const principal = r.incertezas.find((i) => i.id === r.principalIncerteza) ?? r.incertezas[0];
  if (r.diagnostico) return { ...r.diagnostico, problemaPolos: principal?.polos };

  // implicações: primeiro as das evidências que sustentam a incerteza principal, depois as demais
  const daPrincipal = new Set(principal?.porQue.evidencias ?? []);
  const ordenadas = [...r.evidencias].sort((a, b) => Number(daPrincipal.has(b.id)) - Number(daPrincipal.has(a.id)));
  const implicacoes: Afirmacao[] = ordenadas
    .filter((e) => e.implicacao.trim())
    .slice(0, IMPLICACOES)
    .map((e) => ({ tipo: "inferencia", texto: e.implicacao, evidencias: [e.id] }));

  return {
    situacao: [r.avisoDeContexto],
    problema: principal ? { tipo: "incerteza", texto: principal.pergunta, evidencias: principal.porQue.evidencias } : { tipo: "incerteza", texto: r.sintese },
    relevancia: principal ? principal.porQue : { tipo: "limitacao", texto: "Esta investigação não declarou uma incerteza principal." },
    implicacoes,
    problemaPolos: principal?.polos,
  };
}

/**
 * O retrato do presente em uma ou duas frases: o problema e por que ele importa, quando o motor os escreve, ou o aviso
 * de contexto da análise. O aviso que o motor põe nesse campo fala da base usada, e não do caso: é limitação, e sai só
 * nos limites.
 */
export function contextoDoCaso(r: ResultadoDeInvestigacao): Afirmacao[] {
  const d = r.diagnostico;
  const escrito = d ? [d.problema, d.relevancia] : r.avisoDeContexto?.tipo === "limitacao" ? [] : [r.avisoDeContexto];
  return escrito.filter((a): a is Afirmacao => !!a?.texto?.trim());
}
