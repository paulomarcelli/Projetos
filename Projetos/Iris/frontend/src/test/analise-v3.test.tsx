/**
 * Análise v3/v4: a leitura contínua (Entender → Futuros → Fundamentos numa só rolagem, sem tablist), o método
 * prospectivo, a exploração do cenário e a conversa à esquerda (desktop) ou em aba (celular).
 */
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { LayoutDoApp } from "../components/layout/LayoutDoApp";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { AnaliseDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { ExploracaoDoCenario } from "../components/analysis/v3/ExploracaoDoCenario";
import { atoresNoCenario, cenarioDeReferencia, cenariosAlternativos, etapasDaInvestigacao, geradoPor, mudancasPorDimensao, papelDoCenario } from "../components/analysis/v3/prospectiva";
import { cenarioCitado, respostaCompacta } from "../components/analysis/v3/respostaDoChat";
import { etapasDoProgresso } from "../components/analysis/v3/ConversaDaInvestigacao";
import { ParadaFundamentos } from "../components/analysis/v3/ParadaFundamentos";
import { PainelMetodo } from "../components/analysis/v3/pecas";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import type { Parada } from "../components/analysis/v3/prospectiva";
import motorV4 from "./motor-v4.json";

/** Uma resposta completa do motor (prospectiva-4), gerada por tests/analise_v4.py com modelos de teste. */
const motor = motorV4 as unknown as typeof r;

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, []);
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, []);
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

  it("Entender: a conclusão, depois conjuntura e atores, e o que muda no futuro, com a fonte junto; sem repetir incertezas nem futuros", async () => {
    const u = userEvent.setup();
    analise({ parada: "entender" });
    const entender = secao("entender");
    // FutuRI Lab (04/12/2026): a ordem de quem escreve o policy brief — conclusão, conjuntura e atores, e só então o futuro
    expect(within(entender).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Conclusão", "Conjuntura e atores", "O que isso muda no futuro", "Limites desta análise"]);
    expect(within(entender).getByText(r.conclusaoPrincipal?.texto ?? r.sintese)).toBeInTheDocument();
    // sem duplicação: as incertezas e os futuros moram em Futuros
    for (const c of r.cenarios) expect(within(entender).queryByText(c.nome)).not.toBeInTheDocument();
    for (const i of r.incertezas) expect(entender).not.toHaveTextContent(i.pergunta);
    expect(within(entender).getByText(r.avisoDeContexto.texto)).toBeInTheDocument();
    expect(within(entender).getByRole("heading", { level: 4, name: "Atores mais envolvidos" })).toBeInTheDocument();
    // o número da fonte está no botão; abrir mostra a citação ali mesmo
    const [ver] = within(entender).getAllByRole("button", { name: /^Fontes? \[\d+\]/ });
    expect(ver).toHaveAttribute("aria-expanded", "false");
    await u.click(ver);
    expect(ver).toHaveAttribute("aria-expanded", "true");
    expect(within(entender).getAllByText(/O que a fonte mostra/).length).toBeGreaterThan(0);
  });

  it("Futuros: o cruzamento das incertezas, um futuro por quadrante, e o que cada resposta decide; nunca número de probabilidade", async () => {
    const u = userEvent.setup();
    analise({ parada: "futuros" });
    const futuros = secao("futuros");
    expect(futuros).toHaveTextContent("São caminhos possíveis, não previsões. A análise não atribuiu plausibilidade a eles.");
    expect(within(futuros).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      ...r.cenarios.map((c) => c.nome),
      "O que decide o rumo",
      "O que fazer em cada futuro",
      "E se o rumo for outro?",
      "Os futuros por região",
    ]);
    // a referência é marcada pelo dado, com palavra; os outros dizem o próprio papel
    const matriz = within(futuros).getByRole("group", { name: "Os futuros no cruzamento das incertezas" });
    const ref = cenarioDeReferencia(r)!;
    const doRef = matriz.querySelector("[data-referencia]")!;
    expect(doRef).toHaveAttribute("data-cenario", ref.id);
    expect(doRef).toHaveTextContent("Continuidade · referência");
    for (const c of r.cenarios) {
      const cartao = matriz.querySelector(`[data-cenario="${c.id}"]`)!;
      expect(cartao).toHaveTextContent(c.ideia);
      // o cartão diz o futuro; sinais, implicações e método ficam na página dele
      expect(cartao).not.toHaveTextContent(/Sinais a observar|Implicações|Gerado por|Rompe com a referência/);
    }
    // as incertezas aparecem uma vez na leitura (aqui), não de novo em Fundamentos
    for (const i of r.incertezas) expect(within(futuros).getAllByText(i.pergunta)).toHaveLength(1);
    for (const i of r.incertezas) expect(secao("fundamentos")).not.toHaveTextContent(i.pergunta);
    // clicar no nome do eixo leva à incerteza, já aberta
    const linha = futuros.querySelector(`#incerteza-${r.incertezas[0].id} details`)!;
    expect(linha).not.toHaveAttribute("open");
    await u.click(within(matriz).getByRole("button", { name: r.incertezas[0].nome }));
    await waitFor(() => expect(linha).toHaveAttribute("open"));
    // plausibilidade só em palavras; nenhum percentual na seção dos futuros (os % de Fundamentos são fatos com fonte)
    expect(futuros).not.toHaveTextContent(/\d+\s?%/);
  });

  it("as opções postas à prova: a que aguenta mais futuros vem primeiro, com o resultado em palavras em cada um", () => {
    analise({ parada: "futuros" });
    const lista = within(secao("futuros")).getByRole("list", { name: "Opções postas à prova" });
    const itens = [...lista.children] as HTMLElement[];
    expect(itens.map((li) => li.querySelector("summary")!.textContent)).toEqual([
      expect.stringMatching(/^Ampliar os compradores do agronegócioRobusta com ajustes: aguenta os três futuros, com mudanças/),
      expect.stringMatching(/^Negociar tarifas com os EUA setor por setorDepende do futuro: falha em um dos futuros/),
      expect.stringMatching(/^Aderir ao Escudo com cooperação militarAposta: só se sustenta em um futuro/),
    ]);
    // a Iris não escolhe: quem decide é dito em cada opção
    expect(secao("futuros")).toHaveTextContent("A escolha é de quem decide.");
    for (const li of itens) expect(li).toHaveTextContent(/Quem decide:/);
  });

  it("Fundamentos: sete blocos fechados, cada um com título e com o que tem dentro; ?area=relacoes abre o Sistema, sem o mapa antigo", async () => {
    const { container, unmount } = analise({ parada: "fundamentos" });
    // só os blocos: o mapa, que carrega depois, tem o próprio "Como ler"
    const blocos = [...container.querySelectorAll("#secao-fundamentos [id^='fund-'] > details")];
    for (const b of blocos) expect(b).not.toHaveAttribute("open");
    expect(blocos.map((b) => b.querySelector("summary h3")?.textContent)).toEqual([
      "Fatores de mudança",
      "Sistema e atores",
      "O que já aconteceu",
      "Leituras teóricas e precedentes",
      "Onde outra leitura discorda",
      "Sinais a observar",
      "Fontes e método",
    ]);
    expect(within(secao("fundamentos")).queryByText(/^Etapas? \d/)).not.toBeInTheDocument();
    unmount();
    const outra = analise({ area: "relacoes" });
    expect(outra.container.querySelector("#fund-sistema details")).toHaveAttribute("open");
    // o mapa detalhado antigo saiu de Fundamentos (06/12): o painel tem só o mapa novo
    expect(outra.container.querySelector("#fund-sistema [data-mapa-protegido]")).toBeNull();
  });

  it("análise guardada sem força nenhuma: o bloco fala do que tem, e sem nada dentro ele não aparece", () => {
    const blocoDos = (x: typeof r) => {
      const { container, unmount } = render(
        <MemoryRouter>
          <ProvedorDoResultado r={x}>
            <ParadaFundamentos />
          </ProvedorDoResultado>
        </MemoryRouter>,
      );
      const texto = container.querySelector("#fund-fatores summary")?.textContent ?? null;
      unmount();
      return texto;
    };
    expect(blocoDos(r)).toBe(`Fatores de mudança${r.variaveis.length} forças e o rumo de cada uma nos três futuros`);
    expect(blocoDos({ ...r, variaveis: [] })).toBe("Fatores de mudançaAs premissas que valem para os três futuros");
    expect(blocoDos({ ...r, variaveis: [], premissas: [] })).toBeNull();
  });

  it("as notícias da semana ficam junto das fontes, com link, e a tela diz que nenhuma afirmação se apoia nelas; sem notícias, nada aparece", () => {
    const { unmount } = render(
      <MemoryRouter>
        <ProvedorDoResultado r={motor}>
          <ParadaFundamentos inicial="referencias" />
        </ProvedorDoResultado>
      </MemoryRouter>,
    );
    const noticias = screen.getByRole("region", { name: "Notícias da semana" });
    expect(noticias).toHaveTextContent("Lidas como contexto quando a análise foi feita. Nenhuma afirmação se apoia nelas.");
    const [primeira, semData] = within(noticias).getAllByRole("listitem");
    expect(within(primeira).getByRole("link", { name: /China e Brasil marcam reunião/ })).toHaveAttribute("href", "https://agencia-c.example/31");
    expect(primeira).toHaveTextContent("agencia-c.example · 4 dez. 2026");
    // sem data, só o veículo: nada de separador solto
    expect(semData).toHaveTextContent(/jornal-b\.example$/);
    // quem fala só aparece quando não é a imprensa: a posição de um governo não pode passar por notícia
    expect(primeira).not.toHaveTextContent("imprensa");
    // elas não entram na numeração das fontes citadas
    expect(within(screen.getByRole("region", { name: "Fontes" })).queryByText(/marcam reunião/)).not.toBeInTheDocument();
    unmount();
    render(
      <MemoryRouter>
        <ProvedorDoResultado r={r}>
          <ParadaFundamentos inicial="referencias" />
        </ProvedorDoResultado>
      </MemoryRouter>,
    );
    expect(screen.queryByRole("region", { name: "Notícias da semana" })).not.toBeInTheDocument();
  });

  it("a posição de um governo ou organismo aparece como posição oficial", () => {
    const nota = { titulo: "Nota sobre a soja", lide: "", veiculo: "Itamaraty", data: "2026-12-05", url: "https://gov.example/1", marca: "notícia recente", tipo: "oficial" } as const;
    render(
      <MemoryRouter>
        <ProvedorDoResultado r={{ ...motor, noticiasRecentes: [nota] }}>
          <ParadaFundamentos inicial="referencias" />
        </ProvedorDoResultado>
      </MemoryRouter>,
    );
    expect(screen.getByRole("region", { name: "Notícias da semana" })).toHaveTextContent("Itamaraty · posição oficial · 5 dez. 2026");
  });

  it("os títulos descem um nível por vez (quem navega por títulos não cai num buraco)", async () => {
    const { container } = analise();
    await screen.findByRole("heading", { name: "Quem se relaciona com quem" });
    const niveis = [...container.querySelectorAll("#painel-conteudo :is(h1, h2, h3, h4, h5, h6)")].map((h) => Number(h.tagName[1]));
    niveis.forEach((n, i) => expect(n - (niveis[i - 1] ?? 0)).toBeLessThanOrEqual(1));
  });
});

