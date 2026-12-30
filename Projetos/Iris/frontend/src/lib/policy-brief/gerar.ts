/**
 * Gera o conteúdo do POLICY BRIEF a partir de uma análise da Iris. Função pura: mesma análise e mesma data, mesmo
 * brief. Regras:
 *   - nada é inventado: o que a análise não tem vira um campo `Pendente` ("a preencher pelo grupo");
 *   - os cenários seguem os arquétipos (continuidade, transformação, ruptura) e a LETRA do dado, como na interface;
 *   - plausibilidade só em palavras; a `estimativa` numérica nunca entra, e justificativa com número é descartada;
 *   - as implicações gerais são as mesmas que a análise mostra (montarDiagnostico), mais riscos e oportunidades;
 *   - as opções que a análise pôs à prova entram com o resultado em cada cenário; escolher é do grupo;
 *   - a delimitação do grupo (região, horizonte, atores principais) manda na capa; sem ela, a capa usa o que a análise
 *     tem. Na análise de conjuntura, o recorte do grupo aparece como está: campo vazio fica "a preencher pelo grupo".
 */
import { contextoDoCaso, montarDiagnostico } from "../../components/analysis/investigacao/estrutura";
import { ESTADO, letrasDosCenarios, ordenarOpcoes, PROVA, VEREDITO } from "../../components/analysis/v3/futuros";
import type { Cenario, CenarioId, Variavel } from "../../types/cenario";
import type { Sinal } from "../../types/evento";
import type { Afirmacao } from "../../types/fonte";
import type { OpcaoTestada, ResultadoDeInvestigacao } from "../../types/investigacao";
import type { Delimitacao } from "../../types/conversa";
import { textoDoHorizonte } from "../../components/research/consulta/delimitacao";
import { dataDoInstanteAbnt, referenciasAbnt } from "./abnt";
import { TEORIAS } from "../teorias";
import type { Arquetipo, CenarioDoBrief, Item, ListaOuPendente, OpcaoDePolitica, Pendente, PolicyBrief } from "./tipos";

const pendente = (dica: string): Pendente => ({ pendente: true, dica });
const listaOu = (itens: Item[], dica: string): ListaOuPendente => (itens.length ? itens : pendente(dica));
const limpo = (s: string | undefined) => (s ?? "").trim().replace(/\s+/g, " ");
/** Junta frases, cada uma terminada em ponto (sem duplicar a pontuação que já existe). */
const frases = (...partes: (string | undefined)[]) =>
  partes
    .map(limpo)
    .filter(Boolean)
    .map((p) => (/[.!?…:]$/.test(p) ? p : `${p}.`))
    .join(" ");
