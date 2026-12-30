import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../app/App";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { estadoDoProjeto, notaDoProjeto } from "../components/landing/conteudo";
import { PaginaLanding } from "../pages/Landing/PaginaLanding";

function Local() {
  return <span data-testid="local">{useLocation().pathname}</span>;
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ items: [], total: 0, limit: 20, offset: 0 }), { status: 200 })),
  );
});

// As telas de conta (entrar, criar conta, recuperar e redefinir senha) são testadas em conta.test.tsx, que segue a
// spec §15 (Karol) e a §18.7 (v4). Os testes antigos daqui (h1 "Boas-vindas", campos `required`, aviso que fecha,
// regras "(pendente)/(cumprida)") descreviam a tela anterior e saíram para não contradizer a spec atual.

describe("landing", () => {
  const landing = () =>
    render(
      <MemoryRouter>
        <PaginaLanding />
      </MemoryRouter>,
    );

  it("título IRIS com o lema, sem caixa de texto, e os dois caminhos: começar e entrar", () => {
    landing();
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("IRIS");
    expect(screen.getByText(/a partir dos sinais de hoje/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Estudar o mundo hoje/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Cada frase diz o que é/ })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    for (const l of screen.getAllByRole("link", { name: /Começar/ })) expect(l).toHaveAttribute("href", "/app");
    expect(screen.getAllByRole("link", { name: "Entrar" })[0]).toHaveAttribute("href", "/entrar");
  });

  it("estado real do projeto e nenhum número de marketing nem link para página que não existe", () => {
    const { container } = landing();
    expect(screen.getAllByText("Pronto")).toHaveLength(5);
    expect(screen.getAllByText("A fazer")).toHaveLength(1);
    expect(screen.getByText("Projeto em desenvolvimento. As análises são escritas por IA: confira as fontes.")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\d+\s?%|\+\s?\d{2,}/);
    expect(screen.queryByRole("link", { name: /privacidade|termos|contato/i })).not.toBeInTheDocument();
  });

  it("só a prévia se chama de prévia: no site com servidor, a conta e a hospedagem já existem", () => {
    const textos = (previa: boolean) => [notaDoProjeto(previa), ...estadoDoProjeto(previa).map((e) => `${e.estado} ${e.titulo} ${e.texto}`)].join(" | ");
    expect(textos(true)).toMatch(/esta prévia mostra uma análise de exemplo/);
    expect(textos(true)).toMatch(/desligado Entrar e criar conta/);
    expect(textos(true)).toMatch(/preparada Hospedagem/);
    expect(textos(false)).not.toMatch(/prévia|servidor de testes|Hospedagem|desligado|preparada/i);
    expect(textos(false)).toMatch(/pronto Conta própria/);
  });

  it("a janela de \"Como funciona\" é uma ilustração da interface de hoje: conversa e, depois, três futuros", () => {
    landing();
    const janela = screen.getByText("Ilustração da interface").closest("figure")!;
    expect(janela).toHaveTextContent("Dados de exemplo, só para mostrar a interface. Não é uma análise real.");
    // quem ouve a página recebe a descrição, e não os textos de botões que não existem
    const desenho = within(janela).getByRole("img", { name: /^À esquerda, a conversa.*À direita, os futuros possíveis: cenário A, continuidade, a referência; cenário B, transformação; cenário C, ruptura\.$/ });
    expect(desenho.textContent).toMatch(/Como a disputa entre EUA e China.*Futuros possíveis.*São caminhos possíveis, não previsões\..*Continuidade · referência.*Cenário A.*Transformação.*Cenário B.*Ruptura.*Cenário C/);
    expect(janela.querySelectorAll("a, button, input, textarea, [tabindex]")).toHaveLength(0);
    expect(janela.textContent).not.toMatch(/probabilidade|%|Sistema e atores/);
  });
});

function em(caminho: string) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <ProvedorDeNotificacoes>
        <App />
        <Local />
      </ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}

