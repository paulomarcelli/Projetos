import { describe, expect, it } from "vitest";
import { autorAbnt, dataAbnt, referenciaAbnt, referenciasAbnt, textoDaReferencia } from "../lib/policy-brief/abnt";
import type { Fonte } from "../types/fonte";

const base: Fonte = {
  id: "f1",
  titulo: "Acordo comercial entra em vigor provisório",
  veiculo: "Agência Exemplo",
  data: "2026-03-14",
  url: "https://exemplo.org/acordo",
  natureza: "secundaria",
  genero: "Reportagem",
  conferencia: "conferido",
};

describe("dataAbnt", () => {
  it("dia, mês abreviado e ano", () => {
    expect(dataAbnt("2026-03-14")).toBe("14 mar. 2026");
    expect(dataAbnt("2025-07-01")).toBe("1 jul. 2025");
  });
  it("maio não é abreviado", () => {
    expect(dataAbnt("2026-05-27")).toBe("27 maio 2026");
  });
  it("só mês e ano, ou só ano", () => {
    expect(dataAbnt("2026-10")).toBe("out. 2026");
    expect(dataAbnt("2026")).toBe("2026");
  });
  it("data ilegível vira [s. d.]", () => {
    expect(dataAbnt("")).toBe("[s. d.]");
    expect(dataAbnt("ontem")).toBe("[s. d.]");
  });
});

describe("autorAbnt", () => {
  it("pessoa: SOBRENOME, Prenome", () => {
    expect(autorAbnt("Ana Maria Souza")).toBe("SOUZA, Ana Maria");
  });
  it("várias pessoas, separadas por ponto e vírgula", () => {
    expect(autorAbnt("Ana Souza; Bruno Lima")).toBe("SOUZA, Ana; LIMA, Bruno");
    expect(autorAbnt("Ana Souza e Bruno Lima")).toBe("SOUZA, Ana; LIMA, Bruno");
  });
  it("instituição: nome inteiro em maiúsculas", () => {
    expect(autorAbnt("Tribunal Regional Eleitoral de São Paulo")).toBe("TRIBUNAL REGIONAL ELEITORAL DE SÃO PAULO");
    expect(autorAbnt("Ministério das Relações Exteriores")).toBe("MINISTÉRIO DAS RELAÇÕES EXTERIORES");
  });
  it("nome de uma palavra só", () => {
    expect(autorAbnt("Reuters")).toBe("REUTERS");
  });
});

describe("referenciaAbnt", () => {
  it("sem autor: a entrada começa pela primeira palavra do título em maiúsculas; o veículo leva o destaque", () => {
    const ref = referenciaAbnt(base);
    expect(textoDaReferencia(ref)).toBe(
      "ACORDO comercial entra em vigor provisório. Agência Exemplo, 14 mar. 2026. Disponível em: https://exemplo.org/acordo. Acesso em: [a preencher pelo grupo].",
    );
    expect(ref.destaque).toBe("Agência Exemplo");
  });

  it("com autor pessoa", () => {
    const ref = referenciaAbnt({ ...base, autor: "Carla Dias" });
    expect(textoDaReferencia(ref)).toMatch(/^DIAS, Carla\. Acordo comercial entra em vigor provisório\. Agência Exemplo, 14 mar\. 2026\. Disponível em: /);
  });

  it("data de acesso quando informada", () => {
    const ref = referenciaAbnt(base, { acesso: new Date(2026, 11, 4) });
    expect(textoDaReferencia(ref)).toMatch(/Acesso em: 4 dez\. 2026\.$/);
  });

  it("título que já termina em pontuação não ganha ponto duplicado", () => {
    const ref = referenciaAbnt({ ...base, titulo: "O que muda com o acordo?" });
    expect(textoDaReferencia(ref)).toMatch(/^O QUE muda com o acordo\? Agência Exemplo/);
  });

  it("título entre aspas: a primeira palavra em maiúsculas mesmo com a aspa", () => {
    const ref = referenciaAbnt({ ...base, titulo: "\"Tesouraço\": o que prevê a cartilha" });
    expect(textoDaReferencia(ref)).toMatch(/^"TESOURAÇO": o que prevê a cartilha\. /);
  });

  it("sem URL: sem 'Disponível em' nem 'Acesso em'", () => {
    const ref = referenciaAbnt({ ...base, url: "" });
    expect(textoDaReferencia(ref)).toBe("ACORDO comercial entra em vigor provisório. Agência Exemplo, 14 mar. 2026.");
  });

  it("sem veículo (documento enviado por alguém): sem vírgula solta, e com autor o título leva o destaque", () => {
    const doc = { ...base, veiculo: "", url: "" };
    expect(textoDaReferencia(referenciaAbnt(doc))).toBe("ACORDO comercial entra em vigor provisório. 14 mar. 2026.");
    const r = referenciaAbnt({ ...doc, autor: "Ana Maria Souza", titulo: "Para onde vai a soja?" });
    expect(textoDaReferencia(r)).toBe("SOUZA, Ana Maria. Para onde vai a soja? 14 mar. 2026.");
    expect(r.destaque).toBe("Para onde vai a soja?");
    expect(textoDaReferencia(referenciaAbnt({ ...doc, autor: "Ana Maria Souza" }))).toBe("SOUZA, Ana Maria. Acordo comercial entra em vigor provisório. 14 mar. 2026.");
  });
  it("referência ilustrativa fica marcada", () => {
    expect(textoDaReferencia(referenciaAbnt({ ...base, demonstrativa: true }))).toMatch(/\[Referência ilustrativa\]\.$/);
  });
});

describe("referenciasAbnt", () => {
  it("em ordem alfabética, sem repetir a mesma fonte", () => {
    const lista = referenciasAbnt([
      { ...base, id: "b", titulo: "Zebra no título" },
      { ...base, id: "a", autor: "Ana Souza" },
      { ...base, id: "b", titulo: "Zebra no título" },
    ]);
    expect(lista.map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("a ordem alfabética ignora aspas e sinais no começo", () => {
    const lista = referenciasAbnt([
      { ...base, id: "aspas", titulo: "\"Tesouraço\": o que prevê" },
      { ...base, id: "acordo" },
    ]);
    expect(lista.map((r) => r.id)).toEqual(["acordo", "aspas"]);
  });
});
