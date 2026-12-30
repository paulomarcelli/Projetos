import { describe, expect, it } from "vitest";
import { deduzirAtores } from "../components/research/consulta/atores";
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

describe("atores escritos na pergunta", () => {
  it("nomes que começam ou terminam com letra acentuada, com ou sem o acento", () => {
    expect(deduzirAtores("A Índia e o Irã depois do acordo")).toEqual(["Índia", "Irã"]);
    expect(deduzirAtores("Canadá, África do Sul e Austrália")).toEqual(["Canadá", "África do Sul", "Austrália"]);
    expect(deduzirAtores("india, ira e canada")).toEqual(["Índia", "Irã", "Canadá"]);
  });
  it("o adjetivo do país conta como o país", () => {
    expect(deduzirAtores("Para onde vai a venda de soja brasileira à China até 2032?")).toEqual(["Brasil", "China"]);
    expect(deduzirAtores("As exportações chinesas e a tarifa americana")).toEqual(["China", "Estados Unidos"]);
    expect(deduzirAtores("O petróleo russo, o gás iraniano e o comprador indiano")).toEqual(["Rússia", "Irã", "Índia"]);
    expect(deduzirAtores("A indústria alemã, o vinho francês e os investidores japoneses")).toEqual(["Alemanha", "França", "Japão"]);
    expect(deduzirAtores("As relações sino-brasileiras e o eixo franco-alemão")).toEqual(["China", "Brasil", "França", "Alemanha"]);
    expect(deduzirAtores("Tropas norte-coreanas, porta-aviões norte-americano e a frota sul-coreana")).toEqual(["Coreia do Norte", "Estados Unidos", "Coreia do Sul"]);
  });
  it("todo país do mapa, com o nome mais longo primeiro", () => {
    expect(deduzirAtores("Sudão do Sul, Guiné-Bissau, Etiópia, Cuba e Quênia")).toEqual(["Sudão do Sul", "Guiné-Bissau", "Etiópia", "Cuba", "Quênia"]);
    expect(deduzirAtores("Taiwan, Vietnã e Filipinas no Mar do Sul da China")).toEqual(["Taiwan", "Vietnã", "Filipinas", "China"]);
  });
  it("organizações e grupos", () => {
    expect(deduzirAtores("O acordo Mercosul-UE, a OMC e o FMI")).toEqual(["Mercosul", "União Europeia", "OMC", "FMI"]);
    expect(deduzirAtores("Israel e o Hamas no Conselho de Segurança")).toEqual(["Israel", "Hamas", "ONU"]);
  });
  it("região, palavra comum e língua não viram país", () => {
    expect(deduzirAtores("Integração sul-americana e latino-americana na América do Sul")).toEqual([]);
    expect(deduzirAtores("A reunião de cúpula irá discutir a granada, segundo Maurício")).toEqual([]);
    expect(deduzirAtores("Os países de língua portuguesa e o texto em inglês sobre a zona franca")).toEqual([]);
    expect(deduzirAtores("O indianismo e o perueiro")).toEqual([]);
    expect(deduzirAtores("Tocar o sino, ser franco")).toEqual([]);
    expect(deduzirAtores("A Organização dos Estados Americanos")).toEqual(["OEA"]);
  });
});

describe("região escrita na pergunta", () => {
  it("nomes acentuados e regiões que levam nome de país", () => {
    expect(deduzirRegiao("Quem manda no Ártico até 2040?")).toBe("Ártico");
    expect(deduzirRegiao("A presença no Mar do Sul da China")).toBe("Mar do Sul da China");
    expect(deduzirRegiao("Golpes no Sahel e no norte da África")).toBe("Sahel");
    expect(deduzirRegiao("A economia europeia")).toBe("Europa");
  });
  it("África do Sul e União Europeia são atores, não a região", () => {
    expect(deduzirRegiao("O papel da África do Sul no BRICS")).toBeNull();
    expect(deduzirRegiao("O comércio sul-africano com a União Europeia")).toBeNull();
    expect(deduzirRegiao("O hemisfério sul")).toBeNull();
  });
});
