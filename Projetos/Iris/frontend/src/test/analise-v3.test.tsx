/**
 * Análise v3: as 3 paradas (Entender → Futuros → Fundamentos), o método prospectivo, a exploração do cenário, o chat
 * contextual e os escopos que protegem o mapa e a landing.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { LayoutDoApp } from "../components/layout/LayoutDoApp";
import { AnaliseDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { ExploracaoDoCenario } from "../components/analysis/v3/ExploracaoDoCenario";
import { cenarioDeReferencia, geradoPor, impactosPorDimensao, rompeComReferencia } from "../components/analysis/v3/prospectiva";
import { respostaCompacta } from "../components/analysis/v3/respostaDoChat";
import { chat } from "../store/interface";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import type { Parada } from "../components/analysis/v3/prospectiva";

afterEach(() => {
  window.localStorage.clear();
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, []);
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, []);
  chat.disponivel(false);
});

function analise({ parada = null, area = null }: { parada?: Parada | null; area?: string | null } = {}) {
  return render(
    <MemoryRouter initialEntries={[`/app/investigacoes/${r.id}`]}>
      <ProvedorDeNotificacoes>
        <LayoutDoApp>
          <Routes>
            <Route path="/app/investigacoes/:id" element={<AnaliseDaInvestigacao r={r} paradaPedida={parada} area={area} />} />
            <Route path="/app/investigacoes/:id/cenarios/:c" element={<p>página do cenário</p>} />
          </Routes>
        </LayoutDoApp>
      </ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}

const paradas = () => screen.getAllByRole("tablist", { name: "Paradas da análise" })[0];

describe("análise em 3 paradas", () => {
  it("abre em Entender na primeira visita e em Futuros nas seguintes", () => {
    const { unmount } = analise();
    expect(within(paradas()).getByRole("tab", { name: /Entender/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(`O que está em jogo até ${r.horizonte.fim}`)).toBeInTheDocument();
    unmount();
    analise();
    expect(within(paradas()).getByRole("tab", { name: /Futuros/ })).toHaveAttribute("aria-selected", "true");
  });

  it("o segmentado é um tablist com setas do teclado, e no celular há a barra fixa com as mesmas 3 paradas", async () => {
    const u = userEvent.setup();
    analise();
    expect(screen.getAllByRole("tablist", { name: "Paradas da análise" })).toHaveLength(2);
    within(paradas()).getByRole("tab", { name: /Entender/ }).focus();
    await u.keyboard("{ArrowRight}");
    expect(within(paradas()).getByRole("tab", { name: /Futuros/ })).toHaveAttribute("aria-selected", "true");
    expect(within(paradas()).getByRole("tab", { name: /Futuros/ })).toHaveFocus();
    await u.keyboard("{End}");
    expect(within(paradas()).getByRole("tab", { name: /Fundamentos/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "Por que chegamos aqui" })).toBeInTheDocument();
  });

  it("Entender: os 3 futuros em uma linha, descobertas com tipo e evidência inline, alertas e o caminho para os futuros", async () => {
    const u = userEvent.setup();
    analise({ parada: "entender" });
    for (const c of r.cenarios) expect(screen.getAllByText(c.nome).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "O que isso muda no futuro" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "As incertezas que decidem o rumo" })).toBeInTheDocument();
    // Entender não resume o presente: o aviso de contexto fica em Fundamentos
    expect(screen.queryByText(r.avisoDeContexto.texto)).not.toBeInTheDocument();
    const [ver] = screen.getAllByRole("button", { name: /Ver evidência/ });
    expect(ver).toHaveAttribute("aria-expanded", "false");
    await u.click(ver);
    expect(ver).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByText(/O que a fonte mostra/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Alerta da análise").length).toBeGreaterThan(0);
    await u.click(screen.getByRole("button", { name: /Ver os futuros possíveis/ }));
    expect(within(paradas()).getByRole("tab", { name: /Futuros/ })).toHaveAttribute("aria-selected", "true");
  });

  it("Futuros: etapa do método, incertezas críticas, cenário de referência e alternativos com o que rompem; nunca número de probabilidade", () => {
    const { container } = analise({ parada: "futuros" });
    expect(screen.getByRole("list", { name: "Etapas do método prospectivo" }).querySelector('[aria-current="step"]')).toHaveTextContent("5 Cenários");
    expect(screen.getByRole("heading", { name: "O que decide o rumo" })).toBeInTheDocument();
    for (const i of r.incertezas) expect(screen.getAllByText(i.nome).length).toBeGreaterThan(0);
    const ref = cenarioDeReferencia(r)!;
    const cartaoRef = container.querySelector("[data-referencia]")!;
    expect(cartaoRef).toHaveAttribute("data-cenario", ref.id);
    expect(cartaoRef).toHaveTextContent("Cenário de referência · tendencial");
    expect(cartaoRef).toHaveTextContent("Tendências pesadas que continuam");
    const alternativos = [...container.querySelectorAll("[data-cenario]")].filter((e) => !e.hasAttribute("data-referencia"));
    expect(alternativos).toHaveLength(r.cenarios.length - 1);
    for (const a of alternativos) {
      expect(a).toHaveTextContent("Rompe com a referência");
      expect(a).toHaveTextContent(/Gerado por: I\d/);
      expect(a).toHaveTextContent(/Sinais de alerta:/);
    }
    // plausibilidade só em palavras; nenhum percentual na parada principal
    expect(screen.getByRole("tabpanel")).not.toHaveTextContent(/\d+\s?%/);
    expect(screen.getAllByText(/Plausibilidade/).length).toBeGreaterThan(0);
  });

  it("Fundamentos: blocos fechados por padrão, cada um diz a etapa do método e a que serve; ?area=relacoes abre o Sistema com o mapa protegido", async () => {
    const { container, unmount } = analise({ parada: "fundamentos" });
    const blocos = container.querySelectorAll("#parada-conteudo details");
    expect(blocos.length).toBe(5);
    for (const b of blocos) expect(b).not.toHaveAttribute("open");
    expect(screen.getByText("Etapa 3 · Sistema")).toBeInTheDocument();
    expect(screen.getAllByText(/Serve aos cenários:/)).toHaveLength(5);
    unmount();

    const outra = analise({ area: "relacoes" });
    expect(within(paradas()).getByRole("tab", { name: /Fundamentos/ })).toHaveAttribute("aria-selected", "true");
    expect(outra.container.querySelector("#fund-sistema details")).toHaveAttribute("open");
    const mapa = await waitFor(() => {
      const el = outra.container.querySelector("[data-mapa-protegido]");
      if (!el) throw new Error("sem mapa");
      return el;
    });
    // o mapa embutido fica dentro de .escopo-mapa (tokens antigos) e não usa nenhum token v3
    expect(mapa).toHaveClass("escopo-mapa");
    expect((await within(mapa as HTMLElement).findAllByText(/Hoje/, {}, { timeout: 3000 })).length).toBeGreaterThan(0);
    expect(mapa.innerHTML).not.toMatch(/v3-/);
  });

  it("a troca de parada é avisada a quem chama (a página a põe no endereço)", async () => {
    const u = userEvent.setup();
    const trocas: Parada[] = [];
    render(
      <MemoryRouter>
        <AnaliseDaInvestigacao r={r} paradaPedida="entender" aoTrocar={(p) => trocas.push(p)} />
      </MemoryRouter>,
    );
    await u.click(within(paradas()).getByRole("tab", { name: /Fundamentos/ }));
    expect(trocas).toEqual(["fundamentos"]);
  });
});

describe("leitura prospectiva (funções puras)", () => {
  it("o de referência é o declarado como continuidade; os alternativos rompem em pelo menos uma incerteza", () => {
    const ref = cenarioDeReferencia(r)!;
    expect(ref.arquetipo).toBe("Continuidade");
    for (const c of r.cenarios.filter((x) => x.id !== ref.id)) {
      const rompe = rompeComReferencia(r, c);
      expect(rompe.some((x) => x.tipo === "incerteza")).toBe(true);
      expect(geradoPor(r, c).some((g) => g.polo)).toBe(true);
    }
    expect(rompeComReferencia(r, ref)).toEqual([]);
  });

  it("impactos por dimensão saem das relações e das consequências do próprio resultado", () => {
    for (const c of r.cenarios) {
      const imp = impactosPorDimensao(r, c);
      expect(Object.keys(imp)).toEqual(["politica", "economia", "diplomacia", "seguranca", "regional"]);
      expect(imp.regional.map((x) => x.texto)).toEqual(c.consequencias.map((q) => q.texto));
      const textos = new Set(r.relacoes.map((rel) => rel.cenarios[c.id]?.texto));
      for (const d of ["politica", "economia", "diplomacia", "seguranca"] as const) for (const x of imp[d]) expect(textos.has(x.texto)).toBe(true);
    }
  });

  it("a resposta do chat respeita o cenário em que a pergunta foi feita", () => {
    const b = respostaCompacta(r, "indicadores", { cenario: "B" });
    const sinaisB = r.sinais.filter((s) => s.favorece.includes("B") || s.enfraquece.includes("B"));
    expect(b.linhas).toHaveLength(sinaisB.length);
    const livre = respostaCompacta(r, "livre", {});
    expect(livre.abertura).toMatch(/ainda não pode ser respondida/);
    const ator = r.atores[0];
    const sobreAtor = respostaCompacta(r, "livre", { foco: { tipo: "ator", rotulo: ator.nome } });
    expect(sobreAtor.abertura).toContain(ator.nome);
  });
});

describe("chat contextual", () => {
  it("a barra superior abre e fecha o painel; a pergunta vai pelo motor com o contexto da parada e, sem servidor, a Iris diz isso", async () => {
    const u = userEvent.setup();
    analise({ parada: "futuros" });
    const botao = within(screen.getAllByRole("banner")[0]).getByRole("button", { name: /Chat/ });
    expect(botao).toHaveAttribute("aria-expanded", "false");
    await u.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    const painel = screen.getByRole("complementary", { name: "Chat da investigação" });
    expect(within(painel).getByText("Responde com base em:")).toBeInTheDocument();
    expect(within(painel).getByText("Futuros")).toBeInTheDocument();
    await u.type(within(painel).getByRole("textbox", { name: "Pergunta para a Iris" }), "Quais indicadores devemos acompanhar?{Enter}");
    expect(await within(painel).findByText(/ainda não está ligada no servidor/)).toBeInTheDocument();
    const salvas = JSON.parse(window.localStorage.getItem("iris:conversas:v1") ?? "[]");
    expect(salvas[0]).toMatchObject({ canal: "analise", investigacaoId: r.id, turnos: [{ contexto: { tipo: "parada", rotulo: "Futuros" } }] });
    await u.click(within(painel).getByRole("button", { name: "Fechar o chat" }));
    expect(screen.queryByRole("complementary", { name: "Chat da investigação" })).not.toBeInTheDocument();
  });

  it("escolher um elemento (incerteza) abre o chat com ele como contexto, e dá para limpar", async () => {
    const u = userEvent.setup();
    analise({ parada: "futuros" });
    await u.click(screen.getAllByRole("button", { name: "Perguntar sobre esta incerteza" })[0]);
    const painel = screen.getByRole("complementary", { name: "Chat da investigação" });
    expect(within(painel).getByText(`Fator: I1 ${r.incertezas[0].nome}`)).toBeInTheDocument();
    await u.click(within(painel).getByRole("button", { name: "Limpar o elemento escolhido" }));
    expect(within(painel).queryByText(`Fator: I1 ${r.incertezas[0].nome}`)).not.toBeInTheDocument();
  });

  it("o chat da análise não vira uma investigação própria em Minhas investigações", async () => {
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [{ id: "c1", titulo: "Pergunta do chat", canal: "analise", investigacaoId: r.id, criadaEm: "2026-11-30T10:00:00Z", atualizadaEm: "2026-11-30T10:00:00Z", turnos: [] },
      { id: "c2", titulo: "Pergunta de uma investigação própria", criadaEm: "2026-11-30T10:00:00Z", atualizadaEm: "2026-11-30T10:00:00Z", turnos: [] },
    ]);
    const { PaginaHistorico } = await import("../pages/Research/PaginaHistorico");
    render(
      <MemoryRouter>
        <PaginaHistorico />
      </MemoryRouter>,
    );
    expect(screen.getByText("Pergunta de uma investigação própria")).toBeInTheDocument();
    expect(screen.queryByText("Pergunta do chat")).not.toBeInTheDocument();
  });
});

describe("exploração do cenário (camadas 2 e 3)", () => {
  function cenario(id: "A" | "B" | "C") {
    return render(
      <MemoryRouter initialEntries={[`/app/investigacoes/${r.id}/cenarios/${id}`]}>
        <ProvedorDeNotificacoes>
          <LayoutDoApp>
            <Routes>
              <Route path="/app/investigacoes/:id/cenarios/:c" element={<ExploracaoDoCenario r={r} id={id} />} />
            </Routes>
          </LayoutDoApp>
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
  }

  it("módulos na ordem do método, com a barra de módulos; o alternativo mostra o que rompe com o tendencial", () => {
    cenario("B");
    const titulos = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.replace(/^\d+/, "").trim());
    const ordem = ["De onde vem este cenário", "O que se rompe", "Premissas", "Condições e gatilhos", "Como esse futuro acontece", "Consequências por dimensão", "Atores envolvidos", "Indicadores de alerta antecipado", "Evidências"];
    const posicoes = ordem.map((t) => titulos.findIndex((x) => x?.startsWith(t)));
    expect(posicoes.every((p) => p >= 0)).toBe(true);
    expect([...posicoes].sort((a, b) => a - b)).toEqual(posicoes);
    expect(screen.getByRole("navigation", { name: "Módulos do cenário" })).toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveTextContent(`No tendencial (${cenarioDeReferencia(r)!.id})`);
    for (const d of ["Política", "Economia", "Diplomacia", "Segurança", "Relações regionais e globais"]) expect(screen.getByText(d)).toBeInTheDocument();
    expect(screen.getByText("Sustentam")).toBeInTheDocument();
    expect(screen.getByText("Contrariam")).toBeInTheDocument();
    expect(screen.getAllByText("Reforça o cenário B").length).toBeGreaterThan(0);
    expect(document.body).not.toHaveTextContent(/probabilidade de \d|\d+\s?%/i);
  });

  it("o cenário de referência diz que é a referência e lista as tendências que continuam", () => {
    cenario(cenarioDeReferencia(r)!.id);
    expect(screen.getByText("Cenário de referência · continuidade das tendências")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Tendências pesadas que continuam/ })).toBeInTheDocument();
  });

  it("clicar numa linha de ator leva o ator ao chat como contexto do cenário", async () => {
    const u = userEvent.setup();
    cenario("C");
    const c = r.cenarios.find((x) => x.id === "C")!;
    const ator = r.atores.find((a) => a.id === c.atoresDecisivos[0])!;
    const linha = screen.getByRole("button", { name: new RegExp(ator.nome) });
    await u.click(linha);
    expect(linha).toHaveAttribute("aria-pressed", "true");
    const painel = screen.getByRole("complementary", { name: "Chat da investigação" });
    expect(within(painel).getByText(`Ator: ${ator.nome}`)).toBeInTheDocument();
    expect(within(painel).getByRole("textbox", { name: "Pergunta para a Iris" })).toHaveAttribute("placeholder", "Pergunte sobre este cenário…");
  });
});

describe("escopos protegidos", () => {
  const css = (f: string) => fs.readFileSync(path.resolve(__dirname, "../styles", f), "utf8");

  it("os tokens v3 só existem dentro de .iris-v3; nenhum token antigo muda em :root", () => {
    const v3 = css("v3.css");
    // nenhuma regra de :root redefine token antigo (só o modo claro escopado em .iris-v3)
    expect(v3).not.toMatch(/:root\s*\{[^}]*--color-(abismo|texto|ciano)/);
    expect(v3).toMatch(/\.iris-v3\s*\{[^}]*--color-v3-fundo:\s*#0f1b24/);
    // as variáveis antigas continuam com os valores de antes
    const antigas = css("variaveis.css");
    expect(antigas).toMatch(/--color-abismo:\s*#080c12/);
    expect(antigas).toMatch(/--color-ciano:\s*#52c7e8/);
    expect(antigas).toMatch(/--font-editorial:\s*"Inter Variable"/);
  });

  it(".escopo-mapa devolve ao mapa os valores antigos, nos dois temas", () => {
    const v3 = css("v3.css");
    const escuro = /\.iris-v3 \.escopo-mapa \{([^}]*)\}/.exec(v3)?.[1] ?? "";
    expect(escuro).toMatch(/--color-abismo:\s*#080c12/);
    expect(escuro).toMatch(/--color-ciano:\s*#52c7e8/);
    expect(escuro).toMatch(/--font-editorial:\s*"Inter Variable"/);
    expect(escuro).not.toMatch(/var\(--color-v3/);
    const claro = /:root\[data-tema="claro"\] \.iris-v3 \.escopo-mapa \{([^}]*)\}/.exec(v3)?.[1] ?? "";
    expect(claro).toMatch(/--color-abismo:\s*#f1f3f6/);
    expect(claro).not.toMatch(/var\(--color-v3/);
  });

  it("/app/relacoes (área protegida) fica dentro de .escopo-mapa na moldura nova", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/app/relacoes"]}>
        <LayoutDoApp>
          <p>conteúdo do mapa</p>
        </LayoutDoApp>
      </MemoryRouter>,
    );
    expect(screen.getByText("conteúdo do mapa").closest(".escopo-mapa")).not.toBeNull();
    expect(container.querySelector(".iris-v3")).not.toBeNull();
  });
});

describe("regras portadas da análise anterior", () => {
  function monta(res: typeof r, opcoes: { parada?: Parada | null; area?: string | null } = {}) {
    return render(
      <MemoryRouter>
        <AnaliseDaInvestigacao r={res} paradaPedida={opcoes.parada ?? null} area={opcoes.area ?? null} />
      </MemoryRouter>,
    );
  }

  it("sem probabilidade numérica: nem quando o resultado traz uma estimativa", () => {
    const comEstimativa = { ...r, cenarios: r.cenarios.map((c, i) => (i === 0 ? { ...c, estimativa: { valor: "35%", metodo: "teste", limitacoes: "teste" } } : c)) };
    const { unmount } = monta(comEstimativa, { parada: "futuros" });
    expect(document.body).not.toHaveTextContent("35%");
    unmount();
    render(
      <MemoryRouter>
        <ExploracaoDoCenario r={comEstimativa} id={comEstimativa.cenarios[0].id} />
      </MemoryRouter>,
    );
    expect(document.body).not.toHaveTextContent("35%");
  });

  it("confiança na análise só quando vem, em palavras, e separada da chance de um cenário", async () => {
    const u = userEvent.setup();
    const { unmount } = monta(r, { parada: "entender" });
    expect(screen.queryByText("Confiança da análise")).not.toBeInTheDocument();
    unmount();
    monta({ ...r, confianca: { nivel: "moderada", justificativa: "Fontes jornalísticas, poucas primárias." } }, { parada: "entender" });
    expect(screen.getByText("Confiança da análise")).toBeInTheDocument();
    expect(screen.getByText("Moderada")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Por quê?" }));
    expect(screen.getByText(/não a chance de um cenário acontecer/)).toBeInTheDocument();
  });

  it("rastreabilidade: as fontes aparecem numeradas em Referências e método, na ordem do resultado", () => {
    const { container } = monta(r, { area: "evidencias" });
    const bloco = container.querySelector("#fund-referencias")!;
    expect(bloco.querySelector("details")).toHaveAttribute("open");
    const numeros = [...bloco.querySelectorAll("li[id^='fonte-'] > span:first-child")].map((e) => e.textContent);
    expect(numeros).toEqual(r.fontes.map((_, i) => `[${i + 1}]`));
  });

  it("endereços antigos de área continuam válidos: linha do tempo abre o contexto; evidências, as referências", () => {
    const { container, unmount } = monta(r, { area: "timeline" });
    expect(container.querySelector("#fund-contexto details")).toHaveAttribute("open");
    unmount();
    const b = monta(r, { area: "fontes" });
    expect(b.container.querySelector("#fund-referencias details")).toHaveAttribute("open");
  });

  it("o ouro não aparece; a assinatura vinho é um só fio por tela", () => {
    for (const p of ["entender", "futuros", "fundamentos"] as const) {
      const { container, unmount } = monta(r, { parada: p });
      expect(container.innerHTML).not.toMatch(/ouro/);
      expect(container.querySelectorAll(".v3-fio")).toHaveLength(1);
      unmount();
    }
  });

  it("cada cartão de futuro abre a exploração do cenário numa página própria, ligada à investigação", () => {
    monta(r, { parada: "futuros" });
    for (const c of r.cenarios) {
      const link = screen.getAllByRole("link", { name: new RegExp(`cenário ${c.id}, ${c.nome}`) })[0];
      expect(link).toHaveAttribute("href", `/app/investigacoes/${r.id}/cenarios/${c.id}`);
    }
  });

  it("o método abre num painel fora da navegação: 6 etapas com o estado real e o glossário", async () => {
    const u = userEvent.setup();
    monta(r, { parada: "futuros" });
    await u.click(screen.getByRole("button", { name: "Como foi feita?" }));
    const painel = screen.getByRole("dialog", { name: "Como esta análise foi feita" });
    expect(within(painel).getAllByRole("listitem").filter((li) => /Feito|Planejado/.test(li.textContent ?? ""))).toHaveLength(6);
    for (const termo of ["Tendência pesada", "Incerteza crítica", "Fato portador de futuro", "Ruptura"]) expect(within(painel).getByText(`${termo}:`)).toBeInTheDocument();
    await u.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Como esta análise foi feita" })).not.toBeInTheDocument();
  });

  it("cenário: volta aos cenários e troca de cenário sem passar pela análise principal; marcos são hipóteses, nunca fatos", () => {
    const { container } = render(
      <MemoryRouter>
        <ExploracaoDoCenario r={r} id="C" />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: /Todos os cenários/ })).toHaveAttribute("href", `/app/investigacoes/${r.id}?parada=futuros`);
    const outros = within(screen.getByRole("navigation", { name: "Outros cenários" })).getAllByRole("link");
    expect(outros.map((a) => a.getAttribute("href"))).toEqual(["A", "B"].map((x) => `/app/investigacoes/${r.id}/cenarios/${x}`));
    const acontece = container.querySelector("#mod-acontece")!;
    expect(acontece.querySelectorAll('[data-estatuto="fato"]')).toHaveLength(0);
    expect(acontece).toHaveTextContent(/Projeção da análise|Condicional/);
    // premissas são hipóteses; as evidências contrárias ficam em atenção (âmbar), nunca em erro (vermelho)
    expect(container.querySelector("#mod-premissas [data-estatuto='hipotese']")).not.toBeNull();
    expect(container.querySelector("#mod-evidencias")!.innerHTML).not.toMatch(/v3-erro/);
    expect(container.querySelector("#mod-evidencias .border-v3-atencao")).not.toBeNull();
  });
});
