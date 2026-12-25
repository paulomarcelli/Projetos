/**
 * Análise v3/v4: a leitura contínua (Entender → Futuros → Fundamentos numa só rolagem, sem tablist), o método
 * prospectivo, a exploração do cenário, a conversa à direita (desktop) ou em aba (celular) e os escopos que protegem o
 * mapa e a landing.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { LayoutDoApp } from "../components/layout/LayoutDoApp";
import { AnaliseDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { ExploracaoDoCenario } from "../components/analysis/v3/ExploracaoDoCenario";
import { cenarioDeReferencia, cenariosAlternativos, geradoPor, impactosPorDimensao, papelDoCenario, rompeComReferencia } from "../components/analysis/v3/prospectiva";
import { respostaCompacta } from "../components/analysis/v3/respostaDoChat";
import { etapasDoProgresso } from "../components/analysis/v3/ConversaDaInvestigacao";
import { PainelMetodo } from "../components/analysis/v3/pecas";
import { cenariosCitados } from "../components/analysis/v3/paradas";
import { chat } from "../store/interface";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import type { Parada } from "../components/analysis/v3/prospectiva";

afterEach(() => {
  vi.unstubAllGlobals();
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

const secao = (p: Parada) => document.querySelector<HTMLElement>(`#secao-${p}`)!;

describe("leitura contínua (v4: sem barra de paradas)", () => {
  it("as 3 seções numa só rolagem, na ordem, com títulos claros e âncoras; nenhum tablist de paradas", () => {
    analise();
    expect(screen.queryByRole("tablist", { name: "Paradas da análise" })).not.toBeInTheDocument();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    const titulos = ["Entender: o que está em jogo", "Futuros possíveis", "Fundamentos: por que estes futuros"].map((n) => screen.getByRole("heading", { level: 2, name: new RegExp(n) }));
    expect(titulos[0].compareDocumentPosition(titulos[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(titulos[1].compareDocumentPosition(titulos[2]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const p of ["entender", "futuros", "fundamentos"] as const) expect(secao(p)).toHaveAttribute("data-parada", p);
  });

  it("?parada= (endereço antigo) rola até a âncora da seção", async () => {
    const rolar = vi.fn();
    const antes = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = rolar;
    try {
      analise({ parada: "fundamentos" });
      await waitFor(() => expect(rolar.mock.contexts.some((el) => (el as HTMLElement).id === "secao-fundamentos")).toBe(true));
    } finally {
      Element.prototype.scrollIntoView = antes;
    }
  });

  it("Entender: a conclusão, depois conjuntura e atores, e o que muda no futuro com a evidência inline; sem repetir incertezas nem futuros", async () => {
    const u = userEvent.setup();
    analise({ parada: "entender" });
    expect(screen.getByText(`Conclusão · o que está em jogo até ${r.horizonte.fim}`)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "O que isso muda no futuro" })).toBeInTheDocument();
    // sem duplicação: as incertezas e os futuros moram em Futuros
    expect(screen.queryByRole("heading", { name: "As incertezas que decidem o rumo" })).not.toBeInTheDocument();
    for (const c of r.cenarios) expect(within(secao("entender")).queryByText(c.nome)).not.toBeInTheDocument();
    // FutuRI Lab (04/12/2026): a ordem de quem escreve o policy brief — conclusão, conjuntura e atores, e só então o futuro
    const conj = screen.getByRole("heading", { name: "Conjuntura e atores" });
    const muda = screen.getByRole("heading", { name: "O que isso muda no futuro" });
    expect(conj.compareDocumentPosition(muda) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(secao("entender")).getByText(r.avisoDeContexto.texto)).toBeInTheDocument();
    expect(within(secao("entender")).getByText("Atores mais envolvidos")).toBeInTheDocument();
    const [ver] = within(secao("entender")).getAllByRole("button", { name: /Ver evidência/ });
    expect(ver).toHaveAttribute("aria-expanded", "false");
    await u.click(ver);
    expect(ver).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByText(/O que a fonte mostra/).length).toBeGreaterThan(0);
    // os alertas viram um bloco só, "Limites desta análise", com um item por limite
    expect(screen.getAllByText("Limites desta análise")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /Ver os futuros possíveis/ })).not.toBeInTheDocument();
  });

  it("Futuros: como ler, incertezas críticas, cenário de referência e alternativos com o que rompem; nunca número de probabilidade", () => {
    const { container } = analise({ parada: "futuros" });
    // a legenda explica referência e alternativos, e que não são previsões (no lugar da faixa do método)
    expect(secao("futuros")).toHaveTextContent("São caminhos possíveis, não previsões.");
    expect(screen.getByRole("heading", { name: "Se as tendências continuarem" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "O que decide o rumo" })).toBeInTheDocument();
    for (const i of r.incertezas) expect(within(secao("futuros")).getAllByText(i.nome).length).toBeGreaterThan(0);
    // as incertezas aparecem uma vez na leitura (em Futuros, detalhadas), não de novo em Fundamentos
    expect(within(secao("futuros")).getAllByRole("button", { name: "Perguntar sobre esta incerteza" })).toHaveLength(r.incertezas.length);
    expect(within(secao("fundamentos")).queryAllByRole("button", { name: "Perguntar sobre esta incerteza" })).toHaveLength(0);
    const ref = cenarioDeReferencia(r)!;
    const cartaoRef = container.querySelector("[data-referencia]")!;
    expect(cartaoRef).toHaveAttribute("data-cenario", ref.id);
    expect(cartaoRef).toHaveTextContent("Cenário de referência · tendencial");
    expect(cartaoRef).toHaveTextContent("Tendências pesadas que continuam");
    const alternativos = [...container.querySelectorAll("#painel-conteudo [data-cenario]")].filter((e) => !e.hasAttribute("data-referencia"));
    expect(alternativos).toHaveLength(r.cenarios.length - 1);
    for (const a of alternativos) {
      expect(a).toHaveTextContent("Rompe com a referência");
      expect(a).not.toHaveTextContent(/Gerado por|Sinais de alerta:/);
    }
    // FutuRI Lab: os três cenários com a mesma anatomia, para comparar — narrativa, sinais a observar e implicações
    for (const c of container.querySelectorAll("#secao-futuros [data-cenario]")) {
      expect(c).toHaveTextContent("Sinais a observar");
      expect(c).toHaveTextContent("Implicações");
    }
    expect(screen.getByRole("heading", { level: 2, name: /cenários \(contrafactuais\)/ })).toBeInTheDocument();
    // plausibilidade só em palavras; nenhum percentual na seção dos futuros (os % de Fundamentos são fatos com fonte)
    expect(secao("futuros")).not.toHaveTextContent(/\d+\s?%/);
    expect(screen.getAllByText(/plausibilidade/i).length).toBeGreaterThan(0);
  });

  it("Fundamentos: blocos fechados por padrão, cada um diz a que serve (sem o rótulo de etapa); ?area=relacoes abre o Sistema, sem o mapa antigo", async () => {
    const { container, unmount } = analise({ parada: "fundamentos" });
    // só os blocos: o mapa, que carrega depois, tem o próprio "Como ler"
    const blocos = container.querySelectorAll("#secao-fundamentos [id^='fund-'] > details");
    expect(blocos.length).toBe(7); // com "Leituras teóricas e precedentes" e "Onde outra leitura discorda"
    for (const b of blocos) expect(b).not.toHaveAttribute("open");
    expect(within(secao("fundamentos")).queryByText(/^Etapas? \d/)).not.toBeInTheDocument();
    expect(within(secao("fundamentos")).getByText("Sistema e atores")).toBeInTheDocument();
    expect(screen.getByText(/^É o ponto de partida do cenário de referência/)).toBeInTheDocument();
    unmount();

    const outra = analise({ area: "relacoes" });
    expect(outra.container.querySelector("#fund-sistema details")).toHaveAttribute("open");
    // o mapa detalhado antigo saiu de Fundamentos (06/12): o painel tem só o mapa novo
    expect(outra.container.querySelector("#fund-sistema [data-mapa-protegido]")).toBeNull();
  });

  it("ir a uma seção por um link é avisado a quem chama (a página põe ?parada= no endereço)", async () => {
    const u = userEvent.setup();
    const trocas: Parada[] = [];
    render(
      <MemoryRouter>
        <AnaliseDaInvestigacao r={r} paradaPedida="entender" aoTrocar={(p) => trocas.push(p)} />
      </MemoryRouter>,
    );
    await u.click(within(secao("fundamentos")).getByRole("button", { name: "Futuros possíveis" }));
    expect(trocas).toEqual(["futuros"]);
  });
});

describe("lugar do policy brief (FutuRI Lab)", () => {
  it("a barra da análise traz o botão Exportar policy brief no lugar reservado, entre Como foi feita? e PDF", () => {
    analise();
    const slot = document.querySelector('[data-slot="exportar-policy-brief"]');
    expect(slot).toBeInTheDocument();
    expect(slot?.querySelector("button")).toHaveAccessibleName(/policy brief/i);
  });
});

describe("hierarquia da leitura", () => {
  it("sem botões das seções sob a pergunta (pedido do Paulo, 04/12/2026)", () => {
    render(
      <MemoryRouter>
        <AnaliseDaInvestigacao r={r} paradaPedida="entender" />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("navigation", { name: "Roteiro da análise" })).not.toBeInTheDocument();
  });

  it("os efeitos de Entender mostram a letra do cenário a que levam", () => {
    expect(cenariosCitados("Sustenta o cenário A como ponto de partida; B exigiria mudar o próprio programa.", ["A", "B", "C"])).toEqual(["A", "B"]);
    expect(cenariosCitados("A promessa abre o cenário C.", ["A", "B", "C"])).toEqual(["C"]);
    expect(cenariosCitados("Torna caro o atrito com Pequim e é a principal evidência contrária a B.", ["A", "B", "C"])).toEqual(["B"]);
    expect(cenariosCitados("Torna caro o atrito com Pequim. A seguir, a reação.", ["A", "B", "C"])).toEqual([]);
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

describe("um chat só: a conversa da investigação ao lado do painel", () => {
  it("sem barra superior nem chat separado; a pergunta vai pelo motor com o contexto da parada e, sem servidor, a Iris diz isso", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    const u = userEvent.setup();
    analise({ parada: "futuros" });
    expect(screen.queryByRole("complementary", { name: "Chat da investigação" })).not.toBeInTheDocument();
    // com o painel aberto, a barra superior da plataforma (trilha e busca) sai
    expect(screen.queryByRole("navigation", { name: "Trilha" })).not.toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    const log = screen.getByRole("log", { name: "Conversa com a Iris" });
    // investigação sem conversa salva: a Iris abre com o resumo da análise
    expect(within(log).getByText(/Resumo da análise/)).toBeInTheDocument();
    // sem perguntas sugeridas na conversa (pedido do Paulo, 04/12/2026)
    expect(screen.queryByRole("group", { name: "Sugestões de perguntas" })).not.toBeInTheDocument();
    await u.type(screen.getByRole("textbox", { name: "Pergunta para a Iris" }), "Quais indicadores devemos acompanhar?{Enter}");
    expect(await within(log).findByText(/ainda não está ligada no servidor/)).toBeInTheDocument();
    expect(within(log).getByText("Contexto: Futuros")).toBeInTheDocument();
    const salvas = JSON.parse(window.localStorage.getItem("iris:conversas:v1") ?? "[]");
    expect(salvas[0]).toMatchObject({ canal: "analise", investigacaoId: r.id, turnos: [{ contexto: { tipo: "parada", rotulo: "Futuros" } }] });
  });

  it("escolher um elemento (incerteza) põe a citação acima do campo, com a origem, e dá para tirar", async () => {
    const u = userEvent.setup();
    analise({ parada: "futuros" });
    await u.click(screen.getAllByRole("button", { name: "Perguntar sobre esta incerteza" })[0]);
    expect(screen.getByText("Fator · Futuros")).toBeInTheDocument();
    expect(screen.getByText(`“I1 ${r.incertezas[0].nome}”`)).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Tirar a citação" }));
    expect(screen.queryByText("Fator · Futuros")).not.toBeInTheDocument();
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

  it("tem um h1 só, com o nome do cenário (M6)", () => {
    cenario("A");
    const h1 = screen.getAllByRole("heading", { level: 1 });
    expect(h1).toHaveLength(1);
    expect(h1[0]).toHaveTextContent(`Cenário A · ${r.cenarios.find((c) => c.id === "A")!.nome}`);
  });

  it("módulos na ordem do método, com a barra de módulos; o alternativo mostra o que rompe com o tendencial", () => {
    cenario("B");
    const titulos = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.replace(/^\d+/, "").trim());
    const ordem = ["De onde vem este cenário", "O que se rompe", "Premissas", "Condições e gatilhos", "Como esse futuro acontece", "Consequências por dimensão", "Atores envolvidos", "Indicadores de alerta antecipado", "Evidências"];
    const posicoes = ordem.map((t) => titulos.findIndex((x) => x?.startsWith(t)));
    expect(posicoes.every((p) => p >= 0)).toBe(true);
    expect([...posicoes].sort((a, b) => a - b)).toEqual(posicoes);
    // sem a barra de módulos (pedido do Paulo, 04/12/2026)
    expect(screen.queryByRole("navigation", { name: "Módulos do cenário" })).not.toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveTextContent(`No tendencial (${cenarioDeReferencia(r)!.id})`);
    for (const d of ["Política", "Economia", "Diplomacia", "Segurança", "Relações regionais e globais"]) expect(screen.getByText(d)).toBeInTheDocument();
    expect(screen.getByText("Sustentam")).toBeInTheDocument();
    expect(screen.getByText("Contrariam")).toBeInTheDocument();
    expect(screen.getAllByText("Reforça o cenário B").length).toBeGreaterThan(0);
    expect(document.body).not.toHaveTextContent(/probabilidade de \d|\d+\s?%/i);
  });

  it("o cenário de referência diz que é a referência e lista as tendências que continuam", () => {
    cenario(cenarioDeReferencia(r)!.id);
    expect(screen.getByText("Cenário de referência · tendencial")).toBeInTheDocument();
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
    expect(screen.getByText("Ator · Cenário C")).toBeInTheDocument();
    expect(screen.getByText(`“${ator.nome}”`)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Pergunta para a Iris" })).toHaveAttribute("placeholder", "Pergunte sobre o cenário C…");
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

  it("/app/relacoes usa o mapa novo, com os tokens v3 (fora de .escopo-mapa)", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/app/relacoes"]}>
        <LayoutDoApp>
          <p>conteúdo do mapa</p>
        </LayoutDoApp>
      </MemoryRouter>,
    );
    expect(screen.getByText("conteúdo do mapa").closest(".escopo-mapa")).toBeNull();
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

  it("o ouro não aparece; v4 sem fios decorativos (o fio vinho saiu dos cabeçalhos)", () => {
    for (const p of ["entender", "futuros", "fundamentos"] as const) {
      const { container, unmount } = monta(r, { parada: p });
      expect(container.innerHTML).not.toMatch(/ouro/);
      expect(container.querySelectorAll(".v3-fio")).toHaveLength(0);
      unmount();
    }
  });

  it("cada futuro abre a exploração do cenário no próprio painel, e ← Futuros volta", async () => {
    const u = userEvent.setup();
    monta(r, { parada: "futuros" });
    for (const c of r.cenarios) {
      await u.click(screen.getAllByRole("button", { name: new RegExp(`Explorar.*cenário ${c.id}, ${c.nome}`) })[0]);
      expect(screen.getByRole("heading", { level: 1, name: `Cenário ${c.id} · ${c.nome}` })).toHaveAttribute("data-titulo-cenario");
      await u.click(within(screen.getByRole("navigation", { name: "Trilha do cenário" })).getByRole("button", { name: /Futuros/ }));
    }
    // a página própria do cenário continua existindo para quem chega por endereço: /cenarios/:cenario abre a mesma visão
    expect(screen.getByRole("heading", { name: "O que decide o rumo" })).toBeInTheDocument();
  });

  it("o método abre num painel fora da navegação: 6 etapas com o estado real e o glossário", async () => {
    const u = userEvent.setup();
    monta(r, { parada: "futuros" });
    await u.click(screen.getAllByRole("button", { name: "Como foi feita?" })[0]);
    // o painel lateral é carregado sob demanda (Animate UI): aparece um instante depois do clique
    const painel = await screen.findByRole("dialog", { name: "Como esta análise foi feita" });
    expect(within(painel).getAllByRole("listitem").filter((li) => /Feito|Planejado/.test(li.textContent ?? ""))).toHaveLength(6);
    for (const termo of ["Tendência pesada", "Incerteza crítica", "Fato portador de futuro", "Ruptura"]) expect(within(painel).getByText(`${termo}:`)).toBeInTheDocument();
    await u.keyboard("{Escape}");
    // sai animado: some do DOM quando a saída termina
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Como esta análise foi feita" })).not.toBeInTheDocument(), { timeout: 3000 });
  });

  it("o método mostra o que a conferência descartou, por motivo; sem o dado (análise de exemplo), a parte não aparece", async () => {
    const abrir = async (x: typeof r) => {
      const { unmount } = render(<PainelMetodo r={x} aberto aoFechar={() => {}} />);
      const painel = await screen.findByRole("dialog", { name: "Como esta análise foi feita" });
      return { painel, unmount };
    };
    const com = await abrir({ ...r, descartes: [{ motivo: "Sinais sem prazo próprio", quantidade: 2 }] });
    const parte = within(com.painel).getByRole("region", { name: "O que a conferência descartou" });
    expect(within(parte).getByRole("listitem")).toHaveTextContent("Sinais sem prazo próprio2");
    com.unmount();
    const vazio = await abrir({ ...r, descartes: [] });
    expect(within(vazio.painel).getByText("Nada foi descartado nesta análise.")).toBeInTheDocument();
    vazio.unmount();
    const sem = await abrir(r);
    expect(within(sem.painel).queryByRole("region", { name: "O que a conferência descartou" })).not.toBeInTheDocument();
  });

  it("cenário: volta aos cenários e troca de cenário sem passar pela análise principal; marcos são hipóteses, nunca fatos", () => {
    const { container } = render(
      <MemoryRouter>
        <ExploracaoDoCenario r={r} id="C" />
      </MemoryRouter>,
    );
    expect(within(screen.getByRole("navigation", { name: "Trilha do cenário" })).getByRole("button", { name: /Futuros/ })).toBeInTheDocument();
    const outros = within(screen.getByRole("navigation", { name: "Outros cenários" })).getAllByRole("button");
    expect(outros.map((a) => a.textContent)).toEqual(r.cenarios.filter((x) => x.id !== "C").map((x) => `${x.id}${x.nome}`));
    const acontece = container.querySelector("#mod-acontece")!;
    expect(acontece.querySelectorAll('[data-estatuto="fato"], [data-especie="fato"]')).toHaveLength(0);
    expect(acontece).toHaveTextContent("É hipótese, não previsão.");
    // premissas são hipóteses: com tipo único, ele é dito uma vez no apoio do módulo, não em cada item (§22)
    const premissas = container.querySelector<HTMLElement>("#mod-premissas")!;
    expect(premissas).toHaveTextContent("Todas são hipóteses");
    expect(premissas.querySelectorAll("[data-estatuto]")).toHaveLength(0);
    // as contrárias ficam à vista com o próprio rótulo, nunca em erro (vermelho) nem em caixa âmbar tracejada
    expect(container.querySelector("#mod-evidencias")!.innerHTML).not.toMatch(/v3-erro/);
    expect(within(container.querySelector<HTMLElement>("#mod-evidencias")!).getByText(/^Contrariam/)).toBeInTheDocument();
    // a linha do tempo é neutra: sem tracejado âmbar
    expect(acontece.querySelector("ol")!.innerHTML).not.toMatch(/border-dashed|border-v3-atencao/);
  });
});

describe("área de trabalho no desktop: conversa à esquerda, análise à direita (§18)", () => {
  it("a conversa vem antes da análise (a análise fica à direita), com o divisor entre as duas", () => {
    analise();
    const area = screen.getByRole("region", { name: "Análise" });
    const conversa = screen.getByRole("complementary", { name: "Conversa" });
    const divisor = screen.getByRole("separator", { name: "Largura da conversa" });
    expect(conversa.compareDocumentPosition(divisor) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(divisor.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(conversa).getByRole("log", { name: "Conversa com a Iris" })).toBeInTheDocument();
  });

  it("progresso pelo método: estado honesto em forma + palavra, nunca porcentagem; a etapa que falha diz que falhou", () => {
    const meio = etapasDoProgresso(["pergunta", "evidencias", "atores"], null, false);
    expect(meio.map((e) => e.estado)).toEqual(["feita", "andamento", "aguardando", "aguardando", "aguardando"]);
    expect(meio.map((e) => e.titulo)).toEqual(["Evidências", "Sistema e atores", "Fatores de mudança", "Cenários", "Indicadores"]);
    expect(JSON.stringify(meio)).not.toMatch(/%|\d+ ?de 100/);
    const falha = etapasDoProgresso(["pergunta", "evidencias", "atores"], null, true);
    expect(falha[1]).toMatchObject({ estado: "falhou" });
    expect(falha[0].estado).toBe("feita");
    // com o resultado em mãos, as etapas feitas dizem o que foi encontrado (números do próprio resultado)
    const comR = etapasDoProgresso(["cenarios"], r, false);
    expect(comR[0].achado).toContain(`${r.evidencias.length} evidências de ${r.fontes.length} fontes`);
  });

  it("fechar a análise devolve a barra superior com o chip, que a reabre; o menu recolhe (sem aviso) e volta", async () => {
    const u = userEvent.setup();
    analise({ parada: "futuros" });
    const menu = screen.getByRole("navigation", { name: "Menu lateral" });
    expect(within(menu).getByRole("link", { name: "Linha do tempo" })).not.toHaveTextContent("Linha do tempo");
    // v4: o menu recolhe sem aviso (o toast cobria o campo da conversa)
    expect(screen.queryByText("Menu recolhido para caber a análise")).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Fechar a análise" }));
    const chip = screen.getByRole("button", { name: "Abrir a análise em Futuros" });
    expect(within(screen.getByRole("navigation", { name: "Menu lateral" })).getByRole("link", { name: "Linha do tempo" })).toHaveTextContent("Linha do tempo");
    // fechado, o resultado oferece "Abrir análise"
    expect(screen.getByRole("button", { name: /Abrir análise/ })).toBeInTheDocument();
    await u.click(chip);
    expect(screen.getByRole("region", { name: "Análise" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aberta ao lado" })).toBeInTheDocument();
  });

  it("tela cheia esconde a conversa e Mostrar conversa desfaz", async () => {
    const u = userEvent.setup();
    analise({ parada: "entender" });
    const expandir = screen.getByRole("button", { name: "Expandir a análise" });
    expect(expandir).toHaveAttribute("aria-pressed", "false");
    await u.click(expandir);
    expect(screen.queryByRole("log", { name: "Conversa com a Iris" })).not.toBeInTheDocument();
    await u.click(screen.getAllByRole("button", { name: "Mostrar conversa" })[0]);
    expect(screen.getByRole("log", { name: "Conversa com a Iris" })).toBeInTheDocument();
  });

  it("divisor: separator com aria-valuenow (largura da conversa); → alarga e ← estreita em 5%, limites 25–45, duplo clique volta a 32 e a largura fica salva", async () => {
    const u = userEvent.setup();
    analise({ parada: "entender" });
    const divisor = screen.getByRole("separator", { name: "Largura da conversa" });
    expect(divisor).toHaveAttribute("aria-valuenow", "32");
    expect(divisor).toHaveAttribute("aria-controls", "area-conversa");
    divisor.focus();
    await u.keyboard("{ArrowRight}");
    expect(divisor).toHaveAttribute("aria-valuenow", "37");
    expect(window.localStorage.getItem("iris:conversa-v4")).toBe("37");
    await u.keyboard("{End}{ArrowRight}");
    expect(divisor).toHaveAttribute("aria-valuenow", "45");
    await u.keyboard("{Home}{ArrowLeft}");
    expect(divisor).toHaveAttribute("aria-valuenow", "25");
    await u.dblClick(divisor);
    expect(divisor).toHaveAttribute("aria-valuenow", "32");
  });

  it("referência [n] da resposta leva o painel ao item citado e o destaca com citado [n]", async () => {
    const u = userEvent.setup();
    const turno = { id: "t1", pergunta: "Que sinal aparece primeiro?", criadoEm: "2026-12-01T10:00:00Z", contexto: { tipo: "parada", rotulo: "Futuros" }, resposta: { tipo: "complemento", investigacaoId: r.id, intencao: "indicadores", demonstracao: true } };
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [{ id: "c1", titulo: turno.pergunta, canal: "analise", investigacaoId: r.id, criadaEm: turno.criadoEm, atualizadaEm: turno.criadoEm, turnos: [turno] }]);
    const { container } = analise({ parada: "entender" });
    const log = screen.getByRole("log", { name: "Conversa com a Iris" });
    expect(within(log).getByText("Referências")).toBeInTheDocument();
    const primeiro = r.sinais[0];
    await u.click(within(log).getAllByRole("button", { name: /^Referência 1:/ })[0]);
    const citado = container.querySelector(`#painel-conteudo [data-sinal="${primeiro.id}"][data-citado="1"]`);
    expect(citado).not.toBeNull();
    expect(citado).toHaveTextContent("citado [1]");
  });

  it("fora da prévia, o P2: sem motor, nada inventado; salvar como rascunho e ver a análise de exemplo, marcada como exemplo", async () => {
    const u = userEvent.setup();
    const conversa = {
      id: "c2",
      titulo: "Como a China pode mudar a ordem regional até 2030?",
      criadaEm: "2026-12-01T10:00:00Z",
      atualizadaEm: "2026-12-01T10:00:00Z",
      horizonte: 3,
      delimitacao: { recorte: "Global", atores: ["China"], ano: 2030 },
      turnos: [{ id: "t2", pergunta: "Como a China pode mudar a ordem regional até 2030?", criadoEm: "2026-12-01T10:00:00Z", resposta: { tipo: "indisponivel" } }],
    };
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa]);
    const { VisaoDaInvestigacao } = await import("../components/analysis/v3/AnaliseDaInvestigacao");
    render(
      <MemoryRouter>
        <ProvedorDeNotificacoes>
          <LayoutDoApp>
            <VisaoDaInvestigacao conversa={conversa as never} />
          </LayoutDoApp>
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
    expect(screen.getByText(/não vou inventar um resultado/)).toBeInTheDocument();
    const etapas = screen.getByRole("list", { name: "Etapas do método prospectivo" });
    expect(etapas).toHaveTextContent("Pergunta prospectiva");
    // sem a IA, só a pergunta está feita; o resto espera (nada diz que a etapa "não existe")
    expect(within(etapas).getAllByText("feita")).toHaveLength(1);
    expect(within(etapas).getAllByText("aguardando")).toHaveLength(5);
    expect(etapas).not.toHaveTextContent("%");
    // a delimitação recolhe numa linha
    expect(screen.getByText("Delimitação")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /Salvar como rascunho/ }));
    expect(screen.getByText(/Rascunho salvo: ele está nos Recentes/)).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem("iris:rascunhos:v1") ?? "[]")[0]).toMatchObject({ recorte: "Global", ano: 2030 });
    await u.click(screen.getByRole("button", { name: "Ver a análise de exemplo" }));
    expect(await screen.findByText(/Exemplo da prévia: esta análise não responde à sua pergunta/)).toBeInTheDocument();
    expect(screen.getByText(/Ela não responde à sua pergunta/)).toBeInTheDocument();
  });

  it("rota antiga do cenário: abre a mesma visão com o painel já no cenário", () => {
    render(
      <MemoryRouter>
        <ProvedorDeNotificacoes>
          <ExploracaoDoCenario r={r} id="B" />
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: `Cenário B · ${r.cenarios.find((c) => c.id === "B")!.nome}` })).toHaveAttribute("data-titulo-cenario");
    expect(screen.getByRole("log", { name: "Conversa com a Iris" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Pergunta para a Iris" })).toHaveAttribute("placeholder", "Pergunte sobre o cenário B…");
  });
});

describe("celular e tablet: área de trabalho (§18.2)", () => {
  /** Simula uma tela de 390 px: as media queries de largura mínima acima disso falham. */
  function emCelular() {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => {
      const min = /min-width:\s*(\d+)px/.exec(q);
      const matches = min ? 390 >= Number(min[1]) : false;
      return { matches, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList;
    }) as typeof window.matchMedia;
    return () => {
      window.matchMedia = original;
    };
  }

  it("área de trabalho em tela cheia com o controle segmentado Análise | Conversa: sem colunas, sem folha, sem divisor", async () => {
    const restaurar = emCelular();
    try {
      const u = userEvent.setup();
      analise({ parada: "futuros" });
      expect(screen.queryByRole("separator")).not.toBeInTheDocument();
      expect(screen.queryByRole("dialog", { name: "Conversa" })).not.toBeInTheDocument();
      expect(screen.queryByRole("tablist", { name: "Paradas da análise" })).not.toBeInTheDocument();
      const controle = screen.getByRole("tablist", { name: "Área de trabalho" });
      const aAnalise = within(controle).getByRole("tab", { name: /Análise/ });
      const aConversa = within(controle).getByRole("tab", { name: /Conversa/ });
      // com a análise pronta, abre na Análise; a Conversa fica montada (escondida), não some
      expect(aAnalise).toHaveAttribute("aria-selected", "true");
      expect(document.getElementById("area-conversa")).toHaveAttribute("hidden");
      // setas do teclado trocam de aba
      aAnalise.focus();
      await u.keyboard("{ArrowRight}");
      expect(aConversa).toHaveAttribute("aria-selected", "true");
      expect(aConversa).toHaveFocus();
      // o texto digitado sobrevive à troca
      await u.type(screen.getByRole("textbox", { name: "Pergunta para a Iris" }), "rascunho da pergunta");
      await u.click(aAnalise);
      await u.click(aConversa);
      expect(screen.getByRole("textbox", { name: "Pergunta para a Iris" })).toHaveValue("rascunho da pergunta");
    } finally {
      restaurar();
    }
  });

  it("uma referência [n] da conversa leva à aba Análise, já no item citado", async () => {
    const restaurar = emCelular();
    try {
      const u = userEvent.setup();
      const turno = { id: "t1", pergunta: "Que sinal aparece primeiro?", criadoEm: "2026-12-01T10:00:00Z", contexto: { tipo: "parada", rotulo: "Futuros" }, resposta: { tipo: "complemento", investigacaoId: r.id, intencao: "indicadores", demonstracao: true } };
      armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [{ id: "c1", titulo: turno.pergunta, canal: "analise", investigacaoId: r.id, criadaEm: turno.criadoEm, atualizadaEm: turno.criadoEm, turnos: [turno] }]);
      const { container } = analise();
      await u.click(screen.getByRole("tab", { name: /Conversa/ }));
      await u.click(within(screen.getByRole("log", { name: "Conversa com a Iris" })).getAllByRole("button", { name: /^Referência 1:/ })[0]);
      expect(screen.getByRole("tab", { name: /Análise/ })).toHaveAttribute("aria-selected", "true");
      expect(container.querySelector(`#painel-conteudo [data-sinal="${r.sinais[0].id}"][data-citado="1"]`)).not.toBeNull();
    } finally {
      restaurar();
    }
  });
});

