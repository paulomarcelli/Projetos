import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { lazy, Suspense } from "react";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Protecao } from "../components/common/Protecao";

/** A rede de proteção: uma parte que quebra não derruba a tela, e a mensagem diz o que houve. */

const Quebra = () => {
  throw new Error("dado sem horizonte");
};

// O React escreve no console todo erro que a proteção segura; aqui o erro é o próprio teste.
beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe("proteção das telas", () => {
  it("um bloco que quebra vira aviso com o nome dele, e o resto da tela continua", () => {
    render(
      <MemoryRouter>
        <p>Resto da análise</p>
        <Protecao nome="O mapa de relações">
          <Quebra />
        </Protecao>
      </MemoryRouter>,
    );
    expect(screen.getByText("Resto da análise")).toBeInTheDocument();
    expect(screen.getByText("O mapa de relações não abriu")).toBeInTheDocument();
    expect(screen.getByText(/conversas e análises continuam salvas/)).toBeInTheDocument();
    expect(screen.getByText("Error: dado sem horizonte")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Recarregar a página" })).toBeInTheDocument();
  });

  it("arquivo que não baixou: fala da conexão e da versão nova, sem dados técnicos", async () => {
    const Tela = lazy(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module: /assets/x.js")));
    render(
      <MemoryRouter>
        <Protecao>
          <Suspense fallback={null}>
            <Tela />
          </Suspense>
        </Protecao>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { level: 1, name: "Esta tela não abriu" })).toBeInTheDocument();
    expect(screen.getByText(/A conexão falhou ou saiu uma versão nova/)).toBeInTheDocument();
    expect(screen.queryByText("Dados técnicos")).not.toBeInTheDocument();
  });

  it("trocar de página limpa o erro", async () => {
    render(
      <MemoryRouter initialEntries={["/quebra"]}>
        <Link to="/boa">Ir</Link>
        <Protecao>
          <Routes>
            <Route path="/quebra" element={<Quebra />} />
            <Route path="/boa" element={<p>Tela boa</p>} />
          </Routes>
        </Protecao>
      </MemoryRouter>,
    );
    expect(screen.getByText("Esta tela não abriu")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("link", { name: "Ir" }));
    expect(screen.getByText("Tela boa")).toBeInTheDocument();
    expect(screen.queryByText("Esta tela não abriu")).not.toBeInTheDocument();
  });
});
