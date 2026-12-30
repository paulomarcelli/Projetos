/**
 * A porta da plataforma quando o servidor exige conta (`IRIS_EXIGIR_LOGIN`): sem sessão, a pessoa vai para Entrar antes de
 * preencher qualquer coisa e volta para o endereço que pediu. Com acesso livre ou sem resposta do servidor, nada muda.
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PortaDeEntrada } from "../app/PortaDeEntrada";
import { voltaSegura } from "../config/rotas";
import { PaginaCriarConta } from "../pages/Autenticacao/PaginaCriarConta";
import { PaginaEntrar } from "../pages/Autenticacao/PaginaEntrar";
import { PaginaRecuperarSenha } from "../pages/Autenticacao/PaginaRecuperarSenha";
import { buscarAnalise } from "../services/analises";
import { listarDocumentos } from "../services/api";
import { perguntarAoServidor } from "../services/conversa";
import { buscarRelacoesEntrePaises } from "../services/grafo";

const ANA = { id: "1", nome: "Ana", email: "ana@instituicao.org", google: false };
const SEM_SESSAO = { detail: "Entre na sua conta para continuar.", code: "login_required" };

let sessao: typeof ANA | null;
let exigido: boolean;
/** Status do que não é `/auth/eu`: 200, 401 (sem sessão) ou 503. */
let resto: number;

function Local() {
  const l = useLocation();
  return <span data-testid="local">{l.pathname + l.search}</span>;
}

function abrir(endereco: string) {
  return render(
    <MemoryRouter initialEntries={[endereco]}>
      <Local />
      <Routes>
        <Route path="/entrar" element={<PaginaEntrar />} />
        <Route path="/criar-conta" element={<PaginaCriarConta />} />
        <Route path="/recuperar-senha" element={<PaginaRecuperarSenha />} />
        <Route path="/app/*" element={<PortaDeEntrada><p>A plataforma</p></PortaDeEntrada>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  sessao = null;
  exigido = true;
  resto = 200;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
      if (url.endsWith("/auth/eu")) return json({ usuario: sessao, csrf: null, login_exigido: exigido, google: false, email_envio: false });
      if (resto !== 200) return json(resto === 401 ? SEM_SESSAO : { detail: "fora do ar", code: "indisponivel" }, resto);
      if (url.endsWith("/auth/entrar") || url.endsWith("/auth/criar-conta")) sessao = ANA;
      return json({ ok: true, confirmar_email: false });
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = "iris_csrf=; max-age=0";
});

describe("porta da plataforma", () => {
  it("sem sessão e com conta exigida: vai para Entrar, sem mostrar a plataforma, e volta para onde ia", async () => {
    const u = userEvent.setup();
    abrir("/app/investigacoes/a1?parada=futuros");
    expect(await screen.findByRole("heading", { level: 1, name: "Entrar" })).toBeInTheDocument();
    expect(screen.queryByText("A plataforma")).toBeNull();
    expect(screen.getByTestId("local")).toHaveTextContent("/entrar?volta=%2Fapp%2Finvestigacoes%2Fa1%3Fparada%3Dfuturos");
    await u.type(screen.getByLabelText("E-mail"), ANA.email);
    await u.type(screen.getByLabelText("Senha"), "segredo-longo");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("A plataforma")).toBeInTheDocument();
    expect(screen.getByTestId("local")).toHaveTextContent("/app/investigacoes/a1?parada=futuros");
  });

  it("quem ia para a tela inicial recebe o endereço limpo", async () => {
    abrir("/app");
    await screen.findByRole("heading", { level: 1, name: "Entrar" });
    expect(screen.getByTestId("local")).toHaveTextContent(/^\/entrar$/);
  });

  it("criar a conta também leva de volta ao endereço pedido", async () => {
    const u = userEvent.setup();
    abrir("/app/linha-do-tempo");
    await u.click(await screen.findByRole("link", { name: "Criar conta" }));
    await u.type(await screen.findByLabelText("Nome"), "Ana");
    await u.type(screen.getByLabelText("E-mail"), ANA.email);
    await u.type(screen.getByLabelText("Senha"), "relacoes2026");
    await u.type(screen.getByLabelText("Confirmar senha"), "relacoes2026");
    await u.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByText("A plataforma")).toBeInTheDocument();
    expect(screen.getByTestId("local")).toHaveTextContent("/app/linha-do-tempo");
  });

  it("com acesso livre, abre sem conta", async () => {
    exigido = false;
    abrir("/app/investigacoes");
    expect(await screen.findByText("A plataforma")).toBeInTheDocument();
  });

  it("se o servidor não responde, abre: cada tela diz que está sem conexão", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    abrir("/app");
    expect(await screen.findByText("A plataforma")).toBeInTheDocument();
  });

  it("servidor que aceita o pedido e nunca responde: a espera tem limite", async () => {
    vi.spyOn(AbortSignal, "timeout").mockImplementation(() => {
      const c = new AbortController();
      setTimeout(() => c.abort(), 5);
      return c.signal;
    });
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => new Promise((_, falhar) => init.signal?.addEventListener("abort", () => falhar(new DOMException("", "TimeoutError"))))));
    abrir("/app");
    expect(await screen.findByText("A plataforma")).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("com sessão, abre na hora, sem esperar a conferência", async () => {
    document.cookie = "iris_csrf=abc";
    sessao = ANA;
    abrir("/app");
    expect(screen.getByText("A plataforma")).toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.getByText("A plataforma")).toBeInTheDocument();
  });

  it("a sessão acaba no meio do uso: qualquer pedido recusado leva a Entrar, com a volta guardada", async () => {
    const pedidos: Record<string, () => Promise<unknown>> = {
      documentos: () => listarDocumentos(),
      análise: () => buscarAnalise("a1"),
      mapa: () => buscarRelacoesEntrePaises(null),
      pergunta: async () => {
        for await (const _ of perguntarAoServidor("E se?", { anteriores: [] }, new AbortController().signal)) void _;
      },
    };
    for (const [nome, pedir] of Object.entries(pedidos)) {
      document.cookie = "iris_csrf=abc";
      sessao = ANA;
      resto = 200;
      const { unmount } = abrir("/app/conversas/c1");
      await waitFor(() => expect(fetch).toHaveBeenCalled());
      expect(screen.getByText("A plataforma")).toBeInTheDocument();
      sessao = null;
      resto = 401;
      await act(async () => {
        await pedir().catch(() => {});
      });
      expect(await screen.findByRole("heading", { level: 1, name: "Entrar" }), nome).toBeInTheDocument();
      expect(screen.getByTestId("local"), nome).toHaveTextContent("volta=%2Fapp%2Fconversas%2Fc1");
      unmount();
    }
  });
});

