/** O policy brief em oito seções (formato "politica") e as leituras teóricas, precedentes e premissas-chave. */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VisaoPolicyBrief } from "../components/analysis/exportacao/VisaoPolicyBrief";
import { gerarPolicyBrief, PROBABILIDADE_EM_NUMERO } from "../lib/policy-brief/gerar";
import { briefParaMarkdown } from "../lib/policy-brief/markdown";
import { ehPendente } from "../lib/policy-brief/tipos";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import type { ResultadoDeInvestigacao } from "../types/investigacao";
import motorV4 from "./motor-v4.json";

const motor = motorV4 as unknown as ResultadoDeInvestigacao;
const HOJE = new Date(2026, 11, 22, 10, 0);
const SECOES = ["1. Resumo executivo", "2. Introdução", "3. Declaração do problema", "4. Opções de política", "5. Recomendações", "6. Estratégia de implementação", "7. Conclusão", "8. Referências"];

/** Análise do motor anterior: sem teoria, precedente, premissa-chave, opções testadas, curinga nem conferências. */
function antiga(): ResultadoDeInvestigacao {
  const a = structuredClone(r);
  for (const campo of ["leiturasTeoricas", "precedentes", "opcoes", "curinga", "conferencias"] as const) delete a[campo];
  a.cenarios.forEach((c) => delete c.premissaChave);
  return a;
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("brief em oito seções", () => {
  const b = gerarPolicyBrief(r, { hoje: HOJE });
  const md = briefParaMarkdown(b, "politica");

  it("tem as oito seções na ordem e o cabeçalho com destinatário e grupo", () => {
    const pos = [...SECOES.map((t) => `## ${t}`), "## Anexo: uso de IA e fontes"].map((t) => md.indexOf(t));
    expect(pos.every((p) => p > 0)).toBe(true);
    expect([...pos].sort((x, y) => x - y)).toEqual(pos);
    expect(md).toMatch(/\*\*Destinatário:\*\* _\[A preencher pelo grupo/);
    expect(md).toMatch(/\*\*Grupo:\*\* _\[A preencher pelo grupo/);
  });

  it("o que é decisão do grupo sai em branco: teoria escolhida, prós e contras, recomendação, etapas e conclusão", () => {
    const p = b.politica;
    for (const x of [p.objetivo, p.causas, p.teoria, p.etapas, p.barreiras, p.conclusao, b.recomendacoes]) expect(ehPendente(x)).toBe(true);
    for (const o of p.opcoes) for (const x of [o.vantagens, o.desvantagens]) expect(ehPendente(x)).toBe(true);
  });

  it("as opções postas à prova chegam com o resultado em cada cenário, da mais robusta à mais frágil; 'manter como está' é do grupo", () => {
    const [atual, ...testadas] = b.politica.opcoes;
    expect(atual.rotulo).toBe("Opção 1: manter como está");
    expect([atual.descricao, atual.nosCenarios].every(ehPendente)).toBe(true);
    expect(testadas.map((o) => o.rotulo)).toEqual([
      "Opção 2: Ampliar os compradores do agronegócio",
      "Opção 3: Negociar tarifas com os EUA setor por setor",
      "Opção 4: Aderir ao Escudo com cooperação militar",
    ]);
    for (const o of testadas) {
      expect(ehPendente(o.descricao)).toBe(false);
      expect((o.nosCenarios as { titulo: string }[]).map((x) => x.titulo.slice(0, 9))).toEqual(["Cenário A", "Cenário B", "Cenário C", "No conjun"]);
    }
    expect(md).toContain("A Iris não recomenda nenhuma.");
  });

  it("análise sem opções testadas: três opções em branco e nenhuma nota sobre a origem delas", () => {
    const p = gerarPolicyBrief(antiga(), { hoje: HOJE }).politica;
    expect(p.opcoes.map((o) => o.rotulo)).toEqual(["Opção 1: manter como está", "Opção 2", "Opção 3"]);
    for (const o of p.opcoes) for (const x of [o.descricao, o.vantagens, o.desvantagens, o.nosCenarios]) expect(ehPendente(x)).toBe(true);
    expect(p.notaDasOpcoes).toBeUndefined();
  });

  it("os futuros e os sinais da análise entram para testar e acompanhar a recomendação", () => {
    expect(ehPendente(b.politica.futuros)).toBe(false);
    expect(b.politica.futuros).toHaveLength(3);
    expect(b.politica.acompanhamento).toHaveLength(r.sinais.length);
    expect(md).toContain("Cenário C · Ruptura: Crise institucional");
  });

  it("as obras de base aparecem como leitura, fora das referências da análise", () => {
    const refs = md.slice(md.indexOf("## 8. Referências"));
    expect(md).toContain("Para ler (não são fontes desta análise)");
    expect(refs).not.toMatch(/WALTZ|KEOHANE|WENDT/);
    expect(b.referencias).toHaveLength(r.fontes.length);
  });

  it("sem número de probabilidade", () => expect(md).not.toMatch(PROBABILIDADE_EM_NUMERO));
});

describe("formato de cenários com os campos novos", () => {
  it("traz leituras, precedente com a diferença e premissa-chave", () => {
    const md = briefParaMarkdown(gerarPolicyBrief(r, { hoje: HOJE }));
    expect(md).toMatch(/### Leituras teóricas[\s\S]*Realismo[\s\S]*Institucionalismo liberal[\s\S]*Construtivismo/);
    expect(md).toMatch(/### Precedentes históricos[\s\S]*Diferente: /);
    expect(md.match(/\*\*Premissa-chave:\*\*/g)).toHaveLength(3);
  });

  it("traz as opções postas à prova, o que ficou fora dos cenários e o que a Iris conferiu", () => {
    const b = gerarPolicyBrief(r, { hoje: HOJE });
    const md = briefParaMarkdown(b);
    expect(md).toMatch(/### Opções postas à prova nos cenários\n\n- \*\*Ampliar os compradores do agronegócio\.\*\*[^\n]*Robusta com ajustes: aguenta os três futuros, com mudanças\./);
    expect(md).toMatch(/### Fora dos três cenários[\s\S]*É hipótese[\s\S]*Primeiro sinal: /);
    expect(b.anexo.conferencias.filter((x) => x.startsWith("Atenção: "))).toHaveLength(r.conferencias!.filter((x) => !x.ok).length);
    expect(b.opcoesTestadas).toHaveLength(r.opcoes!.length);
  });

  it("o tipo é dito uma vez: a nota das implicações no lugar do rótulo em cada item", () => {
    const b = gerarPolicyBrief(r, { hoje: HOJE });
    expect(b.notaDasImplicacoes).toMatch(/são inferências da análise|São inferências da análise/);
    expect(briefParaMarkdown(b)).not.toMatch(/Implicação \(inferência\)/);
  });

  it("os dois lados de cada incerteza, por extenso", () => {
    const md = briefParaMarkdown(gerarPolicyBrief(r, { hoje: HOJE }));
    for (const i of r.incertezas) expect(md).toContain(`Pode ir para “${i.polos[0]}” ou para “${i.polos[1]}”.`);
  });

  it("nenhum título termina em ponto duplo e nenhum texto tem dois pontos finais", () => {
    for (const f of ["cenarios", "politica"] as const) expect(briefParaMarkdown(gerarPolicyBrief(motor, { hoje: HOJE }), f)).not.toMatch(/[^.]\.\.(?!\.)/);
  });

  it("o resumo começa pela resposta: o aviso sobre a base usada fica nas limitações", () => {
    const b = gerarPolicyBrief(motor, { hoje: HOJE });
    expect((b.sumario as string[]).join(" ")).not.toMatch(/Base usada/);
    expect(b.anexo.limitacoes.join(" ")).toMatch(/Base usada/);
  });

  it("análise antiga: nenhum bloco novo nos dois formatos, e nada quebra", () => {
    const b = gerarPolicyBrief(antiga(), { hoje: HOJE });
    for (const f of ["cenarios", "politica"] as const) expect(briefParaMarkdown(b, f)).not.toMatch(/Leituras teóricas|Precedentes históricos|Premissa-chave|Para ler|Opções postas à prova|Fora dos três cenários|O que a Iris conferiu|undefined/);
  });
});

describe("troca de formato na visão", () => {
  it("muda as seções, guarda a escolha e mantém o que o grupo escreveu num campo comum", async () => {
    const u = userEvent.setup();
    const { unmount } = render(<VisaoPolicyBrief r={r} hoje={HOJE} aoFechar={() => {}} />);
    const d = screen.getByRole("dialog");
    const rec = within(d).getByRole("textbox", { name: /^Recomendações/ });
    rec.textContent = "Criar um comitê";
    fireEvent.input(rec);
    await u.selectOptions(within(d).getByRole("combobox", { name: "Formato" }), "politica");
    for (const t of SECOES) expect(within(d).getByRole("heading", { level: 2, name: t })).toBeInTheDocument();
    expect(within(d).queryByRole("heading", { name: "Contrafactuais (cenários)" })).toBeNull();
    expect(within(d).getByRole("textbox", { name: /^Recomendações/ })).toHaveTextContent("Criar um comitê");

    const vantagens = within(d).getByRole("textbox", { name: /^Vantagens da opção 1/ });
    vantagens.textContent = "Resolve a causa";
    fireEvent.input(vantagens);
    let texto = "";
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      void (blob as Blob).text().then((t) => (texto = t));
      return "blob:x";
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    fireEvent.click(within(d).getByRole("button", { name: /Baixar \.md/ }));
    await waitFor(() => {
      expect(texto).toMatch(/## 5\. Recomendações\n\n- Criar um comitê/);
      expect(texto).toMatch(/### Opção 1: manter como está\n[\s\S]*?\*\*Vantagens\*\*\n\n- Resolve a causa/);
    });
    unmount();
    render(<VisaoPolicyBrief r={r} hoje={HOJE} aoFechar={() => {}} />);
    expect(screen.getByRole("combobox", { name: "Formato" })).toHaveValue("politica");
  });
});
