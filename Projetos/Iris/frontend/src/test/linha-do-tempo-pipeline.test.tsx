import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import LinhaDoTempoPipeline from "../components/ui/linha-do-tempo-pipeline";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";

function montar() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<LinhaDoTempoPipeline r={r} referencia="A" hoje="6 dez 2026" />} />
        <Route path="*" element={<p>rota do cenário</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Linha do tempo em fluxo", () => {
  it("mostra números tirados da investigação, sem inventar", () => {
    montar();
    const fatos = r.linhaDoTempo.filter((e) => e.categoria === "observado").length;
    const inflexoes = r.linhaDoTempo.filter((e) => e.inflexao).length;
    expect(screen.getByText(`${r.linhaDoTempo.length} acontecimentos · ${r.cenarios.length} cenários`)).toBeTruthy();
    const termo = (n: string) => screen.getByText(n, { selector: "dt" }).nextElementSibling?.textContent;
    expect(termo("Fatos")).toBe(String(fatos));
    expect(termo("Pontos de inflexão")).toBe(String(inflexoes));
    // nenhuma probabilidade nos números do rodapé
    for (const dd of document.querySelectorAll("dd")) expect(dd.textContent).not.toMatch(/%/);
  });

  it("o letreiro anda pelas setas e pode ser pausado", async () => {
    montar();
    const primeiro = [...r.linhaDoTempo].sort((a, b) => a.ano - b.ano);
    expect(screen.getByText(primeiro[0].texto)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Próximo acontecimento" }));
    expect(await screen.findByText(primeiro[1].texto)).toBeTruthy();
    const pausa = screen.getByRole("button", { name: "Pausar o letreiro" });
    fireEvent.click(pausa);
    expect(pausa.getAttribute("aria-pressed")).toBe("true");
  });

  it("cada saída abre o seu cenário", () => {
    montar();
    const c = r.cenarios[1];
    fireEvent.click(screen.getByRole("link", { name: `Abrir o cenário ${c.id}: ${c.nome}` }));
    expect(screen.getByText("rota do cenário")).toBeTruthy();
  });
});
