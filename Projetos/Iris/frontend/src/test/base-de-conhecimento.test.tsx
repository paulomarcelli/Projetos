/**
 * Base de conhecimento (design-system-v3 §35): a lista, os filtros e a busca; a página de um documento (texto, ficha,
 * remoção só na gestão); o leitor com o trecho citado marcado; e o link que leva até ele.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { LinkDaFonte } from "../components/common/LinkDaFonte";
import { origemDosDados } from "../components/research/base-cientifica/FichaDoDocumento";
import { ListaDeDocumentos } from "../components/research/base-cientifica/ListaDeDocumentos";
import { ROTAS } from "../config/rotas";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { avisoLegivel, PaginaDocumento } from "../pages/Research/PaginaDocumento";
import { PaginaExplorar } from "../pages/Research/PaginaExplorar";
import type { DocumentoDetalhe, DocumentoResumo, PaginaDeTexto } from "../types/api";
import { acharTrecho, paragrafos } from "../utils/paragrafos";

const resumo = (id: string, extra: Partial<DocumentoResumo> = {}) =>
  ({ id, title: `Documento ${id}`, original_filename: `${id}.pdf`, authors: [], publication_year: 2024, language: "pt", page_count: 3, status: "completed", text_extractable: true, created_at: "2026-12-01T10:00:00Z", ...extra }) as DocumentoResumo;
const detalhe = (extra: Partial<DocumentoDetalhe> = {}) =>
  ({
    ...resumo("d1", { title: "Relatório da safra", authors: ["Silva, Ana"] }),
    mime_type: "application/pdf",
    size_bytes: 2048,
    sha256: "a".repeat(64),
    warnings: [],
    metadata_sources: { title: "xmp", authors: "pdf_info", publication_year: "user", language: "heuristic" },
    pdf_metadata: { "/Title": "Safra" },
    ...extra,
  }) as DocumentoDetalhe;
const pagina = (n: number, text: string, extra: Partial<PaginaDeTexto> = {}) =>
  ({ page_number: n, text, char_count: text.length, has_text: !!text, extraction_status: "ok", extractor: "pypdf", normalization_version: 1, text_sha256: "b".repeat(64), ...extra }) as PaginaDeTexto;

let pedidos: string[] = [];
/** O servidor da base: a lista, um documento e as páginas dele. */
function servidor({ lista = [], total, doc = detalhe(), paginas = [], status = 200 }: { lista?: DocumentoResumo[]; total?: number; doc?: DocumentoDetalhe; paginas?: PaginaDeTexto[]; status?: number } = {}) {
  pedidos = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const u = new URL(url, "http://iris");
      pedidos.push(`${init?.method ?? "GET"} ${u.pathname}${u.search}`);
      const json = (corpo: unknown, s = 200) => new Response(JSON.stringify(corpo), { status: s });
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      if (u.pathname.endsWith("/pages")) {
        const [de, n] = [Number(u.searchParams.get("offset")), Number(u.searchParams.get("limit"))];
        return json({ items: paginas.slice(de, de + n).map((p) => (u.searchParams.has("include_raw") ? { ...p, text_raw: `BRUTO ${p.text}` } : p)), total: paginas.length, limit: n, offset: de });
      }
      if (u.pathname.endsWith("/search")) return json({ evidencia_suficiente: false, fontes_distintas: 0, itens: [] });
      if (/\/documents\/[^/]+$/.test(u.pathname)) return status === 200 ? json(doc) : json({ detail: "não achei", code: "document_not_found" }, status);
      if (u.pathname.endsWith("/documents")) return json({ items: lista, total: total ?? lista.length, limit: 100, offset: 0 });
      return json({}, 404);
    }),
  );
}

