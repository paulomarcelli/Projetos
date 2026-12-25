/**
 * A linha do tempo na tela: os fatos, Hoje e os três futuros, com a fonte a um toque; o arranjo certo para cada largura;
 * e o desenho dos fios (sem cruzar, chegando onde deve).
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { arranjoPara, FatosNoTempo, LinhaDoTempo } from "../components/tempo/LinhaDoTempo";
import { fios } from "../components/tempo/Ramos";
import { fatosDaAnalise, montarTempo } from "../components/tempo/tempo";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";

const HOJE = new Date(2026, 11, 25);
const montar = (no: React.ReactNode) =>
  render(
    <MemoryRouter>
      <ProvedorDoResultado r={r}>{no}</ProvedorDoResultado>
    </MemoryRouter>,
  );

describe("na tela", () => {
  it("separa o que aconteceu do que é hipótese, com hoje no meio", () => {
    montar(<LinhaDoTempo agora={HOJE} />);
    expect(screen.getByText("Hoje")).toBeInTheDocument();
    expect(screen.getByText("25 dez. 2026")).toBeInTheDocument();
    expect(screen.getByText("Hipótese da análise, não previsão")).toBeInTheDocument();
    for (const c of r.cenarios) expect(screen.getByRole("link", { name: new RegExp(c.nome) })).toHaveAttribute("href", expect.stringContaining(`/cenarios/${c.id}`));
    // a palavra "hipótese" é dita uma vez, não em cada linha
    expect(screen.getAllByText(/hipótese/i)).toHaveLength(1);
    expect(document.body.textContent).not.toMatch(/probabil/i);
  });

  it("o que a análise supõe aparece como premissa, não como fato", () => {
    montar(<LinhaDoTempo agora={HOJE} />);
    const premissa = document.querySelector('[data-especie="premissa"]') as HTMLElement;
    expect(premissa).toHaveTextContent("Premissa");
    expect(premissa.dataset.virada).toBeUndefined();
  });

  it("mostra os fatos mais recentes e abre os anteriores quando pedem", async () => {
    montar(<LinhaDoTempo agora={HOJE} />);
    const total = fatosDaAnalise(r).length;
    expect(document.querySelectorAll('[data-especie="fato"]')).toHaveLength(5);
    await userEvent.click(screen.getByRole("button", { name: `Ver os ${total - 5} fatos anteriores` }));
    expect(document.querySelectorAll('[data-especie="fato"]')).toHaveLength(total);
  });

  it("tocar num fato abre a fonte dele; numa projeção, diz que é hipótese e leva ao cenário", async () => {
    montar(<LinhaDoTempo agora={HOJE} />);
    await userEvent.click(screen.getByRole("button", { name: /Sobretaxa de 25%/ }));
    const fonte = await screen.findByRole("dialog");
    expect(within(fonte).getByText(/^Fato · 22 jul\. 2026$/)).toBeInTheDocument();
    expect(within(fonte).getByText(/O que a fonte mostra/)).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: /Eleição sob polarização elevada/ }));
    const projecao = await screen.findByRole("dialog");
    expect(within(projecao).getByText(/Projeção no cenário C/)).toBeInTheDocument();
    expect(within(projecao).getByRole("link", { name: "Abrir o cenário C" })).toBeInTheDocument();
  });

  it("na página de um cenário fica só o caminho dele, com o calendário", () => {
    montar(<LinhaDoTempo so="B" agora={HOJE} />);
    const regiao = screen.getByRole("region", { name: "Linha do tempo do cenário B" });
    expect(within(regiao).getByText(/Adesão plena ao Escudo/)).toBeInTheDocument();
    expect(within(regiao).getByText(/Eleições municipais/)).toBeInTheDocument();
    expect(within(regiao).queryByText(/Perdão presidencial/)).toBeNull();
    expect(within(regiao).queryByText(/Sobretaxa/)).toBeNull();
  });

  it("os fatos nos Fundamentos saem em ordem, com o ano escrito quando ele muda", () => {
    montar(<FatosNoTempo marcos={fatosDaAnalise(r)} />);
    const datas = [...document.querySelectorAll(".tempo-data")].map((e) => e.childNodes[0].textContent);
    expect(datas.slice(0, 4)).toEqual(["jul. 2025", "set.", "3 jan. 2026", "mar."]);
  });
});

describe("arranjo", () => {
  const t = montarTempo(r, HOJE);
  it("deita no largo, desce no médio e mostra um futuro por vez no celular", () => {
    expect(arranjoPara(1080, t, true)).toBe("anda");
    expect(arranjoPara(900, t, true)).toBe("desce");
    expect(arranjoPara(700, t, true)).toBe("desce");
    expect(arranjoPara(358, t, true)).toBe("um");
    expect(arranjoPara(0, t, true)).toBe("desce");
  });
  it("com muitos anos, desce mesmo no largo, para não apertar o texto", () => {
    const longo = { ...t, colunas: Array.from({ length: 9 }, (_, i) => ({ ...t.colunas[0], ano: 2027 + i })) };
    expect(arranjoPara(1080, longo, true)).toBe("desce");
    expect(arranjoPara(1900, longo, true)).toBe("anda");
  });
  it("um cenário só: deitado se couber, senão desce", () => {
    const so = { ...t, passado: [], cenarios: t.cenarios.slice(0, 1) };
    expect(arranjoPara(857, so, false)).toBe("anda");
    expect(arranjoPara(480, so, false)).toBe("um");
  });
});

describe("fios", () => {
  const ramos = (["A", "B", "C"] as const).map((id, i) => ({ id, x: 5 + i * 300, y: 140, fimX: 5 + i * 300, fimY: 900 }));
  const base = { w: 900, h: 900, hoje: { x: 5, y: 100 }, fatos: [{ id: "f1", x: 9, y: 11, premissa: false }, { id: "p", x: 9, y: 60, premissa: true }], ramos, escolhas: [] };

  it("no médio, o tronco para na premissa e os futuros descem até o fim sem se cruzar", () => {
    const lista = fios(base, "desce");
    expect(lista.map((x) => x.id)).toEqual(["tronco", "suposto", "A", "B", "C"]);
    expect(lista.every((x) => !/NaN|undefined/.test(x.d))).toBe(true);
    // A cai reto; quem vai mais longe corre por cima, então B e C não se encontram
    expect(lista[2].d).toBe("M5.0,100.0 V900.0");
    const trilho = (d: string) => Number(d.match(/Q[\d.]+,([\d.]+)/)![1]);
    expect(trilho(lista[4].d)).toBeLessThan(trilho(lista[3].d));
    for (const [i, x] of lista.slice(2).entries()) expect(x.d).toMatch(new RegExp(`${i ? `${ramos[i].x.toFixed(1)},[\\d.]+ ` : ""}V900\\.0$`));
  });

  it("no celular, os três fios chegam aos botões e só o escolhido segue para a lista", () => {
    const escolhas = (["A", "B", "C"] as const).map((id, i) => ({ id, x: 60 + i * 110, y: 140, pe: 192, marcado: id === "B" }));
    const lista = fios({ ...base, ramos: [{ id: "B", x: 5, y: 220, fimX: 5, fimY: 800 }], escolhas }, "um");
    expect(lista.filter((x) => x.cenario).map((x) => [x.id, x.cenario, x.tipo])).toEqual([
      ["A", "A", "apagado"],
      ["B", "B", "ramo"],
      ["C", "C", "apagado"],
      ["lista", "B", "ramo"],
    ]);
    expect(lista.at(-1)!.d).toMatch(/^M170\.0,192\.0 .*V800\.0$/);
  });

  it("no largo, cada fato chega em hoje e cada futuro sai dele", () => {
    const lista = fios({ ...base, hoje: { x: 400, y: 450 }, ramos: ramos.map((r, i) => ({ ...r, x: 480, y: 100 + i * 300, fimX: 900 })) }, "anda");
    expect(lista.slice(0, 2).every((x) => x.d.endsWith("400.0,450.0"))).toBe(true);
    expect(lista.slice(2).every((x) => x.d.startsWith("M400.0,450.0") && x.d.endsWith("H900.0"))).toBe(true);
  });

  it("sem futuros nem hoje, não desenha nada fora do lugar", () => {
    expect(fios({ ...base, hoje: null, ramos: [], fatos: [] }, "desce")).toEqual([]);
    expect(fios({ ...base, hoje: null }, "anda")).toEqual([]);
  });
});
