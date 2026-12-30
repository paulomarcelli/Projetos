/**
 * Correções do reteste de ponta a ponta da Sabrina (rev45/reteste.md): F1 proxy da API em dev, F2 erro em SSE com
 * status de erro, F3 fato sem chip de inferência, F4 textos (reformulação, atores, servidor fora do ar).
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { temInterpretacao, VerEvidencia } from "../components/analysis/v3/pecas";
import { deduzirAtores } from "../components/research/consulta/atores";
import { reformular, ANO_ATUAL } from "../components/research/consulta/delimitacao";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { buscarAnalise } from "../services/analises";
import { MENSAGENS, perguntarAoServidor } from "../services/conversa";
import type { EventoDaPergunta } from "../types/conversa";

afterEach(() => vi.unstubAllGlobals());

async function coletar(gen: AsyncGenerator<EventoDaPergunta>) {
  const out: EventoDaPergunta[] = [];
  for await (const e of gen) out.push(e);
  return out;
}
const perguntar = () => coletar(perguntarAoServidor("Pergunta de teste?", { anteriores: [] }, new AbortController().signal));

describe("F1: o Vite repassa as rotas da conversa, da análise e do Optimizer para a API", () => {
  it("vite.config.ts tem o proxy de /conversation, /prospective e /optimizer", () => {
    const cfg = fs.readFileSync(path.resolve(__dirname, "../../vite.config.ts"), "utf8");
    for (const rota of ["conversation", "prospective", "optimizer", "graph", "documents"]) expect(cfg).toMatch(new RegExp(`"\\^/${rota}\\(`));
  });
});

describe("F2: erro em SSE com status de erro mostra o texto do servidor", () => {
  for (const status of [429, 422, 413, 503]) {
    it(`status ${status} com text/event-stream`, async () => {
      const mensagem = `Mensagem do servidor para ${status}.`;
      const corpo = `data: ${JSON.stringify({ tipo: "resposta", resposta: { tipo: "erro", mensagem } })}\n\n`;
      vi.stubGlobal("fetch", vi.fn(async () => new Response(corpo, { status, headers: { "Content-Type": "text/event-stream; charset=utf-8" } })));
      expect(await perguntar()).toEqual([{ tipo: "resposta", resposta: { tipo: "erro", mensagem } }]);
    });
  }
  it("SSE de erro sem evento: texto pelo status (429 = ocupado)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(": nada\n\n", { status: 429, headers: { "Content-Type": "text/event-stream" } })));
    expect((await perguntar())[0]).toMatchObject({ resposta: { tipo: "erro", mensagem: expect.stringMatching(/ocupado/) } });
  });
});

describe("F3: evidência de um fato não ganha chip de Inferência", () => {
  it("texto de preenchimento, vazio ou a própria afirmação não contam como interpretação", () => {
    expect(temInterpretacao({ interpretacao: "Registrado na fonte.", afirmacao: "X" })).toBe(false);
    expect(temInterpretacao({ interpretacao: " ", afirmacao: "X" })).toBe(false);
    expect(temInterpretacao({ interpretacao: "X", afirmacao: "X" })).toBe(false);
    expect(temInterpretacao({ interpretacao: "Alta dependência de exportações.", afirmacao: "X" })).toBe(true);
  });
  it("ao abrir a fonte de um fato, aparece o que ela mostra, sem 'Inferência'", async () => {
    const u = userEvent.setup();
    const e = { ...r.evidencias[0], id: "e-fato", interpretacao: "Registrado na fonte." };
    render(
      <ProvedorDoResultado r={{ ...r, evidencias: [e] }}>
        <VerEvidencia evidencias={["e-fato"]} />
      </ProvedorDoResultado>,
    );
    await u.click(screen.getByRole("button", { name: /^Fontes? \[/ }));
    expect(screen.getByText(/O que a fonte mostra/)).toBeInTheDocument();
    expect(screen.queryByText("Inferência")).not.toBeInTheDocument();
    expect(screen.queryByText("Registrado na fonte.")).not.toBeInTheDocument();
  });
});

describe("F4: textos", () => {
  it("a reformulação não repete o 'como'", () => {
    const [a, b] = reformular("Como a guerra na Ucrânia muda a relação entre Alemanha e Rússia?");
    expect(a).toBe(`Como a guerra na Ucrânia muda a relação entre Alemanha e Rússia até ${ANO_ATUAL + 4}?`);
    expect(b).toBe("Como a guerra na Ucrânia muda a relação entre Alemanha e Rússia nos próximos 5 anos?");
    expect(`${a} ${b}`).not.toMatch(/como como/i);
    // a pergunta sobre o presente continua como antes
    expect(reformular("Como está a eleição em Valdora?")[0]).toBe(`Como a eleição em Valdora pode evoluir até ${ANO_ATUAL + 4}?`);
  });
  it("a sugestão de atores inclui a Alemanha (e outros países frequentes), na ordem da pergunta", () => {
    expect(deduzirAtores("Como a guerra na Ucrânia muda a relação entre Alemanha e Rússia?")).toEqual(["Ucrânia", "Alemanha", "Rússia"]);
    expect(deduzirAtores("Reino Unido, México e Coreia do Sul")).toEqual(["Reino Unido", "México", "Coreia do Sul"]);
  });
  it("servidor desligado (proxy responde 502/504 sem corpo) aparece como fora do ar, não como demora", async () => {
    for (const status of [502, 504]) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status })));
      expect((await perguntar())[0]).toMatchObject({ resposta: { tipo: "erro", mensagem: MENSAGENS.foraDoAr } });
      await expect(buscarAnalise("3f1c2b8e-0d6a-4c1e-9a55-2f7c1e9b0a11")).rejects.toMatchObject({ message: expect.stringMatching(/fora do ar/) });
    }
    expect(MENSAGENS.foraDoAr).not.toMatch(/a tempo/);
  });
});
