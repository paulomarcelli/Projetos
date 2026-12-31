/**
 * A análise enxuta (prospectiva-5) traz menos campos: sem "por que importa", sem leitura nem "não ocorreu" nos sinais, sem
 * mecanismo nas relações. A tela, a conversa e o brief só podem mostrar o que veio, sem buraco no lugar do resto.
 */
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { AnaliseDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { ExploracaoDoCenario } from "../components/analysis/v3/ExploracaoDoCenario";
import { respostaCompacta } from "../components/analysis/v3/respostaDoChat";
import { redeDaAnalise } from "../components/relations/motor/rede";
import { gerarPolicyBrief } from "../lib/policy-brief/gerar";
import { briefParaMarkdown } from "../lib/policy-brief/markdown";
import type { ResultadoDeInvestigacao } from "../types/investigacao";
import motorV5 from "./motor-v5.json";

/** Uma resposta completa do motor enxuto, gerada por tests/analise_v5.py com respostas prontas. */
const enxuta = motorV5 as unknown as ResultadoDeInvestigacao;
const RESTO = /undefined|null|NaN|\[object/;
const HOJE = new Date(2026, 11, 31);

const abrir = (r: ResultadoDeInvestigacao, cenario?: "A" | "B" | "C") =>
  render(
    <MemoryRouter initialEntries={["/x"]}>
      <ProvedorDeNotificacoes>{cenario ? <ExploracaoDoCenario r={r} id={cenario} /> : <AnaliseDaInvestigacao r={r} paradaPedida={null} area={null} />}</ProvedorDeNotificacoes>
    </MemoryRouter>,
  );

describe("análise enxuta", () => {
  it("abre inteira, e nada do que não veio vira parágrafo vazio", () => {
    for (const c of [undefined, "A", "B", "C"] as const) {
      const { container, unmount } = abrir(enxuta, c);
      const painel = container.querySelector("#painel-conteudo")!;
      expect(painel.textContent).not.toMatch(RESTO);
      const vazios = [...painel.querySelectorAll("p, li, dd, ul, ol")].filter((x) => !x.textContent!.trim() && !x.querySelector("svg, img, button"));
      expect(vazios.map((x) => x.outerHTML)).toEqual([]);
      unmount();
    }
  });

  it("o sinal aberto diz onde verificar, até quando e a que força está ligado", () => {
    const { container } = abrir(enxuta, "B");
    const sinal = container.querySelector("[data-sinal='s2']")!;
    expect(sinal).toHaveTextContent("O Brasil assina um acordo sanitário no Sudeste Asiático");
    expect(sinal).toHaveTextContent("Onde verificar: Ministério da Agricultura · Até dezembro de 2028");
    expect(sinal).toHaveTextContent("Ligado a: Abertura de novos mercados");
  });

  it("a conversa responde sobre um sinal e sobre um fator sem a leitura e sem o porquê", () => {
    const sinal = respostaCompacta(enxuta, "livre", { foco: { tipo: "sinal", rotulo: enxuta.sinais[1].sinal } });
    expect(sinal.abertura).toBe("O Brasil assina um acordo sanitário no Sudeste Asiático.");
    expect(sinal.linhas).toContain("Reforça: B");
    const fator = respostaCompacta(enxuta, "livre", { foco: { tipo: "fator", rotulo: "Venda brasileira à China" } });
    expect(fator.abertura).toBe("A China ainda leva a maior parte, com desconto.");
    expect(fator.linhas).toEqual(["Cenário A: sobe", "Cenário B: cai", "Cenário C: cai"]);
  });

  it("o brief sai inteiro, com as forças e os sinais no que a análise diz", () => {
    const b = gerarPolicyBrief(enxuta, { hoje: HOJE });
    for (const formato of ["politica", "cenarios"] as const) expect(briefParaMarkdown(b, formato)).not.toMatch(RESTO);
    expect(briefParaMarkdown(b, "politica")).toContain("Onde acompanhar: Ministério da Agricultura. Quando: Até dezembro de 2028.");
  });

  it("se a escrita das relações falhou, o mapa mostra a de hoje e os futuros ficam sem ligação", () => {
    const r = { ...enxuta, relacoes: enxuta.relacoes.map((x) => ({ ...x, cenarios: {} })) };
    const rede = redeDaAnalise(r);
    expect(rede.ligacoes).toHaveLength(3);
    expect(rede.ligacoes.every((l) => l.estados.presente && !l.estados.A && !l.estados.B && !l.estados.C)).toBe(true);
    for (const c of [undefined, "C"] as const) {
      const { container, unmount } = abrir(r, c);
      expect(container.textContent).not.toMatch(RESTO);
      unmount();
    }
  });

  it("sem o problema ou sem a relevância, a tela e o brief usam o que veio", () => {
    const { relevancia: _, ...diagnostico } = enxuta.diagnostico!;
    const r = { ...enxuta, diagnostico };
    const { container } = abrir(r);
    expect(container.querySelector("section[aria-labelledby='conjuntura']")).toHaveTextContent("O Brasil depende de um comprador que está abrindo alternativas.");
    expect(briefParaMarkdown(gerarPolicyBrief(r, { hoje: HOJE }), "politica")).toContain("O Brasil depende de um comprador que está abrindo alternativas.");
  });
});
