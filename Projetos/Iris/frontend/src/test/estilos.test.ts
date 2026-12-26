/**
 * As folhas de estilo lidas como texto: o que o navegador de teste (jsdom, sem CSS) não mostra. Cada cor tem uma definição
 * só por tema, as duas listas são iguais, o texto tem contraste nas quatro superfícies e nenhuma tela usa a paleta antiga.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(__dirname, "..");
const ler = (f: string) => fs.readFileSync(path.join(SRC, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const arquivos = (ext: RegExp, pasta = SRC): string[] =>
  fs.readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(pasta, e.name);
    return e.isDirectory() ? (e.name === "test" ? [] : arquivos(ext, p)) : ext.test(e.name) ? [path.relative(SRC, p)] : [];
  });

const tokens = ler("styles/tokens.css");
/** O miolo do primeiro bloco que começa com esse seletor. */
const bloco = (abre: string) => tokens.slice(tokens.indexOf(abre) + abre.length).split("}")[0];
const cores = (texto: string) => [...texto.matchAll(/--color-v3-([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()] as const);
const TEMAS = { escuro: cores(bloco("@theme static {")), claro: cores(bloco(':root[data-tema="claro"] {')) };

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe("as cores da Iris", () => {
  it("cada cor é definida uma vez em cada tema, e as duas listas têm os mesmos nomes", () => {
    const nomes = Object.values(TEMAS).map((t) => t.map(([n]) => n));
    for (const n of nomes) expect(n.length).toBe(new Set(n).size);
    expect(nomes[0].length).toBeGreaterThan(25);
    expect([...nomes[1]].sort()).toEqual([...nomes[0]].sort());
  });

  it("nenhuma outra folha define uma cor", () => {
    const fora = arquivos(/\.css$/).filter((f) => f !== "styles/tokens.css" && /--color-v3-[a-z0-9-]+\s*:/.test(ler(f)));
    expect(fora).toEqual([]);
  });

  it.each(Object.entries(TEMAS))("no %s, todo texto tem contraste de 4,5 nas quatro superfícies, e a borda dos campos, de 3", (_, lista) => {
    const c = Object.fromEntries(lista);
    const fracos: string[] = [];
    const mede = (texto: string, fundo: string, minimo: number) => {
      const v = contraste(c[texto], c[fundo]);
      if (v < minimo) fracos.push(`${texto} sobre ${fundo}: ${v.toFixed(2)}`);
    };
    const superficies = ["fundo", "superficie", "elevada", "recuo"];
    for (const t of ["texto", "texto-2", "texto-3", "acao", "atencao", "erro", "sucesso", "vinho", "cenario-a", "cenario-b", "cenario-c"]) for (const f of superficies) mede(t, f, 4.5);
    for (const t of ["acao", "atencao", "erro", "sucesso", "cenario-a", "cenario-b", "cenario-c"]) mede(t, `${t}-suave`, 4.5);
    for (const f of ["primario", "primario-hover"]) mede("sobre-primario", f, 4.5);
    for (const f of ["fundo", "superficie", "elevada"]) mede("linha-campo", f, 3);
    expect(fracos).toEqual([]);
  });

  it("a classe da sombra lê a variável do tema, em vez de guardar a do escuro", () => {
    for (const s of ["cartao", "elevada"]) {
      expect(tokens).toContain(`--shadow-v3-${s}: var(--shadow-v3-${s});`);
      expect(bloco("@theme static {")).not.toContain(`--shadow-v3-${s}`);
    }
  });

  it("nenhuma tela usa a paleta antiga", () => {
    const antigas = [...ler("styles/variaveis.css").matchAll(/--color-([a-z0-9-]+):/g)].map((m) => m[1]);
    expect(antigas).toContain("abismo");
    const nome = [...new Set(antigas)].sort((a, b) => b.length - a.length).join("|");
    const usa = new RegExp(`\\b(?:bg|text|border|ring|fill|stroke|outline|from|via|to|divide|accent|decoration|placeholder)-(?:${nome})(?![a-z0-9-])|var\\(--color-(?:${nome})\\)`);
    // o desenho antigo da marca espera a logo nova (Marca.tsx)
    const telas = arquivos(/\.(tsx?|css)$/).filter((f) => !/^(styles\/variaveis\.css|dev\/|components\/common\/Marca\.tsx)/.test(f));
    expect(telas.filter((f) => usa.test(ler(f))).map((f) => `${f}: ${usa.exec(ler(f))![0]}`)).toEqual([]);
  });
});

describe("as folhas de estilo", () => {
  it("toda folha é importada por alguém", () => {
    const codigo = arquivos(/\.(tsx?|css)$/).map((f) => fs.readFileSync(path.join(SRC, f), "utf8")).join("\n");
    const soltas = arquivos(/\.css$/).filter((f) => !new RegExp(`import\\s+["'][^"']*${path.basename(f).replace(/\./g, "\\.")}["']`).test(codigo));
    expect(soltas).toEqual([]);
  });

  it("o movimento reduzido vale para a página inteira, avisos inclusive", () => {
    const geral = ler("styles/globais.css");
    expect(geral).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\*,/);
    expect(geral).toContain(':root[data-movimento="reduzido"] *,');
  });
});
