/**
 * A linha do tempo sem desenho (tempo.ts): o que já aconteceu de um lado, o que cada futuro projeta do outro, em ordem,
 * sem inventar data e sem número de probabilidade.
 */
import { describe, expect, it } from "vitest";
import { dataDeHoje, lerData, montarTempo, resumoDoTempo } from "../components/tempo/tempo";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import type { EventoTempo } from "../types/evento";

const HOJE = new Date(2026, 11, 25);
const t = montarTempo(r, HOJE);
const evento = (x: Partial<EventoTempo>): EventoTempo => ({ id: "x", data: "2027", ano: 2027, categoria: "projetado", texto: "Algo.", atores: [], ...x });

describe("ler a data", () => {
  it("tira o ano do rótulo e guarda a ordem dentro dele", () => {
    expect(lerData("22 jul. 2026", 2026)).toEqual({ ordem: 6 * 31 + 22, noAno: "22 jul." });
    expect(lerData("1º maio 2026", 2026)).toEqual({ ordem: 4 * 31 + 1, noAno: "1º maio" });
    expect(lerData("março de 2028", 2028).noAno).toBe("março");
    expect(lerData("15/03/2027", 2027)).toEqual({ ordem: 2 * 31 + 15, noAno: "15/03" });
    expect(lerData("1º sem. 2027", 2027).noAno).toBe("1º sem.");
  });
  it("não inventa mês: só com o ano, fica no fim dele e sem rótulo", () => {
    expect(lerData("2027", 2027)).toEqual({ ordem: 372, noAno: "" });
    expect(lerData("1º sem. 2027", 2027).ordem).toBeLessThan(lerData("2º sem. 2027", 2027).ordem);
    expect(lerData("2º sem. 2027", 2027).ordem).toBeLessThan(lerData("2027", 2027).ordem);
  });
  it("palavra parecida com mês não vira mês", () => expect(lerData("durante o mandato, 2027", 2027).ordem).toBe(372));
});

describe("montar", () => {
  it("o passado traz os fatos em ordem e termina na premissa da análise", () => {
    const fatos = r.linhaDoTempo.filter((e) => e.categoria === "observado");
    expect(t.passado.filter((m) => m.especie === "fato")).toHaveLength(fatos.length);
    const datas = t.passado.filter((m) => m.especie === "fato").map((m) => m.ano * 400 + m.ordem);
    expect(datas).toEqual([...datas].sort((a, b) => a - b));
    expect(t.passado.at(-1)).toMatchObject({ id: "t-divergencia", especie: "premissa" });
  });

  it("cada ano do futuro é uma coluna, com o calendário separado do que é de cada cenário", () => {
    expect(t.colunas.map((c) => c.ano)).toEqual([2027, 2028, 2029, 2030]);
    const c28 = t.colunas[1];
    expect(c28.calendario.map((m) => m.noAno)).toEqual(["out.", "nov."]);
    expect(c28.cenarios.B.map((m) => m.id)).toEqual(["t-b-soja", "t-b-ue"]);
    expect(c28.cenarios.B[0].especie).toBe("condicional");
    // nada se perde e nada aparece duas vezes
    const todos = [...t.passado, ...t.colunas.flatMap((c) => [...c.calendario, ...Object.values(c.cenarios).flat()])].map((m) => m.id);
    expect([...todos].sort()).toEqual(r.linhaDoTempo.map((e) => e.id).sort());
  });

  it("o que vale para os três cenários é escrito uma vez só", () => {
    const x = montarTempo({ ...r, linhaDoTempo: [evento({ cenarios: ["A", "B", "C"] })] }, HOJE);
    expect(x.colunas[0].calendario).toHaveLength(1);
    expect(Object.values(x.colunas[0].cenarios).flat()).toHaveLength(0);
  });

  it("dentro do ano, o que tem mês vem antes do que só tem o ano", () => {
    const x = montarTempo({ ...r, linhaDoTempo: [evento({ id: "1", cenarios: ["A"] }), evento({ id: "2", data: "ago. 2027", cenarios: ["A"] }), evento({ id: "3", data: "mar. 2027", cenarios: ["A"] })] }, HOJE);
    expect(x.colunas[0].cenarios.A.map((m) => m.id)).toEqual(["3", "2", "1"]);
  });

  it("sabe onde hoje cai: antes, no meio ou depois das projeções", () => {
    expect(t.hoje).toEqual({ onde: "antes" });
    const meio = montarTempo(r, new Date(2028, 6, 1));
    expect(meio.hoje).toMatchObject({ onde: "dentro", ano: 2028 });
    expect(meio.colunas.map((c) => c.passou)).toEqual([true, false, false, false]);
    expect(montarTempo(r, new Date(2032, 0, 1)).hoje).toEqual({ onde: "depois" });
  });

  it("análise sem fatos ou sem cenários continua de pé", () => {
    const so = montarTempo({ ...r, linhaDoTempo: r.linhaDoTempo.filter((e) => e.cenarios) }, HOJE);
    expect(so.passado).toEqual([]);
    expect(resumoDoTempo(so)).toBe("3 futuros possíveis até 2030, com 2 pontos de virada.");
    const nada = montarTempo({ ...r, linhaDoTempo: [], cenarios: [] }, HOJE);
    expect(nada.colunas).toEqual([]);
    expect(resumoDoTempo(nada)).toBe("");
  });
});

describe("as palavras", () => {
  it("o resumo conta fatos, futuros e viradas, sem porcentagem", () => {
    expect(resumoDoTempo(t)).toBe("9 fatos levam até hoje. Daqui, 3 futuros possíveis até 2030, com 3 pontos de virada.");
    expect(resumoDoTempo(t)).not.toMatch(/%/);
    expect(dataDeHoje(HOJE)).toBe("25 dez. 2026");
  });
});
