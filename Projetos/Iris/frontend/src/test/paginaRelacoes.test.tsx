/**
 * Página Mapa de relações (07/12/2026): só o mapa novo, com o seletor das análises do histórico de conversas
 * (useResultados, o mesmo caminho da Linha do tempo). Excluir a conversa tira a análise do seletor; sem análise, estado
 * vazio honesto.
 */
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { INVESTIGACAO_EXEMPLO } from "../previa/investigacao-exemplo";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { removerConversa } from "../components/analysis/conversa/historico";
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
    expect(await screen.findByRole("heading", { level: 2, name: "Quem se relaciona com quem" })).toBeInTheDocument();
    act(() => removerConversa("c1"));
    expect(await screen.findByText("O mapa se monta a partir das suas análises")).toBeInTheDocument();
  });
});
