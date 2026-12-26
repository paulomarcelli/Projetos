/**
 * Mapa de relações (design-system-v3 §23): o que a pessoa faz nele. Os dados chegam pelo contrato de
 * GET /graph/countries; a rede e o desenho têm testes próprios (mapa-rede e mapa-geometria).
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";

const api = vi.hoisted(() => ({ falhar: false, vazio: false, pedidos: 0 }));
vi.mock("../services/grafo", async (original) => {
  const mod = await original<typeof import("../services/grafo")>();
  const { relacoesDeHojeDoExemplo: hoje } = await import("../previa/grafoDeExemplo");
  const { INVESTIGACAO_EXEMPLO } = await import("../previa/investigacao-exemplo");
  const { recortarPorPeriodo } = await import("../components/relations/motor/dados");
  return {
    ...mod,
    buscarRelacoesEntrePaises: async (p: { desde: number; ate: number } | null) => {
      api.pedidos += 1;
      if (api.falhar) throw new Error("sem rede");
      if (api.vazio) return [];
      return recortarPorPeriodo(hoje(INVESTIGACAO_EXEMPLO), p);
    },
  };
});

const { MapaDeRelacoes } = await import("../components/relations/motor/MapaDeRelacoes");

let largura = 1200;
beforeAll(() => {
  // jsdom não mede: as caixas precisam de tamanho para o mapa desenhar.
  Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ width: largura, height: 500, top: 0, left: 0, right: largura, bottom: 500, x: 0, y: 0, toJSON() {} }),
  });
});
afterEach(() => {
  largura = 1200;
  api.falhar = false;
  api.vazio = false;
});

const montar = (nivel: 2 | 3 = 2) =>
  render(
    <div className="iris-v3">
      <ProvedorDoResultado r={r}>
        <MapaDeRelacoes nivel={nivel} />
      </ProvedorDoResultado>
    </div>,
  );
const vista = (nome: RegExp | string) => within(screen.getByRole("radiogroup", { name: "Vista: hoje ou um cenário" })).getByRole("radio", { name: nome });
const modo = (nome: string) => within(screen.getByRole("radiogroup", { name: "Jeito de ver" })).getByRole("radio", { name: nome });
const naLista = (nome: RegExp) => within(screen.getByRole("complementary", { name: "Relações em texto" })).getAllByRole("button", { name: nome });

describe("MapaDeRelacoes", () => {
  it("tocar num país abre o detalhe dele; tocar numa relação mostra as fontes (citação, veículo e data)", async () => {
    const u = userEvent.setup();
    montar();
    await u.click(await screen.findByRole("button", { name: /^Brasil:/ }));
    expect(screen.getByRole("heading", { name: "Brasil" })).toBeInTheDocument();
    await u.click(naLista(/^Brasil e EUA/)[0]);
    expect(await screen.findByRole("heading", { name: "Brasil e Estados Unidos" })).toBeInTheDocument();
    const fontes = screen.getByRole("list", { name: "Fontes" });
    expect(within(fontes).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(fontes.textContent).toMatch(/20\d\d/);
    expect(document.body.textContent).not.toMatch(/\d+\s?%\s?de plausibilidade|plausibilidade \d/i);
  });

  it("a mesma relação nos quatro momentos: dá para trocar de cenário sem sair dela", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    await u.click(naLista(/^Brasil e China/)[0]);
    const momentos = screen.getByRole("group", { name: "Esta relação hoje e em cada cenário" });
    await u.click(within(momentos).getByRole("button", { name: /^B/ }));
    expect(vista(/^Cenário B/)).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Em B")).toBeInTheDocument();
  });

  it("pelo teclado: Enter escolhe, Esc desfaz, e o Tab não para em linha de país fechado", async () => {
    const u = userEvent.setup();
    montar();
    const eua = await screen.findByRole("button", { name: /^Estados Unidos:/ });
    const linha = () => screen.getByRole("button", { name: /^Brasil e Estados Unidos: competição/ });
    expect(linha()).toHaveAttribute("tabindex", "-1");
    eua.focus();
    await u.keyboard("{Enter}");
    expect(eua).toHaveAttribute("aria-pressed", "true");
    expect(linha()).toHaveAttribute("tabindex", "0");
    await u.keyboard("{Escape}");
    expect(eua).toHaveAttribute("aria-pressed", "false");
  });

  it("o cenário troca as relações e diz que é projeção; o período só existe em Hoje", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    expect(screen.getByText(/^Hoje, 16 relações/)).toBeInTheDocument();
    await u.selectOptions(screen.getByRole("combobox", { name: "Período das fontes" }), "2025");
    expect(await screen.findByText(/^Hoje, \d relaç/)).toBeInTheDocument();
    await u.click(vista(/^Cenário B/));
    expect(screen.queryByRole("combobox", { name: "Período das fontes" })).not.toBeInTheDocument();
    expect(screen.getByText("Projeção da análise para 2027 a 2030, não previsão.")).toBeInTheDocument();
    expect(screen.getByText(/^Em B, 2 mudam de natureza/)).toBeInTheDocument();
  });

  it("as setas do teclado trocam de vista", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    vista("Hoje").focus();
    await u.keyboard("{ArrowRight}");
    expect(vista(/^Cenário A/)).toHaveAttribute("aria-checked", "true");
    expect(vista(/^Cenário A/)).toHaveFocus();
    await u.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(vista(/^Cenário C/)).toHaveAttribute("aria-checked", "true");
  });

  it("a legenda desliga um tipo no mapa, na lista e no resumo", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    const tipos = screen.getByRole("group", { name: /Tipos de relação/ });
    const antes = naLista(/cooperação$/).length;
    expect(antes).toBeGreaterThan(0);
    const coop = within(tipos).getByRole("button", { name: "Cooperação" });
    await u.click(coop);
    expect(coop).toHaveAttribute("aria-pressed", "false");
    expect(within(screen.getByRole("complementary", { name: "Relações em texto" })).queryByRole("button", { name: /cooperação$/ })).not.toBeInTheDocument();
    expect(screen.getByText(/^Hoje, 12 relações/)).toBeInTheDocument();
  });

  it("comparar mostra os quatro momentos e leva ao mapa do escolhido", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    await u.click(modo("Comparar"));
    const lado = screen.getByRole("list", { name: "Hoje e os três cenários, lado a lado" });
    expect(within(lado).getAllByRole("listitem")).toHaveLength(4);
    await u.click(within(lado).getByRole("button", { name: /Crise institucional/ }));
    expect(vista(/^Cenário C/)).toHaveAttribute("aria-checked", "true");
  });

  it("a tabela traz cada relação hoje e em cada cenário, e separa duas relações do mesmo par", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    await u.click(modo("Tabela"));
    const tabela = screen.getByRole("table", { name: "Cada relação hoje e em cada cenário" });
    expect(within(tabela).getAllByRole("row")).toHaveLength(1 + r.relacoes.length);
    const china = within(tabela).getAllByRole("rowheader", { name: /^Brasil e China/ }).map((x) => x.textContent);
    expect(new Set(china).size).toBe(2);
    await u.click(within(within(tabela).getByRole("row", { name: /^Brasil e EUA/ })).getAllByRole("button")[2]);
    expect(vista(/^Cenário B/)).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("heading", { name: "Brasil e Estados Unidos" })).toBeInTheDocument();
  });

  it("a tela cheia é um diálogo: o primeiro Esc desfaz a escolha, o segundo fecha", async () => {
    const u = userEvent.setup();
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    await u.click(screen.getByRole("button", { name: "Abrir em tela cheia" }));
    const dialogo = await screen.findByRole("dialog");
    await u.click(within(dialogo).getByRole("button", { name: /^China:/ }));
    await u.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByRole("button", { name: /^China:/ })).toHaveAttribute("aria-pressed", "false");
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("dentro da análise e em caixa estreita, a lista só abre quando a pessoa pede", async () => {
    largura = 380;
    const u = userEvent.setup();
    montar(3);
    await screen.findByRole("button", { name: /^Brasil:/ });
    expect(screen.getByRole("heading", { level: 3, name: "Quem se relaciona com quem" })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Ver as 16 relações em lista" }));
    expect(naLista(/./)).toHaveLength(16);
  });

  it("se a base não responde, o mapa segue com a análise, avisa e deixa tentar de novo", async () => {
    api.falhar = true;
    const u = userEvent.setup();
    montar();
    expect(await screen.findByText(/A base de relações não respondeu/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Brasil:/ })).toBeInTheDocument();
    expect(screen.getByText(/^Hoje, 16 relações/)).toBeInTheDocument();
    api.falhar = false;
    const antes = api.pedidos;
    await u.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await vi.waitFor(() => expect(screen.queryByText(/A base de relações não respondeu/)).not.toBeInTheDocument());
    expect(api.pedidos).toBeGreaterThan(antes);
  });

  describe("sem relação nenhuma: uma frase no lugar do mapa", () => {
    const semRelacoes = () =>
      render(
        <ProvedorDoResultado r={{ ...r, id: "outra", relacoes: [] }}>
          <MapaDeRelacoes nivel={3} />
        </ProvedorDoResultado>,
      );
    const nadaDeMapa = () => {
      expect(screen.queryByRole("radiogroup")).toBeNull();
      expect(document.querySelector(".mapa-rel-palco")).toBeNull();
    };

    it("enquanto busca, diz que está buscando; depois, que não há", async () => {
      api.vazio = true;
      semRelacoes();
      expect(screen.getByRole("status")).toHaveTextContent("Buscando as relações entre os atores…");
      expect(await screen.findByText("A análise não registrou relações entre os atores.")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 3, name: "Quem se relaciona com quem" })).toBeInTheDocument();
      nadaDeMapa();
    });

    it("se a base não respondeu, diz isso e tenta de novo", async () => {
      const u = userEvent.setup();
      api.falhar = true;
      semRelacoes();
      const tentar = await screen.findByRole("button", { name: "Tentar de novo" });
      expect(screen.getByRole("status")).toHaveTextContent("A análise não registrou relações entre os atores, e a base de relações não respondeu.");
      nadaDeMapa();
      api.falhar = false;
      await u.click(tentar);
      expect(await screen.findByRole("button", { name: /^Brasil:/ })).toBeInTheDocument();
    });
  });

  it("marca os dados como exemplo só quando vêm do exemplo", async () => {
    montar();
    await screen.findByRole("button", { name: /^Brasil:/ });
    // Nos testes a resposta vem do serviço (simulado), então não é marcada como exemplo da prévia.
    expect(screen.queryByText(/Dados de exemplo/)).not.toBeInTheDocument();
  });
});