describe("endereço de volta", () => {
  it("só aceita endereços da plataforma", () => {
    expect(voltaSegura("/app/investigacoes/x?parada=futuros")).toBe("/app/investigacoes/x?parada=futuros");
    expect(voltaSegura("/app?tema=1")).toBe("/app?tema=1");
    for (const ruim of [null, "", "/", "/apple", "//mau.example/app", "https://mau.example/app", "javascript:alert(1)", "/app\\..\\x", "app/x"]) expect(voltaSegura(ruim), String(ruim)).toBe("/app");
  });
});

describe("servidor sem resposta com conta exigida", () => {
  it("Entrar não diz que o acesso é aberto nem oferece uma porta que está fechada", async () => {
    const u = userEvent.setup();
    abrir("/entrar");
    await u.type(screen.getByLabelText("E-mail"), ANA.email);
    await u.type(screen.getByLabelText("Senha"), "segredo-longo");
    resto = 503;
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    const aviso = await screen.findByRole("alert");
    expect(aviso).toHaveTextContent("O servidor não conseguiu responder agora, então nenhuma senha foi verificada. Tente de novo em alguns minutos.");
    expect(aviso).not.toHaveTextContent(/acesso à plataforma é aberto/);
    expect(screen.queryByRole("button", { name: "Continuar para a plataforma" })).toBeNull();
  });

  it("Recuperar a senha explica o que falta e não oferece a plataforma", async () => {
    const u = userEvent.setup();
    abrir("/recuperar-senha");
    await u.type(screen.getByLabelText("E-mail"), ANA.email);
    resto = 503;
    await u.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O envio de e-mail ainda não está configurado no servidor, então nenhuma mensagem foi enviada.");
    expect(screen.queryByRole("button", { name: "Continuar para a plataforma" })).toBeNull();
    expect(screen.getByRole("link", { name: /Voltar para a entrada/ })).toBeInTheDocument();
  });
});
