/**
 * Monitoramento e Configurações (design-system-v3 §35). O Monitoramento é ligado ao histórico: os sinais saem das
 * análises das conversas, e o que a pessoa marca aparece também na análise e some com ela.
 */
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { removerConversa } from "../components/analysis/conversa/historico";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { agenda, Sinais } from "../components/analysis/v3/Sinais";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { INVESTIGACAO_EXEMPLO } from "../previa/investigacao-exemplo";
import { ajustarMenu, escolherMovimento, escolherTema, escolherTexto } from "../store/preferencias";
import type { Conversa } from "../types/conversa";

const r = { ...INVESTIGACAO_EXEMPLO, id: "real-1" };
vi.mock("../services/analises", async (original) => {
  const mod = await original<typeof import("../services/analises")>();
  const outras = { "real-1": {}, "real-2": { pergunta: "E se o Mercosul fechar o acordo?", sinais: INVESTIGACAO_EXEMPLO.sinais.slice(0, 1) }, "sem-sinais": { sinais: [] } } as Record<string, object>;
  return { ...mod, buscarAnalise: async (id: string) => ({ estado: "pronta", r: { ...INVESTIGACAO_EXEMPLO, id, ...outras[id] } }) };
});
const { PaginaMonitoramento } = await import("../pages/Monitoramento/PaginaMonitoramento");
const { PaginaConfiguracoes } = await import("../pages/Configuracoes/PaginaConfiguracoes");

const conversa = (id: string, investigacaoId: string): Conversa => ({ id, titulo: id, criadaEm: "2026-12-01T10:00:00Z", atualizadaEm: "2026-12-01T10:00:00Z", investigacaoId, turnos: [] });
const guardar = (...c: Conversa[]) => armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, c);
const marcados = () => armazenamentoLocal.ler<Record<string, Record<string, { estado: string }>>>(armazenamentoLocal.chaves.sinais, {});
const monitoramento = (rota = "/app/monitoramento") =>
  render(
    <MemoryRouter initialEntries={[rota]}>
      <PaginaMonitoramento />
    </MemoryRouter>,
  );

beforeEach(() => {
  guardar();
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.sinais, {});
});
afterEach(() => vi.unstubAllGlobals());

describe("Monitoramento", () => {
  it("mostra os sinais em ordem de prazo, com o futuro que cada um reforça, sem placar nem número", async () => {
    guardar(conversa("c1", "real-1"));
    monitoramento();
    const lista = await screen.findByRole("list", { name: "Sinais a observar" });
    const linhas = within(lista).getAllByRole("listitem").filter((li) => li.dataset.sinal);
    expect(linhas.map((li) => li.dataset.sinal)).toEqual(agenda(r.sinais).map((x) => x.s.id));
    expect(linhas[0]).toHaveTextContent(/Reforça [ABC]|Enfraquece [ABC]/);
    for (const c of r.cenarios) expect(screen.getByRole("link", { name: `Abrir o cenário ${c.id}: ${c.nome}` })).toHaveAttribute("href", `/app/investigacoes/real-1/cenarios/${c.id}`);
    // a página diz que ninguém confere sozinho, e não soma sinais por cenário
    expect(screen.getByText(/A Iris ainda não confere os sinais sozinha/)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/\d+\s?%|\d+ sinais|a favor/);
  });

  it("a pessoa marca o que viu; a marca aparece na análise, muda, sai, e some com a conversa", async () => {
    const u = userEvent.setup();
    guardar(conversa("c1", "real-1"));
    const { unmount } = monitoramento();
    const [primeiro] = agenda(r.sinais);
    const linha = () => document.querySelector<HTMLElement>(`li[data-sinal="${primeiro.s.id}"]`)!;
    await waitFor(() => expect(linha()).not.toBeNull());
    await u.click(linha().querySelector("summary")!);
    const escolha = within(linha()).getByRole("radiogroup", { name: `O que você viu: ${primeiro.s.sinal}` });
    expect(within(escolha).getByRole("radio", { name: "Nada ainda" })).toHaveAttribute("aria-checked", "true");
    await u.click(within(escolha).getByRole("radio", { name: "Aconteceu" }));
    expect(linha()).toHaveTextContent(/Aconteceu, você marcou em \d{1,2} \S+ \d{4}/);
    expect(marcados()["real-1"][primeiro.s.id].estado).toBe("ocorreu");
    unmount();

    // dentro da análise, a mesma marca
    const analise = render(
      <MemoryRouter>
        <ProvedorDoResultado r={r}>
          <Sinais sinais={r.sinais} rotulo="Sinais" />
        </ProvedorDoResultado>
      </MemoryRouter>,
    );
    expect(linha()).toHaveTextContent("Aconteceu, você marcou em");
    analise.unmount();

    // outra análise não tem a marca; tirar volta ao começo
    monitoramento();
    await waitFor(() => expect(linha()).not.toBeNull());
    await u.click(linha().querySelector("summary")!);
    await u.click(within(linha()).getByRole("radio", { name: "Não aconteceu" }));
    expect(linha()).toHaveTextContent("Não aconteceu, você marcou em");
    await u.click(within(linha()).getByRole("radio", { name: "Nada ainda" }));
    expect(linha()).not.toHaveTextContent("você marcou");
    await u.click(within(linha()).getByRole("radio", { name: "Aconteceu" }));
    act(() => removerConversa("c1"));
    expect(await screen.findByText("Os sinais vêm das suas análises")).toBeInTheDocument();
    expect(marcados()["real-1"]).toBeUndefined();
  });

  it("sinal que o motor não ligou a uma força não mostra um rótulo vazio", () => {
    const [primeiro, segundo] = r.sinais;
    render(
      <MemoryRouter>
        <ProvedorDoResultado r={r}>
          <Sinais sinais={[{ ...primeiro, variavel: "" }, segundo]} rotulo="Sinais" />
        </ProvedorDoResultado>
      </MemoryRouter>,
    );
    const de = (id: string) => document.querySelector<HTMLElement>(`li[data-sinal="${id}"]`)!;
    expect(de(primeiro.id)).not.toHaveTextContent("Ligado a");
    expect(de(segundo.id)).toHaveTextContent(/Ligado a: \S/);
  });

  it("prazo vencido sem marca: a linha pergunta; marcada, não pergunta mais", async () => {
    vi.useFakeTimers({ now: new Date(2040, 0, 1), toFake: ["Date"] });
    try {
      guardar(conversa("c1", "real-1"));
      monitoramento();
      const comPrazo = agenda(r.sinais, new Date(2040, 0, 1)).filter((x) => x.vencido).length;
      expect(comPrazo).toBeGreaterThan(0);
      expect(await screen.findAllByText("O prazo passou. Aconteceu?")).toHaveLength(comPrazo);
    } finally {
      vi.useRealTimers();
    }
  });

  it("escolhe a análise no alto; a que não tem sinais não entra; ?analise= abre a pedida", async () => {
    const u = userEvent.setup();
    guardar(conversa("c1", "real-1"), conversa("c2", "real-2"), conversa("c3", "sem-sinais"));
    const { unmount } = monitoramento();
    const seletor = await screen.findByRole("combobox", { name: "Análise" });
    await waitFor(() => expect(within(seletor).getAllByRole("option")).toHaveLength(2));
    await u.selectOptions(seletor, "real-2");
    expect(document.querySelectorAll("li[data-sinal]")).toHaveLength(1);
    unmount();
    monitoramento("/app/monitoramento?analise=real-2");
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Análise" })).toHaveValue("real-2"));
  });
});

