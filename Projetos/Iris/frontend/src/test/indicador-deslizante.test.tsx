/** A superfície do controle segmentado acompanha o item marcado quando o tamanho muda, mesmo em mudanças seguidas. */
import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Segmentado } from "../components/ui/segmentado";

afterEach(() => vi.unstubAllGlobals());

it("duas mudanças de tamanho seguidas (girar o celular, arrastar a janela): vale a última", () => {
  let avisar = () => {};
  vi.stubGlobal("requestAnimationFrame", () => 1); // o quadro seguinte ainda não chegou
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(f: () => void) {
        avisar = f;
      }
      observe() {}
      disconnect() {}
    },
  );
  let largura = 100;
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(() => largura);
  render(<Segmentado rotulo="Tema" valor="a" onMudar={() => {}} opcoes={[{ id: "a", conteudo: "Claro" }, { id: "b", conteudo: "Escuro" }]} />);
  const trilho = screen.getByRole("radiogroup");
  avisar(); // o primeiro aviso é só o de começar a observar
  for (largura of [40, 120]) avisar();
  expect(trilho.style.getPropertyValue("--ind-w")).toBe("120px");
});
