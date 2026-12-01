/**
 * Investigação: integridade do exemplo (rastreabilidade), o mapa de relações embutido (área protegida, agora em
 * Fundamentos → Sistema e atores) e os estados vazios honestos fora da prévia. As regras da análise v3 estão em
 * analise-v3.test.tsx.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import { ProvedorDoResultado, relacaoNaVista } from "../components/analysis/investigacao/contexto";
import { AnaliseDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { PaginaAnalise } from "../pages/Analysis/PaginaAnalise";
import { PaginaCenario } from "../pages/Analysis/PaginaCenario";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { MapaGeopolitico } from "../components/relations/MapaGeopolitico";
import { paisesNoMapa, relacoesDesenhaveis } from "../components/relations/apoioDoMapa";

describe("integridade do exemplo (rastreabilidade)", () => {
  const evidencias = new Set(r.evidencias.map((e) => e.id));
  const fontes = new Set(r.fontes.map((f) => f.id));
  const atores = new Set(r.atores.map((a) => a.id));
  const sinais = new Set(r.sinais.map((s) => s.id));
  const relacoes = new Set(r.relacoes.map((x) => x.id));
  const todasAsAfirmacoes = [
    r.avisoDeContexto,
    ...r.premissas,
    ...r.limitacoes,
    ...r.incertezas.map((i) => i.porQue),
    ...r.variaveis.map((v) => v.estadoAtual),
    ...r.atores.flatMap((a) => a.caracteristicas),
    ...r.relacoes.flatMap((x) => (x.presente ? [x.presente] : [])),
    ...r.cenarios.flatMap((c) => [...c.premissas, ...c.tendencias, ...c.favoraveis, ...c.contrarias]),
  ];

  it("toda referência aponta para algo que existe", () => {
    for (const a of todasAsAfirmacoes) for (const e of a.evidencias ?? []) expect(evidencias, e).toContain(e);
    for (const e of r.evidencias) for (const f of e.fontes) expect(fontes, f).toContain(f);
    for (const x of r.relacoes) {
      expect(atores).toContain(x.de);
      expect(atores).toContain(x.para);
      for (const c of Object.values(x.cenarios)) for (const e of c.evidencias ?? []) expect(evidencias).toContain(e);
    }
    for (const ev of r.linhaDoTempo) {
      for (const a of ev.atores) expect(atores, ev.id).toContain(a);
      for (const x of ev.relacoes ?? []) expect(relacoes, ev.id).toContain(x);
      for (const s of ev.sinais ?? []) expect(sinais, ev.id).toContain(s);
      for (const e of ev.evidencias ?? []) expect(evidencias, ev.id).toContain(e);
    }
    for (const b of r.blocos) {
      expect(atores).toContain(b.ator);
      for (const m of Object.values(b.membros).flat()) expect(atores, b.id).toContain(m);
    }
    for (const a of r.atores.filter((x) => x.tipo === "estado")) expect(a.mapa, a.id).toBeTruthy();
    for (const c of r.cenarios) {
      for (const s of c.indicadores) expect(sinais).toContain(s);
      for (const a of c.atoresDecisivos) expect(atores).toContain(a);
    }
  });

  it("fato ou evidência sem fonte diz isso no próprio texto", () => {
    for (const a of todasAsAfirmacoes) {
      if ((a.tipo === "fato" || a.tipo === "evidencia") && !a.evidencias?.length) expect(a.texto).toMatch(/Fonte não registrada/);
    }
  });

  it("evento observado tem evidência; projetado nunca é observado", () => {
    for (const ev of r.linhaDoTempo) {
      if (ev.categoria === "observado") expect(ev.evidencias?.length, ev.id).toBeGreaterThan(0);
      if (ev.cenarios) expect(ev.categoria, ev.id).not.toBe("observado");
    }
  });

  it("nenhum cenário recebe probabilidade ou percentual", () => {
    for (const c of r.cenarios) expect(`${c.nome} ${c.sintese}`).not.toMatch(/%|probabilidade de/i);
  });

  it("toda fonte conferida traz o trecho literal; as não conferidas dizem por quê", () => {
    for (const f of r.fontes) {
      if (f.conferencia === "conferido") expect(f.trecho, f.id).toBeTruthy();
      else expect(f.limitacoes, f.id).toBeTruthy();
    }
  });
});

describe("mapa de relações embutido (Fundamentos → Sistema e atores)", () => {
  /** O endereço antigo ?area=relacoes abre Fundamentos com o Sistema aberto; o mapa carrega sob demanda. */
  async function montar() {
    const v = render(
      <MemoryRouter>
        <AnaliseDaInvestigacao r={r} paradaPedida={null} area="relacoes" />
      </MemoryRouter>,
    );
    await screen.findByRole("group", { name: /Vista do mapa/ }, { timeout: 4000 });
    return v;
  }

  it("mostra o título da investigação e o seletor Hoje / A / B / C da mesma investigação", async () => {
    await montar();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(r.pergunta);
    const seletor = screen.getByRole("group", { name: /Vista do mapa/ });
    expect(
      within(seletor)
        .getAllByRole("button")
        .map((b) => b.textContent?.replace(/\s+/g, " ").trim()),
    ).toEqual(["Hoje", "Cenário A", "Cenário B", "Cenário C"]);
  });

  it("trocar de cenário atualiza a identificação, lista as mudanças e preserva o zoom", async () => {
    await montar();
    const svg = screen.getByRole("group", { name: /Relações entre países/ });
    const antes = svg.getAttribute("viewBox");
    await userEvent.click(within(screen.getByRole("group", { name: /Vista do mapa/ })).getByRole("button", { name: /Cenário B/ }));
    expect(screen.getByRole("group", { name: /cenário B: Alinhamento hemisférico/ })).toBeInTheDocument();
    expect(svg.getAttribute("viewBox")).toBe(antes);
    await userEvent.click(screen.getByRole("button", { name: /O que mudou em relação a hoje/ }));
    // agrupado pelo tipo de mudança, com o mesmo glifo do mapa
    expect(screen.getByRole("region", { name: "Mudam de natureza" })).toHaveTextContent(/competição.*→.*cooperação/);
    expect(screen.getByText("Brasil entra no Escudo das Américas")).toBeInTheDocument();
  });

  it("com largura, a leitura do mapa fica ao lado: conta as relações, ordena os mais conectados e lista o que mudou", async () => {
    render(
      <MemoryRouter>
        <ProvedorDoResultado r={r}>
          <MapaGeopolitico painelProprio={false} largo />
        </ProvedorDoResultado>
      </MemoryRouter>,
    );
    const paises = paisesNoMapa(r);
    const ehPais = new Set(paises.map((p) => p.a.id));
    const desenhaveis = relacoesDesenhaveis(r, ehPais, new Map(r.blocos.map((b) => [b.ator, b])));
    const leitura = screen.getByRole("complementary", { name: "Leitura do mapa" });
    const hoje = desenhaveis.filter((x) => relacaoNaVista(x, "presente").visivel).length;
    expect(leitura).toHaveTextContent(`${hoje} relações entre`);
    // mais conectados em ordem decrescente de relações (contagem, não força)
    const contagens = within(within(leitura).getByRole("region", { name: "Mais conectados" }))
      .getAllByRole("button")
      .map((b) => Number(/: (\d+) rela/.exec(b.getAttribute("aria-label") ?? "")?.[1]));
    expect(contagens.length).toBeGreaterThan(0);
    expect([...contagens].sort((a, b) => b - a)).toEqual(contagens);
    expect(leitura).toHaveTextContent("não mede força nem importância");
    // num cenário, "O que mudou" fica no painel, sempre aberto (sem o cartão sobre o mapa)
    await userEvent.click(within(screen.getByRole("group", { name: /Vista do mapa/ })).getByRole("button", { name: /Cenário B/ }));
    const mudou = within(leitura).getByRole("region", { name: "O que mudou em relação a hoje" });
    expect(within(mudou).getByRole("region", { name: "Mudam de natureza" })).toHaveTextContent(/competição.*→.*cooperação/);
    expect(screen.queryByRole("button", { name: /O que mudou em relação a hoje/ })).not.toBeInTheDocument();
  });

  it("clicar num país abre o painel com o essencial; detalhes e fontes ficam a um clique", async () => {
    const { container } = await montar();
    const mapa = container.querySelector("[data-mapa-protegido]") as HTMLElement;
    await userEvent.click(within(mapa).getByRole("button", { name: /^Estados Unidos \(governo Trump\)/ }));
    const painel = screen.getByRole("complementary", { name: "Painel contextual" });
    expect(within(painel).getByText("Papel na dinâmica")).toBeInTheDocument();
    // no painel lateral da página os detalhes já vêm abertos (o flutuante do mapa os recolhia)
    await userEvent.click(within(painel).getAllByRole("button", { name: /^Ver evidência e fontes/ })[0]);
    expect(within(painel).getByText("Implicação prospectiva")).toBeInTheDocument();
  });

  it("a legenda compacta também filtra as categorias de relação", async () => {
    await montar();
    const coop = screen.getByRole("button", { name: /^Cooperação/ });
    expect(coop).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(coop);
    expect(coop).toHaveAttribute("aria-pressed", "false");
  });

  it("a legenda permite destacar os blocos com países do mapa e mostra quem entra no cenário", async () => {
    await montar();
    const blocos = screen.getByRole("group", { name: /^Blocos/ });
    expect(
      within(blocos)
        .getAllByRole("button")
        .map((b) => b.textContent?.replace(/\d|[+−]/g, "").trim()),
    ).toEqual(["Escudo", "Mercosul", "BRICS"]);
    const brics = within(blocos).getByRole("button", { name: /BRICS/ });
    await userEvent.click(brics);
    expect(brics).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(within(screen.getByRole("group", { name: /Vista do mapa/ })).getByRole("button", { name: /Cenário B/ }));
    expect(within(blocos).getByRole("button", { name: /Escudo/ })).toHaveTextContent("+1");
  });

  it("a lista em texto é a alternativa acessível ao mapa", async () => {
    await montar();
    await userEvent.click(screen.getByRole("button", { name: /Lista/ }));
    expect(screen.getByText(/relações hoje/)).toBeInTheDocument();
  });
});

describe("fora da prévia, estados vazios honestos (o motor ainda não existe)", () => {
  it("todo endereço de investigação leva ao estado vazio, dizendo que o motor não está ligado", () => {
    render(
      <MemoryRouter initialEntries={["/app/investigacoes/exemplo-flavio-2026"]}>
        <Routes>
          <Route path="/app/investigacoes/:id" element={<PaginaAnalise />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Investigação não encontrada")).toBeInTheDocument();
    expect(screen.getByText(/motor de investigação não está ligado/)).toBeInTheDocument();
  });

  it("o endereço do cenário leva ao estado vazio", () => {
    render(
      <MemoryRouter initialEntries={["/app/investigacoes/exemplo-flavio-2026/cenarios/A"]}>
        <Routes>
          <Route path="/app/investigacoes/:id/cenarios/:cenario" element={<PaginaCenario />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Cenário não encontrado")).toBeInTheDocument();
  });
});