describe("rota antiga e impressão", () => {
  it("/app/investigacoes/:id abre a área de trabalho; ?area abre Fundamentos no bloco; a leitura (e a impressão) tem as 3 seções", async () => {
    const { container, unmount } = analise({ area: "evidencias" });
    expect(container.querySelector("#fund-referencias details")).toHaveAttribute("open");
    expect(screen.getByRole("log", { name: "Conversa com a Iris" })).toBeInTheDocument();
    expect(container.querySelectorAll("#painel-conteudo [data-parada]")).toHaveLength(3);
    window.dispatchEvent(new Event("beforeprint"));
    await waitFor(() => expect(container.querySelectorAll("#painel-conteudo [data-parada]")).toHaveLength(3));
    window.dispatchEvent(new Event("afterprint"));
    unmount();
  });
});

describe("estados ainda não desenhados (para a Sofia revisar)", () => {
  it("análise desatualizada: um rascunho da mesma pergunta com outra delimitação, salvo depois, gera o aviso", async () => {
    const conversa = {
      id: "c3",
      titulo: "Como a China pode mudar a ordem regional até 2030?",
      criadaEm: "2026-12-01T10:00:00Z",
      atualizadaEm: "2026-12-01T10:00:00Z",
      horizonte: 3,
      delimitacao: { recorte: "Global", ano: 2030 },
      turnos: [{ id: "t3", pergunta: "Como a China pode mudar a ordem regional até 2030?", criadoEm: "2026-12-01T10:00:00Z", resposta: { tipo: "indisponivel" } }],
    };
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa]);
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, [
      { id: "r9", pergunta: conversa.titulo, horizonte: 5, regioes: [], dimensoes: [], profundidade: "padrao", recorte: "Ásia", ano: 2030, criadoEm: "2026-12-02T09:00:00Z", atualizadoEm: "2026-12-02T09:00:00Z" },
    ]);
    const { VisaoDaInvestigacao } = await import("../components/analysis/v3/AnaliseDaInvestigacao");
    render(
      <MemoryRouter>
        <VisaoDaInvestigacao conversa={conversa as never} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("note")).toHaveTextContent("Análise desatualizada");
    expect(screen.getByRole("button", { name: /Ver a delimitação nova/ })).toBeInTheDocument();
  });

  it("o mapa de relações vem depois dos futuros, abrindo os Fundamentos", async () => {
    const { container } = analise();
    const mapa = await screen.findByRole("heading", { name: "Quem se relaciona com quem" });
    expect(container.querySelector("#secao-fundamentos")).toContainElement(mapa);
    expect(mapa.compareDocumentPosition(container.querySelector("#fund-contexto")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("Fundamentos dentro do painel: os 7 blocos, sem o mapa antigo", () => {
    const { container } = analise({ area: "relacoes" });
    expect(container.querySelectorAll("#painel-conteudo section[id^='fund-']")).toHaveLength(7);
    expect(container.querySelector("#painel-conteudo [data-mapa-protegido]")).toBeNull();
  });
});

describe("cenário de referência pelo dado, nunca pela letra (decisão de 04/12/2026)", () => {
  const semTendencial = { ...r, cenarios: r.cenarios.map((c) => (c.arquetipo === "Continuidade" ? { ...c, arquetipo: "Transformação" as const } : c)) };

  it("no exemplo do Flávio, a referência é o A (Continuidade)", () => {
    const ref = cenarioDeReferencia(r)!;
    expect(ref.id).toBe("A");
    expect(ref.arquetipo).toBe("Continuidade");
    expect(papelDoCenario(r, ref)).toBe("Cenário de referência · tendencial");
    expect(papelDoCenario(r, r.cenarios.find((c) => c.id === "B")!)).toMatch(/^Alternativo · /);
  });

  it("sem cenário marcado como tendencial, nenhum é referência (não cai no B nem no primeiro)", () => {
    expect(cenarioDeReferencia(semTendencial)).toBeUndefined();
    expect(cenariosAlternativos(semTendencial).map((c) => c.id)).toEqual(["A", "B", "C"]);
    for (const c of semTendencial.cenarios) {
      expect(papelDoCenario(semTendencial, c)).toMatch(/^Cenário · /);
      expect(rompeComReferencia(semTendencial, c)).toEqual([]);
    }
  });

  it("a análise sem tendencial diz isso com honestidade e não mostra cartão de referência", () => {
    render(
      <MemoryRouter initialEntries={[`/app/investigacoes/${r.id}`]}>
        <ProvedorDeNotificacoes>
          <LayoutDoApp>
            <Routes>
              <Route path="/app/investigacoes/:id" element={<AnaliseDaInvestigacao r={semTendencial} paradaPedida="futuros" />} />
            </Routes>
          </LayoutDoApp>
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
    const futuros = document.querySelector<HTMLElement>("#secao-futuros")!;
    expect(within(futuros).getByText("Nenhum cenário veio marcado como tendencial")).toBeInTheDocument();
    expect(within(futuros).queryByText(/Cenário de referência/)).not.toBeInTheDocument();
    expect(within(futuros).queryByText(/Rompe com a referência/)).not.toBeInTheDocument();
    expect(within(futuros).getByRole("heading", { name: "Os futuros possíveis" })).toBeInTheDocument();
  });
});

describe("leituras teóricas, precedentes, nível e premissa-chave (motor prospectiva-3)", () => {
  it("as lentes ficam lado a lado, cada uma com o que deixa de fora; o precedente traz a diferença", async () => {
    analise({ parada: "fundamentos" });
    const bloco = document.querySelector<HTMLElement>("#fund-leituras")!;
    await userEvent.click(bloco.querySelector("summary")!);
    for (const t of ["Realismo", "Institucionalismo liberal", "Construtivismo"]) expect(within(bloco).getByRole("heading", { level: 4, name: t })).toBeInTheDocument();
    expect(within(bloco).getAllByText("Deixa de fora:")).toHaveLength(3);
    expect(within(bloco).getByText("Diferente")).toBeInTheDocument();
    expect(within(bloco).getByText(/nenhuma é a resposta certa/)).toBeInTheDocument();
  });

  it("premissa-chave em cada futuro e nível de análise em cada fator", () => {
    analise();
    expect(secao("futuros").querySelectorAll("[data-premissa-chave]")).toHaveLength(3);
    expect(within(secao("fundamentos")).getAllByText(/^Nível: /)).toHaveLength(r.variaveis.length);
  });

  it("análise antiga, sem os campos: o bloco não aparece", () => {
    const { leiturasTeoricas: _l, precedentes: _p, ...antiga } = r;
    render(
      <MemoryRouter>
        <ProvedorDeNotificacoes>
          <AnaliseDaInvestigacao r={antiga} paradaPedida="fundamentos" area={null} />
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
    expect(document.querySelector("#fund-indicadores")).not.toBeNull();
    expect(document.querySelector("#fund-leituras")).toBeNull();
  });
});

describe("segunda leitura, independente (analista rival)", () => {
  const abrir = async (x: typeof r) => {
    render(
      <MemoryRouter>
        <ProvedorDeNotificacoes>
          <AnaliseDaInvestigacao r={x} paradaPedida="fundamentos" area={null} />
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
    const bloco = document.querySelector<HTMLElement>("#fund-rival");
    if (bloco) await userEvent.click(bloco.querySelector("summary")!);
    return bloco;
  };

  it("mostra onde discorda e não diz quem está certo", async () => {
    const bloco = (await abrir(r))!;
    expect(within(bloco).getByText(/Aponta outra incerteza central e 1 futuro que a análise não traz/)).toBeInTheDocument();
    expect(within(bloco).getByText("Não está na análise.")).toBeInTheDocument();
    expect(within(bloco).getByText(/Parecido com o cenário/)).toBeInTheDocument();
    expect(within(bloco).getByText(/não diz qual está certa/)).toBeInTheDocument();
  });

  it("sem comparação, não afirma que o futuro falta nem que concorda", async () => {
    const x = r.leituraRival!;
    const bloco = (await abrir({ ...r, leituraRival: { ...x, comparada: false, futuros: x.futuros.map(({ parecidoCom: _p, diferenca: _d, ...f }) => f) } }))!;
    expect(within(bloco).getByText(/ainda sem comparação/)).toBeInTheDocument();
    expect(within(bloco).queryByText("Não está na análise.")).toBeNull();
  });

  it("sem segunda leitura, o bloco não aparece", async () => {
    expect(await abrir({ ...r, leituraRival: undefined })).toBeNull();
  });
});