const Endereco = () => {
  const l = useLocation();
  return <output data-testid="endereco">{l.pathname + l.search}</output>;
};
function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorDeNotificacoes>
        <Routes>
          <Route path="/app/base-cientifica" element={<PaginaExplorar />} />
          <Route path="/app/base-cientifica/:id" element={<PaginaDocumento />} />
          <Route path="/app/configuracoes/acervo" element={<p>gestão do acervo</p>} />
          <Route path="/app/configuracoes/acervo/:id" element={<PaginaDocumento gestao />} />
        </Routes>
        <Endereco />
      </ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}
const endereco = () => screen.getByTestId("endereco").textContent;
const documentos = () => within(screen.getByRole("list", { name: "Documentos" })).getAllByRole("listitem");

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.favoritos, []);
});
afterEach(() => vi.unstubAllGlobals());

describe("a lista de documentos", () => {
  it("só diz a situação de quem não dá para ler; o normal fica em silêncio", () => {
    render(
      <MemoryRouter>
        <ListaDeDocumentos itens={[resumo("ok"), resumo("escaneado", { text_extractable: false }), resumo("licenca", { review_status: "quarentena" }), resumo("quebrou", { status: "failed" })]} />
      </MemoryRouter>,
    );
    const [ok, escaneado, licenca, quebrou] = documentos();
    expect(ok).not.toHaveTextContent(/Indexado|Pronto|Processado/);
    expect(escaneado).toHaveTextContent("Sem texto para ler, provavelmente escaneado");
    expect(licenca).toHaveTextContent("Em quarentena até a licença ser confirmada");
    expect(quebrou).toHaveTextContent("O processamento falhou");
  });

  it("o destino muda na gestão do acervo; sem título, entra o nome do arquivo e a linha diz isso", () => {
    render(
      <MemoryRouter>
        <ListaDeDocumentos itens={[resumo("a", { title: null })]} destino={ROTAS.acervoDocumento} fim="envio" />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "a.pdf" })).toHaveAttribute("href", "/app/configuracoes/acervo/a");
    expect(screen.getByText("Sem título nem autoria identificados")).toBeInTheDocument();
    expect(screen.getByText("01/12/2026")).toBeInTheDocument();
  });

  it("a estrela só tira ou põe nos Favoritos, sem abrir o documento", async () => {
    const u = userEvent.setup();
    render(
      <MemoryRouter>
        <ListaDeDocumentos itens={[resumo("a")]} fim="favorito" />
      </MemoryRouter>,
    );
    await u.click(screen.getByRole("button", { name: "Adicionar aos favoritos: Documento a" }));
    expect(screen.getByRole("button", { name: "Remover dos favoritos: Documento a" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("Base de conhecimento", () => {
  const muitos = Array.from({ length: 34 }, (_, i) => resumo(`n${i}`, { publication_year: 2024 - (i % 3), language: i % 2 ? "en" : "pt" }));

  it("mostra 30 de cada vez, conta e filtra pelo que a base tem", async () => {
    const u = userEvent.setup();
    servidor({ lista: [...muitos, resumo("scan", { text_extractable: false, publication_year: 1990, language: "es" })] });
    abrir("/app/base-cientifica");
    expect(await screen.findByRole("heading", { level: 2 })).toHaveTextContent("35 documentos, 1 sem leitura ainda");
    expect(documentos()).toHaveLength(30);
    await u.click(screen.getByRole("button", { name: "Mostrar mais 5" }));
    expect(documentos()).toHaveLength(35);
    // todos os anos da base, do mais novo ao mais velho
    const ano = screen.getByRole("combobox", { name: "Ano" });
    expect(within(ano).getAllByRole("option").map((o) => o.textContent)).toEqual(["Ano: todos", "2024", "2023", "2022", "1990"]);
    await u.selectOptions(ano, "1990");
    expect(documentos()).toHaveLength(1);
    await u.selectOptions(screen.getByRole("combobox", { name: "Idioma" }), "pt");
    expect(screen.queryByRole("list", { name: "Documentos" })).toBeNull();
    await u.click(screen.getByRole("button", { name: "Tirar os filtros" }));
    expect(documentos()).toHaveLength(30);
  });

  it("a busca olha título, autor e ano na hora, sem depender de acento; '/' leva ao campo", async () => {
    const u = userEvent.setup();
    servidor({ lista: [resumo("a", { title: "Relações exteriores" }), resumo("b", { authors: ["Pérez, José"] }), resumo("c", { publication_year: 1988 })] });
    abrir("/app/base-cientifica");
    await screen.findByRole("list", { name: "Documentos" });
    await u.keyboard("/");
    const campo = screen.getByRole("searchbox");
    expect(campo).toHaveFocus();
    expect(campo).toHaveValue("");
    for (const [termo, achado] of [["relacoes", "Relações exteriores"], ["perez", "Documento b"], ["1988", "Documento c"]]) {
      fireEvent.change(campo, { target: { value: termo } });
      expect(documentos()).toHaveLength(1);
      expect(within(documentos()[0]).getByRole("link", { name: achado })).toBeInTheDocument();
    }
  });

  it("acervo maior que a lista: diz de quantos ela é", async () => {
    servidor({ lista: muitos, total: 1500 });
    abrir("/app/base-cientifica");
    expect(await screen.findByRole("heading", { level: 2 })).toHaveTextContent("34 documentos entre os 34 mais recentes de 1.500");
  });

  it("base vazia leva a enviar o primeiro documento", async () => {
    servidor();
    abrir("/app/base-cientifica");
    expect(await screen.findByText("A base ainda está vazia")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Enviar o primeiro documento" })).toHaveAttribute("href", ROTAS.acervo);
  });
});

describe("o texto de um documento", () => {
  const CITACAO = "a China comprou 73% da soja";
  const tres = [pagina(1, "Primeira página."), pagina(2, "Em 2025, a China comprou\n73% da soja brasileira.\n\nOutro parágrafo."), pagina(3, "", { has_text: false })];

  it("o link da citação abre a página com o trecho marcado; ao sair dela a marca some, ao voltar ela volta", async () => {
    const u = userEvent.setup();
    servidor({ paginas: tres });
    const { container } = abrir(ROTAS.trechoDaFonte("d1", 2, CITACAO));
    await waitFor(() => expect(container.querySelector("mark")).not.toBeNull());
    // a quebra de linha do PDF não atrapalha
    expect(container.querySelector("mark")).toHaveTextContent(CITACAO);
    await u.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(await screen.findByText(/Esta página não tem texto para ler/)).toBeInTheDocument();
    expect(container.querySelector("mark")).toBeNull();
    expect(endereco()).toBe("/app/base-cientifica/d1?p=3");
    await u.click(screen.getByRole("button", { name: "Página anterior" }));
    await waitFor(() => expect(container.querySelector("mark")).toHaveTextContent(CITACAO));
    expect(endereco()).toContain("trecho=");
  });

  it("vai de uma página à outra pelo número e pelas setas, dentro do que existe", async () => {
    const u = userEvent.setup();
    servidor({ paginas: tres });
    abrir("/app/base-cientifica/d1");
    const campo = await screen.findByRole("textbox", { name: "Página" });
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
    await u.clear(campo);
    await u.type(campo, "99{Enter}");
    expect(endereco()).toBe("/app/base-cientifica/d1?p=3");
    expect(campo).toHaveValue("3");
    // a seta no campo mexe no cursor, não na página
    await u.keyboard("{ArrowLeft}");
    expect(endereco()).toBe("/app/base-cientifica/d1?p=3");
    campo.blur();
    await u.keyboard("{ArrowLeft}");
    expect(endereco()).toBe("/app/base-cientifica/d1?p=2");
  });

  it("o texto como saiu do arquivo só é pedido quando a pessoa abre a conferência", async () => {
    servidor({ paginas: tres });
    const { container } = abrir("/app/base-cientifica/d1");
    await screen.findByText("Primeira página.");
    const bruto = () => pedidos.filter((p) => p.includes("include_raw"));
    expect(bruto()).toHaveLength(0);
    const conferir = screen.getByText("Conferir a extração desta página").closest("details")!;
    conferir.open = true;
    fireEvent(conferir, new Event("toggle"));
    expect(await screen.findByText("BRUTO Primeira página.")).toBeInTheDocument();
    expect(bruto()).toHaveLength(1);
    expect(container.querySelector(".bc-texto")).toHaveTextContent("Primeira página.");
  });

  it("EPUB, HTML e texto têm partes, e não páginas; com uma só, a barra não aparece", async () => {
    servidor({ doc: detalhe({ mime_type: "application/epub+zip" }), paginas: tres });
    const { unmount } = abrir("/app/base-cientifica/d1");
    expect(await screen.findByRole("textbox", { name: "Parte" })).toBeInTheDocument();
    unmount();
    servidor({ doc: detalhe({ mime_type: "text/plain", page_count: 1 }), paginas: tres.slice(0, 1) });
    abrir("/app/base-cientifica/d1");
    await screen.findByText("Primeira página.");
    expect(screen.queryByRole("navigation", { name: "Páginas do documento" })).toBeNull();
  });

  it("documento escaneado: diz que não dá para citar e não abre o leitor", async () => {
    servidor({ doc: detalhe({ text_extractable: false }) });
    abrir("/app/base-cientifica/d1");
    expect(await screen.findByText("Este documento não tem texto para ler")).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Texto do documento" })).toBeNull();
  });

  it("documento removido: leva de volta à base", async () => {
    servidor({ status: 404 });
    abrir("/app/base-cientifica/sumiu");
    expect(await screen.findByRole("heading", { level: 1, name: "Documento não encontrado" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a Base de conhecimento" })).toHaveAttribute("href", ROTAS.base);
  });
});

describe("a ficha e a remoção", () => {
  it("de onde veio cada dado, em uma frase por origem", () => {
    expect(origemDosDados(detalhe())).toEqual([
      "Informado no envio: ano.",
      "Lido no arquivo: título e autoria.",
      "Deduzido do texto: idioma.",
      "Não identificado: periódico, editora, instituição, DOI e endereço.",
    ]);
    // EPUB, HTML, MD e TXT: a origem é o formato, e o dado também saiu do arquivo
    expect(origemDosDados(detalhe({ metadata_sources: { title: "epub", authors: "html", language: "md" } }))).toContain("Lido no arquivo: título, autoria e idioma.");
  });

  it("avisos da extração em palavras", () => {
    expect(avisoLegivel("pages_without_text: 3")).toBe("Sem texto para ler: a página 3.");
    expect(avisoLegivel("pages_with_errors: 2, 5")).toBe("Não deu para tirar o texto: 2 páginas (2, 5).");
    expect(avisoLegivel(`pages_without_text: ${Array.from({ length: 15 }, (_, i) => i + 1).join(", ")}`)).toBe("Sem texto para ler: 15 páginas (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12…).");
    expect(avisoLegivel("outro aviso")).toBe("outro aviso");
  });

  it("na Base a página é só de leitura: sem remover, e os dados técnicos fechados", async () => {
    servidor({ paginas: [pagina(1, "Texto.")] });
    abrir("/app/base-cientifica/d1");
    await screen.findByText("Texto.");
    expect(screen.queryByRole("button", { name: /Remover do acervo/ })).toBeNull();
    expect(screen.getByText("Dados técnicos").closest("details")).not.toHaveAttribute("open");
  });

  it("na gestão, remover pede confirmação, apaga no servidor e volta ao acervo", async () => {
    const u = userEvent.setup();
    servidor({ paginas: [pagina(1, "Texto.")] });
    abrir("/app/configuracoes/acervo/d1");
    await u.click(await screen.findByRole("button", { name: "Remover do acervo" }));
    expect(screen.getByText("Apaga o registro, o texto e o arquivo, sem volta.")).toBeInTheDocument();
    // o foco começa em Cancelar: um Enter por engano não apaga
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(pedidos.some((p) => p.startsWith("DELETE"))).toBe(false);
    await u.click(screen.getByRole("button", { name: "Remover de vez" }));
    expect(await screen.findByText("gestão do acervo")).toBeInTheDocument();
    expect(pedidos.some((p) => p.startsWith("DELETE") && p.endsWith("/documents/d1"))).toBe(true);
  });
});

describe("o texto para ler (utils/paragrafos)", () => {
  it("junta as linhas que o papel quebrou e separa os parágrafos, sem mudar nenhuma letra", () => {
    const bruto = "A soja brasileira ganhou espaço no\nmercado chinês ao longo da década e\nhoje domina.\n\nO segundo parágrafo começa aqui e\ncontinua na outra linha.";
    expect(paragrafos(bruto)).toEqual(["A soja brasileira ganhou espaço no mercado chinês ao longo da década e hoje domina.", "O segundo parágrafo começa aqui e continua na outra linha."]);
    expect(paragrafos(bruto).join("").replace(/\s/g, "")).toBe(bruto.replace(/\s/g, ""));
  });

  it("não gruda itens de lista, número de página nem nota de rodapé; o hífen do fim da linha fica", () => {
    expect(paragrafos("• primeiro item da lista de compras\n• segundo item da lista de compras")).toHaveLength(2);
    expect(paragrafos("12\nO texto da página começa depois do número dela.")).toHaveLength(2);
    expect(paragrafos("A frase terminou bem aqui nesta linha.\n2 A pesquisa ouviu mil pessoas no ano.")).toHaveLength(2);
    expect(paragrafos("guarda-\nchuva")).toEqual(["guarda-chuva"]);
    expect(paragrafos("")).toEqual([]);
  });

  it("acha o trecho mesmo quando ele passa de um parágrafo para o outro", () => {
    const lista = ["Fim da primeira.", "Começo da segunda."];
    expect(acharTrecho(lista, "primeira.\nComeço")).toEqual([
      [7, 16],
      [0, 6],
    ]);
    expect(acharTrecho(lista, "não está aqui")).toEqual([null, null]);
    expect(acharTrecho(lista, "")).toEqual([null, null]);
    expect(acharTrecho(lista, undefined)).toEqual([null, null]);
  });
});

describe("o link de uma fonte citada", () => {
  const link = (fonte: Parameters<typeof LinkDaFonte>[0]["fonte"], trecho?: string) =>
    render(
      <MemoryRouter>
        <LinkDaFonte fonte={fonte} trecho={trecho}>
          Conab
        </LinkDaFonte>
      </MemoryRouter>,
    );

  it("documento da base: abre na página da citação, com o trecho no endereço, em outra aba", () => {
    link({ documento: "a b", pagina: 7, url: "https://exemplo.org" }, "uma citação");
    const a = screen.getByRole("link", { name: "Conab (abre em nova aba)" });
    expect(a).toHaveAttribute("href", `/app/base-cientifica/a%20b?p=7&trecho=${new URLSearchParams({ t: "uma citação" }).toString().slice(2)}`);
    expect(a).toHaveAttribute("target", "_blank");
  });

  it("fonte da internet abre lá fora; sem endereço, fica o texto", () => {
    const { unmount } = link({ url: "https://exemplo.org/x" });
    expect(screen.getByRole("link", { name: /Conab/ })).toHaveAttribute("href", "https://exemplo.org/x");
    unmount();
    link({});
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Conab")).toBeInTheDocument();
  });

  it("citação longa: o endereço leva só o começo, cortado entre palavras", () => {
    const longa = "palavra ".repeat(80).trim();
    const trecho = new URLSearchParams(ROTAS.trechoDaFonte("x", null, longa).split("?")[1]).get("trecho")!;
    expect(trecho.length).toBeLessThanOrEqual(300);
    expect(longa.startsWith(`${trecho} `)).toBe(true);
    expect(ROTAS.trechoDaFonte("x")).toBe("/app/base-cientifica/x");
  });
});
