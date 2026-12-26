import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CriandoAnalise } from "../components/analysis/v3/CriandoAnalise";
import { etapasDoProgresso } from "../components/analysis/v3/progresso";

describe("Criando a análise", () => {
  it("o estado de cada etapa sai das etapas emitidas pelo motor, nunca de uma porcentagem", () => {
    const estados = (...e: Parameters<typeof etapasDoProgresso>[0]) => etapasDoProgresso(e, null, false).map((x) => x.estado);
    expect(estados("pergunta")).toEqual(["andamento", "aguardando", "aguardando", "aguardando", "aguardando"]);
    expect(estados("pergunta", "evidencias", "atores")).toEqual(["feita", "andamento", "aguardando", "aguardando", "aguardando"]);
    // fatores e cenários saem juntos do motor
    expect(estados("pergunta", "evidencias", "atores", "cenarios")).toEqual(["feita", "feita", "andamento", "andamento", "aguardando"]);
    const parou = etapasDoProgresso(["pergunta", "evidencias", "atores"], null, true);
    expect(parou[1]).toMatchObject({ estado: "falhou", achado: expect.stringMatching(/não se perdeu/) });
    expect(parou.every((x) => !/%/.test(x.achado))).toBe(true);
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
