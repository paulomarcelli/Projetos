/**
 * A rede do mapa de relações (rede.ts): a análise e a base viram uma rede só, com o estado de cada ligação hoje, em A,
 * em B e em C. Palavras no lugar de números, nada inventado e todo ator com relação no mapa.
 */
import { describe, expect, it } from "vitest";
import contornos from "../components/relations/geo/contornos.json";
import { organizacaoPeloNome } from "../components/relations/geo/organizacoes";
import { confiancaPelasFontes, dataCurta, infoDoPais, recortarPorPeriodo } from "../components/relations/motor/dados";
import { anosDaRede, grauDoTraco, ligacoesDaVista, noRecorte, nomeDoPar, ordenar, paresRepetidos, redeDaAnalise, resumoDaVista, rotuloCompleto, rotuloDaLigacao, VISTAS } from "../components/relations/motor/rede";
import { relacoesDeHojeDoExemplo } from "../previa/grafoDeExemplo";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { consultaDoPeriodo } from "../services/grafo";
import type { Ator } from "../types/ator";
import type { RelacaoEntrePaises } from "../types/grafo";

const PALAVRAS = ["baixa", "moderada", "alta"];
const base = relacoesDeHojeDoExemplo(r);
const rede = redeDaAnalise(r, base);
const no = (id: string) => rede.nos.find((n) => n.id === id)!;
const daBase = (x: Partial<RelacaoEntrePaises>): RelacaoEntrePaises => ({ origem: "BRA", destino: "USA", tipo: "cooperacao", intensidade: "baixa", direcao: "bidirecional", confianca: "baixa", evidencias: ["x1"], cenario: "presente", fontes: [], ...x });

describe("nomes dos países", () => {
  it("em português do Brasil, do jeito que se escreve num rótulo", () => {
    const nomes = { IRN: "Irã", VNM: "Vietnã", TWN: "Taiwan", POL: "Polônia", ROU: "Romênia", KEN: "Quênia", YEM: "Iêmen", CZE: "Tchéquia", GRL: "Groenlândia", NLD: "Países Baixos", PSE: "Palestina", HKG: "Hong Kong", MMR: "Mianmar", COD: "República Democrática do Congo", XKX: "Kosovo" };
    for (const [iso, nome] of Object.entries(nomes)) expect(infoDoPais(iso)?.nome, iso).toBe(nome);
    expect(infoDoPais("USA")).toMatchObject({ nome: "Estados Unidos", curto: "EUA" });
  });
});

describe("o que a base manda (contrato de GET /graph/countries)", () => {
  it("só pares de países com fonte, em ISO alfa-3, com intensidade e confiança em palavras", () => {
    expect(base.length).toBeGreaterThan(0);
    const desenhados = new Set((contornos as { paises: { id: string }[] }).paises.map((p) => p.id));
    for (const x of base) {
      expect(x.origem).toMatch(/^[A-Z]{3}$/);
      expect(x.destino).toMatch(/^[A-Z]{3}$/);
      expect(x.origem).not.toBe(x.destino);
      expect(PALAVRAS).toContain(x.intensidade);
      expect(PALAVRAS).toContain(x.confianca);
      expect(x.fontes?.length).toBeGreaterThan(0);
      for (const i of [x.origem, x.destino]) expect(desenhados.has(infoDoPais(i)!.isoNum)).toBe(true);
    }
  });

  it("o período recorta pelas datas das fontes e vira consulta da API", () => {
    const de2025 = recortarPorPeriodo(base, { desde: 2025, ate: 2025 });
    expect(de2025).toHaveLength(1);
    expect(de2025[0].fontes!.every((f) => f.data.startsWith("2025"))).toBe(true);
    expect(consultaDoPeriodo({ desde: 2025, ate: 2025 })).toBe("?desde=2025-01-01T00%3A00%3A00Z&ate=2025-12-31T23%3A59%3A59Z");
    expect(consultaDoPeriodo(null)).toBe("");
  });

  it("confiança segue a regra do backend e a data sai em português", () => {
    expect(confiancaPelasFontes(2, true)).toBe("alta");
    expect(confiancaPelasFontes(2, false)).toBe("moderada");
    expect(confiancaPelasFontes(0, false)).toBe("baixa");
    expect(dataCurta("2026-01-13")).toBe("13 jan. 2026");
    expect(dataCurta("2026-10")).toBe("out. 2026");
  });
});

