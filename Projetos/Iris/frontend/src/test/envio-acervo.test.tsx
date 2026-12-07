import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { EnvioDeDocumento } from "../components/research/base-cientifica/EnvioDeDocumento";
import * as api from "../services/api";

function montar() {
  return render(
    <MemoryRouter>
      <ProvedorDeNotificacoes>
        <EnvioDeDocumento aoConcluir={() => {}} />
      </ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe("envio do acervo", () => {
  it("aceita os formatos do acervo e recusa os outros", async () => {
    montar();
    const entrada = screen.getByLabelText(/arraste um arquivo/i) as HTMLInputElement;
    expect(entrada.accept).toContain(".epub");
    await userEvent.upload(entrada, new File(["texto"], "discurso.txt", { type: "text/plain" }), { applyAccept: false });
    expect(screen.getByText("discurso.txt")).toBeInTheDocument();
    await userEvent.upload(entrada, new File(["x"], "planilha.xlsx"), { applyAccept: false });
    expect(screen.getByRole("alert")).toHaveTextContent(/PDF, EPUB, HTML, TXT, MD, SRT ou VTT/);
  });

  it("exige origem e licença antes de enviar", async () => {
    const enviar = vi.spyOn(api, "enviarDocumento");
    montar();
    await userEvent.upload(screen.getByLabelText(/arraste um arquivo/i), new File(["texto"], "a.txt", { type: "text/plain" }));
    await userEvent.click(screen.getByRole("button", { name: /enviar documento/i }));
    expect(enviar).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/origem/i);
    expect(screen.getByLabelText(/^origem/i)).toHaveAttribute("aria-invalid", "true");
  });

  it("licença aberta pede o nome; 'não sei' avisa da quarentena; envia os campos", async () => {
    const enviar = vi.spyOn(api, "enviarDocumento").mockResolvedValue({
      id: "1",
      status: "completed",
      duplicate: false,
      review_status: "quarentena",
    } as never);
    montar();
    await userEvent.upload(screen.getByLabelText(/arraste um arquivo/i), new File(["texto"], "a.txt", { type: "text/plain" }));
    await userEvent.type(screen.getByLabelText(/^origem/i), "https://avalon.law.yale.edu/x");
    const licenca = screen.getByLabelText(/^licença/i);
    await userEvent.selectOptions(licenca, "licenca_aberta");
    expect(screen.getByLabelText(/qual licença/i)).toBeRequired();
    await userEvent.selectOptions(licenca, "nao_sei");
    expect(screen.queryByLabelText(/qual licença/i)).toBeNull();
    expect(screen.getByText(/quarentena/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /enviar documento/i }));
    expect(enviar).toHaveBeenCalledOnce();
    expect(enviar.mock.calls[0][1]).toMatchObject({ origin: "https://avalon.law.yale.edu/x", license: "nao_sei" });
  });
});
