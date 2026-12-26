/** Datas em português lidas como período (utils/periodo): base da linha do tempo e da agenda de sinais. */
import { describe, expect, it } from "vitest";
import { agenda } from "../components/analysis/v3/Sinais";
import type { Sinal } from "../types/evento";
import { DIAS_DO_ANO, diaDe, lerPeriodo, lerPrazo } from "../utils/periodo";

/** O período de um mês vai sempre até o "dia 31", mesmo nos meses que não têm: o número só serve para comparar. */
const dia = (ano: number, mes: number, d: number) => diaDe(new Date(ano, mes - 1, 1)) + d - 1;

describe("lerPeriodo", () => {
  it.each([
    ["22 jul. 2026", dia(2026, 7, 22), dia(2026, 7, 22), "dia"],
    ["1º de janeiro de 2027", dia(2027, 1, 1), dia(2027, 1, 1), "dia"],
    ["2026-10-25", dia(2026, 10, 25), dia(2026, 10, 25), "dia"],
    ["05/10/2026", dia(2026, 10, 5), dia(2026, 10, 5), "dia"],
    ["10/2026", dia(2026, 10, 1), dia(2026, 10, 31), "mes"],
    ["março de 2028", dia(2028, 3, 1), dia(2028, 3, 31), "mes"],
    ["jun. a ago. 2027", dia(2027, 6, 1), dia(2027, 8, 31), "mes"],
    ["1º sem. 2027", dia(2027, 1, 1), dia(2027, 6, 31), "parte"],
    ["segundo semestre de 2027", dia(2027, 7, 1), dia(2027, 12, 31), "parte"],
    ["3º trimestre de 2029", dia(2029, 7, 1), dia(2029, 9, 31), "parte"],
    ["Fim de 2028", dia(2028, 9, 1), dia(2028, 12, 31), "parte"],
    ["2027–2028", dia(2027, 1, 1), dia(2028, 12, 31), "ano"],
    ["safra 2027/28", dia(2027, 1, 1), dia(2028, 12, 31), "ano"],
    ["2030", dia(2030, 1, 1), dia(2030, 12, 31), "ano"],
  ] as const)("%s", (texto, de, ate, grao) => expect(lerPeriodo(texto)).toEqual({ de, ate, grao }));

  it("sem ano não inventa período; com o ano guardado à parte, usa esse", () => {
    expect(lerPeriodo("Anual")).toBeNull();
    expect(lerPeriodo("a cada safra")).toBeNull();
    expect(lerPeriodo("outubro", 2028)).toEqual({ de: dia(2028, 10, 1), ate: dia(2028, 10, 31), grao: "mes" });
  });

  it("'maio' não é confundido com 'maior', nem 'mar' com 'mercado'", () => {
    expect(lerPeriodo("maior alta de 2027")?.grao).toBe("ano");
    expect(lerPeriodo("mercado de 2027")?.grao).toBe("ano");
  });

  it("um ano é sempre maior que qualquer dia do ano anterior", () => {
    expect(dia(2027, 1, 1)).toBeGreaterThan(dia(2026, 12, 31));
    expect(dia(2027, 1, 1) - dia(2026, 1, 1)).toBe(DIAS_DO_ANO);
  });
});

describe("agenda de sinais", () => {
  const sinal = (id: string, quando: string) => ({ id, quando, sinal: id }) as Sinal;

  it("'Até dezembro de 2028' entra na ordem pelo fim do prazo", () => {
    expect(lerPrazo("Até dezembro de 2028")).toEqual({ ordem: dia(2028, 12, 31), ate: dia(2028, 12, 31) });
    expect(lerPrazo("dezembro de 2028")).toEqual({ ordem: dia(2028, 12, 1), ate: dia(2028, 12, 31) });
  });

  it("em ordem de prazo; o que vale o tempo todo fica no fim; o vencido é marcado", () => {
    const itens = agenda([sinal("anual", "Anual"), sinal("ate-2028", "Até 2028"), sinal("marco", "março de 2027"), sinal("passou", "nov. 2026"), sinal("2027", "2027")], new Date(2026, 11, 26));
    expect(itens.map((x) => x.s.id)).toEqual(["passou", "2027", "marco", "ate-2028", "anual"]);
    expect(itens.filter((x) => x.vencido).map((x) => x.s.id)).toEqual(["passou"]);
  });

  it("no último dia do prazo ainda não venceu", () => {
    const [x] = agenda([sinal("a", "26 dez. 2026")], new Date(2026, 11, 26));
    expect(x.vencido).toBe(false);
  });
});
