import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NovaInvestigacaoConversacional } from "../components/research/consulta/NovaInvestigacaoConversacional";
import { CaixaPresa } from "../components/common/CaixaPresa";

const altura = () => document.documentElement.style.getPropertyValue("--altura-base");

afterEach(() => vi.restoreAllMocks());

describe("a caixa presa embaixo não cobre o que a pessoa precisa ver", () => {
  it("conta a própria altura à página, e esquece ao sair", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ height: 116.4 } as DOMRect);
    const { unmount } = render(<CaixaPresa>campo</CaixaPresa>);
    expect(altura()).toBe("117px");
    unmount();
    expect(altura()).toBe("");
  });

  it("a rolagem e o foco do teclado param antes da barra de cima e da caixa de baixo", () => {
    const css = readFileSync("src/styles/globais.css", "utf-8");
    expect(css).toMatch(/scroll-padding-top:[^;]*--altura-topo/);
    expect(css).toMatch(/scroll-padding-bottom:[^;]*--altura-base/);
  });

  it("a delimitação usa a caixa presa", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ height: 100, bottom: 0, top: 0 } as DOMRect);
    render(
      <MemoryRouter>
        <NovaInvestigacaoConversacional />
      </MemoryRouter>,
    );
    const campo = screen.getAllByRole("textbox")[0];
    fireEvent.change(campo, { target: { value: "Como a China pode mudar a ordem regional até 2030?" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(altura()).toBe("100px");
  });
});
