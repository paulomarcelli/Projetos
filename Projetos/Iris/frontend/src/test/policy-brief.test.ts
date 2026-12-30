import { describe, expect, it } from "vitest";
import { gerarPolicyBrief, nomeDoArquivo, PROBABILIDADE_EM_NUMERO } from "../lib/policy-brief/gerar";
import { briefParaMarkdown } from "../lib/policy-brief/markdown";
import { A_PREENCHER, ehPendente, type Item } from "../lib/policy-brief/tipos";
import { INVESTIGACAO_EXEMPLO } from "../previa/investigacao-exemplo";
import type { ResultadoDeInvestigacao } from "../types/investigacao";

const HOJE = new Date(2026, 11, 4, 10, 0);
const copia = (): ResultadoDeInvestigacao => structuredClone(INVESTIGACAO_EXEMPLO);
const lista = (x: unknown) => {
  if (ehPendente(x)) throw new Error("esperava lista, veio pendente");
  return x as Item[];
};

/** Análise sem nada além do obrigatório: tudo o que falta tem de virar campo "a preencher". */
function analiseVazia(): ResultadoDeInvestigacao {
  return {
    ...copia(),
    sintese: "",
    manchete: undefined,
    avisoDeContexto: { tipo: "fato", texto: "" },
    escopo: "",
    dimensoes: [],
    atores: [],
    variaveis: [],
    incertezas: [],
    cenarios: [],
    sinais: [],
    evidencias: [],
    fontes: [],
    diagnostico: undefined,
    riscos: undefined,
    oportunidades: undefined,
    impactoGeopolitico: undefined,
    limitacoes: [],
    metodos: [],
  };
}

describe("gerarPolicyBrief · capa", () => {
  const b = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE });

  it("título é a pergunta delimitada; recorte, horizonte e data saem da análise", () => {
    expect(b.capa.titulo).toBe(INVESTIGACAO_EXEMPLO.pergunta);
    expect(b.capa.regiao).toBe(INVESTIGACAO_EXEMPLO.escopo);
    expect(b.capa.tema).toBe("Diplomacia, Comércio, Segurança e Instituições");
    expect(b.capa.atores).toContain("China");
    expect(b.capa.atores).toContain("Supremo Tribunal Federal");
    expect(b.capa.horizonte).toBe("2027–2030");
    expect(b.capa.data).toBe("4 de dezembro de 2026");
    expect(b.capa.origem).toBe("Análise da Iris, versão 3, atualizada em 25 dez. 2026");
  });

  it("a região da capa é só a região: os atores do escopo ficam na linha deles, e sem região o grupo preenche", () => {
    const regiao = (escopo: string) => gerarPolicyBrief({ ...INVESTIGACAO_EXEMPLO, escopo }, { hoje: HOJE }).capa.regiao;
    expect(regiao("América do Sul · atores: Brasil, China")).toBe("América do Sul");
    for (const sem of ["atores: Brasil, China", "Não delimitado · atores: Brasil, China", "Não delimitado", ""]) expect(regiao(sem)).toMatchObject({ pendente: true, dica: expect.stringContaining("região") });
  });

  it("a data da análise é a do fuso de quem lê, e não a de Londres", () => {
    const instante = "2026-12-29T22:55:26-03:00";
    const d = new Date(instante);
    expect(gerarPolicyBrief({ ...INVESTIGACAO_EXEMPLO, atualizadoEm: instante }, { hoje: HOJE }).capa.origem).toContain(`atualizada em ${d.getDate()} dez. 2026`);
  });

  it("autoria fica vazia, para o grupo", () => {
    expect(ehPendente(b.capa.autoria)).toBe(true);
  });

  it("atores sem repetição (o exemplo tem o Mercosul como ator e como bloco)", () => {
    const nomes = String(b.capa.atores).split(", ");
    expect(new Set(nomes).size).toBe(nomes.length);
  });

  it("nome do arquivo: policy-brief, a pergunta curta e a data", () => {
    expect(b.arquivo).toMatch(/^policy-brief-o-que-aconteceria-se-[a-z0-9-]+-2026-12-04$/);
    expect(b.arquivo.length).toBeLessThanOrEqual(80);
    expect(nomeDoArquivo("Ação & Reação: o que vem?", HOJE)).toBe("policy-brief-acao-reacao-o-que-vem-2026-12-04");
  });
});

