/**
 * A análise real: GET /prospective/analyses/{id}?formato=frontend. Pronta, não encontrada (404, inclusive de outra
 * pessoa), em geração (consulta de novo com intervalo crescente), falha, sem evidência e erro de rede.
 */
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaginaAnalise } from "../pages/Analysis/PaginaAnalise";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { buscarAnalise, intervaloDaConsulta, lerEnvelope } from "../services/analises";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const ID = "3f1c2b8e-0d6a-4c1e-9a55-2f7c1e9b0a11";
const envelope = (estado: string, extra: Record<string, unknown> = {}) => ({
  id: ID, pergunta: r.pergunta, estado, criada_em: "2026-12-06T13:02:00Z", concluida_em: null, versao_do_motor: "prospectiva-1",
  modelos: {}, custo_usd: 0, chamadas: [], erro: null, delimitacao: {}, formato: "frontend", analise: null, ...extra,
});
const ok = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
/** Só a rota da análise responde com `respostas` (em ordem; a última se repete); as outras (documentos da base) dão 404. */
function servidor(...respostas: (() => Response | Promise<Response>)[]) {
  let i = 0;
  const f = vi.fn(async (url: string) => {
    if (!String(url).includes("/prospective/analyses/")) return ok({ detail: "Not Found" }, 404);
    const resp = respostas[Math.min(i++, respostas.length - 1)];
    return resp();
  });
  vi.stubGlobal("fetch", f);
  return f;
}
const analises = (f: ReturnType<typeof servidor>) => f.mock.calls.filter((c) => String(c[0]).includes("/prospective/")).length;
const pagina = () =>
  render(
    <MemoryRouter initialEntries={[`/app/investigacoes/${ID}`]}>
      <Routes>
        <Route path="/app/investigacoes/:id" element={<PaginaAnalise />} />
      </Routes>
    </MemoryRouter>,
  );

describe("serviço", () => {
  it("pede o formato do frontend e lê o envelope", async () => {
    const f = vi.fn(async () => ok(envelope("pronta", { analise: r })));
    vi.stubGlobal("fetch", f);
    const env = await buscarAnalise(ID);
    expect(env.estado).toBe("pronta");
    expect(String((f.mock.calls[0] as unknown[])[0])).toMatch(new RegExp(`/prospective/analyses/${ID}\\?formato=frontend$`));
  });

  it("404 com o código da análise e 422 = não encontrada; 404 sem código = sem motor; resultado fora do contrato não passa", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok({ detail: "Análise não encontrada.", code: "analysis_not_found" }, 404)));
    await expect(buscarAnalise(ID)).rejects.toMatchObject({ codigo: "analysis_not_found" });
    vi.stubGlobal("fetch", vi.fn(async () => ok({ detail: "id inválido" }, 422)));
    await expect(buscarAnalise("x")).rejects.toMatchObject({ codigo: "analysis_not_found" });
    vi.stubGlobal("fetch", vi.fn(async () => ok({ detail: "Not Found" }, 404)));
    await expect(buscarAnalise(ID)).rejects.toMatchObject({ codigo: "sem_motor" });
    expect(lerEnvelope(envelope("pronta", { analise: { id: ID } }))).toBeNull();
    expect(lerEnvelope(envelope("falhou", { erro: { codigo: "tempo_esgotado", mensagem: "A geração demorou demais." } }))).toEqual({ estado: "falhou", mensagem: "A geração demorou demais." });
  });

  it("cada recusa diz o que aconteceu: sessão terminada, pedidos demais, servidor fora do ar", async () => {
    const responder = (status: number, corpo: unknown = { detail: "x" }) => vi.stubGlobal("fetch", vi.fn(async () => ok(corpo, status)));
    responder(401);
    await expect(buscarAnalise(ID)).rejects.toMatchObject({ codigo: "http_401", message: "Sua sessão terminou. Entre de novo para abrir a análise." });
    responder(429);
    await expect(buscarAnalise(ID)).rejects.toMatchObject({ codigo: "http_429", message: "O servidor recebeu pedidos demais agora. Tente de novo em alguns minutos." });
    responder(503);
    await expect(buscarAnalise(ID)).rejects.toMatchObject({ codigo: "fora_do_ar", message: "O servidor da Iris está fora do ar agora. Tente de novo em alguns minutos." });
  });

  it("cancelada no meio da leitura, é cancelamento, e não resposta inválida", async () => {
    const ctrl = new AbortController();
    vi.stubGlobal("fetch", async () => ({
      ok: true,
      status: 200,
      json: async () => {
        ctrl.abort();
        throw new DOMException("cancelado", "AbortError");
      },
    }));
    await expect(buscarAnalise(ID, ctrl.signal)).rejects.toMatchObject({ name: "AbortError" });
  });

  it("o intervalo cresce até 1 min", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 9].map(intervaloDaConsulta)).toEqual([3000, 5000, 8000, 13000, 21000, 34000, 60000, 60000]);
  });
});

