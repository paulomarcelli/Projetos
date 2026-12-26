import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ParticleTitle } from "../components/ui/particle-title";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { BotaoTema } from "../components/common/BotaoTema";
import { ORDEM_DOS_TIPOS, SENTIDO_DO_TIPO } from "../components/relations/motor/rede";
import { PainelBase } from "../components/research/base-cientifica/PainelBase";
import { ChipEpistemico, SENTIDO_DO_ESTATUTO } from "../components/v3/primitivos";
import { PaginaSistemaDeDesign } from "../pages/SistemaDeDesign/PaginaSistemaDeDesign";
import { escolherTema } from "../store/preferencias";

function comApp(no: ReactNode) {
  return render(
    <MemoryRouter>
      <ProvedorDeNotificacoes>{no}</ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("o que cada frase é", () => {
  it("o selo diz em palavra (não só em cor) e explica o que ela quer dizer", () => {
    for (const [tipo, rotulo] of [["fato", "Fato"], ["inferencia", "Inferência"], ["hipotese", "Hipótese"], ["limitacao", "Limitação"]] as const) {
      const { unmount } = render(<ChipEpistemico tipo={tipo} />);
      expect(screen.getByText(rotulo)).toHaveAttribute("title", SENTIDO_DO_ESTATUTO[tipo]);
      unmount();
    }
  });
});

describe("base científica", () => {
  it("conta o que a API devolve, sem somar o que não conhece", async () => {
    const itens = [
      { id: "1", status: "completed", language: "pt", text_extractable: true, created_at: new Date().toISOString() },
      { id: "2", status: "completed", language: null, text_extractable: false, created_at: new Date().toISOString() },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const status = new URL(url, "http://x").searchParams.get("status");
        const total = status === "completed" ? 2 : status ? 0 : 2;
        return new Response(JSON.stringify({ items: status ? [] : itens, total, limit: 100, offset: 0 }), { status: 200 });
      }),
    );
    comApp(<PainelBase />);
    const numeros = await screen.findByLabelText("Números do acervo");
    expect(within(numeros).getByText("Documentos").nextSibling).toHaveTextContent("2");
    // o escaneado entra em "Sem leitura": terminou o processamento, mas a Iris não consegue citar
    expect(within(numeros).getByText("Sem leitura").nextSibling).toHaveTextContent("1");
    expect(screen.getByText("Não identificado")).toBeInTheDocument();
    expect(screen.getByText("Nenhum ano identificado ainda.")).toBeInTheDocument();
  });

  it("acervo vazio diz isso, sem zeros soltos", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ items: [], total: 0, limit: 1, offset: 0 }), { status: 200 })),
    );
    comApp(<PainelBase />);
    expect(await screen.findByText(/^O acervo está vazio\./)).toBeInTheDocument();
    expect(screen.queryByLabelText("Números do acervo")).toBeNull();
  });

  it("API fora do ar mostra erro com opção de tentar de novo", async () => {
    const f = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", f);
    comApp(<PainelBase />);
    expect(await screen.findByText("API indisponível")).toBeInTheDocument();
    const chamadas = f.mock.calls.length;
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(f.mock.calls.length).toBeGreaterThan(chamadas));
  });
});

describe("botão de tema da barra", () => {
  afterEach(() => escolherTema("escuro"));

  it("troca o tema na hora, guarda a escolha e o nome do botão diz o que o próximo clique faz", async () => {
    render(<BotaoTema />);
    await userEvent.click(screen.getByRole("button", { name: "Usar tema claro" }));
    expect(document.documentElement.dataset.tema).toBe("claro");
    expect(window.localStorage.getItem("iris:tema")).toBe("claro");
    await userEvent.click(screen.getByRole("button", { name: "Usar tema escuro" }));
    expect(document.documentElement.dataset.tema).toBeUndefined();
    expect(screen.getByRole("button", { name: "Usar tema claro" })).toBeInTheDocument();
  });

  it("acompanha a escolha feita em outro lugar (Configurações), sem recarregar", () => {
    render(<BotaoTema />);
    act(() => escolherTema("claro"));
    expect(screen.getByRole("button", { name: "Usar tema escuro" })).toBeInTheDocument();
  });
});

describe("Sistema de design", () => {
  it("mostra as peças em uso: os três cenários, os tipos de frase e o significado de cada relação do mapa", () => {
    comApp(<PaginaSistemaDeDesign />);
    expect(screen.getByRole("heading", { level: 1, name: "Sistema de design" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Cores", "Texto", "O que cada frase é", "Relações entre atores", "Peças"]);
    for (const nome of ["Continuidade", "Transformação", "Ruptura"]) expect(screen.getByText(nome)).toBeInTheDocument();
    expect(screen.getByText(SENTIDO_DO_ESTATUTO.hipotese)).toBeInTheDocument();
    for (const t of ORDEM_DOS_TIPOS) expect(screen.getByText(SENTIDO_DO_TIPO[t])).toBeInTheDocument();
  });
});

describe("ParticleTitle (título de partículas, v4)", () => {
  it("sem canvas (jsdom), mostra o h1 de verdade com a palavra de destaque, e nenhum canvas", () => {
    const { container } = render(<ParticleTitle text="O que vamos explorar com prospectiva?" destaque="prospectiva" />);
    const h1 = screen.getByRole("heading", { level: 1, name: "O que vamos explorar com prospectiva?" });
    expect(h1).not.toHaveClass("sr-only");
    expect(h1.querySelector(".hz-texto-ia")).toHaveTextContent("prospectiva");
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("aceita outro elemento de título (as)", () => {
    render(<ParticleTitle as="h2" text="Título" />);
    expect(screen.getByRole("heading", { level: 2, name: "Título" })).toBeInTheDocument();
  });
});
