import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BuscaNosTextos } from "../components/research/base-cientifica/BuscaNosTextos";
import { CabecalhoDePagina } from "../components/layout/CabecalhoDePagina";
import { situacaoDoDocumento } from "../components/research/base-cientifica/documento";
import { rolarAte } from "../utils/movimento";

afterEach(() => vi.unstubAllGlobals());

describe("situação da fonte", () => {
  it("só aparece quando algo impede a Iris de ler e citar o documento", () => {
    expect(situacaoDoDocumento({ status: "completed", text_extractable: true })).toBeNull();
    expect(situacaoDoDocumento({ status: "completed", text_extractable: false })).toEqual({ tom: "atencao", texto: "Sem texto para ler, provavelmente escaneado" });
    expect(situacaoDoDocumento({ status: "completed", text_extractable: true, review_status: "quarentena" })).toEqual({ tom: "atencao", texto: "Em quarentena até a licença ser confirmada" });
    expect(situacaoDoDocumento({ status: "failed", text_extractable: false })).toEqual({ tom: "erro", texto: "O processamento falhou" });
    expect(situacaoDoDocumento({ status: "pending", text_extractable: null })?.texto).toBe("Na fila para processar");
  });
});

describe("rolagem da análise", () => {
  it("rola a área da análise e não a página", () => {
    document.body.innerHTML = '<div data-rolagem-analise><p id="x"></p></div>';
    const area = document.querySelector<HTMLElement>("[data-rolagem-analise]")!;
    const x = document.getElementById("x")!;
    area.scrollTo = vi.fn() as never;
    x.scrollIntoView = vi.fn();
    x.getBoundingClientRect = () => ({ top: 500, height: 20 }) as DOMRect;
    rolarAte(x, { suave: false });
    expect(area.scrollTo).toHaveBeenCalledWith({ top: 484, behavior: "auto" });
    expect(x.scrollIntoView).not.toHaveBeenCalled();
    document.body.innerHTML = "";
  });
});

it("o cabeçalho não repete o título no rótulo", () => {
  render(<CabecalhoDePagina rotulo="Mapa" titulo="Mapa" />);
  expect(screen.getAllByText("Mapa")).toHaveLength(1);
});

describe("busca dentro dos textos", () => {
  const abrir = (consulta: string) => render(<MemoryRouter><BuscaNosTextos consulta={consulta} /></MemoryRouter>);
  const item = { chunk_id: 1, fonte_id: "abc", tipo: "pdf", texto: "Trecho literal.", titulo: "Relatório", veiculo: "x", url: null, pagina: 7 };

  it("espera a pessoa parar de escrever, faz um pedido só com o termo final e leva à página do trecho, com ele marcado", async () => {
    const pedir = vi.fn(async () => new Response(JSON.stringify({ evidencia_suficiente: true, fontes_distintas: 1, itens: [item] })));
    vi.stubGlobal("fetch", pedir);
    const { rerender } = abrir("cessar");
    rerender(<MemoryRouter><BuscaNosTextos consulta="cessar-fogo" /></MemoryRouter>);
    expect(pedir).not.toHaveBeenCalled();
    expect(await screen.findByRole("link", { name: "Relatório" }, { timeout: 2000 })).toHaveAttribute("href", "/app/base-cientifica/abc?p=7&trecho=Trecho+literal.");
    expect(String((pedir.mock.calls[0] as unknown[])[0])).toContain("/search?q=cessar-fogo");
    expect(pedir).toHaveBeenCalledTimes(1);
    // outro termo: o resultado antigo sai na hora, sem parecer deste
    rerender(<MemoryRouter><BuscaNosTextos consulta="tarifas" /></MemoryRouter>);
    expect(screen.queryByRole("link", { name: "Relatório" })).toBeNull();
    // sem termo (ou curto demais), a seção não existe
    rerender(<MemoryRouter><BuscaNosTextos consulta="ta" /></MemoryRouter>);
    expect(screen.queryByText("Dentro dos textos")).toBeNull();
  });

  it("não cria link para um endereço que não seja http", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ evidencia_suficiente: true, fontes_distintas: 1, itens: [{ ...item, tipo: "noticia", url: "javascript:alert(1)" }] })));
    abrir("sudão");
    await waitFor(() => expect(screen.getByText("Relatório")).toBeInTheDocument(), { timeout: 2000 });
    expect(screen.queryByRole("link")).toBeNull();
  });
});