describe("página da análise", () => {
  it("pronta: abre a análise real", async () => {
    servidor(() => ok(envelope("pronta", { analise: r })));
    pagina();
    expect(await screen.findByRole("heading", { level: 1, name: r.pergunta })).toBeInTheDocument();
  });

  it("sem região nem atores escolhidos, a linha do cabeçalho não mostra um recorte vazio", async () => {
    servidor(() => ok(envelope("pronta", { analise: { ...r, escopo: "" } })));
    pagina();
    const linha = await screen.findByText(/^Investigação /);
    expect(linha.textContent!.replace(/\s+/g, " ")).toMatch(/^Investigação \S+ de \d{4} a \d{4} · \d+ fontes · atualizada em /);
  });

  it("404: análise não encontrada, dizendo que pode ser de outra pessoa", async () => {
    servidor(() => ok({ detail: "Análise não encontrada.", code: "analysis_not_found" }, 404));
    pagina();
    expect(await screen.findByRole("heading", { level: 1, name: "Análise não encontrada" })).toBeInTheDocument();
    expect(screen.getByText(/pertence a outra pessoa/)).toBeInTheDocument();
  });

  it("em geração: mostra o progresso, consulta de novo depois do intervalo e abre quando fica pronta", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const f = servidor(
      () => ok(envelope("gerando")),
      () => ok(envelope("gerando")),
      () => ok(envelope("pronta", { analise: r })),
    );
    pagina();
    expect(await screen.findByRole("heading", { level: 1, name: "A análise ainda está sendo gerada" })).toBeInTheDocument();
    expect(screen.getByText(/Próxima conferência em 3 s/)).toBeInTheDocument();
    expect(analises(f)).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_900);
    });
    expect(analises(f)).toBe(1); // não martela: espera o intervalo inteiro
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(analises(f)).toBe(2);
    expect(await screen.findByText(/Próxima conferência em 5 s/)).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_100);
    });
    expect(await screen.findByRole("heading", { level: 1, name: r.pergunta })).toBeInTheDocument();
    expect(analises(f)).toBe(3);
  });

  it("falhou: a mensagem fixa do servidor; sem evidência: estado neutro; sem rede: erro com Tentar de novo", async () => {
    servidor(() => ok(envelope("falhou", { erro: { codigo: "llm_indisponivel", mensagem: "O provedor de IA está fora do ar." } })));
    const { unmount } = pagina();
    expect(await screen.findByRole("heading", { level: 1, name: "A análise não terminou" })).toBeInTheDocument();
    expect(screen.getByText(/O provedor de IA está fora do ar\./)).toBeInTheDocument();
    unmount();

    servidor(() => ok(envelope("evidencia_insuficiente")));
    const b = pagina();
    expect(await screen.findByRole("heading", { level: 1, name: "A base não tem evidência sobre esta pergunta" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    b.unmount();

    const u = userEvent.setup();
    servidor(
      () => Promise.reject(new TypeError("Failed to fetch")),
      () => ok(envelope("pronta", { analise: r })),
    );
    pagina();
    expect(await screen.findByRole("heading", { level: 1, name: "Não foi possível abrir a análise agora" })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("heading", { level: 1, name: r.pergunta })).toBeInTheDocument();
  });
});
