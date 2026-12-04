import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dataDaNoticia, PaginaNoticias, porMateria } from "../pages/Noticias/PaginaNoticias";
import type { Noticia, TrechoEncontrado } from "../types/noticias";

const noticia = (id: string, titulo: string, extra: Partial<Noticia> = {}): Noticia => ({
  id,
  titulo,
  veiculo: "dw.com",
  url: `https://dw.com/${id}`,
  publicada_em: "2026-12-04T10:15:00Z",
  coletada_em: "2026-12-04T10:20:00Z",
  idioma: "pt",
  origem: "rss",
  trecho: `Trecho de ${titulo}`,
  indexacao: "skipped",
  grafo: "skipped",
  ...extra,
});

type Rota = (url: string, init?: RequestInit) => Response | Promise<Response>;
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

function servidor(rotas: Record<string, Rota>) {
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    const caminho = String(url);
    for (const [prefixo, rota] of Object.entries(rotas)) if (caminho.startsWith(prefixo)) return rota(caminho, init);
    return json({ detail: "Não encontrado.", code: "not_found" }, 404);
  });
  vi.stubGlobal("fetch", f);
  return f;
}

class FonteFalsa {
  static ultima: FonteFalsa | null = null;
  ouvintes: Record<string, (e: MessageEvent) => void> = {};
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  fechada = false;
  constructor(readonly url: string) {
    FonteFalsa.ultima = this;
  }
  addEventListener(nome: string, f: (e: MessageEvent) => void) {
    this.ouvintes[nome] = f;
  }
  close() {
    this.fechada = true;
  }
  emitir(n: Noticia) {
    this.ouvintes.noticia?.(new MessageEvent("noticia", { data: JSON.stringify(n) }));
  }
}

beforeEach(() => {
  FonteFalsa.ultima = null;
  vi.stubGlobal("EventSource", FonteFalsa);
});
afterEach(() => vi.unstubAllGlobals());

const pagina = () =>
  render(
    <MemoryRouter>
      <PaginaNoticias />
    </MemoryRouter>,
  );

