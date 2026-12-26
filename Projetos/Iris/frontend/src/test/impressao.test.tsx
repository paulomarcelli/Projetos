/**
 * Imprimir ou salvar em PDF (utils/impressao, hooks/useImprimindo; design-system-v3 §34): a página vai para o claro, o
 * que está recolhido abre, o que só existe com um clique é montado, e tudo volta como estava.
 */
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { AnaliseDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { LayoutDoApp } from "../components/layout/LayoutDoApp";
import { LinhaDoTempo } from "../components/tempo/LinhaDoTempo";
import { fatosDaAnalise } from "../components/tempo/tempo";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { escolherTema } from "../store/preferencias";
import { prepararImpressao } from "../utils/impressao";

vi.mock("../services/grafo", async (original) => ({ ...(await original<typeof import("../services/grafo")>()), buscarRelacoesEntrePaises: async () => [] }));

beforeAll(prepararImpressao);
afterEach(() => {
  act(() => void window.dispatchEvent(new Event("afterprint")));
  act(() => escolherTema("escuro"));
});
const imprimir = () => act(() => void window.dispatchEvent(new Event("beforeprint")));
const terminar = () => act(() => void window.dispatchEvent(new Event("afterprint")));

function analise() {
  return render(
    <MemoryRouter initialEntries={[`/app/investigacoes/${r.id}`]}>
      <ProvedorDeNotificacoes>
        <LayoutDoApp>
          <Routes>
            <Route path="/app/investigacoes/:id" element={<AnaliseDaInvestigacao r={r} paradaPedida={null} area={null} />} />
          </Routes>
        </LayoutDoApp>
      </ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}

describe("papel", () => {
  it("vai para o tema claro e volta ao tema da pessoa", () => {
    act(() => escolherTema("escuro"));
    imprimir();
    expect(document.documentElement.dataset.tema).toBe("claro");
    terminar();
    expect(document.documentElement.dataset.tema).toBeUndefined();
    act(() => escolherTema("claro"));
    imprimir();
    terminar();
    expect(document.documentElement.dataset.tema).toBe("claro");
  });

  it("abre o que está recolhido, menos o que já sai em outro lugar, e fecha só o que abriu", () => {
    render(
      <>
        <details data-testid="fechado">
          <summary>a</summary>
        </details>
        <details data-testid="aberto" open>
          <summary>b</summary>
        </details>
        <details data-testid="repetido" data-papel="fechado">
          <summary>c</summary>
        </details>
      </>,
    );
    imprimir();
    expect(["fechado", "aberto", "repetido"].map((x) => (screen.getByTestId(x) as HTMLDetailsElement).open)).toEqual([true, true, false]);
    terminar();
    expect(["fechado", "aberto", "repetido"].map((x) => (screen.getByTestId(x) as HTMLDetailsElement).open)).toEqual([false, true, false]);
  });

  it("a análise sai inteira: os três futuros por extenso, e um cabeçalho que diz de onde veio", () => {
    analise();
    const futuros = document.querySelector<HTMLElement>("#secao-futuros")!;
    expect(futuros.querySelectorAll("[data-folha]")).toHaveLength(0);
    imprimir();
    expect(futuros.querySelectorAll("[data-folha]")).toHaveLength(r.cenarios.length);
    for (const c of r.cenarios) expect(futuros.querySelector(`#mod-${c.id}-acontece`)).not.toBeNull();
    expect(screen.getByText("Iris · análise prospectiva em Relações Internacionais")).toBeInTheDocument();
    // tudo aberto, menos os sinais de cada futuro, que já saem na lista geral dos Fundamentos
    const fechados = [...document.querySelectorAll("#painel-conteudo details:not([open])")];
    expect(fechados.every((d) => d.getAttribute("data-papel") === "fechado")).toBe(true);
    terminar();
    expect(futuros.querySelectorAll("[data-folha]")).toHaveLength(0);
  });

  it("um título só por nível: nos futuros do papel, o cenário entra embaixo da seção", () => {
    analise();
    imprimir();
    expect(document.querySelectorAll("#painel-conteudo h1")).toHaveLength(1);
    expect(document.querySelectorAll("#painel-conteudo h2")).toHaveLength(3);
  });

  it("o policy brief aberto continua montado enquanto a página é impressa", async () => {
    const u = userEvent.setup();
    analise();
    await u.click(screen.getByRole("button", { name: "Exportar policy brief" }));
    const dialogo = screen.getByRole("dialog", { name: /policy brief/i });
    imprimir();
    expect(dialogo).toBeInTheDocument();
    expect(within(dialogo).getByRole("heading", { level: 1, name: r.pergunta })).toBeInTheDocument();
  });

  it("a linha do tempo sai com todos os fatos, e não só os recentes", () => {
    render(
      <MemoryRouter>
        <ProvedorDoResultado r={r}>
          <LinhaDoTempo agora={new Date(2026, 11, 25)} />
        </ProvedorDoResultado>
      </MemoryRouter>,
    );
    const fatos = () => document.querySelectorAll('[data-especie="fato"]').length;
    expect(fatos()).toBe(5);
    imprimir();
    expect(fatos()).toBe(fatosDaAnalise(r).length);
    terminar();
    expect(fatos()).toBe(5);
  });
});
