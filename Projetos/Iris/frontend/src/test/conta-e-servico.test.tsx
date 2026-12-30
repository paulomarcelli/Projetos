/**
 * O que depende do servidor de verdade: as análises guardadas na conta (aparecem sem conversa neste navegador, somem ao
 * apagar, nunca aparecem sem sessão) e o aviso de IA desligada antes da pergunta.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { soNaConta } from "../components/research/historico/analisesDaConta";
import { NovaInvestigacaoConversacional } from "../components/research/consulta/NovaInvestigacaoConversacional";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { PaginaHistorico } from "../pages/Research/PaginaHistorico";
import type { ResumoDaAnalise } from "../services/analises";
import type { Conversa } from "../types/conversa";

const ANA = { id: "1", nome: "Ana", email: "ana@instituicao.org", google: false };
const analise = (id: string, pergunta: string, estado: ResumoDaAnalise["estado"] = "pronta"): ResumoDaAnalise => ({ id, pergunta, estado, criada_em: "2026-12-01T10:00:00Z", concluida_em: null, horizonte_fim: 2031 });
const conversa = (id: string, extra: Partial<Conversa> = {}): Conversa => ({ id, titulo: `Conversa ${id}`, criadaEm: "2026-12-01T10:00:00Z", atualizadaEm: "2026-12-01T10:00:00Z", turnos: [], ...extra });
const guardar = (c: Conversa[]) => armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, c);

let pedidos: string[] = [];
function servidor({ usuario = ANA as typeof ANA | null, lista = [] as ResumoDaAnalise[], apagar = 204, listar = 200, llm = "configured" } = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const metodo = init?.method ?? "GET";
      pedidos.push(`${metodo} ${url}`);
      const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
      if (url.endsWith("/auth/eu")) return json({ usuario, login_exigido: false, google: false, email_envio: false });
      if (url.endsWith("/health/ready")) return json({ status: "ready", checks: { database: "ok" }, optional: { llm } });
      if (metodo === "DELETE") return apagar === 204 ? new Response(null, { status: 204 }) : json({ detail: "O servidor recusou.", code: "x" }, apagar);
      if (url.includes("/prospective/analyses?")) return json(listar === 200 ? lista : { detail: "falhou" }, listar);
      return json({}, 404);
    }),
  );
}
const pagina = () => render(<MemoryRouter><PaginaHistorico /></MemoryRouter>);

beforeEach(() => {
  pedidos = [];
  guardar([]);
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, []);
});
afterEach(() => vi.unstubAllGlobals());

describe("análises guardadas na conta", () => {
  it("aparecem num navegador que nunca as viu, com o horizonte e o link da análise", async () => {
    servidor({ lista: [analise("a1", "E se o Mercosul acabar?")] });
    pagina();
    const link = await screen.findByRole("link", { name: /E se o Mercosul acabar/ });
    expect(link).toHaveAttribute("href", "/app/investigacoes/a1");
    expect(link.closest("li")).toHaveTextContent("Horizonte 2031");
    expect(screen.getByText(/As análises ficam na sua conta/)).toBeInTheDocument();
  });

  it("sem sessão, a lista nem é pedida (o servidor separa anônimos só pelo endereço de rede)", async () => {
    servidor({ usuario: null, lista: [analise("a1", "Pergunta de outra pessoa")] });
    pagina();
    expect(await screen.findByRole("link", { name: "Entre numa conta" })).toHaveAttribute("href", "/entrar");
    expect(pedidos.some((p) => p.includes("/prospective/analyses"))).toBe(false);
  });

  it("quem entra depois não vê a lista de quem saiu", async () => {
    servidor({ lista: [analise("a1", "Pergunta da Ana")] });
    const { unmount } = pagina();
    await screen.findByText("Pergunta da Ana");
    unmount();
    servidor({ usuario: { ...ANA, id: "2" }, lista: [] });
    pagina();
    expect(screen.queryByText("Pergunta da Ana")).toBeNull();
    await screen.findByText(/As análises ficam na sua conta/);
    expect(screen.queryByText("Pergunta da Ana")).toBeNull();
  });

  it("apagar tira do servidor e também a conversa e o chat lateral daqui", async () => {
    const u = userEvent.setup();
    guardar([conversa("c1", { investigacaoId: "a1" }), conversa("c2", { investigacaoId: "a1", canal: "analise" }), conversa("c3")]);
    servidor({ lista: [analise("a1", "Conversa c1")] });
    pagina();
    await screen.findByText(/As análises ficam na sua conta/);
    expect(screen.getAllByText("Conversa c1")).toHaveLength(1);
    await u.click(screen.getByRole("button", { name: "Remover: Conversa c1" }));
    expect(screen.getByText(/sem volta/)).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Apagar da conta" }));
    await waitFor(() => expect(screen.queryByText("Conversa c1")).toBeNull());
    expect(pedidos.some((p) => p.startsWith("DELETE") && p.endsWith("/prospective/analyses/a1"))).toBe(true);
    expect(armazenamentoLocal.ler<Conversa[]>(armazenamentoLocal.chaves.conversas, []).map((c) => c.id)).toEqual(["c3"]);
  });

  it("se o servidor recusa apagar, nada some e a linha diz por quê", async () => {
    const u = userEvent.setup();
    servidor({ lista: [analise("a1", "E se o Mercosul acabar?")], apagar: 500 });
    pagina();
    await u.click(await screen.findByRole("button", { name: /^Remover/ }));
    await u.click(screen.getByRole("button", { name: "Apagar da conta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O servidor recusou.");
    expect(screen.getByRole("link", { name: /E se o Mercosul acabar/ })).toBeInTheDocument();
  });

  it("com conta e a lista fora do ar, a página avisa e deixa tentar de novo", async () => {
    servidor({ listar: 500 });
    pagina();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível ler as análises da sua conta agora.");
  });

  it("o horizonte da linha é o ano que a pessoa escolheu; sem escolha, a linha não inventa um", () => {
    servidor({ usuario: null });
    const daqui = new Date().getFullYear();
    guardar([
      conversa("exato", { horizonte: 5, delimitacao: { ano: daqui + 6 } }),
      conversa("so-o-prazo", { horizonte: 5, criadaEm: "2024-03-01T10:00:00Z" }),
      conversa("sem", {}),
    ]);
    const rascunho = (id: string, extra: object) => ({ id, pergunta: `Rascunho ${id}`, horizonte: 5, regioes: [], dimensoes: [], profundidade: "padrao", criadoEm: "2026-12-01T10:00:00Z", atualizadoEm: "2026-12-01T10:00:00Z", ...extra });
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, [rascunho("r1", { ano: 2047, horizonteDefinido: true }), rascunho("r2", { horizonteDefinido: false })]);
    pagina();
    const linha = (nome: string) => screen.getByRole("link", { name: new RegExp(nome) }).closest("li")!;
    expect(linha("Conversa exato")).toHaveTextContent(`Horizonte ${daqui + 6}`);
    // a conversa antiga conta o prazo do ano em que foi feita, e não do ano de hoje
    expect(linha("Conversa so-o-prazo")).toHaveTextContent("Horizonte 2029");
    expect(linha("Conversa sem")).not.toHaveTextContent("Horizonte");
    expect(linha("Rascunho r1")).toHaveTextContent("Horizonte 2047");
    expect(linha("Rascunho r2")).not.toHaveTextContent("Horizonte");
  });

  it("não repete a que já tem conversa aqui, nem a que uma conversa daqui está gerando, nem mostra a que falhou", () => {
    const processando = conversa("c2", { titulo: "Gerando aqui", turnos: [{ id: "t", pergunta: "Gerando aqui", criadoEm: "", resposta: { tipo: "processando" } }] });
    const lista = [analise("a1", "x"), analise("a2", "Gerando aqui", "gerando"), analise("a3", "Gerando noutro aparelho", "gerando"), analise("a4", "y", "falhou"), analise("a5", "z")];
    // o chat lateral de uma análise não a esconde da lista
    expect(soNaConta(lista, [conversa("c1", { investigacaoId: "a1" }), processando, conversa("c3", { investigacaoId: "a5", canal: "analise" })]).map((x) => x.id)).toEqual(["a3", "a5"]);
  });
});

describe("IA desligada", () => {
  const nova = () => render(<MemoryRouter><NovaInvestigacaoConversacional /></MemoryRouter>);
  const AVISO = "A IA está desligada neste servidor.";

  it("o aviso vem antes da primeira pergunta", async () => {
    servidor({ llm: "not_configured" });
    nova();
    expect(await screen.findByText(AVISO)).toBeInTheDocument();
  });

  it("com a IA ligada não há aviso", async () => {
    servidor();
    nova();
    await waitFor(() => expect(pedidos.some((p) => p.endsWith("/health/ready"))).toBe(true));
    expect(screen.queryByText(AVISO)).toBeNull();
  });

  it("Gerar não manda a pergunta nem apaga o rascunho", async () => {
    const u = userEvent.setup();
    servidor({ llm: "not_configured" });
    nova();
    await screen.findByText(AVISO);
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), "Como o Mercosul pode mudar até 2035?{Enter}");
    for (let i = 0; i < 4; i++) await u.click(within(screen.getByRole("log")).getByRole("button", { name: "Pular" }));
    await u.click(screen.getAllByRole("button", { name: "Gerar análise prospectiva" })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("A IA continua desligada");
    expect(armazenamentoLocal.ler<unknown[]>(armazenamentoLocal.chaves.rascunhos, [])).toHaveLength(1);
    expect(armazenamentoLocal.ler<unknown[]>(armazenamentoLocal.chaves.conversas, [])).toHaveLength(0);
  });
});