describe("policy brief a partir da análise (FutuRI Lab)", () => {
  it("a barra tem três ações, nesta ordem; o brief abre por ali e continua aberto se a janela estreita", async () => {
    const u = userEvent.setup();
    analise();
    const barra = screen.getByRole("region", { name: "Análise" });
    const nomes = within(barra).getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent);
    expect(nomes.slice(0, 3)).toEqual(["Como foi feita?", "Exportar policy brief", "Imprimir ou salvar a análise em PDF"]);
    await u.click(screen.getByRole("button", { name: "Exportar policy brief" }));
    expect(await screen.findByRole("dialog", { name: /Policy brief/ })).toBeInTheDocument();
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

  it("o que muda, dito por cenário, ganha a letra no lugar do prefixo \"Cenário A:\"", () => {
    render(
      <MemoryRouter>
        <AnaliseDaInvestigacao r={motor} paradaPedida="entender" />
      </MemoryRouter>,
    );
    const itens = [...document.querySelector("#achados")!.closest("section")!.querySelectorAll("li")];
    expect(itens).toHaveLength(3);
    // para o leitor de tela, "Cenário A:"; na tela, a letra; o texto não repete o prefixo
    expect(itens.map((li) => [li.querySelector(".sr-only")?.textContent, li.querySelector("[aria-hidden]")?.textContent])).toEqual([
      ["Cenário A: ", "A"],
      ["Cenário B: ", "B"],
      ["Cenário C: ", "C"],
    ]);
    expect(screen.getByText("Brasil vende mais e ganha menos por tonelada.")).toBeInTheDocument();
  });
});

describe("leitura prospectiva (funções puras)", () => {
  it("o de referência é o declarado como continuidade; cada alternativo tem o seu lado em pelo menos uma incerteza", () => {
    const ref = cenarioDeReferencia(r)!;
    expect(ref.arquetipo).toBe("Continuidade");
    for (const c of cenariosAlternativos(r)) {
      expect(geradoPor(r, c).some((g) => g.polo)).toBe(true);
      expect(geradoPor(r, c).map((g) => g.polo)).not.toEqual(geradoPor(r, ref).map((g) => g.polo));
    }
  });

  it("o que muda por dimensão sai das relações do resultado; primeiro o que rompe com a referência, e \"mantida\" sozinha não é mudança", () => {
    const ref = cenarioDeReferencia(r)!;
    for (const c of r.cenarios) {
      const dims = mudancasPorDimensao(r, c);
      const textos = new Set(r.relacoes.map((rel) => rel.cenarios[c.id]?.texto));
      for (const d of dims) {
        expect(["Política", "Economia", "Diplomacia", "Segurança"]).toContain(d.nome);
        for (const x of d.itens) expect(textos.has(x.texto)).toBe(true);
        const rompe = d.itens.map((x) => !!x.naReferencia);
        expect(rompe).toEqual([...rompe].sort((a, b) => Number(b) - Number(a)));
      }
      // a referência não se compara com ela mesma
      if (c.id === ref.id) expect(dims.flatMap((d) => d.itens).some((x) => x.naReferencia)).toBe(false);
    }
    const parada = r.relacoes.find((x) => r.cenarios.some((c) => x.cenarios[c.id]?.mudanca === "mantida" && x.cenarios[ref.id]?.mudanca === "mantida" && c.id !== ref.id));
    if (parada) {
      const c = r.cenarios.find((x) => x.id !== ref.id && parada.cenarios[x.id]?.mudanca === "mantida")!;
      expect(mudancasPorDimensao(r, c).flatMap((d) => d.itens.map((x) => x.texto))).not.toContain(parada.cenarios[c.id]!.texto);
    }
  });

  it("o texto-padrão do servidor (\"Sem implicação…\") não vira implicação: entra o papel do ator", () => {
    const a = motor.cenarios.find((c) => c.id === "A")!;
    const [brasil, china] = atoresNoCenario(motor, { ...a, atoresDecisivos: ["a1", "a2"] });
    expect(brasil).toMatchObject({ descrito: true, texto: "Brasil vende mais e ganha menos por tonelada." });
    expect(china).toMatchObject({ descrito: false, texto: china.ator.papel });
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
    expect(within(log).getByText(/A análise está aberta ao lado\. Pergunte sobre qualquer parte dela\./)).toBeInTheDocument();
    // sem perguntas sugeridas na conversa (pedido do Paulo, 04/12/2026)
    expect(screen.queryByRole("group", { name: "Sugestões de perguntas" })).not.toBeInTheDocument();
    await u.type(screen.getByRole("textbox", { name: "Pergunta para a Iris" }), "Quais indicadores devemos acompanhar?{Enter}");
    expect(await within(log).findByText(/ainda não está ligada no servidor/)).toBeInTheDocument();
    expect(within(log).getByText("Contexto: Futuros")).toBeInTheDocument();
    const salvas = JSON.parse(window.localStorage.getItem("iris:conversas:v1") ?? "[]");
    expect(salvas[0]).toMatchObject({ canal: "analise", investigacaoId: r.id, turnos: [{ contexto: { tipo: "parada", rotulo: "Futuros" } }] });
  });

  it("escolher um elemento (incerteza) põe a citação acima do campo, com a origem e sem código, e dá para tirar", async () => {
    const u = userEvent.setup();
    analise({ parada: "futuros" });
    expect(within(secao("futuros")).getAllByRole("button", { name: "Perguntar sobre esta incerteza" })).toHaveLength(r.incertezas.length);
    await u.click(screen.getAllByRole("button", { name: "Perguntar sobre esta incerteza" })[0]);
    expect(screen.getByText("Fator · Futuros")).toBeInTheDocument();
    expect(screen.getByText(`“${r.incertezas[0].nome}”`)).toBeInTheDocument();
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

  it("cinco partes na ordem da leitura, sem barra de módulos nem tabela; o alternativo mostra o que muda diante da referência", () => {
    cenario("B");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      expect.stringContaining("Conversa com a Iris"),
      "Como esse futuro acontece",
      "O que muda",
      "Do que depende",
      "O que observar",
      "Evidências",
    ]);
    // sem a barra de módulos (pedido do Paulo, 04/12/2026)
    expect(screen.queryByRole("navigation", { name: "Módulos do cenário" })).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const muda = screen.getByRole("list", { name: "O que muda, por dimensão" });
    for (const d of mudancasPorDimensao(r, r.cenarios.find((c) => c.id === "B")!)) expect(within(muda).getByText(d.nome)).toBeInTheDocument();
    expect(within(muda).getAllByText(/na referência/).length).toBeGreaterThan(0);
    expect(screen.getByText("Sustentam")).toBeInTheDocument();
    expect(screen.getByText("Contrariam")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Sinais que reforçam este futuro" })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/probabilidade de \d|\d+\s?%/i);
  });

  it("o cenário de referência diz que é a referência e lista as tendências que continuam", () => {
    cenario(cenarioDeReferencia(r)!.id);
    expect(screen.getByRole("heading", { level: 2, name: "O que continua e o que muda" })).toBeInTheDocument();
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
    expect(screen.getByRole("textbox", { name: "Pergunta para a Iris" })).toHaveAttribute("placeholder", "Sobre o cenário C…");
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
    expect(screen.queryByText(/Confiança da análise/)).not.toBeInTheDocument();
    unmount();
    monta({ ...r, confianca: { nivel: "moderada", justificativa: "Fontes jornalísticas, poucas primárias." } }, { parada: "entender" });
    expect(screen.getByText(/^Confiança da análise:/)).toHaveTextContent("Confiança da análise: moderada");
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

  it("o método abre num painel fora da navegação: seis etapas com o que cada uma tem nesta análise, o que foi conferido e o glossário", async () => {
    const u = userEvent.setup();
    monta(r, { parada: "futuros" });
    await u.click(screen.getAllByRole("button", { name: "Como foi feita?" })[0]);
    // o painel lateral é carregado sob demanda (Animate UI): aparece um instante depois do clique
    const painel = await screen.findByRole("dialog", { name: "Como esta análise foi feita" });
    const [etapas] = within(painel).getAllByRole("list");
    expect(within(etapas).getAllByRole("listitem")).toHaveLength(6);
    expect(etapas).toHaveTextContent(`${r.evidencias.length} afirmações ligadas ao trecho que as sustenta, em ${r.fontes.length} fontes.`);
    // etapa feita não ganha selo: só a que falta diz que falta
    expect(etapas).not.toHaveTextContent(/Feito|Planejado|ainda não tem esta etapa/);
    const conferiu = within(painel).getByRole("region", { name: "O que a Iris conferiu" });
    expect(within(conferiu).getAllByRole("listitem")).toHaveLength(r.conferencias!.length);
    expect(within(conferiu).getAllByText("Atenção:")).toHaveLength(r.conferencias!.filter((x) => !x.ok).length);
    for (const termo of ["Tendência pesada", "Incerteza crítica", "Fato portador de futuro", "Ruptura"]) expect(within(painel).getByText(`${termo}:`)).toBeInTheDocument();
    await u.keyboard("{Escape}");
    // sai animado: some do DOM quando a saída termina
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Como esta análise foi feita" })).not.toBeInTheDocument(), { timeout: 3000 });
  });

  it("etapa que a análise não tem é dita, uma vez, na própria etapa", async () => {
    render(<PainelMetodo r={{ ...r, sinais: [] }} aberto aoFechar={() => {}} />);
    const painel = await screen.findByRole("dialog", { name: "Como esta análise foi feita" });
    expect(within(painel).getAllByText("Esta análise ainda não tem esta etapa.")).toHaveLength(1);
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

  it("cenário: volta aos futuros e troca de cenário sem passar pela análise principal; marcos são hipóteses, nunca fatos", () => {
    const { container } = render(
      <MemoryRouter>
        <ExploracaoDoCenario r={r} id="C" />
      </MemoryRouter>,
    );
    expect(within(screen.getByRole("navigation", { name: "Trilha do cenário" })).getByRole("button", { name: /Futuros/ })).toBeInTheDocument();
    const outros = within(screen.getByRole("navigation", { name: "Outros cenários" })).getAllByRole("button");
    expect(outros.map((a) => a.getAttribute("aria-label"))).toEqual(r.cenarios.filter((x) => x.id !== "C").map((x) => `Cenário ${x.id}: ${x.nome}`));
    const acontece = container.querySelector("#mod-C-acontece")!;
    expect(acontece.querySelectorAll('[data-estatuto="fato"], [data-especie="fato"]')).toHaveLength(0);
    expect(acontece).toHaveTextContent("É hipótese, não previsão.");
    // premissas são hipóteses: o tipo é dito uma vez no apoio, não em cada item (§22); a que decide vem primeiro
    const premissas = container.querySelector<HTMLElement>("#mod-C-premissas")!;
    expect(premissas).toHaveTextContent("O que este futuro supõe. São hipóteses.");
    expect(premissas.querySelectorAll("[data-estatuto]")).toHaveLength(0);
    expect(premissas.querySelector("[data-premissa-chave]")).toHaveTextContent(r.cenarios.find((c) => c.id === "C")!.premissaChave!.texto);
    // as contrárias ficam à vista com o próprio rótulo, nunca em erro (vermelho)
    const evidencias = container.querySelector<HTMLElement>("#mod-C-evidencias")!;
    expect(evidencias.innerHTML).not.toMatch(/v3-erro/);
    expect(within(evidencias).getByText(/^Contrariam/)).toBeInTheDocument();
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
    expect(comR[0].achado).toBe(`${r.evidencias.length} afirmações ligadas ao trecho que as sustenta, em ${r.fontes.length} fontes.`);
  });

  it("o método não promete o que não tem: sem relações, diz que não há; no singular, concorda", () => {
    const magra = { ...r, evidencias: r.evidencias.slice(0, 1), fontes: r.fontes.slice(0, 1), atores: r.atores.slice(0, 2), relacoes: [], sinais: r.sinais.slice(0, 1) };
    const frases = etapasDaInvestigacao(magra).map((e) => e.oQue);
    expect(frases[1]).toBe("1 afirmação ligada ao trecho que a sustenta, em 1 fonte.");
    expect(frases[2]).toBe("2 atores. A análise não registrou relações entre eles.");
    expect(frases[5]).toMatch(/^1 sinal definido, ligado a uma variável/);
    // sinal sem força registrada (a análise de verdade veio assim): a etapa não afirma a ligação
    const semForca = { ...r, sinais: r.sinais.slice(0, 2).map((s, i) => (i ? s : { ...s, variavel: "" })) };
    expect(etapasDaInvestigacao(semForca)[5].oQue).toMatch(/^2 sinais definidos, cada um ligado ao que reforça ou enfraquece\./);
    const forcas = (n: number, m: number) => {
      const x = { ...r, variaveis: r.variaveis.slice(0, n), incertezas: r.incertezas.slice(0, m) };
      const doProgresso = etapasDoProgresso(["cenarios"], x, false)[2].achado;
      expect(etapasDaInvestigacao(x)[3].oQue).toBe(doProgresso);
      return doProgresso;
    };
    expect(forcas(1, 1)).toBe("1 força e 1 incerteza crítica.");
    expect(forcas(2, 2)).toBe("2 forças e 2 incertezas críticas.");
    expect(forcas(0, 2)).toBe("2 incertezas críticas.");
    expect(etapasDoProgresso(["cenarios"], magra, false)[1].achado).toBe(frases[2]);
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
    // com a análise à vista, a conversa não repete a conclusão nem oferece abri-la de novo
    expect(screen.queryByRole("button", { name: /Abrir análise/ })).not.toBeInTheDocument();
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

  it.each([
    ["O que precisa acontecer para o cenário B?", "B"],
    ["e no futuro c, quem perde?", "C"],
    ["Por que o cenário “A” é o de referência?", "A"],
    ["O que levaria ao cenário de ruptura?", "C"],
    [`Quem ganha em ${r.cenarios[1].nome.toLowerCase()}?`, r.cenarios[1].id],
    ["Compare os cenários A e B", undefined],
    ["Qual cenário a Iris considera mais plausível?", undefined],
    ["O futuro com mais comércio depende de quê?", undefined],
    ["Quem apoia o Brasil?", undefined],
  ])("o futuro que a pergunta cita: %s", (pergunta, id) => {
    expect(cenarioCitado(r, pergunta)?.id).toBe(id);
  });

  it("a resposta do servidor destaca o futuro da pergunta, e não o primeiro da lista; o [n] dela é o da fonte", () => {
    const turnos: { id: string }[] = [];
    const grava = (pergunta: string, resposta: object) => {
      const turno = { id: pergunta, pergunta, criadoEm: "2026-12-01T10:00:00Z", contexto: { tipo: "parada", rotulo: "Entender" }, resposta };
      const i = turnos.findIndex((t) => t.id === turno.id);
      turnos.splice(i < 0 ? turnos.length : i, 1, turno);
      armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [{ id: "c1", titulo: pergunta, canal: "analise", investigacaoId: r.id, criadaEm: turno.criadoEm, atualizadaEm: turno.criadoEm, turnos: [...turnos] }]);
    };
    const pronta = { tipo: "complemento", investigacaoId: r.id, intencao: "brasil", demonstracao: false, afirmacoes: [{ tipo: "inferencia", texto: "Depende de duas condições.", evidencias: [] }] };
    const pergunta = "Quem apoia o Brasil, e o que precisa acontecer para o cenário B?";
    grava(pergunta, { tipo: "processando" });
    const { container } = analise({ parada: "entender" });
    act(() => grava(pergunta, pronta));
    const citados = [...container.querySelectorAll("#painel-conteudo [data-citado]")];
    expect(citados.map((e) => e.closest("[data-cenario]")?.getAttribute("data-cenario"))).toEqual(["B"]);
    expect(citados[0]).toHaveTextContent("citado");
    expect(citados[0]).not.toHaveTextContent("[1]");

    // sem futuro na pergunta, o painel fica onde a pessoa está
    act(() => grava("Quem apoia o Brasil?", { tipo: "processando" }));
    act(() => grava("Quem apoia o Brasil?", pronta));
    expect(screen.getAllByText("Depende de duas condições.")).toHaveLength(2);
    expect(container.querySelector("#painel-conteudo [data-citado]")).toBeNull();
  });

  it("a pergunta feita dentro da página de um futuro não tira a pessoa dela", async () => {
    const u = userEvent.setup();
    const grava = (resposta: object) =>
      armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [
        { id: "c1", titulo: "x", canal: "analise", investigacaoId: r.id, criadaEm: "2026-12-01T10:00:00Z", atualizadaEm: "2026-12-01T10:00:00Z", turnos: [{ id: "t1", pergunta: "O que leva ao cenário B?", criadoEm: "2026-12-01T10:00:00Z", contexto: { tipo: "cenario", rotulo: "Cenário B", cenario: "B" }, resposta }] },
      ]);
    grava({ tipo: "processando" });
    analise({ parada: "futuros" });
    await u.click(screen.getByRole("button", { name: /^Explorar: cenário B/ }));
    const titulo = () => screen.getByRole("heading", { name: `Cenário B · ${r.cenarios.find((c) => c.id === "B")!.nome}` });
    expect(titulo()).toBeInTheDocument();
    act(() => grava({ tipo: "complemento", investigacaoId: r.id, intencao: "livre", demonstracao: false, afirmacoes: [{ tipo: "inferencia", texto: "Duas condições.", evidencias: [] }] }));
    expect(screen.getByText("Duas condições.")).toBeInTheDocument();
    expect(titulo()).toBeInTheDocument();
  });

  it("depois de uma citação, abrir outro futuro começa pelo topo dele, e voltar para em Futuros", async () => {
    const u = userEvent.setup();
    const turno = { id: "t1", pergunta: "Que sinal aparece primeiro?", criadoEm: "2026-12-01T10:00:00Z", contexto: { tipo: "parada", rotulo: "Futuros" }, resposta: { tipo: "complemento", investigacaoId: r.id, intencao: "indicadores", demonstracao: true } };
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [{ id: "c1", titulo: turno.pergunta, canal: "analise", investigacaoId: r.id, criadaEm: turno.criadoEm, atualizadaEm: turno.criadoEm, turnos: [turno] }]);
    const { container } = analise({ parada: "futuros" });
    await u.click(within(screen.getByRole("log", { name: "Conversa com a Iris" })).getAllByRole("button", { name: /^Referência 1:/ })[0]);
    const painel = container.querySelector<HTMLElement>("#painel-conteudo")!;
    const rolar = (painel.scrollTo = vi.fn() as never) as ReturnType<typeof vi.fn>;
    await u.click(within(painel).getAllByRole("button", { name: new RegExp(`${r.cenarios[1].nome}`) })[0]);
    expect(rolar).toHaveBeenLastCalledWith({ top: 0 });
    const medida = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return { top: this.id === "secao-futuros" ? 900 : 0, height: 20 } as DOMRect;
    });
    try {
      await u.click(within(painel).getByRole("button", { name: "Futuros" }));
      await waitFor(() => expect(rolar).toHaveBeenLastCalledWith({ top: 884, behavior: "auto" }));
    } finally {
      medida.mockRestore();
    }
  });

  it("fora da prévia, o P2: sem motor, nada inventado; salvar como rascunho e ver a análise de exemplo, marcada como exemplo", async () => {
    const u = userEvent.setup();
    const conversa = {
      id: "c2",
      titulo: "Como a China pode mudar a ordem regional até 2030?",
      criadaEm: "2026-12-01T10:00:00Z",
      atualizadaEm: "2026-12-01T10:00:00Z",
      horizonte: 3,
      delimitacao: { recorte: "Global", atores: ["China"], inicio: 2027, ano: 2030, documentos: ["d1"] },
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
    expect(JSON.parse(window.localStorage.getItem("iris:rascunhos:v1") ?? "[]")[0]).toMatchObject({ recorte: "Global", inicio: 2027, ano: 2030, documentos: ["d1"] });
    await u.click(screen.getByRole("button", { name: "Ver a análise de exemplo" }));
    // também aparece no servidor de verdade com a IA desligada: não se chama de prévia
    expect(await screen.findByText("Análise de exemplo: ela não responde à sua pergunta.")).toBeInTheDocument();
    expect(screen.getByText(/Ela não responde à sua pergunta/)).toBeInTheDocument();
  });

  it("Ajustar e gerar de novo leva a delimitação inteira: o começo do intervalo e os documentos também", async () => {
    const u = userEvent.setup();
    const delimitacao = { recorte: "Global", atores: ["China"], objetivo: "aula", inicio: 2027, ano: 2030, documentos: ["d1", "d2"] };
    const conversa = { id: "c3", titulo: "Como a China pode mudar a ordem regional até 2030?", criadaEm: "2026-12-01T10:00:00Z", atualizadaEm: "2026-12-01T10:00:00Z", horizonte: 3, delimitacao, investigacaoId: r.id, turnos: [{ id: "t3", pergunta: "x", criadoEm: "2026-12-01T10:00:00Z", resposta: { tipo: "analise", investigacaoId: r.id, versao: 1, cenarios: "prontos", demonstracao: false } }] };
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa]);
    analise({ parada: "entender" });
    const log = screen.getByRole("log", { name: "Conversa com a Iris" });
    await u.click(within(log).getByRole("button", { name: "Ver" }));
    expect(log).toHaveTextContent("Documentos: 2 da base");
    await u.click(within(log).getByRole("button", { name: "Ajustar e gerar de novo" }));
    expect(JSON.parse(window.localStorage.getItem("iris:rascunhos:v1") ?? "[]")[0]).toMatchObject(delimitacao);
  });

  it("a conversa é um registro com uma lista dentro (o leitor de tela conta as mensagens)", () => {
    analise({ parada: "entender" });
    const log = screen.getByRole("log", { name: "Conversa com a Iris" });
    expect(log.tagName).toBe("DIV");
    expect([...log.children].map((x) => x.tagName)).toEqual(["OL"]);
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
    expect(screen.getByRole("textbox", { name: "Pergunta para a Iris" })).toHaveAttribute("placeholder", "Sobre o cenário B…");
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

describe("celular: as ações da análise num botão só", () => {
  const original = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = ((q: string) => {
      const min = /min-width:\s*(\d+)px/.exec(q);
      return { matches: min ? 390 >= Number(min[1]) : false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList;
    }) as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = original;
  });

  it("abre as três ações pelo nome; fechar sem escolher devolve o foco", async () => {
    const u = userEvent.setup();
    analise();
    const botao = screen.getByRole("button", { name: "Mais opções da análise" });
    // a barra do computador não se repete aqui
    expect(screen.queryByRole("button", { name: "Expandir a análise" })).toBeNull();
    await u.click(botao);
    const opcoes = await screen.findByRole("dialog", { name: "Opções da análise" });
    expect(within(opcoes).getAllByRole("button").map((b) => b.textContent)).toEqual(["Como foi feita?", "Exportar policy brief", "Imprimir ou salvar em PDF"]);
    await u.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Opções da análise" })).toBeNull());
    expect(botao).toHaveFocus();
  });

  it("policy brief: abre por ali e, ao fechar, o foco volta ao botão", async () => {
    const u = userEvent.setup();
    analise();
    const botao = screen.getByRole("button", { name: "Mais opções da análise" });
    await u.click(botao);
    await u.click(await screen.findByRole("button", { name: "Exportar policy brief" }));
    const brief = await screen.findByRole("dialog", { name: /policy brief/i });
    await u.click(within(brief).getByRole("button", { name: /Fechar|Voltar/ }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /policy brief/i })).toBeNull());
    expect(botao).toHaveFocus();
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
      expect(mudancasPorDimensao(semTendencial, c).flatMap((d) => d.itens).some((x) => x.naReferencia)).toBe(false);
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
    expect(futuros.querySelector("[data-referencia]")).toBeNull();
    expect(futuros).not.toHaveTextContent(/· referência/);
    for (const c of r.cenarios) expect(within(futuros).getByRole("heading", { level: 3, name: c.nome })).toBeInTheDocument();
  });
});

describe("leituras teóricas, precedentes, nível e premissa-chave (motor prospectiva-3)", () => {
  it("as lentes ficam lado a lado, cada uma com o que deixa de fora; o precedente traz a diferença", async () => {
    analise({ parada: "fundamentos" });
    const bloco = document.querySelector<HTMLElement>("#fund-leituras")!;
    await userEvent.click(bloco.querySelector("summary")!);
    for (const t of ["Realismo", "Institucionalismo liberal", "Construtivismo"]) expect(within(bloco).getByRole("heading", { level: 4, name: t })).toBeInTheDocument();
    expect(within(bloco).getAllByText("Deixa de fora:")).toHaveLength(3);
    expect(within(within(bloco).getByRole("region", { name: "Precedentes históricos" })).getByText("Diferente:")).toBeInTheDocument();
    expect(within(bloco).getByText(/nenhuma é a resposta certa/)).toBeInTheDocument();
  });

  it("a premissa-chave mora na página de cada futuro; o nível de análise, em cada força", () => {
    const { unmount } = analise();
    expect(document.querySelectorAll("#painel-conteudo [data-premissa-chave]")).toHaveLength(0);
    expect(within(secao("fundamentos")).getAllByText(/^Nível: /)).toHaveLength(r.variaveis.length);
    unmount();
    for (const c of r.cenarios) {
      const { unmount: sair } = render(
        <MemoryRouter>
          <ExploracaoDoCenario r={r} id={c.id} />
        </MemoryRouter>,
      );
      expect(document.querySelectorAll("[data-premissa-chave]")).toHaveLength(1);
      sair();
    }
  });

  it("os acontecimentos que levam ao futuro: a continuidade se mantém, os outros se abrem", () => {
    const titulos = r.cenarios.map((c) => {
      const { unmount } = render(
        <MemoryRouter>
          <ExploracaoDoCenario r={r} id={c.id} />
        </MemoryRouter>,
      );
      const titulo = screen.getByRole("heading", { name: /^O que (abre|mantém) este futuro$/ }).textContent;
      unmount();
      return titulo;
    });
    expect(titulos).toEqual(["O que mantém este futuro", "O que abre este futuro", "O que abre este futuro"]);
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

/** O que o motor devolve hoje (prospectiva-4) é menos do que o exemplo da prévia: a tela só pode mostrar o que veio. */
describe("com a resposta do motor", () => {
  const abrir = (cenario?: "A" | "B" | "C") =>
    render(
      <MemoryRouter initialEntries={["/x"]}>
        <ProvedorDeNotificacoes>{cenario ? <ExploracaoDoCenario r={motor} id={cenario} /> : <AnaliseDaInvestigacao r={motor} paradaPedida={null} area={null} />}</ProvedorDeNotificacoes>
      </MemoryRouter>,
    );

  it("os limites à vista são a base usada e o primeiro do próprio caso; a regra geral fica na lista completa", () => {
    abrir();
    const limites = document.querySelector<HTMLElement>("section[aria-labelledby='limites']")!;
    expect(limites).toHaveTextContent(/Base usada: 6 trechos/);
    expect(limites).toHaveTextContent("As fontes cobrem só três meses.");
    expect(limites).not.toHaveTextContent(/não atribui probabilidade/);
    // a base usada não é a situação do caso
    expect(document.querySelector("section[aria-labelledby='conjuntura']")).not.toHaveTextContent("Base usada");
    expect(document.querySelector("#fund-referencias")).toHaveTextContent(/não atribui probabilidade/);
  });

  it("nenhum bloco vazio, nenhum código do motor e nenhum texto de reserva na tela", () => {
    for (const c of [undefined, "A", "B", "C"] as const) {
      const { container, unmount } = abrir(c);
      const texto = container.textContent ?? "";
      expect(texto).not.toMatch(/undefined|null|NaN|\[object/);
      expect(texto).not.toContain("Sem implicação específica descrita");
      expect(texto).not.toMatch(/(^|\s)[ivaoe]\d{1,2}(?=[\s:,.;)]|$)/);
      // lista sem item seria um título sem nada embaixo
      for (const l of container.querySelectorAll("#painel-conteudo ul, #painel-conteudo ol")) expect(l.children.length).toBeGreaterThan(0);
      unmount();
    }
  });

  /** O tamanho da análise de verdade (30/12/2026): três efeitos por futuro e cinco afirmações sobre o presente. */
  const comoAReal = (muda: Partial<typeof r> = {}) => {
    const x: typeof r = {
      ...motor,
      diagnostico: {
        ...motor.diagnostico!,
        situacao: [...Array.from({ length: 3 }, (_, i) => ({ tipo: "fato" as const, texto: `Fato ${i + 1}.` })), { tipo: "hipotese" as const, texto: "A rádio pública noticiou novas patrulhas." }, { tipo: "hipotese" as const, texto: "O jornal noticiou uma pista nova." }],
        implicacoes: (["A", "B", "C"] as const).flatMap((id) => [1, 2, 3].map((n) => ({ tipo: "hipotese" as const, texto: `Cenário ${id}: efeito ${n} do futuro ${id}.` }))),
      },
      ...muda,
    };
    render(
      <MemoryRouter>
        <ProvedorDeNotificacoes>
          <AnaliseDaInvestigacao r={x} paradaPedida={null} area={null} />
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
  };

  it("o que isso muda no futuro: um efeito de cada futuro, e nenhum futuro fica de fora", () => {
    comoAReal();
    const secaoDosEfeitos = document.querySelector<HTMLElement>("section[aria-labelledby='achados']")!;
    expect(within(secaoDosEfeitos).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      expect.stringContaining("efeito 1 do futuro A."),
      expect.stringContaining("efeito 1 do futuro B."),
      expect.stringContaining("efeito 1 do futuro C."),
    ]);
  });

  it("o que está acontecendo traz tudo o que a análise disse do presente, com as notícias da semana", () => {
    comoAReal();
    const lista = screen.getByRole("list", { name: "O que está acontecendo" });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(5);
    // sem citação conferida, a notícia aparece como hipótese
    const daNoticia = within(lista).getByText("A rádio pública noticiou novas patrulhas.").closest("li")!;
    expect(daNoticia).toHaveTextContent("Hipótese");
  });

  it("força sem rumo escrito em futuro nenhum: o resumo não promete o rumo, e o detalhe não repete a falta três vezes", async () => {
    const u = userEvent.setup();
    const falta = "Não descrita neste cenário.";
    comoAReal({ variaveis: motor.variaveis.map(({ estados: _e, ...v }) => ({ ...v, direcao: { A: falta, B: falta, C: falta } })) });
    const bloco = document.querySelector<HTMLElement>("#fund-fatores")!;
    expect(bloco.querySelector("summary")).toHaveTextContent(new RegExp(`${motor.variaveis.length} forças?$`));
    await u.click(bloco.querySelector("summary")!);
    expect(bloco).not.toHaveTextContent(falta);
  });

  it("sem relação entre os atores, o mapa vira uma frase", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(String(url).includes("/graph/countries") ? "[]" : JSON.stringify({ items: [], total: 0, limit: 8, offset: 0 }), { status: 200 })));
    abrir();
    const mapa = document.querySelector<HTMLElement>("#secao-fundamentos")!;
    expect(await within(mapa).findByText(/A análise não registrou relações entre os atores/)).toBeInTheDocument();
    expect(mapa.querySelector(".mapa-rel-palco")).toBeNull();
  });

  it("a fonte que é documento da base leva à página da citação; a da internet, ao site", async () => {
    const u = userEvent.setup();
    abrir();
    const base = motor.fontes.find((f) => f.documento)!;
    const n = motor.fontes.indexOf(base) + 1;
    await u.click(document.querySelector<HTMLElement>("#fund-referencias summary")!);
    const item = document.querySelector<HTMLElement>(`#fonte-${base.id}`)!;
    expect(item).toHaveTextContent(`[${n}]`);
    expect(within(item).getByRole("link", { name: new RegExp(base.titulo) })).toHaveAttribute("href", expect.stringContaining(`/app/base-cientifica/${base.documento}`));
    const web = motor.fontes.find((f) => f.url && !f.documento)!;
    expect(within(document.querySelector<HTMLElement>(`#fonte-${web.id}`)!).getByRole("link", { name: new RegExp(web.titulo) })).toHaveAttribute("href", web.url);
  });

  it("o que abre embaixo de uma afirmação é a citação dela; a mesma citação não aparece duas vezes", async () => {
    const u = userEvent.setup();
    abrir();
    const botoes = screen.getAllByRole("button", { name: /^Fontes? \[/ });
    expect(botoes.length).toBeGreaterThan(0);
    for (const b of botoes) {
      await u.click(b);
      const aberto = document.getElementById(b.getAttribute("aria-controls")!)!;
      const citacoes = [...aberto.querySelectorAll("blockquote")].map((q) => q.textContent);
      expect(new Set(citacoes).size).toBe(citacoes.length);
      await u.click(b);
    }
  });
});
