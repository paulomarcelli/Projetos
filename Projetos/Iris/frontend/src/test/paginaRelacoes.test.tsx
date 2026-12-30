/**
 * Página Mapa de relações (07/12/2026): só o mapa novo, com o seletor das análises do histórico de conversas
 * (useResultados, o mesmo caminho da Linha do tempo). Excluir a conversa tira a análise do seletor; sem análise, estado
 * vazio honesto.
 */
import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { INVESTIGACAO_EXEMPLO } from "../previa/investigacao-exemplo";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { removerConversa } from "../components/analysis/conversa/historico";
import type { Conversa } from "../types/conversa";

const pedidos: string[] = [];
/** Análises que só chegam quando o teste manda ("lenta-1", "lenta-2"…). */
const chegam = new Map<string, () => void>();
vi.mock("../services/analises", async (original) => {
  const mod = await original<typeof import("../services/analises")>();
  return {
    ...mod,
    buscarAnalise: async (id: string, sinal?: AbortSignal) => {
      pedidos.push(id);
      if (id.startsWith("lenta-")) {
        await new Promise<void>((ok, erro) => {
          chegam.set(id, ok);
          sinal?.addEventListener("abort", () => erro(new DOMException("cancelado", "AbortError")));
        });
        return { estado: "pronta", r: { ...INVESTIGACAO_EXEMPLO, id, pergunta: `Pergunta da ${id}` } };
      }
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

function pagina(endereco = "/app/relacoes") {
  return render(
    <MemoryRouter initialEntries={[endereco]}>
      <Routes>
        <Route path="/app/relacoes/:id?" element={<PaginaRelacoes />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, []);
  pedidos.length = 0;
  chegam.clear();
});

const chega = (id: string) => act(async () => chegam.get(id)!());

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

  it("cada análise é pedida uma vez só, mesmo quando as outras chegam antes", async () => {
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa("c1", "lenta-1"), conversa("c2", "lenta-2"), conversa("c3", "lenta-3")]);
    pagina();
    for (const id of ["lenta-3", "lenta-2", "lenta-1"]) await chega(id);
    const seletor = await screen.findByRole("combobox", { name: "Análise" });
    expect(within(seletor).getAllByRole("option")).toHaveLength(3);
    expect(pedidos).toEqual(["lenta-1", "lenta-2", "lenta-3"]);
  });

  it("com a análise no endereço, espera por ela em vez de mostrar outra", async () => {
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa("c1", "lenta-1"), conversa("c2", "lenta-2")]);
    pagina("/app/relacoes/lenta-2");
    await chega("lenta-1");
    expect(screen.getByText("Buscando as suas análises")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Análise" })).toBeNull();
    await chega("lenta-2");
    expect(await screen.findByRole("combobox", { name: "Análise" })).toHaveValue("lenta-2");
  });

  it("sem análise no endereço, abre a mais recente e não troca depois", async () => {
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa("c1", "lenta-1"), conversa("c2", "lenta-2")]);
    pagina();
    await chega("lenta-2");
    expect(screen.queryByRole("combobox", { name: "Análise" })).toBeNull();
    await chega("lenta-1");
    expect(await screen.findByRole("combobox", { name: "Análise" })).toHaveValue("lenta-1");
  });

  it("um endereço que não está no histórico abre a mais recente", async () => {
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa("c1", "real-1")]);
    pagina("/app/relacoes/apagada");
    expect(await screen.findByRole("combobox", { name: "Análise" })).toHaveValue("real-1");
  });
});