describe("Central de notícias", () => {
  it("lista as matérias com veículo, data e link externo seguro", async () => {
    servidor({ "/news?": () => json({ itens: [noticia("a", "ONU convoca reunião sobre o Sudão")], total: 1 }) });
    pagina();
    const link = await screen.findByRole("link", { name: /ONU convoca reunião sobre o Sudão/ });
    expect(link).toHaveAttribute("href", "https://dw.com/a");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("dw.com")).toBeInTheDocument();
    expect(screen.getByText("Trecho de ONU convoca reunião sobre o Sudão")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("sem notícias, diz que o coletor ainda não trouxe nada (nada é simulado)", async () => {
    servidor({ "/news?": () => json({ itens: [], total: 0 }) });
    pagina();
    expect(await screen.findByText("Nenhuma notícia coletada ainda")).toBeInTheDocument();
  });

  it("servidor fora do ar: erro claro e tentar de novo", async () => {
    const f = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", f);
    pagina();
    expect(await screen.findByText("Não deu para carregar as notícias")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("servidor sem banco: explica o que falta", async () => {
    servidor({ "/news?": () => json({ detail: "Banco não configurado.", code: "database_not_configured" }, 503) });
    pagina();
    expect(await screen.findByText("O servidor está sem banco de dados")).toBeInTheDocument();
  });

  it("notícias novas chegam ao vivo num aviso, sem empurrar a lista", async () => {
    servidor({ "/news?": () => json({ itens: [noticia("a", "Primeira")], total: 1 }) });
    pagina();
    await screen.findByRole("link", { name: /Primeira/ });
    const fonte = FonteFalsa.ultima!;
    expect(fonte.url).toBe("/news/stream");
    act(() => fonte.onopen?.());
    expect(screen.getByText("Ao vivo")).toBeInTheDocument();
    act(() => {
      fonte.emitir(noticia("b", "Chegou agora"));
      fonte.emitir(noticia("a", "Primeira")); // já conhecida: ignorada
    });
    expect(screen.getByRole("button", { name: /1 notícia nova · mostrar/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Chegou agora/ })).not.toBeInTheDocument();
    act(() => fonte.onerror?.());
    expect(screen.getByText("Reconectando…")).toBeInTheDocument();
  });

  it("busca: um resultado por matéria e avisa quando é só por palavras", async () => {
    const trecho = (chunk: number, artigo: string, titulo: string): TrechoEncontrado => ({
      chunk_id: chunk,
      article_id: artigo,
      texto: `texto ${chunk}`,
      titulo,
      veiculo: "news.un.org",
      url: `https://news.un.org/${artigo}`,
      publicada_em: null,
      pontuacao: 0.03,
      buscas: ["lexical"],
    });
    servidor({
      "/news?": () => json({ itens: [noticia("a", "Primeira")], total: 1 }),
      "/news/search": () => json({ modo: "lexical", itens: [trecho(1, "x", "Gaza"), trecho(2, "x", "Gaza"), trecho(3, "y", "Cisjordânia")] }),
    });
    pagina();
    await screen.findByRole("link", { name: /Primeira/ });
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar nas notícias" }), "Gaza");
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(await screen.findByRole("heading", { name: "2 matérias para “Gaza”" })).toBeInTheDocument();
    expect(screen.getByText(/Busca só por palavras/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Limpar busca/ }));
    expect(screen.getByRole("heading", { name: "Mais recentes" })).toBeInTheDocument();
  });

  it("pergunta com resposta citada: [n] leva à fonte e número inexistente não vira link", async () => {
    servidor({
      "/news?": () => json({ itens: [noticia("a", "Primeira")], total: 1 }),
      "/news/ask": (_u, init) => {
        expect(JSON.parse(String(init?.body))).toEqual({ pergunta: "O Brasil negocia com a UE?" });
        return json({
          resposta: "O Brasil retomou as negociações [1]. Texto com [5] solto.",
          fontes: [{ numero: 1, article_id: "a", titulo: "Brasil e UE", veiculo: "reuters.com", url: "https://reuters.com/x", publicada_em: null }],
          citadas: [1],
          relacoes: [{ origem: "Brasil", tipo: "negocia_com", destino: "União Europeia", evidencia: "retomam negociações", url: "https://reuters.com/x" }],
          entidades: ["Brasil"],
          citacoes_invalidas_removidas: 0,
          modo_da_busca: "hibrida",
        });
      },
    });
    pagina();
    await screen.findByRole("link", { name: /Primeira/ });
    await userEvent.type(screen.getByRole("textbox", { name: "Sua pergunta sobre as notícias" }), "O Brasil negocia com a UE?{Enter}");
    const resposta = await screen.findByRole("article", { name: "Resposta da Iris" });
    expect(within(resposta).getByRole("link", { name: "Fonte 1" })).toHaveAttribute("href", "#fonte-noticia-1");
    expect(within(resposta).queryByRole("link", { name: "Fonte 5" })).not.toBeInTheDocument();
    expect(within(resposta).getByRole("link", { name: /Brasil e UE/ })).toHaveAttribute("href", "https://reuters.com/x");
    expect(within(resposta).getByText(/Relações do grafo usadas \(1\)/)).toBeInTheDocument();
  });

  it("sem chave de IA no servidor, a pergunta explica e a lista continua", async () => {
    servidor({
      "/news?": () => json({ itens: [noticia("a", "Primeira")], total: 1 }),
      "/news/ask": () => json({ detail: "Defina OPENAI_API_KEY.", code: "llm_not_configured" }, 503),
    });
    pagina();
    await screen.findByRole("link", { name: /Primeira/ });
    await userEvent.type(screen.getByRole("textbox", { name: "Sua pergunta sobre as notícias" }), "O que mudou?");
    await userEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
    expect(await screen.findByText("Perguntas com IA estão desligadas")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Primeira/ })).toBeInTheDocument();
  });

  it("carregar mais pede a página seguinte", async () => {
    const f = servidor({
      "/news?": (url) =>
        url.includes("deslocamento=0")
          ? json({ itens: [noticia("a", "Primeira")], total: 2 })
          : json({ itens: [noticia("b", "Segunda")], total: 2 }),
    });
    pagina();
    await screen.findByRole("link", { name: /Primeira/ });
    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    expect(await screen.findByRole("link", { name: /Segunda/ })).toBeInTheDocument();
    expect(f.mock.calls.some(([u]) => String(u).includes("deslocamento=1"))).toBe(true);
  });
});

describe("auxiliares", () => {
  it("datas e agrupamento por matéria", () => {
    expect(dataDaNoticia(null)).toBe("sem data");
    expect(dataDaNoticia("nada")).toBe("sem data");
    const t = (c: number, a: string) => ({ chunk_id: c, article_id: a }) as TrechoEncontrado;
    expect(porMateria([t(1, "x"), t(2, "x"), t(3, "y")]).map((x) => x.chunk_id)).toEqual([1, 3]);
  });
});