describe("gerarPolicyBrief · conteúdo", () => {
  const b = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE });

  it("sumário executivo curto, tirado da análise", () => {
    const s = b.sumario as string[];
    expect(s).toContain(INVESTIGACAO_EXEMPLO.sintese);
    expect(s.length).toBeLessThanOrEqual(3);
  });

  it("contexto: forças (variáveis), atores e incertezas que a análise já tem", () => {
    expect(lista(b.contexto.forcas)).toHaveLength(INVESTIGACAO_EXEMPLO.variaveis.length);
    expect(lista(b.contexto.incertezas).map((i) => i.titulo)).toContain("Profundidade do alinhamento com os EUA");
    expect(lista(b.contexto.atores).some((a) => a.titulo === "China")).toBe(true);
  });

  it("três cenários na ordem continuidade, transformação, ruptura, com a letra do dado", () => {
    expect(b.cenarios.map((c) => `${c.id}:${c.arquetipo}`)).toEqual(["A:Continuidade", "B:Transformação", "C:Ruptura"]);
    expect(b.cenarios[0].nome).toBe("Pragmatismo alinhado");
  });

  it("cada cenário traz narrativa, sinais a observar e implicações", () => {
    const a = b.cenarios[0];
    expect(a.narrativa as string[]).toContain(INVESTIGACAO_EXEMPLO.cenarios[0].sintese);
    expect(lista(a.sinais).map((s) => s.titulo)).toContain("Redução das sobretaxas americanas nos primeiros 100 dias");
    expect(lista(a.implicacoes).some((i) => i.titulo === "Estados Unidos")).toBe(true);
  });

  it("a letra segue o dado, não a posição: continuidade marcada como C continua C", () => {
    const r = copia();
    r.cenarios = r.cenarios.map((c) => ({ ...c, id: c.arquetipo === "Continuidade" ? "C" : c.arquetipo === "Ruptura" ? "A" : c.id }));
    expect(gerarPolicyBrief(r, { hoje: HOJE }).cenarios.map((c) => `${c.id}:${c.arquetipo}`)).toEqual(["C:Continuidade", "B:Transformação", "A:Ruptura"]);
  });

  it("implicações da análise; recomendações, que a análise não traz, ficam para o grupo", () => {
    expect(lista(b.implicacoes).length).toBeGreaterThan(0);
    expect(ehPendente(b.recomendacoes)).toBe(true);
  });

  it("riscos e oportunidades, quando existem, entram nas implicações", () => {
    const r = copia();
    r.riscos = [{ texto: "Retaliação comercial", tipo: "hipotese" }];
    r.oportunidades = [{ texto: "Novos mercados", tipo: "inferencia" }];
    const titulos = lista(gerarPolicyBrief(r, { hoje: HOJE }).implicacoes).map((i) => `${i.titulo}: ${i.texto}`);
    expect(titulos).toContain("Risco: Retaliação comercial");
    expect(titulos).toContain("Oportunidade: Novos mercados");
  });

  it("referências em ABNT, uma por fonte", () => {
    expect(b.referencias).toHaveLength(INVESTIGACAO_EXEMPLO.fontes.length);
  });

  it("anexo de uso de IA: declara a Iris, lista as fontes e deixa espaço para o que o grupo validou", () => {
    expect(b.anexo.declaracao.join(" ")).toMatch(/Iris/);
    expect(b.anexo.fontes).toHaveLength(INVESTIGACAO_EXEMPLO.fontes.length);
    expect(b.anexo.fontes.some((f) => f.conferencia.startsWith("não conferida"))).toBe(true);
    expect(b.anexo.validacao.length).toBeGreaterThanOrEqual(3);
    expect(b.anexo.validacao.every((v) => ehPendente(v.campo))).toBe(true);
  });
});