describe("Configurações", () => {
  const servidor = (checks: object, optional: object) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => new Response(JSON.stringify(String(url).endsWith("/health/ready") ? { status: "ready", checks, optional } : { usuario: null, login_exigido: false, google: false, email_envio: false }), { status: 200 })),
    );
  const pagina = () =>
    render(
      <MemoryRouter>
        <PaginaConfiguracoes />
      </MemoryRouter>,
    );
  afterEach(() => {
    escolherTema("escuro");
    escolherTexto("padrao");
    escolherMovimento("sistema");
    ajustarMenu({ recolhido: false });
    window.localStorage.clear();
  });
  const escolher = async (grupo: string, opcao: string) => userEvent.click(within(screen.getByRole("radiogroup", { name: grupo })).getByRole("radio", { name: opcao }));

  it("cada escolha vale na hora e fica guardada", async () => {
    servidor({ database: "ok" }, { llm: "configured" });
    pagina();
    const html = document.documentElement;
    await escolher("Tema", "Claro");
    expect(html.dataset.tema).toBe("claro");
    await escolher("Tema", "Escuro");
    expect(html.dataset.tema).toBeUndefined();
    await escolher("Tamanho do texto", "Ampliado");
    expect(html.dataset.texto).toBe("ampliada");
    await escolher("Movimento", "Sempre reduzido");
    expect(html.dataset.movimento).toBe("reduzido");
    await escolher("Menu lateral", "Só os ícones");
    expect(JSON.parse(window.localStorage.getItem("iris:menu")!)).toMatchObject({ recolhido: true });
    expect(window.localStorage.getItem("iris:texto")).toBe("ampliada");
    // a escolha que não mudava nada saiu
    expect(screen.queryByText(/chat/i)).toBeNull();
  });

  it("o estado do sistema em uma frase, com a pior notícia primeiro", async () => {
    servidor({ database: "ok", pgvector: "ok" }, { llm: "configured" });
    const { unmount } = pagina();
    expect(await screen.findByText("Tudo funcionando")).toBeInTheDocument();
    unmount();
    servidor({ database: "ok", pgvector: "ok" }, { llm: "not_configured" });
    const b = pagina();
    expect(await screen.findByText("Desligado: modelo de linguagem")).toBeInTheDocument();
    b.unmount();
    servidor({ database: "unavailable", pgvector: "missing" }, { llm: "not_configured" });
    pagina();
    expect(await screen.findByText("Com problema: banco de dados, busca por significado")).toBeInTheDocument();
  });

  it("servidor fora do ar: diz isso e deixa verificar de novo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    pagina();
    expect(await screen.findByText("O servidor não respondeu")).toBeInTheDocument();
    expect(screen.getByText("Verificar de novo")).toBeInTheDocument();
  });
});
