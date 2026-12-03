import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HashRouter, MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { hashDaPrevia } from "../app/entrada";
import { LinkDeSalto } from "../components/common/LinkDeSalto";

describe("prévia publicada com HashRouter (M1)", () => {
  it("os endereços antigos da prévia viram rotas em hash", () => {
    expect(hashDaPrevia("#investigacao")).toBe("#/app/investigacoes/exemplo-flavio-2026");
    expect(hashDaPrevia("#cenario-a")).toBe("#/app/investigacoes/exemplo-flavio-2026/cenarios/A");
    expect(hashDaPrevia("#CENARIO-C")).toBe("#/app/investigacoes/exemplo-flavio-2026/cenarios/C");
    expect(hashDaPrevia("#relacoes")).toBe("#/app/relacoes");
    expect(hashDaPrevia("#app")).toBe("#/app");
  });

  it("hash já no formato novo, vazio ou desconhecido fica como está", () => {
    expect(hashDaPrevia("#/entrar")).toBeNull();
    expect(hashDaPrevia("#/app/investigacoes/x?parada=futuros")).toBeNull();
    expect(hashDaPrevia("")).toBeNull();
    expect(hashDaPrevia("#")).toBeNull();
    // um hash solto qualquer (ex.: âncora antiga) leva à landing, em vez de virar rota que não existe
    expect(hashDaPrevia("#conteudo")).toBe("#/");
  });
});

function Onde() {
  const l = useLocation();
  return <span data-testid="onde">{l.pathname + l.hash}</span>;
}

describe("link de salto (pular para o conteúdo, âncoras da landing)", () => {
  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  it("leva o foco ao alvo sem trocar a rota, mesmo com HashRouter", async () => {
    window.location.hash = "#/app";
    render(
      <HashRouter>
        <LinkDeSalto alvo="conteudo">Pular para o conteúdo</LinkDeSalto>
        <main id="conteudo">Conteúdo</main>
        <Onde />
      </HashRouter>,
    );
    expect(screen.getByTestId("onde")).toHaveTextContent("/app");
    await userEvent.click(screen.getByRole("link", { name: "Pular para o conteúdo" }));
    expect(screen.getByTestId("onde")).toHaveTextContent(/^\/app$/);
    expect(window.location.hash).toBe("#/app");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("funciona também fora do HashRouter", async () => {
    render(
      <MemoryRouter>
        <LinkDeSalto alvo="recursos">Recursos</LinkDeSalto>
        <section id="recursos" aria-label="Recursos" />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole("link", { name: "Recursos" }));
    expect(screen.getByRole("region", { name: "Recursos" })).toHaveFocus();
  });
});
