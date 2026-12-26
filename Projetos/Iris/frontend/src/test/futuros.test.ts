/** Contas de leitura dos futuros (components/analysis/v3/futuros): o desenho, os lados, o teste das opções e as forças. */
import { describe, expect, it } from "vitest";
import { agruparForcas, influenciasDa, ladosDaIncerteza, letrasDosCenarios, montarMatriz, ordenarOpcoes, papelCurto } from "../components/analysis/v3/futuros";
import { citacaoDaEvidencia, noMeio, poloCurto } from "../components/analysis/v3/prospectiva";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import type { CenarioId } from "../types/cenario";
import type { ResultadoDeInvestigacao } from "../types/investigacao";
import motorV4 from "./motor-v4.json";

const motor = motorV4 as unknown as ResultadoDeInvestigacao;
/** A mesma análise com cada futuro noutro lugar das duas incertezas. */
function com(posicoes: Record<CenarioId, [0 | 1 | null, 0 | 1 | null]>, incertezas = 2): ResultadoDeInvestigacao {
  const [i1, i2] = motor.incertezas;
  return {
    ...motor,
    incertezas: [i1, i2].slice(0, incertezas),
    cenarios: motor.cenarios.map((c) => ({ ...c, posicao: { [i1.id]: posicoes[c.id][0], [i2.id]: posicoes[c.id][1] } })),
  };
}

describe("montarMatriz", () => {
  it("cada futuro no seu quadrante, na ordem de leitura, e o quadrante sem futuro fica vazio", () => {
    const m = montarMatriz(motor)!;
    expect(m.lugares.map((l) => [l.c.id, l.coluna.de, l.linha.de])).toEqual([
      ["A", 0, 0],
      ["C", 1, 0],
      ["B", 1, 1],
    ]);
    expect(m.vazios).toEqual([{ coluna: 0, linha: 1 }]);
  });

  it("o futuro que não depende de uma incerteza ocupa os dois lados dela", () => {
    const m = montarMatriz(com({ A: [0, 0], B: [1, 0], C: [null, 1] }))!;
    expect(m.lugares.at(-1)).toMatchObject({ coluna: { de: 0, ate: 1 }, linha: { de: 1, ate: 1 } });
    expect(m.vazios).toEqual([]);
  });

  it("dois futuros no mesmo quadrante: o desenho mentiria, então não há matriz", () => {
    expect(montarMatriz(com({ A: [0, 0], B: [0, 0], C: [1, 1] }))).toBeNull();
    expect(montarMatriz(com({ A: [0, 0], B: [0, null], C: [1, 1] }))).toBeNull();
  });

  it("com uma incerteza só, uma linha; sem incerteza, nada", () => {
    const uma = montarMatriz({ ...com({ A: [0, 0], B: [1, 0], C: [1, 0] }, 1), cenarios: com({ A: [0, 0], B: [1, 0], C: [1, 0] }, 1).cenarios.slice(0, 2) })!;
    expect(uma.y).toBeUndefined();
    expect(uma.lugares.every((l) => l.linha.de === 0 && l.linha.ate === 0)).toBe(true);
    expect(montarMatriz({ ...motor, incertezas: [] })).toBeNull();
    expect(montarMatriz({ ...motor, cenarios: [] })).toBeNull();
  });

  it("o exemplo da prévia também tem desenho", () => expect(montarMatriz(r)!.lugares).toHaveLength(3));
});

describe("quem puxa para cada lado", () => {
  const i = motor.incertezas[0];
  it("separa os lados, do mais capaz ao menos capaz, e diz o balanço em palavras", () => {
    const x = ladosDaIncerteza(
      {
        ...i,
        balanco: { lado: 1, unanime: true } as never,
        posicoes: [
          { ator: "a1", polo: 1, capacidade: "limitada", porQue: "x" },
          { ator: "a2", polo: 1, capacidade: "decisiva", porQue: "x" },
          { ator: "a3", polo: 0, capacidade: "influente", porQue: "x" },
          { ator: "a4", polo: null, capacidade: "influente", porQue: "x" },
        ] as never,
      },
      (t) => t.toLowerCase(),
    )!;
    expect(x.lados.map((l) => l.map((p) => p.ator))).toEqual([["a3"], ["a2", "a1"]]);
    expect(x.semLado.map((p) => p.ator)).toEqual(["a4"]);
    expect(x.balanco).toBe(`Pesando a capacidade de cada um, o conjunto puxa para “${i.polos[1].toLowerCase()}”.`);
  });
  it("sem folga, diz que nenhum lado vence; sem posições, não há nada a dizer", () => {
    expect(ladosDaIncerteza({ ...i, balanco: { lado: null } as never }, (t) => t)?.balanco ?? "sem posições").toMatch(/nenhum lado vence com folga|sem posições/);
    expect(ladosDaIncerteza({ ...i, posicoes: [] }, (t) => t)).toBeNull();
  });
});

