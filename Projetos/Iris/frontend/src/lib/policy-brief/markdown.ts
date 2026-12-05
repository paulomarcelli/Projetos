/**
 * O policy brief em Markdown, para o grupo editar (Google Docs, Word e Obsidian abrem .md). Os campos pendentes viram
 * `_[A preencher pelo grupo: dica]_`, fáceis de achar com a busca do editor.
 */
import { A_PREENCHER, ehPendente, type Item, type ListaOuPendente, type Pendente, type PolicyBrief } from "./tipos";

/** Escapa só o que quebraria a leitura do Markdown no início da linha ou em ênfase. */
const md = (s: string) => s.replace(/([*_`\\])/g, "\\$1").replace(/^([#>+-]|\d+\.)(\s)/, "\\$1$2");
const vazio = (p: Pendente) => `_[${A_PREENCHER}: ${p.dica}]_`;
const campo = (x: string | Pendente) => (ehPendente(x) ? vazio(x) : md(x));
const itens = (l: ListaOuPendente) => (ehPendente(l) ? vazio(l) : (l as Item[]).map((i) => (i.titulo ? `- **${md(i.titulo)}.** ${md(i.texto)}` : `- ${md(i.texto)}`)).join("\n"));
const paragrafos = (x: string[] | Pendente) => (ehPendente(x) ? vazio(x) : x.map((t) => md(t).replace(/\n/g, "  \n")).join("\n\n"));

export function briefParaMarkdown(b: PolicyBrief): string {
  const c = b.capa;
  const partes: string[] = [];
  partes.push(`# ${md(c.titulo)}`);
  partes.push(
    [
      "**Policy brief**",
      c.natureza ? `**Natureza:** ${md(c.natureza)}` : "",
      `**Tema:** ${campo(c.tema)}`,
      `**Região:** ${campo(c.regiao)}`,
      `**Atores:** ${campo(c.atores)}`,
      `**Horizonte temporal:** ${campo(c.horizonte)}`,
      `**Data:** ${md(c.data)}`,
      `**Autoria:** ${campo(c.autoria)}`,
      c.parceria ? `**Em parceria com:** ${md(c.parceria)}` : "",
      `_${md(c.origem)}._`,
    ]
      .filter(Boolean)
      .join("  \n"),
  );

  partes.push(`## Sumário executivo\n\n${paragrafos(b.sumario)}`);

  partes.push(
    [
      "## Análise de conjuntura",
      "### Recorte definido pelo grupo",
      [
        `- **Região ou recorte espacial:** ${campo(b.contexto.recorte.regiao)}`,
        `- **Horizonte temporal:** ${campo(b.contexto.recorte.horizonte)}`,
        `- **Atores principais:** ${campo(b.contexto.recorte.atores)}`,
      ].join("\n"),
      "### Forças e tendências",
      itens(b.contexto.forcas),
      "### Incertezas críticas",
      itens(b.contexto.incertezas),
    ].join("\n\n"),
  );

  partes.push(`## Atores\n\n${itens(b.contexto.atores)}`);

  const cen = ["## Contrafactuais (cenários)", "_A: continuidade · B: transformação · C: ruptura. A plausibilidade vai em palavras, nunca em número._"];
  for (const x of b.cenarios) {
    cen.push(`### Cenário ${x.id} · ${x.arquetipo}${x.nome ? `: ${md(x.nome)}` : ""}`);
    cen.push(`**Narrativa**\n\n${paragrafos(x.narrativa)}`);
    cen.push(`**Sinais a observar**\n\n${itens(x.sinais)}`);
    cen.push(`**Implicações**\n\n${itens(x.implicacoes)}`);
    cen.push(`**Plausibilidade (em palavras):** ${campo(x.plausibilidade)}`);
  }
  partes.push(cen.join("\n\n"));

  partes.push(["## Implicações e recomendações", "### Implicações", itens(b.implicacoes), "### Recomendações", itens(b.recomendacoes)].join("\n\n"));

  const refs = b.referencias.length
    ? b.referencias.map((r) => `${md(r.antes)}**${md(r.destaque)}**${md(r.depois)}`).join("\n\n")
    : vazio({ pendente: true, dica: "a análise não trouxe fontes; liste as referências do grupo em ABNT" });
  partes.push(`## Fundamentos e referências\n\n_Referências no formato da ABNT (NBR 6023), com os dados que a análise guarda. Confira cada uma e complete a data de acesso._\n\n${refs}`);

  const a = b.anexo;
  partes.push(
    [
      "## Anexo: uso de IA e fontes",
      a.declaracao.map(md).join("\n\n"),
      a.metodos.length ? `### Métodos aplicados pela Iris\n\n${a.metodos.map((m) => `- **${md(m.titulo)}.** ${md(m.texto)}`).join("\n")}` : "",
      a.limitacoes.length ? `### Limitações declaradas\n\n${a.limitacoes.map((l) => `- ${md(l)}`).join("\n")}` : "",
      `### Fontes usadas pela análise\n\n${a.fontes.length ? a.fontes.map((f) => `- ${md(f.titulo)} (${md(f.veiculo)}): ${md(f.conferencia)}`).join("\n") : "_Nenhuma fonte na análise._"}`,
      `### O que o grupo validou\n\n${a.validacao.map((v) => `**${md(v.pergunta)}**\n\n${campo(v.campo)}`).join("\n\n")}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  );

  return `${partes.join("\n\n")}\n`;
}
