/**
 * Visão de impressão do policy brief: o documento, os campos do grupo, a impressão (nome do arquivo no título da
 * página), o download do .md e o botão na barra da análise.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { LayoutDoApp } from "../components/layout/LayoutDoApp";
import { AnaliseDaInvestigacao } from "../components/analysis/v3/AnaliseDaInvestigacao";
import { VisaoPolicyBrief } from "../components/analysis/exportacao/VisaoPolicyBrief";
import { PolicyBriefDaAnalise } from "../components/analysis/exportacao/BotaoPolicyBrief";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { PROBABILIDADE_EM_NUMERO } from "../lib/policy-brief/gerar";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";

const HOJE = new Date(2026, 11, 4, 10, 0);

afterEach(() => {
  vi.restoreAllMocks();
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, []);
  document.title = "";
  localStorage.removeItem(`iris:policy-brief:edicoes:v1:${r.id}`);
});

function visao(aoFechar = vi.fn()) {
  render(<VisaoPolicyBrief r={r} hoje={HOJE} aoFechar={aoFechar} />);
  return { aoFechar, dialogo: screen.getByRole("dialog", { name: /policy brief/i }) };
}

describe("impressão do brief", () => {
  it("esconde o resto da página, e não a própria folha", () => {
    const css = readFileSync(join(process.cwd(), "src/components/analysis/exportacao/policy-brief.css"), "utf8");
    const seletor = /@media print \{\s*([^{]+?)\s*\{\s*display: none !important/.exec(css)![1];
    render(<VisaoPolicyBrief r={r} hoje={HOJE} aoFechar={() => {}} />);
    const folha = document.querySelector(".pb-raiz")!;
    const resto = [...document.body.children].filter((x) => x !== folha);
    expect(folha.matches(seletor)).toBe(false);
    expect(resto.length).toBeGreaterThan(0);
    expect(resto.every((x) => x.matches(seletor))).toBe(true);
  });
});

describe("VisaoPolicyBrief", () => {
  it("mostra o documento com as seções do formato e os três cenários", () => {
    const { dialogo } = visao();
    expect(within(dialogo).getByRole("heading", { level: 1, name: r.pergunta })).toBeInTheDocument();
    for (const t of ["Sumário executivo", "Análise de conjuntura", "Atores", "Contrafactuais (cenários)", "Implicações e recomendações", "Fundamentos e referências", "Anexo: uso de IA e fontes"])
      expect(within(dialogo).getByRole("heading", { level: 2, name: t })).toBeInTheDocument();
    for (const t of ["Cenário A · Continuidade", "Cenário B · Transformação", "Cenário C · Ruptura"]) expect(within(dialogo).getByRole("heading", { level: 3, name: new RegExp(t) })).toBeInTheDocument();
  });

  it("cada cenário leva a cor da sua letra", () => {
    visao();
    for (const id of ["A", "B", "C"]) expect(document.querySelector(`.pb-cenario[data-cenario="${id}"]`)).not.toBeNull();
  });

  it("campos do grupo aparecem como espaços a preencher (autoria, recomendações, validação)", () => {
    const { dialogo } = visao();
    const campos = dialogo.querySelectorAll(".pb-pendente");
    expect(campos.length).toBeGreaterThanOrEqual(8);
    const dicas = [...dialogo.querySelectorAll("[data-dica]")].map((x) => x.getAttribute("data-dica")).join(" | ");
    expect(dicas).toMatch(/nomes dos integrantes/);
    expect(dicas).toMatch(/recomendações do grupo/);
  });

  it("os campos da folha são editáveis e o que o grupo escreve vai para o .md e fica guardado", () => {
    const { dialogo } = visao();
    const tema = within(dialogo).getByRole("textbox", { name: "Tema" });
    expect(tema).toHaveAttribute("contenteditable", "plaintext-only");
    const autoria = within(dialogo).getByRole("textbox", { name: /Autoria/ });
    autoria.textContent = "Ana, Bruno e Carla";
    fireEvent.input(autoria);
    tema.textContent = "Política externa";
    fireEvent.input(tema);
    let texto = "";
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      void (blob as Blob).text().then((t) => (texto = t));
      return "blob:x";
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    fireEvent.click(within(dialogo).getByRole("button", { name: /Baixar \.md/ }));
    return waitFor(() => {
      expect(texto).toMatch(/\*\*Autoria:\*\* Ana, Bruno e Carla/);
      expect(texto).toMatch(/\*\*Tema:\*\* Política externa/);
      expect(localStorage.getItem(`iris:policy-brief:edicoes:v1:${r.id}`)).toMatch(/Ana, Bruno e Carla/);
    });
  });

  it("desfazer edições pede confirmação na própria barra e volta ao texto da Iris", async () => {
    const { dialogo } = visao();
    const tema = within(dialogo).getByRole("textbox", { name: "Tema" });
    const original = tema.textContent;
    tema.textContent = "Outro tema";
    fireEvent.input(tema);
    await userEvent.click(within(dialogo).getByRole("button", { name: /Desfazer edições/ }));
    await userEvent.click(within(dialogo).getByRole("button", { name: "Apagar" }));
    expect(within(dialogo).getByRole("textbox", { name: "Tema" }).textContent).toBe(original);
    expect(localStorage.getItem(`iris:policy-brief:edicoes:v1:${r.id}`)).toBeNull();
  });

  it("nenhum número de probabilidade no documento", () => {
    const { dialogo } = visao();
    expect(dialogo.textContent).not.toMatch(PROBABILIDADE_EM_NUMERO);
  });

  it("imprimir: o título da página vira o nome sugerido do arquivo durante a impressão e volta depois", async () => {
    document.title = "Iris";
    let tituloNaImpressao = "";
    const imprimir = vi.spyOn(window, "print").mockImplementation(() => {
      tituloNaImpressao = document.title;
    });
    visao();
    await userEvent.click(screen.getByRole("button", { name: /imprimir ou salvar em pdf/i }));
    expect(imprimir).toHaveBeenCalledOnce();
    expect(tituloNaImpressao).toMatch(/^policy-brief-o-que-aconteceria-se-.*-2026-12-04$/);
    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("Iris");
  });

  it("baixar .md: um arquivo com o nome sugerido e o texto do brief", async () => {
    let blob: Blob | undefined;
    const criar = vi.fn((b: Blob) => ((blob = b), "blob:teste"));
    const revogar = vi.fn();
    Object.assign(URL, { createObjectURL: criar, revokeObjectURL: revogar });
    let baixado = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      baixado = this.download;
    });
    visao();
    await userEvent.click(screen.getByRole("button", { name: /baixar \.md/i }));
    expect(baixado).toMatch(/^policy-brief-.*-2026-12-04\.md$/);
    expect(blob?.type).toMatch(/text\/markdown/);
    expect(await blob!.text()).toContain("## Sumário executivo");
  });

  it("Esc e Fechar fecham; enquanto aberta, a página marca o modo de impressão do brief", async () => {
    const { aoFechar } = visao();
    expect(document.documentElement).toHaveAttribute("data-policy-brief");
    await userEvent.keyboard("{Escape}");
    expect(aoFechar).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: /fechar/i }));
    expect(aoFechar).toHaveBeenCalledTimes(2);
  });

  it("Esc fecha mesmo com o foco perdido no body (ex.: depois da prévia de impressão)", async () => {
    const { aoFechar } = visao();
    (document.activeElement as HTMLElement).blur();
    expect(document.activeElement).toBe(document.body);
    await userEvent.keyboard("{Escape}");
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("A4 só enquanto a visão está aberta: a impressão normal da análise não muda", () => {
    const { unmount } = render(<VisaoPolicyBrief r={r} hoje={HOJE} aoFechar={() => {}} />);
    const regra = () => [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(regra()).toMatch(/@page\s*\{[^}]*size:\s*A4/);
    unmount();
    expect(regra()).not.toMatch(/size:\s*A4/);
  });

  it("o foco começa no diálogo", () => {
    const { dialogo } = visao();
    expect(dialogo.contains(document.activeElement)).toBe(true);
  });
});

describe("botão na barra da análise", () => {
  function analise() {
    return render(
      <MemoryRouter initialEntries={[`/app/investigacoes/${r.id}`]}>
        <ProvedorDeNotificacoes>
          <LayoutDoApp>
            <Routes>
              <Route path="/app/investigacoes/:id" element={<AnaliseDaInvestigacao r={r} paradaPedida={null} area={null} />} />
            </Routes>
          </LayoutDoApp>
        </ProvedorDeNotificacoes>
      </MemoryRouter>,
    );
  }

  it("Exportar policy brief abre a visão de impressão; Esc fecha só ela, a análise continua", async () => {
    analise();
    const botoes = await screen.findAllByRole("button", { name: "Exportar policy brief" });
    await userEvent.click(botoes[0]);
    const dialogo = await screen.findByRole("dialog", { name: /policy brief/i });
    expect(within(dialogo).getByRole("heading", { level: 1, name: r.pergunta })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /policy brief/i })).not.toBeInTheDocument());
    expect(document.documentElement).not.toHaveAttribute("data-policy-brief");
    expect(screen.getAllByRole("region", { name: "Análise" }).length).toBeGreaterThan(0);
    expect(document.activeElement).toBe(botoes[0]);
  });
});

describe("delimitação da conversa no brief", () => {
  const conversa = (investigacaoId: string, demonstracao = false) => ({
    id: "c-brief",
    titulo: r.pergunta,
    criadaEm: "2026-12-01T10:00:00Z",
    atualizadaEm: "2026-12-01T10:00:00Z",
    investigacaoId,
    delimitacao: { recorte: "Cone Sul", atores: ["Brasil", "Sindicatos"], inicio: 2026, ano: 2035 },
    turnos: [{ id: "t1", pergunta: r.pergunta, criadoEm: "2026-12-01T10:00:00Z", resposta: { tipo: "analise", investigacaoId, versao: 1, cenarios: "prontos", demonstracao } }],
  });
  function abrir(id: string, demonstracao = false) {
    armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, [conversa(id, demonstracao)] as never);
    render(
      <MemoryRouter initialEntries={["/app/conversas/c-brief"]}>
        <Routes>
          <Route
            path="/app/conversas/:id"
            element={
              <ProvedorDoResultado r={r}>
                <PolicyBriefDaAnalise aoFechar={() => {}} />
              </ProvedorDoResultado>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("a análise da própria conversa leva o recorte do aluno para a capa e a análise de conjuntura", () => {
    abrir(r.id);
    const dialogo = screen.getByRole("dialog", { name: /policy brief/i });
    expect(within(dialogo).getAllByText("Cone Sul").length).toBe(2);
    expect(within(dialogo).getAllByText("2026–2035").length).toBe(2);
    expect(within(dialogo).getAllByText("Brasil, Sindicatos").length).toBe(2);
  });

  it("análise de outra investigação (ex.: o exemplo aberto da conversa) não recebe o recorte do aluno", () => {
    abrir("outra-investigacao");
    const dialogo = screen.getByRole("dialog", { name: /policy brief/i });
    expect(within(dialogo).queryByText("Cone Sul")).not.toBeInTheDocument();
  });

  it("ligada, a parceria entra na capa só como texto", async () => {
    render(<VisaoPolicyBrief r={r} hoje={HOJE} permitirParceria aoFechar={() => {}} />);
    await userEvent.type(screen.getByRole("textbox", { name: /Em parceria com/ }), "Laboratório Exemplo");
    expect(document.querySelector(".pb-capa")).toHaveTextContent("Em parceria comLaboratório Exemplo");
  });

  it("análise de demonstração (prévia) não recebe o recorte do aluno: ela não responde à pergunta dele", () => {
    abrir(r.id, true);
    expect(within(screen.getByRole("dialog", { name: /policy brief/i })).queryByText("Cone Sul")).not.toBeInTheDocument();
  });

  it("o campo Em parceria com… fica desligado por padrão", () => {
    visao();
    expect(screen.queryByRole("textbox", { name: /parceria/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Em parceria com/)).not.toBeInTheDocument();
  });
});
