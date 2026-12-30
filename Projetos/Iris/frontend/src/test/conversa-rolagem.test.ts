/** Para onde a conversa rola: o fim enquanto a Iris responde; a pergunta no alto quando a resposta chega. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { rolarConversa } from "../components/analysis/v3/rolagemDaConversa";

const ret = (top: number) => ({ top }) as DOMRect;
function montar() {
  document.body.innerHTML = `<div data-rolagem><ol><li id="a"></li><li id="b" data-turno></li><li id="c" data-turno></li></ol></div>`;
  const area = document.querySelector<HTMLElement>("[data-rolagem]")!;
  Object.defineProperty(area, "scrollHeight", { value: 3000 });
  area.getBoundingClientRect = () => ret(56);
  const c = document.getElementById("c")!;
  c.getBoundingClientRect = () => ret(1056);
  return { area, c, lista: document.querySelector("ol")! };
}
afterEach(() => (document.body.innerHTML = ""));

describe("rolagem da conversa", () => {
  it("enquanto responde, vai ao fim; com a resposta pronta, a última pergunta fica 16 px abaixo do alto", () => {
    const { area, lista } = montar();
    rolarConversa(lista, true, true);
    expect(area.scrollTop).toBe(3000);
    area.scrollTop = 200;
    rolarConversa(lista, false, true);
    expect(area.scrollTop).toBe(200 + 1056 - 56 - 16);
  });

  it("sem pergunta seguinte (só a análise), continua no fim", () => {
    const { area, lista } = montar();
    lista.querySelectorAll("[data-turno]").forEach((x) => x.removeAttribute("data-turno"));
    rolarConversa(lista, false, true);
    expect(area.scrollTop).toBe(3000);
  });

  it("na página inteira, quem rola é a janela: a pergunta vai ao alto e o fim continua à vista enquanto responde", () => {
    const { lista, c } = montar();
    c.scrollIntoView = vi.fn();
    rolarConversa(lista, true, false);
    expect(c.scrollIntoView).toHaveBeenLastCalledWith({ block: "end" });
    rolarConversa(lista, false, false);
    expect(c.scrollIntoView).toHaveBeenLastCalledWith({ block: "start" });
  });
});
