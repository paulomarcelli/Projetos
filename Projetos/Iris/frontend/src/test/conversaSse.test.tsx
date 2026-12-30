/**
 * Conversa em SSE (POST /conversation/ask, Fase 5): leitura do fluxo, erros antes do fluxo (422/503 em JSON), tempo
 * de espera, interrupção, limites do contexto; e a resposta com afirmações tipadas, incluindo o tipo "limitação".
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { RespostaComAfirmacoes } from "../components/analysis/v3/ConversaDaInvestigacao";
import { CaixaDePergunta } from "../components/v3/CaixaDePergunta";
import { ChipEpistemico } from "../components/v3/primitivos";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { contextoNosLimites, lerEvento, MENSAGENS, perguntarAoServidor } from "../services/conversa";
import type { EventoDaPergunta } from "../types/conversa";

afterEach(() => vi.unstubAllGlobals());

const sse = (partes: string[], { fechar = true } = {}) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      const enc = new TextEncoder();
      partes.forEach((p) => c.enqueue(enc.encode(p)));
      if (fechar) c.close();
    },
  });
const fluxo = (partes: string[], opcoes?: { fechar?: boolean }) =>
  vi.fn(async () => new Response(sse(partes, opcoes), { status: 200, headers: { "Content-Type": "text/event-stream" } }));
const json = (status: number, corpo: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } }));

async function coletar(gen: AsyncGenerator<EventoDaPergunta>) {
  const out: EventoDaPergunta[] = [];
  for await (const e of gen) out.push(e);
  return out;
}
const perguntar = (sinal = new AbortController().signal, esperas?: { conexao: number; eventos: number }) =>
  coletar(perguntarAoServidor("O que muda com a China?", { investigacaoId: r.id, anteriores: [] }, sinal, esperas));

const COMPLEMENTO = {
  tipo: "resposta",
  resposta: {
    tipo: "complemento",
    investigacaoId: r.id,
    intencao: "livre",
    demonstracao: false,
    afirmacoes: [
      { tipo: "fato", texto: "A China foi 27,2% da corrente de comércio brasileira em 2025.", evidencias: ["e-china"] },
      { tipo: "fato", texto: "Fato sem fonte não entra.", evidencias: [] },
      { tipo: "hipotese", texto: "Há 40% de chance de ruptura.", evidencias: [] },
      { tipo: "limitacao", texto: "A composição do Congresso eleito em 2026 não foi verificada.", evidencias: [] },
    ],
  },
};

describe("POST /conversation/ask em SSE", () => {
  it("lê as etapas e a resposta, mesmo com eventos partidos entre pedaços; descarta fato sem fonte e probabilidade em número", async () => {
    const corpo = `data: {"tipo":"etapa","etapa":"evidencias"}\n\n: keep-alive\n\ndata: ${JSON.stringify(COMPLEMENTO)}\n\n`;
    const f = fluxo([corpo.slice(0, 20), corpo.slice(20, 75), corpo.slice(75)]);
    vi.stubGlobal("fetch", f);
    const evs = await perguntar();
    expect(evs[0]).toEqual({ tipo: "etapa", etapa: "evidencias" });
    expect(evs).toHaveLength(2);
    const res = evs[1].tipo === "resposta" ? evs[1].resposta : null;
    expect(res?.tipo).toBe("complemento");
    if (res?.tipo !== "complemento") return;
    expect(res.afirmacoes?.map((a) => a.tipo)).toEqual(["fato", "limitacao"]);
    // o corpo vai no formato do servidor, sem campos a mais
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/conversation\/ask$/);
    expect(JSON.parse(String(init.body))).toMatchObject({ pergunta: "O que muda com a China?", contexto: { investigacaoId: r.id } });
  });

  it("análise: etapas pergunta → evidências → atores → cenários e a análise por último", async () => {
    const etapas = ["pergunta", "evidencias", "atores", "cenarios"].map((e) => `data: {"tipo":"etapa","etapa":"${e}"}\n\n`);
    const fim = `data: {"tipo":"resposta","resposta":{"tipo":"analise","investigacaoId":"u-1","versao":1,"cenarios":"prontos","demonstracao":false}}\n\n`;
    vi.stubGlobal("fetch", fluxo([...etapas, fim]));
    const evs = await perguntar();
    expect(evs.map((e) => (e.tipo === "etapa" ? e.etapa : e.resposta.tipo))).toEqual(["pergunta", "evidencias", "atores", "cenarios", "analise"]);
  });

  it("422 e 503 em JSON antes do fluxo viram uma resposta de erro com texto honesto", async () => {
    vi.stubGlobal("fetch", json(422, { detail: [{ loc: ["body", "pergunta"], msg: "too long" }] }));
    let evs = await perguntar();
    expect(evs).toEqual([{ tipo: "resposta", resposta: { tipo: "erro", mensagem: expect.stringMatching(/recusou a pergunta.*500 caracteres/) } }]);
    vi.stubGlobal("fetch", json(422, { detail: "Usuário inválido.", code: "invalid_user" }));
    evs = await perguntar();
    expect(evs[0]).toMatchObject({ resposta: { tipo: "erro", mensagem: "O servidor recusou a pergunta. Usuário inválido." } });
    vi.stubGlobal("fetch", json(503, { detail: "Banco de dados não configurado.", code: "database_not_configured" }));
    evs = await perguntar();
    expect(evs[0]).toMatchObject({ resposta: { tipo: "erro", mensagem: expect.stringMatching(/fora do ar.*Banco de dados/) } });
  });

  it("200 em JSON (fora do fluxo) é lido como resposta; 404 diz que a conversa não está ligada; sem rede, diz isso", async () => {
    vi.stubGlobal("fetch", json(200, { tipo: "indisponivel" }));
    expect(await perguntar()).toEqual([{ tipo: "resposta", resposta: { tipo: "indisponivel" } }]);
    vi.stubGlobal("fetch", json(200, { foo: 1 }));
    expect((await perguntar())[0]).toMatchObject({ resposta: { tipo: "erro", mensagem: MENSAGENS.invalida } });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    expect(await perguntar()).toEqual([{ tipo: "resposta", resposta: { tipo: "indisponivel" } }]);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    expect((await perguntar())[0]).toMatchObject({ resposta: { tipo: "erro", mensagem: MENSAGENS.semConexao } });
  });

  it("o fluxo que termina sem resposta, o evento fora do contrato e a espera longa viram erro; a interrupção, AbortError", async () => {
    vi.stubGlobal("fetch", fluxo([`data: {"tipo":"etapa","etapa":"pergunta"}\n\n`]));
    expect((await perguntar()).at(-1)).toMatchObject({ resposta: { tipo: "erro", mensagem: MENSAGENS.caiu } });
    vi.stubGlobal("fetch", fluxo([`data: {"tipo":"resposta","resposta":{"tipo":"probabilidade","valor":0.4}}\n\n`]));
    expect((await perguntar()).at(-1)).toMatchObject({ resposta: { tipo: "erro", mensagem: MENSAGENS.invalida } });

    // o servidor para de mandar eventos: a espera é encerrada (aqui, 30 ms)
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: string, init: RequestInit) => {
        const corpo = new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(new TextEncoder().encode(`data: {"tipo":"etapa","etapa":"pergunta"}\n\n`));
            init.signal?.addEventListener("abort", () => c.error(new DOMException("abortado", "AbortError")));
          },
        });
        return new Response(corpo, { headers: { "Content-Type": "text/event-stream" } });
      }),
    );
    expect((await perguntar(undefined, { conexao: 1000, eventos: 30 })).at(-1)).toMatchObject({ resposta: { tipo: "erro", mensagem: MENSAGENS.parou } });

    const ctrl = new AbortController();
    const gen = perguntarAoServidor("Pergunta", { anteriores: [] }, ctrl.signal);
    const primeiro = await gen.next();
    expect(primeiro.value).toEqual({ tipo: "etapa", etapa: "pergunta" });
    ctrl.abort();
    await expect(gen.next()).rejects.toMatchObject({ name: "AbortError" });
  });

  it("o sinal de vida do servidor (comentário SSE) segura a espera enquanto o modelo pensa", async () => {
    // os cenários da análise real de 30/12/2026 levaram 4 min 33 s sem evento nenhum; aqui, 8 sinais de 20 ms contra uma espera de 60
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const enc = new TextEncoder();
        const corpo = new ReadableStream<Uint8Array>({
          async start(c) {
            c.enqueue(enc.encode(`data: {"tipo":"etapa","etapa":"cenarios"}\n\n`));
            for (let i = 0; i < 8; i++) {
              await new Promise((s) => setTimeout(s, 20));
              c.enqueue(enc.encode(": ok\n\n"));
            }
            c.enqueue(enc.encode(`data: ${JSON.stringify(COMPLEMENTO)}\n\n`));
            c.close();
          },
        });
        return new Response(corpo, { headers: { "Content-Type": "text/event-stream" } });
      }),
    );
    expect((await perguntar(undefined, { conexao: 1000, eventos: 60 })).at(-1)).toMatchObject({ resposta: { tipo: "complemento" } });
  });

  it("a conexão cai com a análise já em andamento: a conversa passa a acompanhá-la pelo id, sem erro", async () => {
    const etapa = `data: {"tipo":"etapa","etapa":"atores","investigacaoId":"u-7"}\n\n`;
    const acompanha = { tipo: "resposta", resposta: { tipo: "analise", investigacaoId: "u-7", versao: 1, cenarios: "prontos", demonstracao: false } };
    // o fluxo acaba sem resposta
    vi.stubGlobal("fetch", fluxo([etapa]));
    const evs = await perguntar();
    expect(evs[0]).toEqual({ tipo: "etapa", etapa: "atores", investigacaoId: "u-7" });
    expect(evs.at(-1)).toEqual(acompanha);
    // a rede some no meio (o celular bloqueou, o wi-fi trocou)
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const corpo = new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(new TextEncoder().encode(etapa));
            setTimeout(() => c.error(new TypeError("network error")), 10);
          },
        });
        return new Response(corpo, { headers: { "Content-Type": "text/event-stream" } });
      }),
    );
    expect((await perguntar()).at(-1)).toEqual(acompanha);
    // calou de vez: a espera acaba, a análise não
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: string, init: RequestInit) => {
        const corpo = new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(new TextEncoder().encode(etapa));
            init.signal?.addEventListener("abort", () => c.error(new DOMException("abortado", "AbortError")));
          },
        });
        return new Response(corpo, { headers: { "Content-Type": "text/event-stream" } });
      }),
    );
    expect((await perguntar(undefined, { conexao: 1000, eventos: 30 })).at(-1)).toEqual(acompanha);
    // o erro que o próprio servidor manda continua sendo erro
    vi.stubGlobal("fetch", fluxo([etapa, `data: {"tipo":"resposta","resposta":{"tipo":"erro","mensagem":"O modelo não devolveu uma análise válida."}}\n\n`]));
    expect((await perguntar()).at(-1)).toMatchObject({ resposta: { tipo: "erro", mensagem: "O modelo não devolveu uma análise válida." } });
  });

  it("manda só as 50 perguntas anteriores mais recentes e corta rótulos nos limites do servidor", () => {
    const anteriores = Array.from({ length: 60 }, (_, i) => `pergunta ${i + 1}`);
    const c = contextoNosLimites({ anteriores, foco: { tipo: "trecho", rotulo: "x".repeat(800) } });
    expect(c.anteriores).toHaveLength(50);
    expect(c.anteriores[0]).toBe("pergunta 11");
    expect(c.anteriores.at(-1)).toBe("pergunta 60");
    expect(c.foco?.rotulo).toHaveLength(500);
  });

  it("lerEvento: comentário é ignorado; JSON quebrado e etapa desconhecida ficam fora", () => {
    expect(lerEvento(": ping")).toBeNull();
    expect(lerEvento("data: {quebrado")).toBe("invalido");
    expect(lerEvento(`data: {"tipo":"etapa","etapa":"outra"}`)).toBe("invalido");
  });
});

describe("afirmações e o tipo limitação", () => {
  it("cada afirmação tem o chip do tipo; com fonte, 'Fonte [n]' abre o trecho; limitação sem fonte diz isso", async () => {
    const u = userEvent.setup();
    render(
      <ProvedorDoResultado r={r}>
        <RespostaComAfirmacoes
          afirmacoes={[
            { tipo: "fato", texto: "A China foi 27,2% da corrente de comércio brasileira em 2025.", evidencias: ["e-china"] },
            { tipo: "limitacao", texto: "Fontes majoritariamente jornalísticas.", evidencias: [] },
          ]}
        />
      </ProvedorDoResultado>,
    );
    const lista = screen.getByRole("list", { name: "Afirmações da resposta" });
    const itens = within(lista).getAllByRole("listitem");
    expect(itens[0].querySelector('[data-estatuto="fato"]')).not.toBeNull();
    expect(itens[1].querySelector('[data-estatuto="limitacao"]')).not.toBeNull();
    expect(within(itens[1]).getByText("A base não tem fonte para este ponto.")).toBeInTheDocument();
    await u.click(within(itens[0]).getByRole("button", { name: /^Fonte \[/ }));
    expect(within(itens[0]).getByText(/O que a fonte mostra/)).toBeInTheDocument();
    // nenhum número de probabilidade na resposta
    expect(lista.textContent).not.toMatch(/\d+\s*%\s*de\s+chance/);
  });

  it("só limitação: frase neutra de que a base não sustenta a resposta, sem cara de erro", () => {
    render(
      <ProvedorDoResultado r={r}>
        <RespostaComAfirmacoes afirmacoes={[{ tipo: "limitacao", texto: "A composição do Congresso eleito em 2026 não foi verificada.", evidencias: [] }]} />
      </ProvedorDoResultado>,
    );
    expect(screen.getByText("A base desta análise não sustenta uma resposta a esta pergunta.")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Limites da base" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(document.querySelector(".text-v3-erro, .text-v3-atencao")).toBeNull();
  });

  it("o chip de limitação tem forma e cor próprias (neutro), diferente de incerteza", () => {
    const { container } = render(
      <>
        <ChipEpistemico tipo="limitacao" />
        <ChipEpistemico tipo="incerteza" />
      </>,
    );
    const [lim, inc] = container.querySelectorAll("[data-estatuto]");
    expect(lim).toHaveAttribute("data-estatuto", "limitacao");
    expect(lim).toHaveTextContent("Limitação");
    expect(lim.className).toMatch(/bg-v3-recuo/);
    expect(lim.className).not.toMatch(/atencao/);
    expect(lim.querySelector('[data-glifo="limitacao"]')).not.toBeNull();
    expect(inc).toHaveAttribute("data-estatuto", "incerteza");
  });

  it("a caixa de pergunta aceita até 500 caracteres e avisa perto do limite", () => {
    render(<CaixaDePergunta valor={"a".repeat(450)} aoMudar={() => {}} aoEnviar={() => {}} rotulo="Pergunta para a Iris" placeholder="" />);
    const campo = screen.getByRole("textbox", { name: "Pergunta para a Iris" });
    expect(campo).toHaveAttribute("maxLength", "500");
    expect(screen.getByText("450 de 500 caracteres")).toBeInTheDocument();
  });
});
