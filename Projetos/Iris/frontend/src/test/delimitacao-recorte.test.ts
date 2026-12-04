import { describe, expect, it } from "vitest";
import { ANO_ATUAL, deduzirHorizonte, deduzirRegiao, lerHorizonte, textoDoHorizonte } from "../components/research/consulta/delimitacao";

const F = ANO_ATUAL + 4;

describe("lerHorizonte: um ano-alvo ou um intervalo", () => {
  it("um ano futuro", () => {
    expect(lerHorizonte(String(F))).toEqual({ fim: F });
    expect(lerHorizonte(`até ${F}`)).toEqual({ fim: F });
  });
  it("intervalo com traço, hífen ou 'a'", () => {
    expect(lerHorizonte(`${ANO_ATUAL}–${F + 5}`)).toEqual({ inicio: ANO_ATUAL, fim: F + 5 });
    expect(lerHorizonte(`${ANO_ATUAL}-${F}`)).toEqual({ inicio: ANO_ATUAL, fim: F });
    expect(lerHorizonte(`de ${ANO_ATUAL + 1} a ${F}`)).toEqual({ inicio: ANO_ATUAL + 1, fim: F });
  });
  it("recusa ano passado, intervalo invertido e texto sem ano", () => {
    expect(lerHorizonte("2020")).toBeNull();
    expect(lerHorizonte(`${F}–${ANO_ATUAL + 1}`)).toBeNull();
    expect(lerHorizonte("logo")).toBeNull();
    expect(lerHorizonte(`${ANO_ATUAL - 30}–${F}`)).toBeNull();
  });
  it("intervalo de um ano só vira ano-alvo", () => {
    expect(lerHorizonte(`${F}–${F}`)).toEqual({ fim: F });
  });
});

describe("textoDoHorizonte", () => {
  it("ano ou intervalo, com traço meia-risca", () => {
    expect(textoDoHorizonte({ ano: F })).toBe(String(F));
    expect(textoDoHorizonte({ inicio: ANO_ATUAL, ano: F })).toBe(`${ANO_ATUAL}–${F}`);
    expect(textoDoHorizonte({})).toBe("");
    expect(textoDoHorizonte(undefined)).toBe("");
  });
});

describe("sugestões tiradas da pergunta (o aluno confirma)", () => {
  it("horizonte: intervalo citado na pergunta", () => {
    expect(deduzirHorizonte(`Como o Mercosul pode mudar entre ${ANO_ATUAL} e ${F + 5}?`)).toEqual({ inicio: ANO_ATUAL, fim: F + 5 });
    expect(deduzirHorizonte(`A transição energética de ${ANO_ATUAL + 1} a ${F}`)).toEqual({ inicio: ANO_ATUAL + 1, fim: F });
  });
  it("horizonte: ano-alvo ou prazo, como antes", () => {
    expect(deduzirHorizonte(`O que pode mudar até ${F}?`)).toEqual({ fim: F });
    expect(deduzirHorizonte("na próxima década")).toEqual({ fim: ANO_ATUAL + 10 });
    expect(deduzirHorizonte("O que aconteceu em 2020?")).toBeNull();
  });
  it("região: só nomes de regiões conhecidos, escritos na pergunta", () => {
    expect(deduzirRegiao("Que futuros para a integração na América do Sul?")).toBe("América do Sul");
    expect(deduzirRegiao("A segurança no Indo-Pacífico até 2035")).toBe("Indo-Pacífico");
    expect(deduzirRegiao("O Oriente Médio depois do acordo")).toBe("Oriente Médio");
    expect(deduzirRegiao("Como a China pode mudar a ordem regional?")).toBeNull();
  });
});
