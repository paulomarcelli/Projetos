/**
 * Mapa de relações entre países no painel da análise (design-system-v3 §23): dados no contrato de GET /graph/countries,
 * palavras no lugar de números, filtros (vista, período, tipo), detalhe com fontes e a lista em texto.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { relacoesDeHojeDoExemplo } from "../previa/grafoDeExemplo";
import {
  anosDasFontes,
  confiancaPelasFontes,
  dataCurta,
  infoDoPais,
  recortarPorPeriodo,
  relacoesDosCenarios,
} from "../components/relations/motor/dados";
import { montarQuadro } from "../components/relations/motor/layout";
import { consultaDoPeriodo } from "../services/grafo";
import contornos from "../components/relations/geo/contornos.json";

vi.mock("../services/grafo", async (original) => {
  const mod = await original<typeof import("../services/grafo")>();
  const { relacoesDeHojeDoExemplo: hoje } =
    await import("../previa/grafoDeExemplo");
  const { INVESTIGACAO_EXEMPLO } =
    await import("../previa/investigacao-exemplo");
  const { recortarPorPeriodo: recortar } =
    await import("../components/relations/motor/dados");
  return {
    ...mod,
    buscarRelacoesEntrePaises: async (
      p: { desde: number; ate: number } | null,
    ) => recortar(hoje(INVESTIGACAO_EXEMPLO), p),
  };
});

const { MapaDeRelacoes } =
  await import("../components/relations/motor/MapaDeRelacoes");

beforeAll(() => {
  // jsdom não mede: a caixa do mapa precisa de largura para desenhar.
  Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
    configurable: true,
    value() {
      return {
        width: 800,
        height: 400,
        top: 0,
        left: 0,
        right: 800,
        bottom: 400,
        x: 0,
        y: 0,
        toJSON() {},
      };
    },
  });
});

const ISO3 = /^[A-Z]{3}$/;
const PALAVRAS = ["baixa", "moderada", "alta"];

describe("dados do mapa (contrato de /graph/countries)", () => {
  const hoje = relacoesDeHojeDoExemplo(r);
  const cenarios = relacoesDosCenarios(r, hoje);

  it("hoje: só pares de países com fonte, em ISO alfa-3, intensidade e confiança em palavras", () => {
    expect(hoje.length).toBeGreaterThan(0);
    for (const x of [...hoje, ...cenarios]) {
      expect(x.origem).toMatch(ISO3);
      expect(x.destino).toMatch(ISO3);
      expect(x.origem).not.toBe(x.destino);
      expect(PALAVRAS).toContain(x.intensidade);
      expect(PALAVRAS).toContain(x.confianca);
      expect(infoDoPais(x.origem)).not.toBeNull();
    }
    for (const x of hoje) {
      expect(x.cenario).toBe("presente");
      expect(x.fontes?.length).toBeGreaterThan(0);
      expect(x.evidencias.length).toBeGreaterThan(0);
    }
  });

  it("nenhum texto da relação traz porcentagem de plausibilidade inventada", () => {
    // Números só podem vir citados da fonte (ex.: 37,5% da tarifa), nunca na intensidade ou na confiança.
    for (const x of [...hoje, ...cenarios])
      expect(`${x.intensidade} ${x.confianca}`).not.toMatch(/\d/);
  });

  it("cenários: A, B e C, sem as relações que deixam de existir", () => {
    expect(new Set(cenarios.map((x) => x.cenario))).toEqual(
      new Set(["A", "B", "C"]),
    );
    // r-br-china-atrito só existe em B (nova)
    const atrito = cenarios.filter(
      (x) =>
        x.tipo === "competicao" &&
        [x.origem, x.destino].sort().join() === "BRA,CHN",
    );
    expect(atrito.map((x) => x.cenario)).toEqual(["B"]);
    expect(atrito[0].mudanca).toBe("nova");
  });

  it("período: recorta pelas datas das fontes e oferece os anos que existem", () => {
    expect(anosDasFontes(hoje)).toEqual([2026, 2025]);
    const de2025 = recortarPorPeriodo(hoje, { desde: 2025, ate: 2025 });
    expect(de2025.length).toBe(1);
    expect(de2025[0].fontes!.every((f) => f.data.startsWith("2025"))).toBe(
      true,
    );
    expect(consultaDoPeriodo({ desde: 2025, ate: 2025 })).toBe(
      "?desde=2025-01-01T00%3A00%3A00Z&ate=2025-12-31T23%3A59%3A59Z",
    );
    expect(consultaDoPeriodo(null)).toBe("");
  });

  it("confiança segue a regra do backend e a data sai em português", () => {
    expect(confiancaPelasFontes(2, true)).toBe("alta");
    expect(confiancaPelasFontes(2, false)).toBe("moderada");
    expect(confiancaPelasFontes(0, false)).toBe("baixa");
    expect(dataCurta("2026-01-13")).toBe("13 jan. 2026");
    expect(dataCurta("2026-10")).toBe("out. 2026");
  });

  it("todo país do exemplo tem território no mapa-múndi", () => {
    const ids = new Set(
      (contornos as { paises: { id: string }[] }).paises.map((p) => p.id),
    );
    for (const x of [...hoje, ...cenarios])
      for (const i of [x.origem, x.destino])
        expect(ids.has(infoDoPais(i)!.isoNum)).toBe(true);
  });

  it("no celular, quem fica longe vira marca na borda; nada sai da caixa", () => {
    const paises = ["BRA", "USA", "CHN", "ARG", "VEN"].map(
      (i) => infoDoPais(i)!,
    );
    const q = montarQuadro(paises, 358, 320, "BRA", null);
    expect(q.nos.find((n) => n.iso3 === "CHN")!.fora).toBe("direita");
    expect(q.nos.find((n) => n.iso3 === "BRA")!.fora).toBeNull();
    for (const n of q.nos) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(358);
    }
    const largo = montarQuadro(paises, 800, 400, "BRA", null);
    expect(largo.nos.every((n) => n.fora === null)).toBe(true);
  });
});

describe("MapaDeRelacoes", () => {
  const montar = () =>
    render(
      <ProvedorDoResultado r={r}>
        <MapaDeRelacoes />
      </ProvedorDoResultado>,
    );

  it("tocar num país mostra as relações dele com fonte (citação, veículo e data)", async () => {
    const u = userEvent.setup();
    montar();
    const brasil = await screen.findByRole("button", { name: /^Brasil:/ });
    await u.click(brasil);
    const fontes = await screen.findAllByRole("list", { name: "Fontes" });
    expect(fontes.length).toBeGreaterThan(0);
    expect(screen.getAllByText("Exame").length).toBeGreaterThan(0);
    expect(screen.getAllByText("out. 2026").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Intensidade/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(
      /\d+\s?%\s?de plausibilidade|plausibilidade \d/i,
    );
  });

  it("ligação pelo teclado: Enter abre o detalhe; Fechar desfaz", async () => {
    const u = userEvent.setup();
    montar();
    const lig = (
      await screen.findAllByRole("button", {
        name: /intensidade (baixa|moderada|alta), confiança/,
      })
    )[0];
    lig.focus();
    await u.keyboard("{Enter}");
    expect(lig).toHaveAttribute("aria-pressed", "true");
    await u.click(screen.getByRole("button", { name: "Fechar o detalhe" }));
    expect(
      screen.queryByRole("button", { name: "Fechar o detalhe" }),
    ).not.toBeInTheDocument();
  });

  it("filtros: cenário troca as relações; período só em Hoje; tipo desligado some do mapa e da lista", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    const lista = () => screen.getByText(/^Ver as \d+ relações em lista$/);
    const hoje = Number(lista().textContent!.match(/\d+/)![0]);

    await u.click(screen.getByRole("button", { name: /^Cenário B/ }));
    expect(
      screen.queryByRole("group", { name: "Período das fontes" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/projeção da análise para 2027 a 2030, não previsão/),
    ).toBeInTheDocument();
    const emB = Number(lista().textContent!.match(/\d+/)![0]);
    expect(emB).not.toBe(hoje);

    const tipos = screen.getByRole("group", { name: /Tipos de relação/ });
    const coop = within(tipos).getByRole("button", { name: /Cooperação/ });
    await u.click(coop);
    expect(coop).toHaveAttribute("aria-pressed", "false");
    expect(Number(lista().textContent!.match(/\d+/)![0])).toBeLessThan(emB);

    await u.click(screen.getByRole("button", { name: "Hoje" }));
    await u.click(
      within(
        screen.getByRole("group", { name: "Período das fontes" }),
      ).getByRole("button", { name: "2025" }),
    );
    expect(
      await screen.findByText("Ver a relação em lista"),
    ).toBeInTheDocument();
  });

  it("marca os dados como exemplo só quando vêm do exemplo", async () => {
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    // Nos testes a resposta vem do serviço (simulado), então não é marcada como exemplo da prévia.
    expect(screen.queryByText(/Dados de exemplo/)).not.toBeInTheDocument();
  });
});
