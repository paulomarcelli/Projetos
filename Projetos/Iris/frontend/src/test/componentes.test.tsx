import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Epistemico } from "../components/common/Epistemico";
import { ParticleTitle } from "../components/ui/particle-title";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { AlternarTema, SeletorTamanhoTexto, SeletorTema, SeletorTemaSegmentado } from "../components/common/SeletorTema";
import { PainelBase } from "../components/research/base-cientifica/PainelBase";
import { SeloStatus } from "../components/research/base-cientifica/StatusDocumento";

function comApp(no: ReactNode) {
  return render(
    <MemoryRouter>
      <ProvedorDeNotificacoes>{no}</ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("linguagem epistêmica", () => {
  it("mostra rótulo em texto (não só cor) e explica o tipo", () => {
    render(<Epistemico tipo="hipotese" />);
    const el = screen.getByText("Hipótese");
    expect(el.closest("span[title]")?.getAttribute("title")).toMatch(/Proposição a investigar/);
  });

  it("estado do documento tem texto acessível", () => {
    render(<SeloStatus status="failed" />);
    expect(screen.getByText("Falhou")).toBeInTheDocument();
  });
});

// "nova investigação": a Nova investigação conversacional (v3) está em conversa.test.tsx (pergunta curta recusada,
// rascunho a cada resposta, listado em Minhas investigações, e o aviso de que o motor não processa a pergunta).

describe("base científica", () => {
  it("mostra só números reais da API, com a origem de cada um", async () => {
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
    expect(within(numeros).getByText("Documentos no acervo")).toBeInTheDocument();
    // a procedência de cada número continua na página, reunida em "De onde vêm os números"
    expect(screen.getByText("GET /documents → total")).toBeInTheDocument();
    expect(within(numeros).getByText("Com texto extraível").nextSibling).toHaveTextContent("1");
    expect(screen.getByText("Não identificado")).toBeInTheDocument();
  });

  it("acervo vazio mostra um estado vazio útil, sem zeros soltos", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ items: [], total: 0, limit: 1, offset: 0 }), { status: 200 })),
    );
    comApp(<PainelBase />);
    expect(await screen.findByText("A base científica está vazia")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ir para a gestão do acervo/ })).toHaveAttribute("href", "/app/configuracoes/acervo");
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

describe("tema de cor", () => {
  it("o seletor aplica o tema claro no documento, guarda a escolha e volta ao escuro", async () => {
    const u = userEvent.setup();
    render(<SeletorTema />);
    await u.click(screen.getByRole("radio", { name: "Claro" }));
    expect(document.documentElement.dataset.tema).toBe("claro");
    expect(window.localStorage.getItem("iris:tema")).toBe("claro");
    await u.click(screen.getByRole("radio", { name: "Escuro" }));
    expect(document.documentElement.dataset.tema).toBeUndefined();
    expect(screen.getByRole("radio", { name: "Escuro" })).toHaveAttribute("aria-checked", "true");
  });

  it("o botão do menu e o seletor das Configurações compartilham o mesmo estado", async () => {
    const u = userEvent.setup();
    render(
      <>
        <AlternarTema />
        <SeletorTema />
      </>,
    );
    await u.click(screen.getByRole("radio", { name: "Escuro" }));
    await u.click(screen.getByRole("button", { name: "Usar tema claro" }));
    // Sem recarregar, o seletor já mostra a escolha feita no outro controle.
    expect(screen.getByRole("radio", { name: "Claro" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: "Usar tema escuro" })).toBeInTheDocument();
  });
});

describe("tema no pé do menu", () => {
  it("o controle segmentado mostra o tema em uso e troca pelo clique e pelas setas", async () => {
    const u = userEvent.setup();
    render(<SeletorTemaSegmentado />);
    const grupo = screen.getByRole("radiogroup", { name: "Tema de cor" });
    expect(grupo.querySelectorAll('[role="radio"]')).toHaveLength(2);
    await u.click(screen.getByRole("radio", { name: "Claro" }));
    expect(document.documentElement.dataset.tema).toBe("claro");
    expect(screen.getByRole("radio", { name: "Claro" })).toHaveAttribute("aria-checked", "true");
    await u.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Escuro" })).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.dataset.tema).toBeUndefined();
  });
});

describe("tamanho do texto", () => {
  it("aplica na hora, guarda a escolha e funciona pelas setas do teclado", async () => {
    const u = userEvent.setup();
    render(<SeletorTamanhoTexto />);
    await u.click(screen.getByRole("radio", { name: /Confortável/ }));
    expect(document.documentElement.dataset.texto).toBe("confortavel");
    expect(window.localStorage.getItem("iris:texto")).toBe("confortavel");
    // Grupo de rádio: a seta move e aplica.
    await u.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: /Ampliada/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: /Ampliada/ })).toHaveFocus();
    expect(document.documentElement.dataset.texto).toBe("ampliada");
    await u.click(screen.getByRole("radio", { name: /Padrão/ }));
    expect(document.documentElement.dataset.texto).toBeUndefined();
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