describe("os nós", () => {
  it("todo ator com relação aparece: país no território, organização na sede, ator de dentro junto do país", () => {
    const comRelacao = new Set(r.relacoes.flatMap((x) => [x.de, x.para]));
    expect(rede.nos).toHaveLength(comRelacao.size);
    expect(no("BRA")).toMatchObject({ especie: "pais", isoNum: "076" });
    const ue = rede.nos.find((n) => n.curto === "UE")!;
    expect(ue.especie).toBe("organizacao");
    expect(ue.lugar![0]).toBeCloseTo(4.4, 0); // Bruxelas
    expect(ue.membros!.presente).toHaveLength(27);
    const internos = rede.nos.filter((n) => n.especie === "interno");
    expect(internos.length).toBe(4);
    expect(internos.every((n) => n.pais === "BRA" && n.lugar === null)).toBe(true);
    const brics = rede.nos.find((n) => n.curto === "BRICS")!;
    expect(brics).toMatchObject({ especie: "solto", lugar: null });
  });

  it("o centro do mapa é o país com mais relações", () => expect(rede.foco).toBe("BRA"));

  it("instituição de fora do Brasil fica dentro do país dela, e o país entra no mapa mesmo sem relação própria", () => {
    const senado: Ator = { ...r.atores.find((a) => a.id === "congresso")!, id: "senado-eua", nome: "Senado dos EUA", curto: "Senado", grupo: "americas", iso: "MEX" };
    const nova = redeDaAnalise({ ...r, atores: [...r.atores, senado], relacoes: [...r.relacoes, { ...r.relacoes[0], id: "nova", de: "senado-eua", para: "china" }] });
    expect(nova.nos.find((n) => n.id === "senado-eua")).toMatchObject({ especie: "interno", pais: "MEX" });
    expect(nova.nos.find((n) => n.id === "MEX")).toMatchObject({ especie: "pais" });
  });

  it("reconhece organizações pelo nome ou pela sigla, sem confundir palavras parecidas", () => {
    expect(organizacaoPeloNome("União Europeia")?.membros).toHaveLength(27);
    expect(organizacaoPeloNome("OTAN")?.membros).toHaveLength(32);
    expect(organizacaoPeloNome("BRICS")?.membros).toHaveLength(11);
    expect(organizacaoPeloNome("ASEAN")?.membros).toHaveLength(11);
    expect(organizacaoPeloNome("Agronegócio exportador")).toBeNull();
  });
});

describe("as ligações", () => {
  it("intensidade só existe quando a base a sustenta; sem a base, o mapa continua com a análise", () => {
    const sem = redeDaAnalise(r);
    expect(sem.ligacoes).toHaveLength(rede.ligacoes.length);
    expect(sem.ligacoes.every((l) => VISTAS.every((v) => !l.estados[v]?.intensidade))).toBe(true);
    const eua = rede.ligacoes.find((l) => l.id === "r-br-eua")!;
    expect(eua.estados.presente!.intensidade).toBe("alta");
    // de competição para cooperação: mudou de natureza, não dá para dizer a intensidade
    expect(eua.estados.A).toMatchObject({ mudanca: "transformada", intensidade: null });
  });

  it("no cenário, a relação que segue da mesma natureza sobe ou desce um degrau de intensidade", () => {
    const china = rede.ligacoes.find((l) => l.id === "r-br-china")!;
    expect(china.estados.presente!.intensidade).toBe("alta");
    expect(china.estados.B).toMatchObject({ mudanca: "enfraquecida", intensidade: "moderada" });
  });

  it("nenhuma intensidade ou confiança traz número, e projeção nunca é marcada como fato", () => {
    for (const l of rede.ligacoes)
      for (const v of VISTAS) {
        const e = l.estados[v];
        if (!e) continue;
        expect([...PALAVRAS, null]).toContain(e.intensidade);
        expect(PALAVRAS).toContain(e.confianca);
        if (v !== "presente") expect(e.marca).toBe("hipotese");
        expect([0, 1, 2]).toContain(grauDoTraco(e));
      }
  });

  it("a relação nova só existe no cenário em que nasce", () => {
    const atrito = rede.ligacoes.find((l) => l.id === "r-br-china-atrito")!;
    expect(atrito.estados.presente).toBeNull();
    expect(atrito.estados.B?.mudanca).toBe("nova");
    expect(ligacoesDaVista(rede, "A").some((x) => x.l.id === atrito.id)).toBe(false);
    expect(ligacoesDaVista(rede, "B").find((x) => x.l.id === atrito.id)!.muda).toBe(true);
  });

  it("a que acaba continua desenhada no cenário, marcada como inexistente", () => {
    const rel = r.relacoes.find((x) => x.id === "r-br-china")!;
    const fim = redeDaAnalise({ ...r, relacoes: [{ ...rel, cenarios: { ...rel.cenarios, C: { mudanca: "ausente", texto: "Acaba." } } }] });
    const [x] = ligacoesDaVista(fim, "C");
    expect(x.e.existe).toBe(false);
    expect(rotuloDaLigacao(x.e)).toBe("acaba");
  });

  it("da base só entra relação entre países que a análise cita, e o mesmo par com o mesmo tipo não duplica", () => {
    const com = redeDaAnalise(r, [...base, daBase({}), daBase({ destino: "JPN" })]);
    expect(com.nos.some((n) => n.id === "JPN")).toBe(false);
    const extra = com.ligacoes.filter((l) => l.origem === "base");
    expect(extra).toHaveLength(1);
    expect(extra[0].estados.A).toBeNull();
    expect(redeDaAnalise(r, base).ligacoes.filter((l) => l.origem === "base")).toHaveLength(0);
  });

  it("a seta segue a base mesmo quando ela conta a relação ao contrário", () => {
    const com = redeDaAnalise(r, [daBase({ origem: "VEN", destino: "USA", tipo: "influencia", direcao: "destino_para_origem" })]);
    const l = com.ligacoes.find((x) => x.id === "r-eua-venezuela")!;
    expect(nomeDoPar(com, l, l.estados.presente!, "curto")).toBe("EUA → Venezuela");
  });
});