describe("plausibilidade só em palavras", () => {
  it("sem plausibilidade na análise: campo para o grupo, sem estimar nada", () => {
    const b = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE });
    expect(b.cenarios.every((c) => ehPendente(c.plausibilidade))).toBe(true);
  });

  it("com plausibilidade em palavras: o nível e a justificativa", () => {
    const r = copia();
    r.cenarios[0].plausibilidade = { nivel: "moderada a alta", justificativa: "As duas tendências que o sustentam já estão em curso." };
    expect(gerarPolicyBrief(r, { hoje: HOJE }).cenarios[0].plausibilidade).toBe("Moderada a alta. As duas tendências que o sustentam já estão em curso.");
  });

  it("número na justificativa ou estimativa numérica nunca chegam ao texto", () => {
    const r = copia();
    r.cenarios[0].plausibilidade = { nivel: "moderada", justificativa: "Cerca de 35% de chance, segundo o painel." };
    r.cenarios[1].estimativa = { valor: "40%", metodo: "painel", limitacoes: "poucos especialistas" };
    r.cenarios[2].plausibilidade = { nivel: "baixa", justificativa: "Probabilidade de 0,2 no modelo." };
    const b = gerarPolicyBrief(r, { hoje: HOJE });
    expect(b.cenarios[0].plausibilidade).toBe("Moderada.");
    expect(b.cenarios[2].plausibilidade).toBe("Baixa.");
    const md = briefParaMarkdown(b);
    expect(md).not.toMatch(/35%|40%|0,2/);
    expect(md).not.toMatch(PROBABILIDADE_EM_NUMERO);
  });

  it("o brief inteiro do exemplo não tem número de probabilidade", () => {
    const md = briefParaMarkdown(gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE }));
    expect(md).not.toMatch(PROBABILIDADE_EM_NUMERO);
    for (const c of gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE }).cenarios) {
      const bloco = md.slice(md.indexOf(`### Cenário ${c.id}`));
      expect(bloco.slice(0, bloco.indexOf("**Plausibilidade"))).not.toMatch(/\d+([.,]\d+)?\s*%/);
    }
  });

  it("o detector pega as formas comuns e deixa passar fato com porcentagem", () => {
    for (const t of ["35% de chance", "probabilidade de 40%", "chance de 1 em 3", "plausibilidade: 0,7", "probabilidade estimada em 30 por cento"]) expect(t).toMatch(PROBABILIDADE_EM_NUMERO);
    expect("Lula teve 51,79% dos votos válidos").not.toMatch(PROBABILIDADE_EM_NUMERO);
  });
});

describe("campos a preencher quando falta dado", () => {
  const b = gerarPolicyBrief(analiseVazia(), { hoje: HOJE });

  it("capa sem recorte nem atores", () => {
    expect(ehPendente(b.capa.tema)).toBe(true);
    expect(ehPendente(b.capa.regiao)).toBe(true);
    expect(ehPendente(b.capa.atores)).toBe(true);
  });

  it("sumário, contexto, implicações e recomendações viram campos do grupo", () => {
    expect(ehPendente(b.sumario)).toBe(true);
    expect(ehPendente(b.contexto.forcas)).toBe(true);
    expect(ehPendente(b.contexto.atores)).toBe(true);
    expect(ehPendente(b.contexto.incertezas)).toBe(true);
    expect(ehPendente(b.implicacoes)).toBe(true);
    expect(ehPendente(b.recomendacoes)).toBe(true);
  });

  it("os três cenários continuam no documento, vazios e com a letra do arquétipo", () => {
    expect(b.cenarios.map((c) => `${c.id}:${c.arquetipo}`)).toEqual(["A:Continuidade", "B:Transformação", "C:Ruptura"]);
    for (const c of b.cenarios) {
      expect(c.nome).toBeUndefined();
      expect(ehPendente(c.narrativa)).toBe(true);
      expect(ehPendente(c.sinais)).toBe(true);
      expect(ehPendente(c.implicacoes)).toBe(true);
    }
  });

  it("só o cenário que falta fica vazio", () => {
    const r = copia();
    r.cenarios = r.cenarios.filter((c) => c.arquetipo !== "Ruptura");
    const cs = gerarPolicyBrief(r, { hoje: HOJE }).cenarios;
    expect(ehPendente(cs[0].narrativa)).toBe(false);
    expect(cs[2].id).toBe("C");
    expect(ehPendente(cs[2].narrativa)).toBe(true);
  });

  it("cenário sem sinais nem consequências: sinais e implicações para o grupo", () => {
    const r = copia();
    r.cenarios[0] = { ...r.cenarios[0], indicadores: [], gatilhos: [], consequencias: [], impacto: "" };
    r.sinais = r.sinais.map((s) => ({ ...s, favorece: s.favorece.filter((x) => x !== "A") }));
    const a = gerarPolicyBrief(r, { hoje: HOJE }).cenarios[0];
    expect(ehPendente(a.sinais)).toBe(true);
    expect(ehPendente(a.implicacoes)).toBe(true);
  });

  it("o markdown mostra cada pendência com o rótulo do grupo", () => {
    const md = briefParaMarkdown(b);
    const vezes = md.split(A_PREENCHER).length - 1;
    expect(vezes).toBeGreaterThanOrEqual(15);
    expect(md).toMatch(/## Fundamentos e referências[\s\S]*A preencher pelo grupo: a análise não trouxe fontes/);
  });
});

describe("briefParaMarkdown", () => {
  it("documento sem veículo não deixa parênteses nem negrito vazios", () => {
    const r = copia();
    r.fontes[0] = { ...r.fontes[0], titulo: "nota-do-porto", veiculo: "", autor: undefined };
    const texto = briefParaMarkdown(gerarPolicyBrief(r, { hoje: HOJE }));
    expect(texto).not.toContain("()");
    expect(texto).not.toContain("****");
    expect(texto).toMatch(/- nota\\?-do\\?-porto: /);
  });
  const md = briefParaMarkdown(gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE }));

  it("tem as seções do formato, na ordem", () => {
    const ordem = ["# ", "## Sumário executivo", "## Análise de conjuntura", "## Atores", "## Contrafactuais (cenários)", "## Implicações e recomendações", "## Fundamentos e referências", "## Anexo: uso de IA e fontes"];
    const pos = ordem.map((t) => md.indexOf(t));
    expect(pos.every((p) => p >= 0)).toBe(true);
    expect([...pos].sort((x, y) => x - y)).toEqual(pos);
  });

  it("cenários com letra e arquétipo; referência com o veículo em negrito", () => {
    expect(md).toContain("### Cenário A · Continuidade: Pragmatismo alinhado");
    expect(md).toContain("### Cenário C · Ruptura: Crise institucional");
    expect(md).toMatch(/\*\*Poder360\*\*, 13 jan\. 2026\. Disponível em: /);
    expect(md).toContain("**Autoria:** _[A preencher pelo grupo: nomes dos integrantes]_");
  });
});

