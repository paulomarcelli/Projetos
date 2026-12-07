import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CriandoAnalise, passosDaCriacao } from "../components/analysis/v3/CriandoAnalise";

describe("Criando a análise", () => {
  it("só as etapas começadas viram passos: as feitas e a em andamento, nunca porcentagem", () => {
    expect(passosDaCriacao(["pergunta"])).toEqual([{ id: "Evidências", text: expect.stringMatching(/^Evidências: Buscando trechos/), status: "active" }]);
    const p = passosDaCriacao(["pergunta", "evidencias", "atores"]);
    expect(p.map((x) => [x.id, x.status])).toEqual([
      ["Evidências", "complete"],
      ["Sistema e atores", "active"],
    ]);
    expect(p.every((x) => !/%/.test(x.text))).toBe(true);
  });

  it("mostra a pergunta, o pensando com as etapas e o tempo; parar interrompe a análise", async () => {
    const aoInterromper = vi.fn();
    render(<CriandoAnalise pergunta="E se a China e os EUA romperem o comércio?" etapas={["pergunta", "evidencias", "atores"]} aoInterromper={aoInterromper} />);
    expect(screen.getByRole("region", { name: "Criação da análise" })).toHaveTextContent("E se a China e os EUA romperem o comércio?");
    expect(screen.getByRole("button", { name: /Criando a análise pelo método/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("list", { name: "Etapas do método prospectivo" })).toHaveTextContent(/Evidências.*feita.*Sistema e atores.*em andamento/);
    expect(screen.getByRole("list", { name: "Etapas do método prospectivo" })).not.toHaveTextContent("%");
    await userEvent.click(screen.getByRole("button", { name: "Interromper a análise" }));
    expect(aoInterromper).toHaveBeenCalledOnce();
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
