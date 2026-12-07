/**
 * Página Mapa de relações (07/12/2026): só o mapa novo, com o seletor das análises do histórico de conversas
 * (useResultados, o mesmo caminho da Linha do tempo). Excluir a conversa tira a análise do seletor; sem análise, estado
 * vazio honesto. Também: o quadro do mapa largo abraça o território inteiro de cada país.
 */
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { INVESTIGACAO_EXEMPLO } from "../previa/investigacao-exemplo";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { removerConversa } from "../components/analysis/conversa/historico";
import { montarQuadro, territorioDoPais } from "../components/relations/motor/layout";
import { infoDoPais } from "../components/relations/motor/dados";
import type { Conversa } from "../types/conversa";

const pedidos: string[] = [];
vi.mock("../services/analises", async (original) => {
  const mod = await original<typeof import("../services/analises")>();
  return {
    ...mod,
    buscarAnalise: async (id: string) => {
      pedidos.push(id);
      if (id === "real-1") return { estado: "pronta", r: { ...INVESTIGACAO_EXEMPLO, id: "real-1", pergunta: "E se o Mercosul fechar o acordo com a UE?" } };
      return { estado: "gerando", criadaEm: null };
    },
  };
});
vi.mock("../services/grafo", async (original) => {
  const mod = await original<typeof import("../services/grafo")>();
  return { ...mod, buscarRelacoesEntrePaises: async () => [] };
});

const { PaginaRelacoes } = await import("../pages/Relations/PaginaRelacoes");

function conversa(id: string, investigacaoId?: string, canal?: "analise"): Conversa {
  const agora = new Date().toISOString();
  return { id, titulo: `Conversa ${id}`, criadaEm: agora, atualizadaEm: agora, investigacaoId, canal, turnos: [] };
}

function pagina() {
  return render(
    <MemoryRouter initialEntries={["/app/relacoes"]}>
      <Routes>
        <Route path="/app/relacoes/:id?" element={<PaginaRelacoes />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, []);
  pedidos.length = 0;
});

describe("página Mapa de relações", () => {
  it("sem análise no histórico: estado vazio honesto com o link para começar", async () => {
    pagina();
    expect(await screen.findByText("O mapa se monta a partir das suas análises")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Começar uma investigação" })).toHaveAttribute("href", "/app/nova");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("o seletor lista as análises prontas das conversas; excluir a conversa tira a análise do seletor", async () => {
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa("c1", "real-1"), conversa("c2", "gerando-1"), conversa("c3", "lateral-1", "analise"), conversa("c4")]);
    pagina();
    const seletor = await screen.findByRole("combobox", { name: "Análise" });
    expect(seletor).toHaveTextContent("Análise: E se o Mercosul fechar o acordo com a UE?");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    // o chat lateral de uma análise não entra; a análise que ainda gera também não
    expect(pedidos).not.toContain("lateral-1");
    expect(await screen.findByRole("heading", { level: 2, name: "Relações entre países" })).toBeInTheDocument();
    act(() => removerConversa("c1"));
    expect(await screen.findByText("O mapa se monta a partir das suas análises")).toBeInTheDocument();
  });
});

describe("quadro do mapa largo", () => {
  it("abraça o território inteiro de cada país (nada cortado) e não deixa faixa vazia fora do mundo", () => {
    const paises = ["BRA", "USA", "CHN", "ARG", "VEN"].map((i) => infoDoPais(i)!);
    const w = 800;
    const h = 400;
    const q = montarQuadro(paises, w, h, "BRA", null);
    for (const p of paises) {
      const t = territorioDoPais(p.isoNum)!;
      expect(t.x0 * q.k + q.tx).toBeGreaterThanOrEqual(-0.5);
      expect(t.x1 * q.k + q.tx).toBeLessThanOrEqual(w + 0.5);
      expect(t.y0 * q.k + q.ty).toBeGreaterThanOrEqual(-0.5);
      expect(t.y1 * q.k + q.ty).toBeLessThanOrEqual(h + 0.5);
    }
    // o mundo (960 × 470) cobre a caixa inteira
    expect(q.tx).toBeLessThanOrEqual(0);
    expect(q.ty).toBeLessThanOrEqual(0);
    expect(960 * q.k + q.tx).toBeGreaterThanOrEqual(w - 0.5);
    expect(470 * q.k + q.ty).toBeGreaterThanOrEqual(h - 0.5);
  });
});