describe("recorte de período", () => {
  it("em Hoje fica só o que tem fonte daquele ano, e só com essas fontes", () => {
    expect(anosDaRede(rede)).toEqual([2026, 2025]);
    const hoje = ligacoesDaVista(rede, "presente");
    const de2025 = noRecorte(hoje, { desde: 2025, ate: 2025 });
    expect(de2025.length).toBeGreaterThan(0);
    expect(de2025.length).toBeLessThan(hoje.length);
    for (const x of de2025) for (const f of x.e.fontes) expect(f.data.startsWith("2025")).toBe(true);
    expect(noRecorte(hoje, null)).toBe(hoje);
  });
});

describe("as palavras", () => {
  it("o resumo conta certo e fala português", () => {
    const hoje = ligacoesDaVista(rede, "presente");
    expect(resumoDaVista(hoje, "presente")).toBe("Hoje, 16 relações: 6 aproximam, 6 criam tensão e 4 são de dependência ou influência.");
    expect(resumoDaVista(hoje.slice(0, 1), "presente")).toBe("Hoje, 1 relação: 1 cria tensão.");
    expect(resumoDaVista(ligacoesDaVista(rede, "B"), "B")).toBe("Em B, 2 mudam de natureza, 3 nascem, 6 ganham força e 3 perdem força. 5 seguem como hoje.");
    expect(resumoDaVista(ligacoesDaVista(rede, "B"), "B", true)).toBe("2 mudam de natureza, 3 nascem, 6 ganham força e 3 perdem força. 5 seguem como hoje.");
    expect(resumoDaVista([], "C")).toBe("O cenário C não traz relações.");
  });

  it("no cenário a lista começa pelo que mais muda; em Hoje, pela tensão", () => {
    const b = ordenar(ligacoesDaVista(rede, "B"), rede.foco);
    expect(b[0].e.mudanca).toBe("transformada");
    expect(b.at(-1)!.e.mudanca).toBe("mantida");
    const hoje = ordenar(ligacoesDaVista(rede, "presente"), rede.foco);
    expect(["competicao", "conflito"]).toContain(hoje[0].e.tipo);
  });

  it("quando um par tem duas relações, o rótulo diz de qual fala", () => {
    expect([...paresRepetidos(rede.ligacoes)]).toContain("BRA-CHN");
    const china = rede.ligacoes.find((l) => l.id === "r-br-china")!;
    expect(rotuloDaLigacao(china.estados.B!)).toBe("perde força");
    expect(rotuloCompleto(china.estados.B!)).toBe("fluxo perde força");
  });
});
