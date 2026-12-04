import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CriandoAnalise, passosDaCriacao } from "../components/analysis/v3/CriandoAnalise";
import { ThinkingPromptInput } from "../components/ui/thinking-prompt-input";

describe("Criando a análise (ThinkingPromptInput)", () => {
  it("só as etapas começadas viram passos: as feitas e a em andamento, nunca porcentagem", () => {
    expect(passosDaCriacao(["pergunta"])).toEqual([{ id: "Evidências", text: expect.stringMatching(/^Evidências: Buscando trechos/), status: "active" }]);
    const p = passosDaCriacao(["pergunta", "evidencias", "atores"]);
    expect(p.map((x) => [x.id, x.status])).toEqual([
      ["Evidências", "complete"],
      ["Sistema e atores", "active"],
    ]);
    expect(p.every((x) => !/%/.test(x.text))).toBe(true);
  });

  it("mostra a pergunta, o pensando com as etapas e o tempo; parar interrompe a análise; sem o botão Think", async () => {
    const aoInterromper = vi.fn();
    render(<CriandoAnalise pergunta="E se a China e os EUA romperem o comércio?" etapas={["pergunta", "evidencias", "atores"]} aoInterromper={aoInterromper} />);
    expect(screen.getByRole("region", { name: "Criação da análise" })).toHaveTextContent("E se a China e os EUA romperem o comércio?");
    expect(screen.getByRole("button", { name: /Criando a análise pelo método/ })).toBeDisabled();
    expect(screen.getByText(/^Evidências:/)).toBeInTheDocument();
    expect(screen.getByText(/^Sistema e atores:/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Think/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Interromper a análise" }));
    expect(aoInterromper).toHaveBeenCalledOnce();
  });

  it("o componente original segue igual sem labels: textos em inglês e o botão Think", async () => {
    const aoEnviar = vi.fn();
    render(<ThinkingPromptInput onSubmit={aoEnviar} />);
    const campo = screen.getByRole("textbox", { name: "Ask anything" });
    expect(screen.getByRole("button", { name: /Think/, pressed: true })).toBeInTheDocument();
    await userEvent.type(campo, "Olá{Enter}");
    expect(aoEnviar).toHaveBeenCalledWith("Olá", { think: true });
  });
});

describe("Criando a análise: o texto digitado não se perde", () => {
  it("o campo é controlado pela conversa (valor e mudança vêm de fora)", async () => {
    const mudar = vi.fn();
    render(<CriandoAnalise pergunta="P?" etapas={["pergunta"]} aoInterromper={() => {}} texto="já digitado" aoMudarTexto={mudar} />);
    const campo = screen.getByRole("textbox");
    expect(campo).toHaveValue("já digitado");
    await userEvent.type(campo, "!");
    expect(mudar).toHaveBeenLastCalledWith("já digitado!");
  });
});
