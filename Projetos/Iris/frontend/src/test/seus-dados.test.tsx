/**
 * "Seus dados" em Configurações (LGPD, art. 18): baixar o que a Iris guarda da conta e apagar a conta. Apagar pede
 * confirmação, com o foco em "Cancelar"; se dá errado, a conta continua e a tela diz; se dá certo, o que era da pessoa
 * neste navegador some junto.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { PaginaEntrar } from "../pages/Autenticacao/PaginaEntrar";
import { PaginaConfiguracoes } from "../pages/Configuracoes/PaginaConfiguracoes";

const ANA = { id: "1", nome: "Ana", email: "ana@exemplo.org", google: false };
let pedidos: { metodo: string; url: string; corpo: unknown; csrf: string | null }[] = [];
let sessao: typeof ANA | null = ANA;

function servidor({ apagar = 200, baixar = 200, espera = Promise.resolve() as Promise<unknown> } = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const metodo = init?.method ?? "GET";
      pedidos.push({ metodo, url, corpo: init?.body ? JSON.parse(String(init.body)) : undefined, csrf: new Headers(init?.headers).get("X-Iris-CSRF") });
      const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
      if (url.endsWith("/auth/eu")) return json({ usuario: sessao, login_exigido: false, google: false, email_envio: false });
      if (url.endsWith("/health/ready")) return json({ status: "ready", checks: { database: "ok" }, optional: {} });
      await espera;
      if (url.endsWith("/auth/meus-dados")) return json({ conta: { nome: "Ana" } }, baixar);
      if (url.endsWith("/auth/apagar-conta")) {
        if (apagar === 200) sessao = null;
        return json(apagar === 200 ? { ok: true, documentos_apagados: 0, documentos_mantidos: 2 } : { detail: "falhou" }, apagar);
      }
      return json({}, 404);
    }),
  );
}

const abrir = () =>
  render(
    <MemoryRouter initialEntries={["/app/configuracoes"]}>
      <Routes>
        <Route path="/app/configuracoes" element={<PaginaConfiguracoes />} />
        <Route path="/entrar" element={<PaginaEntrar />} />
      </Routes>
    </MemoryRouter>,
  );
const painel = () => screen.getByRole("group", { name: "Apagar a conta" });

beforeEach(() => {
  pedidos = [];
  sessao = ANA;
  document.cookie = "iris_csrf=abc";
  localStorage.clear();
  for (const [chave, vazio] of [["conversas", []], ["rascunhos", []], ["favoritos", []], ["sinais", {}]] as const) armazenamentoLocal.gravar(armazenamentoLocal.chaves[chave], vazio);
});
afterEach(() => {
  document.cookie = "iris_csrf=; max-age=0";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("baixar meus dados", () => {
  it("baixa o arquivo do servidor e diz o nome dele", async () => {
    const u = userEvent.setup();
    let solta = () => {};
    servidor({ espera: new Promise<void>((r) => (solta = r)) });
    let guardado: Blob | undefined;
    Object.assign(URL, { createObjectURL: vi.fn((b: Blob) => ((guardado = b), "blob:x")), revokeObjectURL: vi.fn() });
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("iris-meus-dados.json");
    });
    abrir();
    await u.click(await screen.findByRole("button", { name: "Baixar meus dados" }));
    const espera = screen.getByRole("button", { name: "Preparando…" });
    expect(espera).toHaveAttribute("aria-disabled", "true");
    await u.click(espera); // um segundo toque não pede de novo
    solta();
    expect(await screen.findByText("Arquivo baixado: iris-meus-dados.json.")).toHaveAttribute("role", "status");
    expect(clique).toHaveBeenCalledTimes(1);
    expect(JSON.parse(await guardado!.text())).toEqual({ conta: { nome: "Ana" } });
    expect(pedidos.filter((p) => p.url.endsWith("/auth/meus-dados"))).toHaveLength(1);
  });

  it("se o servidor falha, avisa e nada é baixado", async () => {
    const u = userEvent.setup();
    servidor({ baixar: 500 });
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    abrir();
    await u.click(await screen.findByRole("button", { name: "Baixar meus dados" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para baixar agora. Tente de novo.");
    expect(clique).not.toHaveBeenCalled();
  });

  it("sem conta, não há dados para baixar nem apagar", async () => {
    sessao = null;
    servidor();
    abrir();
    expect(await screen.findByText(/Você não entrou numa conta/)).toBeInTheDocument();
    expect(screen.queryByText("Seus dados")).toBeNull();
  });
});

describe("apagar a conta", () => {
  it("pede confirmação, começa em Cancelar, e cancelar não muda nada", async () => {
    const u = userEvent.setup();
    servidor();
    abrir();
    await u.click(await screen.findByRole("button", { name: "Apagar a conta" }));
    expect(painel()).toHaveTextContent("Somem a conta, as sessões abertas e as suas análises. Não tem volta.");
    expect(painel()).toHaveTextContent("Ficam sem o seu nome.");
    expect(within(painel()).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Baixar meus dados" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Apagar a conta" })).toBeNull(); // o painel toma o lugar do botão
    await u.keyboard("{Enter}");
    expect(screen.queryByRole("group", { name: "Apagar a conta" })).toBeNull();
    expect(screen.getByRole("button", { name: "Apagar a conta" })).toHaveFocus();
    expect(pedidos.some((p) => p.metodo === "POST")).toBe(false);
  });

  it("Esc também fecha", async () => {
    const u = userEvent.setup();
    servidor();
    abrir();
    await u.click(await screen.findByRole("button", { name: "Apagar a conta" }));
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Apagar a conta" })).toBeNull();
  });

  it("apaga, limpa este navegador (menos as preferências) e leva à entrada com o aviso", async () => {
    const u = userEvent.setup();
    servidor();
    const { conversas, rascunhos } = armazenamentoLocal.chaves;
    armazenamentoLocal.gravar(conversas, [{ id: "c1" }]);
    armazenamentoLocal.gravar(rascunhos, [{ id: "r1" }]);
    localStorage.setItem("iris:policy-brief:edicoes:v1:a1", '{"titulo":"Meu"}');
    localStorage.setItem("iris:tema", "escuro");
    abrir();
    await u.click(await screen.findByRole("button", { name: "Apagar a conta" }));
    await u.click(within(painel()).getByRole("radio", { name: "Apagar também" }));
    expect(painel()).toHaveTextContent("Saem do acervo para todo mundo.");
    await u.click(within(painel()).getByRole("button", { name: "Apagar de vez" }));
    expect(await screen.findByRole("heading", { name: "Entrar" })).toBeInTheDocument();
    expect(screen.getByText("A sua conta foi apagada.")).toBeInTheDocument();
    const pedido = pedidos.find((p) => p.metodo === "POST")!;
    expect(pedido).toMatchObject({ corpo: { confirmar: "apagar minha conta", apagar_documentos: true }, csrf: "abc" });
    expect(armazenamentoLocal.ler(conversas, [])).toEqual([]);
    expect(armazenamentoLocal.ler(rascunhos, [])).toEqual([]);
    expect(Object.keys(localStorage)).toEqual(["iris:tema"]);
  });

  it("se o servidor falha, a conta continua, a tela diz e dá para tentar de novo", async () => {
    const u = userEvent.setup();
    servidor({ apagar: 500 });
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [{ id: "c1" }]);
    abrir();
    await u.click(await screen.findByRole("button", { name: "Apagar a conta" }));
    await u.click(within(painel()).getByRole("button", { name: "Apagar de vez" }));
    expect(await within(painel()).findByRole("alert")).toHaveTextContent("Não deu para apagar agora. A sua conta continua igual. Tente de novo.");
    expect(armazenamentoLocal.ler(armazenamentoLocal.chaves.conversas, [])).toEqual([{ id: "c1" }]);
    servidor();
    await u.click(within(painel()).getByRole("button", { name: "Apagar de vez" }));
    expect(await screen.findByText("A sua conta foi apagada.")).toBeInTheDocument();
  });

  it("sem resposta do servidor, não afirma que a conta continua", async () => {
    const u = userEvent.setup();
    servidor();
    abrir();
    await u.click(await screen.findByRole("button", { name: "Apagar a conta" }));
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("sem rede")));
    await u.click(within(painel()).getByRole("button", { name: "Apagar de vez" }));
    expect(await within(painel()).findByRole("alert")).toHaveTextContent("O servidor não respondeu. Confira a conexão e tente de novo.");
  });

  it("se a sessão já tinha acabado, não diz que a conta continua: mostra que ninguém entrou", async () => {
    const u = userEvent.setup();
    servidor({ apagar: 401 });
    abrir();
    await u.click(await screen.findByRole("button", { name: "Apagar a conta" }));
    sessao = null;
    await u.click(within(painel()).getByRole("button", { name: "Apagar de vez" }));
    expect(await screen.findByText(/Você não entrou numa conta/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/continua igual/)).toBeNull());
  });
});
