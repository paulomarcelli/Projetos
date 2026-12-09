/**
 * Telas de conta v3 (design-system-v3.md §15): LayoutConta único com <main> e a marca antes do formulário (M5),
 * resultado indisponível honesto abaixo do botão, validação própria em português (B5), um alerta-resumo só (B6).
 * Fase 6: as telas falam com `/auth/*`; aqui o `fetch` é falso (nenhuma rede), com uma resposta por rota.
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LayoutConta } from "../pages/Autenticacao/LayoutConta";
import { PaginaCriarConta } from "../pages/Autenticacao/PaginaCriarConta";
import { PaginaEntrar } from "../pages/Autenticacao/PaginaEntrar";
import { PaginaRecuperarSenha } from "../pages/Autenticacao/PaginaRecuperarSenha";
import { PaginaRedefinirSenha } from "../pages/Autenticacao/PaginaRedefinirSenha";
import { autenticacao } from "../services/autenticacao";

function Local() {
  return <span data-testid="local">{useLocation().pathname}</span>;
}

function conta(caminho: string) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route element={<LayoutConta />}>
          <Route path="/entrar" element={<PaginaEntrar />} />
          <Route path="/criar-conta" element={<PaginaCriarConta />} />
          <Route path="/recuperar-senha" element={<PaginaRecuperarSenha />} />
          <Route path="/redefinir-senha" element={<PaginaRedefinirSenha />} />
        </Route>
        <Route path="*" element={<Local />} />
      </Routes>
    </MemoryRouter>,
  );
}

const antes = (a: Node, b: Node) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

type Resposta = { status: number; corpo?: unknown };
const EU_SEM_SESSAO = { usuario: null, csrf: null, login_exigido: false, google: false, email_envio: false };

/** `fetch` falso: cada rota responde o que o teste mandar; o resto é 503 indisponível. Guarda os pedidos. */
function servidor(rotas: Record<string, Resposta | (() => Resposta)> = {}) {
  const pedidos: { caminho: string; init?: RequestInit }[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (entrada, init) => {
    const caminho = String(entrada);
    pedidos.push({ caminho, init });
    const r = rotas[caminho] ?? (caminho === "/auth/eu" ? { status: 200, corpo: EU_SEM_SESSAO } : { status: 503, corpo: { detail: "indisponível" } });
    const { status, corpo } = typeof r === "function" ? r() : r;
    return new Response(corpo === undefined ? null : JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
  });
  return pedidos;
}

beforeEach(() => {
  servidor();
});
afterEach(() => vi.restoreAllMocks());

describe("moldura de conta (§15.2, M5)", () => {
  it("toda tela tem um <main>, um h1 e a marca vem antes do formulário no Tab", () => {
    for (const caminho of ["/entrar", "/criar-conta", "/recuperar-senha", "/redefinir-senha?token=abc"]) {
      const { unmount } = conta(caminho);
      expect(screen.getAllByRole("main")).toHaveLength(1);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      const marca = screen.getAllByRole("link", { name: /Iris, voltar ao site/ })[0];
      const voltar = screen.getByRole("link", { name: /Voltar ao site/ });
      const primeiroCampo = within(screen.getByRole("main")).queryAllByRole("textbox").concat(within(screen.getByRole("main")).queryAllByLabelText(/senha/i))[0];
      expect(antes(marca, primeiroCampo)).toBe(true);
      expect(antes(voltar, primeiroCampo)).toBe(true);
      expect(screen.getByRole("main")).toContainElement(screen.getByRole("heading", { level: 1 }));
      unmount();
    }
  });

  it("usa os tokens v3 (sem a pílula Cristal nem a foto)", () => {
    const { container } = conta("/entrar");
    expect(container.querySelector(".iris-v3")).not.toBeNull();
    expect(container.innerHTML).not.toMatch(/sip-|plenario/);
  });
});

describe("entrar", () => {
  it("formulário v3: rótulos, autocomplete, o olho com aria-pressed, sem Google e sem 'Manter conectado'", async () => {
    const u = userEvent.setup();
    conta("/entrar");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Entrar");
    const email = screen.getByLabelText("E-mail");
    const senha = screen.getByLabelText("Senha");
    expect(email).toHaveAttribute("autocomplete", "email");
    expect(senha).toHaveAttribute("autocomplete", "current-password");
    expect(email.closest("form")).toHaveAttribute("novalidate");
    expect(email).not.toBeRequired();
    const olho = screen.getByRole("button", { name: "Mostrar a senha" });
    expect(olho).toHaveAttribute("aria-pressed", "false");
    await u.type(senha, "segredo");
    await u.click(olho);
    expect(senha).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Esconder a senha" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /Google/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Manter conectado/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Manter conectado/)).not.toBeInTheDocument();
  });

  it("com login no servidor (Fase 6), não mostra mais a nota de acesso aberto", () => {
    conta("/entrar");
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("envio vazio: erros em português ligados aos campos, um alerta-resumo só e o foco no primeiro (B5, B6)", async () => {
    const u = userEvent.setup();
    conta("/entrar");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    const alertas = screen.getAllByRole("alert");
    expect(alertas).toHaveLength(1);
    expect(alertas[0]).toHaveTextContent("2 campos precisam de ajuste.");
    const email = screen.getByLabelText("E-mail");
    expect(email).toHaveFocus();
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription(/Digite um e-mail válido, como nome@instituicao.org./);
    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription(/Digite a sua senha./);
    expect(screen.queryByText("Login ainda não disponível")).not.toBeInTheDocument();
  });

  it("servidor sem as rotas de login: diz o que não aconteceu, abaixo do botão, e oferece a plataforma", async () => {
    const u = userEvent.setup();
    conta("/entrar");
    await u.type(screen.getByLabelText("E-mail"), "pesquisa@instituicao.org");
    await u.type(screen.getByLabelText("Senha"), "segredo");
    const botao = screen.getByRole("button", { name: "Entrar" });
    await u.click(botao);
    const resultado = await screen.findByRole("alert");
    expect(resultado).toHaveTextContent("Login ainda não disponível");
    expect(resultado).toHaveTextContent("A autenticação ainda não existe no servidor, então nenhuma senha foi verificada. Nesta versão, o acesso à plataforma é aberto.");
    expect(antes(botao, resultado)).toBe(true);
    // com login no servidor, não há mais a nota de acesso aberto
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    // os valores ficam
    expect(screen.getByLabelText("E-mail")).toHaveValue("pesquisa@instituicao.org");
    await u.click(within(resultado).getByRole("button", { name: "Continuar para a plataforma" }));
    expect(screen.getByTestId("local")).toHaveTextContent("/app");
  });

  it("carregando: o botão diz 'Entrando…', fica ocupado e não aceita segundo envio", async () => {
    const u = userEvent.setup();
    let soltar: (v: { tipo: "indisponivel" }) => void = () => {};
    const espia = vi.spyOn(autenticacao, "entrar").mockImplementation(() => new Promise((r) => (soltar = r)));
    conta("/entrar");
    await u.type(screen.getByLabelText("E-mail"), "pesquisa@instituicao.org");
    await u.type(screen.getByLabelText("Senha"), "segredo");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
    const ocupado = screen.getByRole("button", { name: /Entrando…/ });
    expect(ocupado).toHaveAttribute("aria-busy", "true");
    await u.click(ocupado);
    expect(espia).toHaveBeenCalledTimes(1);
    soltar({ tipo: "indisponivel" });
    expect(await screen.findByText("Login ainda não disponível")).toBeInTheDocument();
  });

  it("leva à recuperação de senha e à criação de conta", async () => {
    const u = userEvent.setup();
    conta("/entrar");
    await u.click(screen.getByRole("link", { name: "Esqueci a senha" }));
    expect(await screen.findByRole("heading", { name: "Recuperar a senha" })).toBeInTheDocument();
    await u.click(screen.getByRole("link", { name: /Voltar para a entrada/ }));
    await u.click(await screen.findByRole("link", { name: "Criar conta" }));
    expect(await screen.findByRole("heading", { name: "Crie a sua conta" })).toBeInTheDocument();
  });
});

describe("criar conta", () => {
  it("valida cada campo, marca as regras com palavra (falta/ok) e não finge criar a conta", async () => {
    const u = userEvent.setup();
    conta("/criar-conta");
    await u.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent("4 campos precisam de ajuste.");
    expect(screen.getByLabelText("Nome")).toHaveFocus();
    expect(screen.getByLabelText("Confirmar senha")).toHaveAccessibleDescription(/As duas senhas precisam ser iguais./);

    await u.type(screen.getByLabelText("Nome"), "Ana Pesquisadora");
    await u.type(screen.getByLabelText("E-mail"), "ana@instituicao.org");
    const senha = screen.getByLabelText("Senha");
    expect(senha).toHaveAttribute("autocomplete", "new-password");
    await u.type(senha, "curta");
    expect(screen.getByText(/Pelo menos 10 caracteres/).closest("li")).toHaveTextContent(/falta/);
    await u.clear(senha);
    await u.type(senha, "relacoes2026");
    expect(screen.getByText(/Pelo menos 10 caracteres/).closest("li")).toHaveTextContent(/ok/);
    expect(senha).toHaveAccessibleDescription(/Pelo menos 10 caracteres/);
    await u.type(screen.getByLabelText("Confirmar senha"), "relacoes2026");
    await u.click(screen.getByRole("button", { name: "Criar conta" }));
    const r = await screen.findByRole("alert");
    expect(r).toHaveTextContent("Cadastro ainda não disponível");
    expect(r).toHaveTextContent(/nenhuma conta foi criada e nenhum dado foi enviado/);
    expect(within(r).getByRole("button", { name: "Continuar para a plataforma" })).toBeInTheDocument();
    expect(screen.queryByText(/Confirme o seu e-mail|Conta criada/)).not.toBeInTheDocument();
  });

  it("sem sessão depois do cadastro (e-mail já tinha conta): mensagem que não revela isso", async () => {
    servidor({ "/auth/criar-conta": { status: 200, corpo: { ok: true, confirmar_email: false } } });
    const u = userEvent.setup();
    conta("/criar-conta");
    await u.type(screen.getByLabelText("Nome"), "Ana Pesquisadora");
    await u.type(screen.getByLabelText("E-mail"), "ana@instituicao.org");
    await u.type(screen.getByLabelText("Senha"), "relacoes2026");
    await u.type(screen.getByLabelText("Confirmar senha"), "relacoes2026");
    await u.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Se você já tem conta, entre com a sua senha.");
    expect(screen.queryByTestId("local")).not.toBeInTheDocument();
  });

  it("conta nova com sessão aberta: vai direto para /app", async () => {
    servidor({
      "/auth/criar-conta": { status: 200, corpo: { ok: true, confirmar_email: false } },
      "/auth/eu": { status: 200, corpo: { ...EU_SEM_SESSAO, usuario: { id: "1", nome: "Ana", email: "ana@instituicao.org", google: false } } },
    });
    const u = userEvent.setup();
    conta("/criar-conta");
    await u.type(screen.getByLabelText("Nome"), "Ana Pesquisadora");
    await u.type(screen.getByLabelText("E-mail"), "ana@instituicao.org");
    await u.type(screen.getByLabelText("Senha"), "relacoes2026");
    await u.type(screen.getByLabelText("Confirmar senha"), "relacoes2026");
    await u.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByTestId("local")).toHaveTextContent("/app");
  });
});

describe("recuperar e redefinir senha", () => {
  it("recuperação não simula o envio e oferece a plataforma", async () => {
    const u = userEvent.setup();
    conta("/recuperar-senha");
    await u.type(screen.getByLabelText("E-mail"), "ana@instituicao.org");
    await u.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));
    const r = await screen.findByRole("alert");
    expect(r).toHaveTextContent("Recuperação ainda não disponível");
    expect(r).toHaveTextContent("O envio de e-mail ainda não está configurado no servidor, então nenhuma mensagem foi enviada.");
    expect(within(r).getByRole("button", { name: "Continuar para a plataforma" })).toBeInTheDocument();
    expect(screen.queryByText(/Verifique o seu e-mail/)).not.toBeInTheDocument();
  });

  it("sem token, explica o link incompleto e não mostra o formulário", () => {
    conta("/redefinir-senha");
    expect(screen.getByRole("heading", { level: 1, name: "Link inválido ou incompleto" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Nova senha")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pedir um novo link" })).toHaveAttribute("href", "/recuperar-senha");
  });

  it("com token, pede a nova senha e não declara a troca sem o servidor", async () => {
    const u = userEvent.setup();
    conta("/redefinir-senha?token=abc");
    expect(screen.getByRole("heading", { level: 1, name: "Crie uma nova senha" })).toBeInTheDocument();
    await u.type(screen.getByLabelText("Nova senha"), "relacoes2026");
    await u.type(screen.getByLabelText("Confirmar a nova senha"), "relacoes2026");
    await u.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    const r = await screen.findByRole("alert");
    expect(r).toHaveTextContent("Redefinição ainda não disponível");
    expect(r).toHaveTextContent("O envio de e-mail ainda não está configurado no servidor, então a senha não foi alterada.");
    expect(within(r).getByRole("button", { name: "Continuar para a plataforma" })).toBeInTheDocument();
    expect(screen.queryByText("Senha alterada")).not.toBeInTheDocument();
  });
});