describe("opções e forças", () => {
  it("as opções vão da que aguenta mais futuros para a que aguenta menos, sem mudar a análise", () => {
    const antes = r.opcoes!.map((o) => o.id);
    const embaralhadas = [...r.opcoes!].reverse();
    expect(ordenarOpcoes(embaralhadas).map((o) => o.veredito)).toEqual(["ajustavel", "condicional", "aposta"]);
    expect(r.opcoes!.map((o) => o.id)).toEqual(antes);
  });

  it("peso alto e rumo incerto decide; peso alto e rumo claro conta sempre; o resto se acompanha", () => {
    const v = (id: string, influencia: string, incerteza: string, firme = false) => ({ ...motor.variaveis[0], id, influencia, incerteza, firme }) as never;
    const g = agruparForcas([v("a", "alta", "alta"), v("b", "alta", "baixa"), v("c", "alta", "alta", true), v("d", "media", "alta")]);
    expect(g.map((x) => [x.id, x.forcas.map((f) => f.id)])).toEqual([
      ["decidem", ["a"]],
      ["contam", ["b", "c"]],
      ["acompanhar", ["d"]],
    ]);
  });

  it("análise antiga, sem essas escalas: um grupo só, sem nome", () => {
    const g = agruparForcas(motor.variaveis.map((v) => ({ ...v, influencia: undefined, incerteza: undefined }) as never));
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ id: "todas", nome: "" });
    expect(agruparForcas([])).toEqual([]);
  });

  it("as influências que saem e as que chegam", () => {
    const rel = [{ de: "a", para: "b" }, { de: "b", para: "c" }] as never;
    expect(influenciasDa("b", rel)).toEqual({ saem: [{ de: "b", para: "c" }], chegam: [{ de: "a", para: "b" }] });
    expect(influenciasDa("b", undefined)).toEqual({ saem: [], chegam: [] });
  });
});

describe("nomes e citações", () => {
  it("a referência vem do arquétipo, nunca da letra", () => {
    const c = r.cenarios.find((x) => x.arquetipo === "Continuidade")!;
    expect(papelCurto(c)).toBe("Continuidade · referência");
    expect(papelCurto({ ...c, arquetipo: "Ruptura" })).toBe("Ruptura");
    expect(letrasDosCenarios(r)).toEqual(["A", "B", "C"]);
  });

  it("no meio da frase, só a primeira letra desce, e nome de ator e sigla ficam como são", () => {
    expect(noMeio(motor, "Limitado")).toBe("limitado");
    expect(noMeio(motor, "China compra mais")).toBe("China compra mais");
    expect(noMeio(motor, "EUA e China fecham acordo")).toBe("EUA e China fecham acordo");
    expect(poloCurto("Contido: sem novas tarifas (até 2030)")).toBe("Contido");
  });

  it("no motor, cada afirmação mostra a própria citação e a página dela, e não a primeira da fonte", () => {
    const por = new Map(motor.fontes.map((f) => [f.id, f]));
    for (const e of motor.evidencias) for (const f of e.fontes) expect(citacaoDaEvidencia(motor.evidencias, e, por.get(f)!)).toEqual({ trecho: e.evidencia, pagina: e.pagina });
  });

  it("no exemplo escrito à mão, a descrição do analista vem antes da citação da fonte", () => {
    const e = r.evidencias[0];
    const f = r.fontes.find((x) => x.id === e.fontes[0])!;
    expect(citacaoDaEvidencia(r.evidencias, e, f)).toEqual({ descricao: e.evidencia, trecho: f.trecho, pagina: e.pagina ?? f.pagina });
  });
});
