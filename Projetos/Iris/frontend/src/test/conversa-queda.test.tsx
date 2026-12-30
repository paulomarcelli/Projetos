/**
 * A análise leva minutos, e a pessoa fecha a aba, bloqueia o celular ou troca de rede no meio. O servidor segue: a
 * conversa guarda o id assim que a análise existe e a acompanha por ele, em vez de dizer que falhou.
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VisaoDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { criarConversa, definirResposta, lerConversa, useConversa } from "../components/analysis/conversa/historico";
import { iniciarConversa, interromper, retomar } from "../components/analysis/conversa/motor";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";

const ID = "3f1c2b8e-0d6a-4c1e-9a55-2f7c1e9b0a11";
const limpar = () => armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, []);
beforeEach(limpar);
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  limpar();
});

const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
/** O fluxo da conversa manda `partes` e fica aberto; as outras rotas respondem com `outra`. */
function servidor(partes: string[], outra: (url: string) => Response = () => json({ detail: "Not Found" }, 404)) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (!String(url).includes("/conversation/ask")) return outra(String(url));
      const corpo = new ReadableStream<Uint8Array>({
        start(c) {
          partes.forEach((p) => c.enqueue(new TextEncoder().encode(p)));
          init?.signal?.addEventListener("abort", () => c.error(new DOMException("abortado", "AbortError")));
        },
      });
      return new Response(corpo, { headers: { "Content-Type": "text/event-stream" } });
    }),
  );
}
const etapa = (nome: string, id?: string) => `data: ${JSON.stringify({ tipo: "etapa", etapa: nome, ...(id ? { investigacaoId: id } : {}) })}\n\n`;
const resposta = (conversaId: string) => lerConversa(conversaId)!.turnos[0].resposta;
const sair = () => act(() => void window.dispatchEvent(new Event("pagehide")));

describe("a página é fechada no meio da análise", () => {
  it("o id fica guardado assim que a análise existe; ao sair, a conversa aponta para ela", async () => {
    servidor([etapa("pergunta"), etapa("evidencias", ID), etapa("atores", ID)]);
    const id = iniciarConversa("O que muda no Mar do Sul da China?");
    await waitFor(() => expect(resposta(id)).toEqual({ tipo: "processando", investigacaoId: ID }));
    sair();
    // na hora: depois do `pagehide` a página pode não rodar mais nada
    expect(resposta(id)).toMatchObject({ tipo: "analise", investigacaoId: ID });
    await new Promise((s) => setTimeout(s, 20));
    expect(resposta(id)).toMatchObject({ tipo: "analise", investigacaoId: ID });
    expect(lerConversa(id)!.investigacaoId).toBe(ID);
  });

  it("antes de a análise existir, a pergunta fica interrompida, com a volta por Tentar de novo", async () => {
    servidor([etapa("pergunta")]);
    const id = iniciarConversa("O que muda no Mar do Sul da China?");
    await new Promise((s) => setTimeout(s, 10));
    sair();
    expect(resposta(id)).toMatchObject({ tipo: "erro", mensagem: expect.stringMatching(/interrompida/) });
  });

  it("Interromper é escolha da pessoa: diz que o servidor termina a análise e onde ela aparece", async () => {
    servidor([etapa("pergunta"), etapa("evidencias", ID)]);
    const id = iniciarConversa("O que muda no Mar do Sul da China?");
    await waitFor(() => expect(resposta(id)).toMatchObject({ investigacaoId: ID }));
    interromper(lerConversa(id)!.turnos[0].id);
    await waitFor(() => expect(resposta(id)).toMatchObject({ tipo: "erro", mensagem: expect.stringMatching(/O servidor termina a análise.*Minhas investigações/) }));
  });
});

describe("a conversa é aberta de novo", () => {
  it("retomar: com o id, acompanha; sem ele e antiga, interrompida; recente ou em andamento aqui, não mexe", async () => {
    const pendente = (extra: { investigacaoId?: string } = {}) => {
      const { conversaId, turnoId } = criarConversa("Pergunta pendente");
      definirResposta(conversaId, turnoId, { tipo: "processando", ...extra });
      return conversaId;
    };
    const comId = pendente({ investigacaoId: ID });
    retomar(comId);
    expect(resposta(comId)).toMatchObject({ tipo: "analise", investigacaoId: ID });

    const nova = pendente();
    retomar(nova);
    expect(resposta(nova)).toEqual({ tipo: "processando" }); // pode estar rodando noutra aba
    vi.useFakeTimers({ now: Date.now() + 10 * 60_000 });
    retomar(nova);
    expect(resposta(nova)).toMatchObject({ tipo: "erro" });
    vi.useRealTimers();

    servidor([etapa("evidencias", ID)]);
    const aqui = iniciarConversa("Em andamento nesta aba");
    await waitFor(() => expect(resposta(aqui)).toMatchObject({ investigacaoId: ID }));
    retomar(aqui);
    expect(resposta(aqui)).toEqual({ tipo: "processando", investigacaoId: ID });
    sair();
  });

  it("a tela acompanha a que ficou rodando no servidor e abre a análise quando ela termina", async () => {
    const { conversaId, turnoId } = criarConversa(r.pergunta);
    definirResposta(conversaId, turnoId, { tipo: "processando", investigacaoId: ID });
    let pronta = false;
    const envelope = () => ({
      id: ID, pergunta: r.pergunta, estado: pronta ? "pronta" : "gerando", criada_em: "2026-12-30T17:23:00Z", concluida_em: null, versao_do_motor: "x",
      modelos: {}, custo_usd: 0, chamadas: [], erro: null, delimitacao: {}, formato: "frontend", analise: pronta ? r : null,
    });
    servidor([], (url) => (url.includes("/prospective/analyses/") ? json(envelope()) : json({ detail: "Not Found" }, 404)));
    const Pagina = () => <VisaoDaInvestigacao conversa={useConversa(conversaId)} />;
    render(
      <MemoryRouter>
        <Pagina />
      </MemoryRouter>,
    );
    expect(await screen.findByText("A análise ainda está sendo gerada")).toBeInTheDocument();
    expect(screen.queryByText(/Tentar de novo/)).not.toBeInTheDocument();
    pronta = true;
    act(() => screen.getByRole("button", { name: "Conferir agora" }).click());
    // o painel abre sozinho e a visão é remontada: vale o título que fica na tela
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: r.pergunta })).toBeInTheDocument());
    expect(resposta(conversaId)).toMatchObject({ tipo: "analise", investigacaoId: ID });
  });
});