describe("delimitação do grupo (horizonte, região, atores principais)", () => {
  const delimitacao = { recorte: "América do Sul", atores: ["Brasil", "Movimentos sociais"], inicio: 2026, ano: 2035 };

  it("vai para a capa", () => {
    const b = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE, delimitacao });
    expect(b.capa.regiao).toBe("América do Sul");
    expect(b.capa.atores).toBe("Brasil, Movimentos sociais");
    expect(b.capa.horizonte).toBe("2026–2035");
  });

  it("vai para a análise de conjuntura, como recorte definido pelo grupo", () => {
    const r = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE, delimitacao }).contexto.recorte;
    expect(r).toEqual({ regiao: "América do Sul", horizonte: "2026–2035", atores: "Brasil, Movimentos sociais" });
  });

  it("campo vazio na delimitação sai como a preencher pelo grupo; a capa usa o que a análise tem", () => {
    const b = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE, delimitacao: { recorte: "Brasil" } });
    expect(b.contexto.recorte.regiao).toBe("Brasil");
    expect(ehPendente(b.contexto.recorte.horizonte)).toBe(true);
    expect(ehPendente(b.contexto.recorte.atores)).toBe(true);
    expect(b.capa.horizonte).toBe("2027–2030");
    const sem = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE });
    expect(Object.values(sem.contexto.recorte).every(ehPendente)).toBe(true);
  });

  it("sem delimitação nem dado na análise: a capa também fica para o grupo", () => {
    const b = gerarPolicyBrief(analiseVazia(), { hoje: HOJE, delimitacao: {} });
    expect(ehPendente(b.capa.regiao)).toBe(true);
    expect(ehPendente(b.capa.atores)).toBe(true);
  });

  it("o markdown traz o recorte do grupo na análise de conjuntura", () => {
    const md = briefParaMarkdown(gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE, delimitacao: { recorte: "Brasil" } }));
    expect(md).toMatch(/## Análise de conjuntura\n\n### Recorte definido pelo grupo\n\n- \*\*Região ou recorte espacial:\*\* Brasil\n- \*\*Horizonte temporal:\*\* _\[A preencher pelo grupo/);
  });
});

describe("Em parceria com… (desligado por padrão)", () => {
  it("não aparece sem o texto", () => {
    const b = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE });
    expect(b.capa.parceria).toBeUndefined();
    expect(briefParaMarkdown(b)).not.toMatch(/parceria/i);
  });
  it("com o texto, entra na capa, só como texto", () => {
    const b = gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE, parceria: "  Laboratório Exemplo  " });
    expect(b.capa.parceria).toBe("Laboratório Exemplo");
    expect(briefParaMarkdown(b)).toContain("**Em parceria com:** Laboratório Exemplo");
    expect(gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE, parceria: "   " }).capa.parceria).toBeUndefined();
  });
});

describe("vocabulário de RI no documento", () => {
  it("seções com os nomes do brief", () => {
    const md = briefParaMarkdown(gerarPolicyBrief(INVESTIGACAO_EXEMPLO, { hoje: HOJE }));
    expect(md).toContain("## Contrafactuais (cenários)");
    expect(md).toContain("## Análise de conjuntura");
    expect(md).toContain("## Atores");
    expect(md).not.toContain("## Contexto e recorte");
    expect(md).not.toContain("## Cenários (contrafactuais)");
  });
});
