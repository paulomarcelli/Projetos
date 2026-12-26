import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HashRouter, MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { hashDaPrevia } from "../app/entrada";
import { LinkDeSalto } from "../components/common/LinkDeSalto";

describe("prévia publicada com HashRouter (M1)", () => {
  it("os endereços antigos da prévia viram rotas em hash", () => {
    expect(hashDaPrevia("#investigacao")).toBe("#/app/investigacoes/exemplo-flavio-2026");
    expect(hashDaPrevia("#cenario-a")).toBe("#/app/investigacoes/exemplo-flavio-2026/cenarios/A");
    expect(hashDaPrevia("#CENARIO-C")).toBe("#/app/investigacoes/exemplo-flavio-2026/cenarios/C");
    expect(hashDaPrevia("#relacoes")).toBe("#/app/relacoes");
    expect(hashDaPrevia("#app")).toBe("#/app");
  });

  it("hash já no formato novo, vazio ou desconhecido fica como está", () => {
    expect(hashDaPrevia("#/entrar")).toBeNull();
    expect(hashDaPrevia("#/app/investigacoes/x?parada=futuros")).toBeNull();
    expect(hashDaPrevia("")).toBeNull();
    expect(hashDaPrevia("#")).toBeNull();
    // um hash solto qualquer (ex.: âncora antiga) leva à landing, em vez de virar rota que não existe
    expect(hashDaPrevia("#conteudo")).toBe("#/");
  });
});

function Onde() {
  const l = useLocation();
  return <span data-testid="onde">{l.pathname + l.hash}</span>;
}

describe("link de salto (pular para o conteúdo, âncoras da landing)", () => {
  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  it("leva o foco ao alvo sem trocar a rota, mesmo com HashRouter", async () => {
    window.location.hash = "#/app";
    render(
      <HashRouter>
        <LinkDeSalto alvo="conteudo">Pular para o conteúdo</LinkDeSalto>
        <main id="conteudo">Conteúdo</main>
        <Onde />
      </HashRouter>,
    );
    expect(screen.getByTestId("onde")).toHaveTextContent("/app");
    await userEvent.click(screen.getByRole("link", { name: "Pular para o conteúdo" }));
    expect(screen.getByTestId("onde")).toHaveTextContent(/^\/app$/);
    expect(window.location.hash).toBe("#/app");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("funciona também fora do HashRouter", async () => {
    render(
      <MemoryRouter>
        <LinkDeSalto alvo="recursos">Recursos</LinkDeSalto>
        <section id="recursos" aria-label="Recursos" />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole("link", { name: "Recursos" }));
    expect(screen.getByRole("region", { name: "Recursos" })).toHaveFocus();
  });
});

describe("título da aba por rota (M2)", () => {
  it("cada tela tem o seu título no formato <Tela> · Iris", async () => {
    const { tituloDaRota } = await import("../utils/tituloDaPagina");
    expect(tituloDaRota("/")).toBe("Iris · Análise prospectiva em Relações Internacionais");
    expect(tituloDaRota("/entrar")).toBe("Entrar · Iris");
    expect(tituloDaRota("/criar-conta")).toBe("Criar conta · Iris");
    expect(tituloDaRota("/recuperar-senha")).toBe("Recuperar a senha · Iris");
    expect(tituloDaRota("/redefinir-senha")).toBe("Redefinir a senha · Iris");
    expect(tituloDaRota("/app")).toBe("Nova investigação · Iris");
    expect(tituloDaRota("/app/investigacoes")).toBe("Minhas investigações · Iris");
    expect(tituloDaRota("/app/investigacoes/x")).toBe("Investigação · Iris");
    expect(tituloDaRota("/app/investigacoes/x/cenarios/A")).toBe("Cenário · Iris");
    expect(tituloDaRota("/app/relacoes")).toBe("Mapa de relações · Iris");
    expect(tituloDaRota("/app/base-cientifica")).toBe("Base de conhecimento · Iris");
    expect(tituloDaRota("/app/configuracoes/acervo")).toBe("Gestão do acervo · Iris");
    expect(tituloDaRota("/app/nao-existe")).toBe("Página não encontrada · Iris");
  });

  it("a página pode trocar pelo título do conteúdo (a pergunta da análise)", async () => {
    const { TituloDaRota, useTituloDaPagina } = await import("../utils/tituloDaPagina");
    function Analise() {
      useTituloDaPagina("A pergunta da análise");
      return null;
    }
    render(
      <MemoryRouter initialEntries={["/app/investigacoes/x"]}>
        <TituloDaRota />
        <Analise />
      </MemoryRouter>,
    );
    expect(document.title).toBe("A pergunta da análise · Iris");
  });
});

describe("index.html: compartilhamento e busca (M3, B8)", () => {
  it("tem Open Graph, cartão do X, canonical e título descritivo", async () => {
    const fs = await import("node:fs");
    const html = fs.readFileSync(`${process.cwd()}/index.html`, "utf8");
    const meta = (atributo: string, nome: string) => new RegExp(`<meta ${atributo}="${nome}" content="([^"]+)"`).exec(html)?.[1];
    expect(meta("property", "og:image")).toBe("https://paulomarcelli.github.io/Projetos/Projetos/Iris/og-iris.png");
    expect(meta("property", "og:image:width")).toBe("1200");
    expect(meta("property", "og:image:height")).toBe("630");
    expect(meta("property", "og:image:alt")).toBe("Iris: entenda o presente, explore os futuros.");
    expect(meta("property", "og:url")).toBe("https://paulomarcelli.github.io/Projetos/Projetos/Iris/");
    expect(meta("property", "og:locale")).toBe("pt_BR");
    expect(meta("name", "twitter:card")).toBe("summary_large_image");
    expect(html).toContain('<link rel="canonical" href="https://paulomarcelli.github.io/Projetos/Projetos/Iris/" />');
    expect(html).toContain("<title>Iris · Análise prospectiva em Relações Internacionais</title>");
    expect(html).not.toContain("R.I.");
    expect(meta("name", "description")!.length).toBeLessThanOrEqual(160);
    expect(fs.existsSync(`${process.cwd()}/public/og-iris.png`)).toBe(true);
  });

  it("a barra do navegador tem a cor da página, no tema escolhido", async () => {
    const fs = await import("node:fs");
    const { escolherTema } = await import("../store/preferencias");
    const html = fs.readFileSync(`${process.cwd()}/index.html`, "utf8");
    const css = fs.readFileSync(`${process.cwd()}/src/styles/v4.css`, "utf8");
    const fundos = [...css.matchAll(/--color-v3-fundo: (#[0-9a-f]{6});/g)].map((m) => m[1]);
    const [escuro, claro] = fundos;
    // o valor escrito no HTML, na folha de estilo e no script é o mesmo
    expect(/<meta name="theme-color" content="([^"]+)"/.exec(html)?.[1]).toBe(escuro);
    expect(html).toContain(`.content = "${claro}"`);
    expect(css).toMatch(new RegExp(`body:has\\(\\.iris-v3\\) \\{\\s*background: ${escuro}`));
    const barra = document.createElement("meta");
    barra.name = "theme-color";
    document.head.append(barra);
    escolherTema("claro");
    expect(barra.content).toBe(claro);
    escolherTema("escuro");
    expect(barra.content).toBe(escuro);
    barra.remove();
  });
});