describe("rotas", () => {
  it("opção B: /app é só a entrada (a mesma tela de /app/nova), sem os blocos da Visão geral antiga", async () => {
    const { unmount } = em("/app");
    expect(await screen.findByRole("heading", { level: 1, name: "O que vamos explorar com prospectiva?" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" })).toBeInTheDocument();
    for (const bloco of ["Em andamento", "Atividade recente", "Ainda não há acompanhamento ligado"]) expect(screen.queryByText(new RegExp(bloco))).not.toBeInTheDocument();
    // sem API de monitoramento, nenhuma linha de "sinal novo" acima da saudação
    expect(screen.queryByText(/sinal novo/i)).not.toBeInTheDocument();
    unmount();
    em("/app/nova");
    expect(await screen.findByRole("heading", { level: 1, name: "O que vamos explorar com prospectiva?" })).toBeInTheDocument();
  });

  it("Em andamento é um filtro de Minhas investigações, aberto por ?filtro=andamento", async () => {
    em("/app/investigacoes?filtro=andamento");
    expect(await screen.findByRole("combobox", { name: "Mostrar" })).toHaveValue("andamento");
    expect(screen.getByText("Nada em andamento")).toBeInTheDocument();
  });

  it("gestão do acervo fica em Configurações; sem sessão, a conta oferece entrar", async () => {
    em("/app/configuracoes");
    expect(await screen.findByRole("link", { name: /Gerenciar acervo/ })).toHaveAttribute("href", "/app/configuracoes/acervo");
    expect(await screen.findByText(/Você não entrou numa conta/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/entrar");
  });

  it("com sessão, a conta mostra quem entrou e Sair encerra a sessão e leva à entrada", async () => {
    const chamadas: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        chamadas.push(`${init?.method ?? "GET"} ${url}`);
        if (String(url).endsWith("/auth/eu"))
          return new Response(JSON.stringify({ usuario: { id: "1", nome: "Ana Pesquisadora", email: "ana@instituicao.org", google: false }, login_exigido: false, google: false, email_envio: false }), { status: 200 });
        if (String(url).endsWith("/auth/sair")) return new Response("{}", { status: 200 });
        return new Response(JSON.stringify({ items: [], total: 0, limit: 20, offset: 0 }), { status: 200 });
      }),
    );
    em("/app/configuracoes");
    expect(await screen.findByText("Ana Pesquisadora")).toBeInTheDocument();
    expect(screen.getByText("ana@instituicao.org")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(chamadas.some((c) => c.startsWith("POST") && c.endsWith("/auth/sair"))).toBe(true);
    await waitFor(() => expect(screen.getByTestId("local")).toHaveTextContent("/entrar"));
  });

  it("a busca da barra superior leva à base de conhecimento, com o termo", async () => {
    const u = userEvent.setup();
    em("/app/monitoramento");
    const busca = within(await screen.findByRole("banner")).getByRole("searchbox", { name: "Buscar na base de conhecimento" });
    await u.type(busca, "Mercosul{Enter}");
    expect(await screen.findByRole("searchbox", { name: "Buscar por título, autor, ano ou dentro dos textos" })).toHaveValue("Mercosul");
    expect(screen.getByTestId("local")).toHaveTextContent("/app/base-cientifica");
  });

  it("monitoramento e linha do tempo sem análises: dizem de onde vêm os dados, sem exemplo nem número simulado", async () => {
    const { unmount } = em("/app/monitoramento");
    expect(await screen.findByText("Os sinais vêm das suas análises")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Começar uma investigação" })).toBeInTheDocument();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    unmount();
    em("/app/linha-do-tempo");
    expect(await screen.findByText("A linha do tempo se monta a partir das suas análises")).toBeInTheDocument();
  });

  it("endereços antigos de documentos são redirecionados", () => {
    em("/documentos/abc");
    expect(screen.getByTestId("local")).toHaveTextContent("/app/base-cientifica/abc");
  });

  it("endereço desconhecido fora da plataforma volta à landing", async () => {
    em("/qualquer-coisa");
    expect(await screen.findByRole("heading", { level: 1, name: "IRIS" })).toBeInTheDocument();
    expect(screen.getByTestId("local")).toHaveTextContent(/^\/$/);
  });
});

describe("sidebar v3", () => {
  it("Nova investigação em pílula, 5 destinos + Configurações (sem Visão geral), a página atual marcada, e o Mapa de relações na rota de sempre", async () => {
    const u = userEvent.setup();
    em("/app/relacoes");
    const menu = await screen.findByRole("navigation", { name: "Menu lateral" });
    const nomes = ["Nova investigação", "Minhas investigações", "Mapa de relações", "Monitoramento", "Linha do tempo", "Base de conhecimento", "Configurações"];
    for (const n of nomes) expect(within(menu).getByRole("link", { name: n })).toBeInTheDocument();
    expect(within(menu).queryByRole("link", { name: "Visão geral" })).not.toBeInTheDocument();
    expect(within(menu).getByRole("link", { name: "Nova investigação" })).toHaveAttribute("href", "/app");
    expect(within(menu).getByRole("link", { name: "Mapa de relações" })).toHaveAttribute("href", "/app/relacoes");
    expect(within(menu).getByRole("link", { name: "Mapa de relações" })).toHaveAttribute("aria-current", "page");
    await u.click(within(menu).getByRole("link", { name: "Linha do tempo" }));
    expect(screen.getByTestId("local")).toHaveTextContent("/app/linha-do-tempo");
    expect(within(menu).getByRole("link", { name: "Linha do tempo" })).toHaveAttribute("aria-current", "page");
    // a prontidão real da API, em texto (aqui a API não responde)
    expect(await within(menu).findByText(/Serviço fora do ar|Serviço disponível|Serviço parcial/)).toBeInTheDocument();
  });

  it("a análise de uma investigação fica sob Minhas investigações", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ detail: "Análise não encontrada.", code: "analysis_not_found" }), { status: 404 })));
    em("/app/investigacoes/qualquer");
    expect(await screen.findByRole("heading", { level: 1, name: "Análise não encontrada" })).toBeInTheDocument();
    const menu = screen.getByRole("navigation", { name: "Menu lateral" });
    expect(within(menu).getByRole("link", { name: "Minhas investigações" })).toHaveAttribute("aria-current", "page");
    vi.unstubAllGlobals();
  });

  it("Recentes: até 8 itens das investigações deste navegador, com o tipo em palavra e Ver todas", async () => {
    armazenamentoLocal.gravar(
      armazenamentoLocal.chaves.rascunhos,
      Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, pergunta: `Pergunta prospectiva número ${i}`, horizonte: 5, regioes: [], dimensoes: [], profundidade: "padrao", criadoEm: `2026-11-${10 + i}T10:00:00Z`, atualizadoEm: `2026-11-${10 + i}T10:00:00Z` })),
    );
    em("/app/monitoramento");
    const recentes = await screen.findByRole("region", { name: "Recentes" });
    const itens = within(recentes).getAllByRole("link").filter((a) => a.textContent !== "Ver todas");
    expect(itens).toHaveLength(8);
    expect(itens[0]).toHaveTextContent("Pergunta prospectiva número 9");
    expect(itens[0]).toHaveTextContent("rascunho");
    expect(itens[0]).toHaveAttribute("title", "Pergunta prospectiva número 9");
    expect(itens[0]).toHaveAttribute("href", "/app/nova?rascunho=r9");
    expect(within(recentes).getByRole("link", { name: "Ver todas" })).toHaveAttribute("href", "/app/investigacoes");
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, []);
  });

  it("recolhe (só ícones, com nome acessível, e a lista de Recentes some) e abre de novo, e guarda a escolha", async () => {
    const u = userEvent.setup();
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, [{ id: "r1", pergunta: "Uma pergunta sobre o futuro", horizonte: 5, regioes: [], dimensoes: [], profundidade: "padrao", criadoEm: "2026-11-10T10:00:00Z", atualizadoEm: "2026-11-10T10:00:00Z" }]);
    em("/app/favoritos");
    expect(await screen.findByRole("region", { name: "Recentes" })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Recolher o menu lateral" }));
    expect(JSON.parse(window.localStorage.getItem("iris:menu")!)).toMatchObject({ recolhido: true });
    const menu = screen.getByRole("navigation", { name: "Menu lateral" });
    expect(within(menu).getByRole("link", { name: "Base de conhecimento" })).not.toHaveTextContent("Base de conhecimento");
    expect(screen.queryByRole("region", { name: "Recentes" })).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Expandir o menu lateral" }));
    expect(within(menu).getByRole("link", { name: "Base de conhecimento" })).toHaveTextContent("Base de conhecimento");
    window.localStorage.clear();
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, []);
  });

  it("a marca da plataforma e a da landing são a estrela em gradiente com o nome em texto (Horizonte)", async () => {
    const { unmount } = em("/app/ajuda");
    const menu = await screen.findByRole("navigation", { name: "Menu lateral" });
    const marca = within(menu).getByRole("img", { name: "Iris" });
    expect(marca.querySelector("svg linearGradient")).not.toBeNull();
    expect(marca.textContent).toBe("Iris");
    unmount();
    em("/");
    for (const m of screen.getAllByRole("img", { name: "Iris" })) expect(m.querySelector("svg")).not.toBeNull();
  });
});