const listaEmPortugues = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);
const semRepetir = <T>(xs: T[], chave: (x: T) => string) => {
  const vistos = new Set<string>();
  return xs.filter((x) => {
    const k = chave(x).toLocaleLowerCase("pt-BR");
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
};

/**
 * Número usado como probabilidade: "35% de chance", "probabilidade de 40%", "chance de 1 em 3", "plausibilidade: 0,7".
 * Não pega fato com porcentagem ("51,79% dos votos"). Serve de guarda nos testes e na plausibilidade.
 */
export const PROBABILIDADE_EM_NUMERO =
  /\d+(?:[.,]\d+)?\s*(?:%|por\s*cento)\s*(?:de\s+)?(?:chances?|probabilidades?|possibilidades?|plausibilidade)|\b(?:probabilidades?|chances?|plausibilidade|possibilidades?)\b[^.\n]{0,40}?\d/i;

// ------------------------------------------------------------------ capa

const DATA_LONGA = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const dataIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "policy-brief-<pergunta curta>-AAAA-MM-DD": sem acento, sem pontuação, até 50 caracteres de pergunta. */
export function nomeDoArquivo(pergunta: string, hoje: Date): string {
  const slug = pergunta
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  let curto = slug;
  if (curto.length > 50) {
    curto = curto.slice(0, 51);
    const corte = curto.lastIndexOf("-");
    curto = (corte > 20 ? curto.slice(0, corte) : curto.slice(0, 50)).replace(/-+$/, "");
  }
  return ["policy-brief", curto || "analise", dataIso(hoje)].join("-");
}

/** O escopo da análise é "região · atores: …": aqui só a região (os atores têm a linha deles). */
const regiaoDoEscopo = (escopo: string) => limpo(escopo.replace(/(?:^|\s*·\s*)atores:.*$/s, "").replace(/^Não delimitado$/, ""));

function horizonte(r: ResultadoDeInvestigacao): string | Pendente {
  const { inicio, fim } = r.horizonte ?? {};
  if (!Number.isFinite(inicio) || !Number.isFinite(fim)) return pendente("horizonte temporal (ex.: 2027–2030)");
  return inicio === fim ? String(inicio) : `${inicio}–${fim}`;
}

// ------------------------------------------------------------------ cenários

const ORDEM: Arquetipo[] = ["Continuidade", "Transformação", "Ruptura"];
const LETRA_CONVENCIONAL: Record<Arquetipo, CenarioId> = { Continuidade: "A", Transformação: "B", Ruptura: "C" };
const DICA_CENARIO: Record<Arquetipo, string> = {
  Continuidade: "o que acontece se as tendências atuais continuarem",
  Transformação: "o que muda de direção, de forma gradual",
  Ruptura: "o que rompe com o rumo atual",
};

const itemDoSinal = (s: Sinal): Item => ({
  titulo: limpo(s.sinal),
  texto: frases(s.leitura, s.ondeAcompanhar && `Onde acompanhar: ${s.ondeAcompanhar}`, s.quando && `Quando: ${s.quando}`, s.naoOcorreu && `Não ocorreu se: ${s.naoOcorreu}`),
});

function sinaisDoCenario(r: ResultadoDeInvestigacao, c: Cenario): Item[] {
  const porId = new Map(r.sinais.map((s) => [s.id, s]));
  const indicados = c.indicadores.map((id) => porId.get(id)).filter((s): s is Sinal => !!s);
  const sinais = indicados.length ? indicados : r.sinais.filter((s) => s.favorece.includes(c.id));
  const itens = sinais.map(itemDoSinal);
  for (const g of c.gatilhos.map(limpo).filter(Boolean)) itens.push({ titulo: g, texto: "Gatilho apontado pela análise." });
  return semRepetir(itens, (i) => i.titulo);
}

function implicacoesDoCenario(c: Cenario): Item[] {
  const itens: Item[] = [];
  if (limpo(c.impacto)) itens.push({ titulo: "Impacto principal", texto: frases(c.impacto) });
  for (const x of c.consequencias) if (limpo(x.texto)) itens.push({ titulo: limpo(x.regiao) || "Consequência", texto: frases(x.texto) });
  return itens;
}

const capitular = (s: string) => s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1);

/** Plausibilidade em palavras. Justificativa com qualquer algarismo sai inteira: melhor perder a frase que vazar número. */
function plausibilidade(c: Cenario): string | Pendente {
  const p = c.plausibilidade;
  if (!p?.nivel || /\d/.test(p.nivel)) return pendente("plausibilidade em palavras (baixa, moderada, alta), com a justificativa do grupo; nunca em número");
  const just = limpo(p.justificativa);
  return frases(capitular(p.nivel), just && !/\d/.test(just) ? just : undefined);
}

function cenarios(r: ResultadoDeInvestigacao): CenarioDoBrief[] {
  const usadas = new Set(r.cenarios.map((c) => c.id));
  return ORDEM.map((arq) => {
    const c = r.cenarios.find((x) => x.arquetipo === arq);
    if (!c) {
      const conv = LETRA_CONVENCIONAL[arq];
      const id = !usadas.has(conv) ? conv : ((["A", "B", "C"] as CenarioId[]).find((l) => !usadas.has(l)) ?? conv);
      usadas.add(id);
      return {
        id,
        arquetipo: arq,
        narrativa: pendente(`a análise não desenvolveu este cenário; narrativa de ${DICA_CENARIO[arq]}`),
        sinais: pendente("sinais a observar"),
        implicacoes: pendente("implicações do cenário"),
        plausibilidade: pendente("plausibilidade em palavras (baixa, moderada, alta); nunca em número"),
      };
    }
    const narrativa = [limpo(c.sintese) || limpo(c.ideia)].filter(Boolean);
    return {
      id: c.id,
      arquetipo: arq,
      nome: limpo(c.nome) || undefined,
      narrativa: narrativa.length ? narrativa : pendente(`narrativa de ${DICA_CENARIO[arq]}`),
      sinais: listaOu(sinaisDoCenario(r, c), "sinais a observar neste cenário"),
      implicacoes: listaOu(implicacoesDoCenario(c), "implicações deste cenário"),
      premissaChave: c.premissaChave ? frases(c.premissaChave.texto, `Se cair: ${c.premissaChave.seCair}`) : undefined,
      plausibilidade: plausibilidade(c),
    };
  });
}

// ------------------------------------------------------------------ implicações gerais

const TIPO: Record<string, string> = {
  fato: "fato",
  evidencia: "evidência",
  inferencia: "inferência",
  hipotese: "hipótese",
  incerteza: "incerteza",
  limitacao: "limitação",
};
const comTipo = (titulo: string, tipo: string) => (TIPO[tipo] ? `${titulo} (${TIPO[tipo]})` : titulo);

function implicacoesGerais(r: ResultadoDeInvestigacao): Item[] {
  const temBase = r.diagnostico || r.incertezas.length || r.evidencias.length;
  const diag: Afirmacao[] = temBase ? montarDiagnostico(r).implicacoes : [];
  // a inferência é o caso comum: vai sem rótulo, e a nota diz isso uma vez só (`notaDasImplicacoes`)
  const itens: Item[] = diag.filter((a) => limpo(a.texto)).map((a) => ({ titulo: a.tipo === "inferencia" ? "" : comTipo("Implicação", a.tipo), texto: frases(a.texto) }));
  if (r.impactoGeopolitico && limpo(r.impactoGeopolitico.texto)) itens.push({ titulo: comTipo("Impacto geopolítico", r.impactoGeopolitico.tipo), texto: frases(r.impactoGeopolitico.texto) });
  for (const x of r.riscos ?? []) if (limpo(x.texto)) itens.push({ titulo: "Risco", texto: limpo(x.texto) });
  for (const x of r.oportunidades ?? []) if (limpo(x.texto)) itens.push({ titulo: "Oportunidade", texto: limpo(x.texto) });
  return semRepetir(itens, (i) => `${i.titulo}|${i.texto}`);
}

function notaDasImplicacoes(itens: Item[]): string | undefined {
  const semRotulo = itens.filter((i) => !i.titulo).length;
  if (!semRotulo) return undefined;
  return semRotulo === itens.length ? "São inferências da análise." : "Os itens sem rótulo são inferências da análise.";
}

// ------------------------------------------------------------------ teorias e precedentes

const letras = (ids: CenarioId[]) => `${ids.length > 1 ? "cenários" : "cenário"} ${listaEmPortugues(ids)}`;

function leituras(r: ResultadoDeInvestigacao): Item[] {
  return (r.leiturasTeoricas ?? []).map((l) => ({
    titulo: TEORIAS[l.teoria].nome,
    texto: frases(l.leitura, l.cenario && `Acharia mais natural o cenário ${l.cenario}`, `Deixa de fora: ${l.deixaDeFora}`),
  }));
}

function precedentes(r: ResultadoDeInvestigacao): Item[] {
  return (r.precedentes ?? []).map((p) => ({
    titulo: `${limpo(p.caso)} (${p.ano})`,
    texto: frases(p.oQueHouve.texto, `Parecido: ${p.semelhancas}`, `Diferente: ${p.diferencas}`, p.cenarios.length ? `Ajuda a pensar: ${letras(p.cenarios)}` : undefined),
  }));
}

// ------------------------------------------------------------------ forças, opções testadas e curinga

/** "Nos cenários: sobe em A e B; estável em C." A análise sem rumo por cenário não ganha a frase. */
function rumoDaForca(v: Variavel): string | undefined {
  if (!v.estados) return undefined;
  const por = new Map<string, CenarioId[]>();
  for (const [id, e] of Object.entries(v.estados).sort() as [CenarioId, keyof typeof ESTADO][]) por.set(ESTADO[e].toLowerCase(), [...(por.get(ESTADO[e].toLowerCase()) ?? []), id]);
  return `Nos cenários: ${[...por].map(([estado, ids]) => `${estado} em ${listaEmPortugues(ids)}`).join("; ")}`;
}

/** "Funciona em A e B; com ajuste em C." */
function resultadoDaOpcao(o: OpcaoTestada, ids: CenarioId[]): string {
  const por = new Map<string, CenarioId[]>();
  for (const id of ids) {
    const x = o.cenarios[id];
    if (x) por.set(PROVA[x.resultado], [...(por.get(PROVA[x.resultado]) ?? []), id]);
  }
  return capitular([...por].map(([nome, onde]) => `${nome.toLowerCase()} em ${listaEmPortugues(onde)}`).join("; "));
}

const decide = (r: ResultadoDeInvestigacao, o: OpcaoTestada) => {
  const quem = o.quem && r.atores.find((a) => a.id === o.quem)?.nome;
  return quem ? `Quem decide: ${quem}` : undefined;
};

function opcoesTestadas(r: ResultadoDeInvestigacao): Item[] {
  return ordenarOpcoes(r.opcoes ?? []).map((o) => ({
    titulo: limpo(o.nome),
    texto: frases(o.descricao, `${VEREDITO[o.veredito].nome}: ${VEREDITO[o.veredito].explica}`, resultadoDaOpcao(o, letrasDosCenarios(r)), decide(r, o)),
  }));
}

function foraDosCenarios(r: ResultadoDeInvestigacao): Item[] {
  const x = r.curinga;
  return x && limpo(x.evento) ? [{ titulo: limpo(x.evento), texto: frases(x.como, x.oQueMudaria, x.primeiroSinal && `Primeiro sinal: ${x.primeiroSinal}`) }] : [];
}

// ------------------------------------------------------------------ formato de oito seções

const opcao = (rotulo: string, dica: string, vantagens: string, desvantagens: string): OpcaoDePolitica => ({
  rotulo,
  descricao: pendente(dica),
  vantagens: pendente(vantagens),
  desvantagens: pendente(desvantagens),
  nosCenarios: pendente("o que acontece com esta opção em A, em B e em C; a que funciona nos três é a mais robusta"),
});

/** A opção que a análise pôs à prova: o resultado vem pronto; pesar prós e contras é do grupo. */
function opcaoDaAnalise(r: ResultadoDeInvestigacao, o: OpcaoTestada, n: number): OpcaoDePolitica {
  return {
    rotulo: `Opção ${n}: ${limpo(o.nome)}`,
    descricao: frases(o.descricao, decide(r, o)),
    vantagens: pendente("o que ela resolve, e para quem"),
    desvantagens: pendente("custo, viabilidade e resistência"),
    nosCenarios: [
      ...letrasDosCenarios(r).flatMap((id): Item[] => {
        const x = o.cenarios[id];
        return x ? [{ titulo: `Cenário ${id}, ${PROVA[x.resultado].toLowerCase()}`, texto: frases(x.porQue) }] : [];
      }),
      { titulo: "No conjunto", texto: frases(`${VEREDITO[o.veredito].nome}: ${VEREDITO[o.veredito].explica}`) },
    ],
  };
}

function opcoesDePolitica(r: ResultadoDeInvestigacao): OpcaoDePolitica[] {
  const daAnalise = ordenarOpcoes(r.opcoes ?? []).map((o, i) => opcaoDaAnalise(r, o, i + 2));
  return [
    opcao("Opção 1: manter como está", "o que acontece se nada mudar na política atual", "o que se ganha ou se evita não agindo", "o que piora, e para quem"),
    ...(daAnalise.length
      ? daAnalise
      : [
          opcao("Opção 2", "uma alternativa mais ampla ou mais rápida: o que se faz, quem faz e em que prazo", "o que ela resolve", "custo, viabilidade e resistência"),
          opcao("Opção 3", "uma alternativa intermediária ou um projeto-piloto; diga no nome qual das três o grupo recomenda", "por que é viável", "o que ela exige e o que não resolve"),
        ]),
  ];
}

/**
 * As partes que só existem no formato "politica". A Iris preenche o que a análise sustenta (o problema, os futuros, as
 * opções postas à prova, os sinais); recomendação e implementação são decisão do grupo e saem vazias, com a dica do que
 * escrever.
 */
function politica(r: ResultadoDeInvestigacao): PolicyBrief["politica"] {
  const d = r.diagnostico;
  const relevancia = limpo(d?.relevancia.texto);
  const problema = limpo(d?.problema.texto);
  return {
    introducao: relevancia ? [relevancia] : pendente("o contexto do desafio e por que ele importa agora"),
    objetivo: pendente("a quem este documento se dirige, por que essa instituição pode agir e o que ele propõe"),
    problema: problema ? [problema] : pendente("o problema central, em um parágrafo"),
    causas: pendente("as causas centrais, da árvore de problemas do grupo (ex.: institucional, econômica), e os efeitos de cada uma"),
    teoria: pendente("a teoria de RI que o grupo escolheu para explicar o problema, por que ela e não outra, com a obra lida e citada"),
    futuros: listaOu(
      cenarios(r)
        .filter((c) => c.nome)
        .map((c) => {
          const o = r.cenarios.find((x) => x.id === c.id)!;
          return { titulo: `Cenário ${c.id} · ${c.arquetipo}: ${c.nome}`, texto: frases(o.ideia, c.premissaChave && `Premissa-chave: ${c.premissaChave}`) };
        }),
      "os futuros contra os quais o grupo vai testar as opções",
    ),
    notaDasOpcoes: r.opcoes?.length ? "As opções com resultado em A, B e C vieram da análise e são ponto de partida: o grupo escolhe, corta ou troca. A Iris não recomenda nenhuma." : undefined,
    opcoes: opcoesDePolitica(r),
    etapas: pendente("fase, prazo, ação, quem responde por ela e meta mensurável; diga que as metas são do grupo"),
    barreiras: pendente("as barreiras mais prováveis e como superar cada uma"),
    acompanhamento: listaOu(r.sinais.filter((s) => limpo(s.sinal)).map(itemDoSinal), "os sinais que mostram se a recomendação precisa mudar"),
    conclusao: pendente("o diagnóstico em uma frase, a recomendação e o que se espera de quem decide"),
  };
}

// ------------------------------------------------------------------ anexo

const APLICACAO: Record<string, string> = { aplicado: "aplicado", parcial: "aplicado em parte", "nao-aplicado": "não aplicado" };

function anexo(r: ResultadoDeInvestigacao, hoje: Date): PolicyBrief["anexo"] {
  return {
    declaracao: [
      "Esta análise foi apoiada pela Iris, plataforma de análise prospectiva com inteligência artificial. O grupo é responsável pelo texto final, pelas escolhas de recorte e pela conferência das fontes.",
      limpo(r.origem) ? `Origem declarada pela análise: ${frases(r.origem)}` : "",
      `Versão ${r.versao} da análise, atualizada em ${dataDoInstanteAbnt(r.atualizadoEm)}. Este brief foi gerado em ${DATA_LONGA.format(hoje)}.`,
      "A Iris não atribui probabilidade aos cenários. Quando a plausibilidade aparece, ela vem em palavras.",
    ].filter(Boolean),
    metodos: r.metodos.map((m) => ({ titulo: `${m.nome} (${APLICACAO[m.aplicacao] ?? m.aplicacao})`, texto: frases(m.como) })),
    conferencias: (r.conferencias ?? []).map((c) => (c.ok ? frases(c.texto) : `Atenção: ${frases(c.texto)}`)),
    limitacoes: r.limitacoes.map((l) => frases(l.texto)).filter(Boolean),
    fontes: r.fontes.map((f) => ({
      titulo: limpo(f.titulo),
      veiculo: limpo(f.veiculo),
      conferencia:
        (f.conferencia === "conferido" ? "conferida pela Iris (trecho lido na fonte)" : "não conferida pela Iris (só o link)") + (f.demonstrativa ? "; referência ilustrativa" : ""),
    })),
    validacao: [
      { pergunta: "Quais fontes o grupo abriu e conferiu por conta própria?", campo: pendente("liste as fontes conferidas e a data de acesso") },
      { pergunta: "Que afirmações da análise o grupo validou, corrigiu ou descartou?", campo: pendente("diga o que mudou e por quê") },
      { pergunta: "Em que etapas o grupo usou a Iris ou outra IA, e para quê?", campo: pendente("ex.: levantamento de fontes, rascunho dos cenários, revisão do texto") },
      { pergunta: "O que o grupo acrescentou por conta própria?", campo: pendente("análises, fontes ou recomendações que não vieram da Iris") },
    ],
  };
}

// ------------------------------------------------------------------ o brief

export interface OpcoesDoBrief {
  hoje: Date;
  /** A delimitação feita na Nova investigação (região, horizonte, atores principais), quando houver. */
  delimitacao?: Delimitacao;
  /** Texto opcional "Em parceria com…" na capa. Desligado por padrão. */
  parceria?: string;
}

export function gerarPolicyBrief(r: ResultadoDeInvestigacao, opcoes: OpcoesDoBrief): PolicyBrief {
  const { hoje, delimitacao: d } = opcoes;
  const grupo = {
    regiao: limpo(d?.recorte),
    horizonte: textoDoHorizonte(d),
    atores: semRepetir((d?.atores ?? []).map(limpo).filter(Boolean), (x) => x).join(", "),
  };
  const parceria = limpo(opcoes.parceria);
  const atores = semRepetir(r.atores.filter((a) => limpo(a.nome)), (a) => limpo(a.nome));
  const dimensoes = r.dimensoes.map(limpo).filter(Boolean);
  const sumario = [contextoDoCaso(r).map((a) => limpo(a.texto)).join(" "), limpo(r.sintese), limpo(r.conclusaoPrincipal?.texto)].filter(Boolean).slice(0, 3);

  return {
    arquivo: nomeDoArquivo(r.pergunta, hoje),
    capa: {
      titulo: limpo(r.pergunta),
      tema: dimensoes.length ? listaEmPortugues(dimensoes) : pendente("tema e dimensões do recorte"),
      regiao: grupo.regiao || regiaoDoEscopo(r.escopo) || pendente("região ou recorte espacial"),
      atores: grupo.atores || (atores.length ? atores.map((a) => limpo(a.nome)).join(", ") : pendente("atores principais, estatais e não estatais")),
      horizonte: grupo.horizonte || horizonte(r),
      natureza: limpo(r.natureza) || undefined,
      data: DATA_LONGA.format(hoje),
      origem: `Análise da Iris, versão ${r.versao}, atualizada em ${dataDoInstanteAbnt(r.atualizadoEm)}`,
      autoria: pendente("nomes dos integrantes"),
      destinatario: pendente("o órgão ou a organização que pode decidir (ex.: um ministério, uma agência, um organismo internacional)"),
      ...(parceria ? { parceria } : {}),
    },
    sumario: sumario.length ? sumario : pendente("síntese do problema, dos cenários e do que se recomenda, em até um parágrafo"),
    contexto: {
      recorte: {
        regiao: grupo.regiao || pendente("região ou recorte espacial escolhido pelo grupo"),
        horizonte: grupo.horizonte || pendente("horizonte temporal: um ano-alvo (2030) ou um intervalo (2026–2035)"),
        atores: grupo.atores || pendente("atores principais, estatais e não estatais"),
      },
      forcas: listaOu(
        r.variaveis.filter((v) => limpo(v.nome)).map((v) => ({ titulo: limpo(v.nome), texto: frases(v.porQueImporta, v.estadoAtual?.texto && `Hoje: ${v.estadoAtual.texto}`, rumoDaForca(v)) })),
        "forças e tendências que moldam o problema",
      ),
      atores: listaOu(
        atores.map((a) => ({ titulo: limpo(a.nome), texto: frases(a.papel) })),
        "atores centrais e o papel de cada um",
      ),
      incertezas: listaOu(
        r.incertezas.filter((i) => limpo(i.nome)).map((i) => ({ titulo: limpo(i.nome), texto: frases(i.pergunta, i.polos?.length === 2 ? `Pode ir para “${limpo(i.polos[0])}” ou para “${limpo(i.polos[1])}”` : undefined) })),
        "incertezas críticas (o que pode mudar o rumo)",
      ),
    },
    cenarios: cenarios(r),
    leituras: leituras(r),
    paraLer: (r.leiturasTeoricas ?? []).map((l) => TEORIAS[l.teoria].paraLer),
    precedentes: precedentes(r),
    opcoesTestadas: opcoesTestadas(r),
    foraDosCenarios: foraDosCenarios(r),
    politica: politica(r),
    implicacoes: listaOu(implicacoesGerais(r), "implicações para o Brasil e para os atores do recorte"),
    notaDasImplicacoes: notaDasImplicacoes(implicacoesGerais(r)),
    recomendacoes: pendente("recomendações do grupo: para quem, o quê e em que prazo"),
    referencias: referenciasAbnt(r.fontes),
    anexo: anexo(r, hoje),
  };
}