describe("login no servidor (Fase 6)", () => {
  async function preencherEEntrar() {
    const u = userEvent.setup();
    await u.type(screen.getByLabelText("E-mail"), "ana@instituicao.org");
    await u.type(screen.getByLabelText("Senha"), "relacoes2026");
    await u.click(screen.getByRole("button", { name: "Entrar" }));
  }

  it("senha certa: só depois do servidor confirmar vai para a plataforma, com JSON no corpo", async () => {
    const pedidos = servidor({ "/auth/entrar": { status: 200, corpo: { ok: true, confirmar_email: false } } });
    conta("/entrar");
    await preencherEEntrar();
    expect(await screen.findByTestId("local")).toHaveTextContent("/app");
    const p = pedidos.find((x) => x.caminho === "/auth/entrar");
    expect(p?.init?.method).toBe("POST");
    expect(JSON.parse(String(p?.init?.body))).toEqual({ email: "ana@instituicao.org", senha: "relacoes2026" });
  });

  it("senha errada: a mensagem do servidor abaixo do botão, sem sair da tela", async () => {
    servidor({ "/auth/entrar": { status: 401, corpo: { detail: "E-mail ou senha incorretos." } } });
    conta("/entrar");
    await preencherEEntrar();
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
    expect(screen.queryByTestId("local")).not.toBeInTheDocument();
  });

  it("servidor fora do ar: erro de conexão, sem fingir login", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    conta("/entrar");
    await preencherEEntrar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível falar com o servidor.");
  });

  it("'Continuar com o Google' só aparece quando o servidor diz que está configurado, em Entrar e em Criar conta", async () => {
    conta("/entrar");
    await screen.findByLabelText("E-mail");
    expect(screen.queryByRole("link", { name: "Continuar com o Google" })).not.toBeInTheDocument();
    expect(screen.queryByRole("separator", { name: "ou" })).not.toBeInTheDocument();
    cleanup();
    servidor({ "/auth/eu": { status: 200, corpo: { ...EU_SEM_SESSAO, google: true } } });
    conta("/entrar");
    expect(await screen.findByRole("link", { name: "Continuar com o Google" })).toHaveAttribute("href", "/auth/google/inicio");
    expect(screen.getByRole("separator", { name: "ou" })).toBeInTheDocument();
    // a Apple ainda não existe no servidor: sem `apple: true`, o botão fica escondido
    expect(screen.queryByRole("link", { name: "Continuar com a Apple" })).not.toBeInTheDocument();
    cleanup();
    conta("/criar-conta");
    expect(await screen.findByRole("link", { name: "Continuar com o Google" })).toHaveAttribute("href", "/auth/google/inicio");
  });

  it("'Continuar com a Apple' aparece quando o servidor trouxer apple: true", async () => {
    servidor({ "/auth/eu": { status: 200, corpo: { ...EU_SEM_SESSAO, apple: true } } });
    conta("/entrar");
    expect(await screen.findByRole("link", { name: "Continuar com a Apple" })).toHaveAttribute("href", "/auth/apple/inicio");
    expect(screen.queryByRole("link", { name: "Continuar com o Google" })).not.toBeInTheDocument();
  });

  it("volta do Google com erro: avisa sem detalhes", () => {
    conta("/entrar?erro=google");
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível entrar com o Google. Tente de novo.");
  });
});
