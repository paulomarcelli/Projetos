/**
 * Telas de conta v3 (design-system-v3.md §15): LayoutConta único com <main> e a marca antes do formulário (M5), nota de
 * acesso aberto antes do envio, resultado indisponível honesto abaixo do botão nas 4 telas, validação própria em
 * português (B5), um alerta-resumo só (B6) e sem "Manter conectado".
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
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

  it("avisa antes do envio que contas ainda não existem, com o caminho para a plataforma", () => {
    conta("/entrar");
    const nota = screen.getByRole("note");
    expect(nota).toHaveTextContent("Contas ainda não existem nesta versão: nenhuma senha é verificada e o acesso à plataforma é aberto.");
    expect(within(nota).getByRole("link", { name: /Ir para a plataforma/ })).toHaveAttribute("href", "/app");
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

  it("não finge autenticar: diz o que não aconteceu, abaixo do botão, e oferece a plataforma", async () => {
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
    // a nota do topo some depois do envio (o resultado a substitui)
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
});

describe("recuperar e redefinir senha", () => {
  it("recuperação não simula o envio e oferece a plataforma", async () => {
    const u = userEvent.setup();
    conta("/recuperar-senha");
    await u.type(screen.getByLabelText("E-mail"), "ana@instituicao.org");
    await u.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));
    const r = await screen.findByRole("alert");
    expect(r).toHaveTextContent("Recuperação ainda não disponível");
    expect(r).toHaveTextContent(/nenhuma mensagem foi enviada/);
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
    expect(r).toHaveTextContent(/a senha não foi alterada/);
    expect(within(r).getByRole("button", { name: "Continuar para a plataforma" })).toBeInTheDocument();
    expect(screen.queryByText("Senha alterada")).not.toBeInTheDocument();
  });
});
