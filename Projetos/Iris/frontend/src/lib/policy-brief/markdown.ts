/**
 * O policy brief em Markdown, para o grupo editar (Google Docs, Word e Obsidian abrem .md). Os campos pendentes viram
 * `_[A preencher pelo grupo: dica]_`, fáceis de achar com a busca do editor.
 */
import { comPonto } from "./abnt";
import { A_PREENCHER, ehPendente, type FormatoDoBrief, type Item, type ListaOuPendente, type Pendente, type PolicyBrief } from "./tipos";

/** Escapa só o que quebraria a leitura do Markdown no início da linha ou em ênfase. */
const md = (s: string) => s.replace(/([*_`\\])/g, "\\$1").replace(/^([#>+-]|\d+\.)(\s)/, "\\$1$2");
const vazio = (p: Pendente) => `_[${A_PREENCHER}: ${p.dica}]_`;
const campo = (x: string | Pendente) => (ehPendente(x) ? vazio(x) : md(x));
const itens = (l: ListaOuPendente) => (ehPendente(l) ? vazio(l) : (l as Item[]).map((i) => (i.titulo ? `- **${md(comPonto(i.titulo))}** ${md(i.texto)}` : `- ${md(i.texto)}`)).join("\n"));
const paragrafos = (x: string[] | Pendente) => (ehPendente(x) ? vazio(x) : x.map((t) => md(t).replace(/\n/g, "  \n")).join("\n\n"));

const bloco = (titulo: string, corpo: string) => `### ${titulo}\n\n${corpo}`;
const NOTA_TEORIA = "_Interpretações da Iris para comparar lentes, sem revisão de especialista. Nenhuma substitui a leitura das obras._";
const NOTA_CURINGA = "_Um acontecimento pouco provável que mudaria tudo. É hipótese._";
const paraLer = (b: PolicyBrief) => `Para ler (não são fontes desta análise): ${b.paraLer.map(md).join(" ")}`;
const leituras = (b: PolicyBrief) => `${NOTA_TEORIA}\n\n${itens(b.leituras)}\n\n${paraLer(b)}`;

function capa(b: PolicyBrief, formato: FormatoDoBrief): string[] {
  const c = b.capa;
  const politica = formato === "politica";
  return [
    `# ${md(c.titulo)}`,
    [
      "**Policy brief**",
      politica ? `**Destinatário:** ${campo(c.destinatario)}` : "",
      politica ? `**Grupo:** ${campo(c.autoria)}` : "",
      c.natureza ? `**Natureza:** ${md(c.natureza)}` : "",
      `**Tema:** ${campo(c.tema)}`,
      `**Região:** ${campo(c.regiao)}`,
      `**Atores:** ${campo(c.atores)}`,
      `**Horizonte temporal:** ${campo(c.horizonte)}`,
      `**Data:** ${md(c.data)}`,
      politica ? "" : `**Autoria:** ${campo(c.autoria)}`,
      c.parceria ? `**Em parceria com:** ${md(c.parceria)}` : "",
      `_${md(c.origem)}._`,
    ]
      .filter(Boolean)
      .join("  \n"),
  ];
}

function corpoDeCenarios(b: PolicyBrief): string[] {
  const cen = ["## Contrafactuais (cenários)", "_A: continuidade · B: transformação · C: ruptura. A plausibilidade vai em palavras, nunca em número._"];
  for (const x of b.cenarios) {
    cen.push(`### Cenário ${x.id} · ${x.arquetipo}${x.nome ? `: ${md(x.nome)}` : ""}`);
    cen.push(`**Narrativa**\n\n${paragrafos(x.narrativa)}`);
    if (x.premissaChave) cen.push(`**Premissa-chave:** ${md(x.premissaChave)}`);
    cen.push(`**Sinais a observar**\n\n${itens(x.sinais)}`);
    cen.push(`**Implicações**\n\n${itens(x.implicacoes)}`);
    cen.push(`**Plausibilidade (em palavras):** ${campo(x.plausibilidade)}`);
  }
  if (b.foraDosCenarios.length) cen.push(bloco("Fora dos três cenários", `${NOTA_CURINGA}\n\n${itens(b.foraDosCenarios)}`));
  return [
    `## Sumário executivo\n\n${paragrafos(b.sumario)}`,
    [
      "## Análise de conjuntura",
      "### Recorte definido pelo grupo",
      [
        `- **Região ou recorte espacial:** ${campo(b.contexto.recorte.regiao)}`,
        `- **Horizonte temporal:** ${campo(b.contexto.recorte.horizonte)}`,
        `- **Atores principais:** ${campo(b.contexto.recorte.atores)}`,
      ].join("\n"),
      bloco("Forças e tendências", itens(b.contexto.forcas)),
      bloco("Incertezas críticas", itens(b.contexto.incertezas)),
      b.precedentes.length ? bloco("Precedentes históricos", itens(b.precedentes)) : "",
      b.leituras.length ? bloco("Leituras teóricas", leituras(b)) : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
    `## Atores\n\n${itens(b.contexto.atores)}`,
    cen.join("\n\n"),
    [
      "## Implicações e recomendações",
      bloco("Implicações", [b.notaDasImplicacoes && `_${b.notaDasImplicacoes}_`, itens(b.implicacoes)].filter(Boolean).join("\n\n")),
      b.opcoesTestadas.length ? bloco("Opções postas à prova nos cenários", itens(b.opcoesTestadas)) : "",
      bloco("Recomendações", itens(b.recomendacoes)),
    ]
      .filter(Boolean)
      .join("\n\n"),
  ];
}

/** As oito seções; a última (Referências) é comum aos dois formatos. */
function corpoDePolitica(b: PolicyBrief): string[] {
  const p = b.politica;
  return [
    `## 1. Resumo executivo\n\n${paragrafos(b.sumario)}`,
    ["## 2. Introdução", paragrafos(p.introducao), bloco("A quem se dirige e o que propõe", paragrafos(p.objetivo))].join("\n\n"),
    [
      "## 3. Declaração do problema",
      paragrafos(p.problema),
      bloco("Causas centrais", itens(p.causas)),
      bloco("Forças em jogo", itens(b.contexto.forcas)),
      b.precedentes.length ? bloco("Precedentes históricos", itens(b.precedentes)) : "",
      bloco("A teoria que explica o problema", paragrafos(p.teoria)),
      b.leituras.length ? bloco("Leituras teóricas para comparar", leituras(b)) : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
    [
      "## 4. Opções de política",
      bloco("Os futuros em que as opções são testadas", itens(p.futuros)),
      p.notaDasOpcoes ? `_${md(p.notaDasOpcoes)}_` : "",
      ...p.opcoes.map((o) =>
        bloco(md(o.rotulo), [paragrafos(ehPendente(o.descricao) ? o.descricao : [o.descricao]), `**Vantagens**\n\n${itens(o.vantagens)}`, `**Desvantagens e impactos**\n\n${itens(o.desvantagens)}`, `**Nos cenários A, B e C**\n\n${itens(o.nosCenarios)}`].join("\n\n")),
      ),
    ]
      .filter(Boolean)
      .join("\n\n"),
    `## 5. Recomendações\n\n${itens(b.recomendacoes)}`,
    ["## 6. Estratégia de implementação", bloco("Etapas, responsáveis e metas", itens(p.etapas)), bloco("Barreiras", itens(p.barreiras)), bloco("O que acompanhar", itens(p.acompanhamento))].join("\n\n"),
    `## 7. Conclusão\n\n${paragrafos(p.conclusao)}`,
  ];
}

export function briefParaMarkdown(b: PolicyBrief, formato: FormatoDoBrief = "cenarios"): string {
  const partes = [...capa(b, formato), ...(formato === "politica" ? corpoDePolitica(b) : corpoDeCenarios(b))];

  const refs = b.referencias.length
    ? b.referencias.map((r) => `${md(r.antes)}${r.destaque && `**${md(r.destaque)}**`}${md(r.depois)}`).join("\n\n")
    : vazio({ pendente: true, dica: "a análise não trouxe fontes; liste as referências do grupo em ABNT" });
  partes.push(`## ${formato === "politica" ? "8. Referências" : "Fundamentos e referências"}\n\n_Referências no formato da ABNT (NBR 6023), com os dados que a análise guarda. Confira cada uma e complete a data de acesso._\n\n${refs}`);

  const a = b.anexo;
  partes.push(
    [
      "## Anexo: uso de IA e fontes",
      a.declaracao.map(md).join("\n\n"),
      a.metodos.length ? `### Métodos aplicados pela Iris\n\n${a.metodos.map((m) => `- **${md(m.titulo)}.** ${md(m.texto)}`).join("\n")}` : "",
      a.conferencias.length ? `### O que a Iris conferiu nos cenários\n\n${a.conferencias.map((c) => `- ${md(c)}`).join("\n")}` : "",
      a.limitacoes.length ? `### Limitações declaradas\n\n${a.limitacoes.map((l) => `- ${md(l)}`).join("\n")}` : "",
      `### Fontes usadas pela análise\n\n${a.fontes.length ? a.fontes.map((f) => `- ${md(f.titulo)}${f.veiculo && ` (${md(f.veiculo)})`}: ${md(f.conferencia)}`).join("\n") : "_Nenhuma fonte na análise._"}`,
      `### O que o grupo validou\n\n${a.validacao.map((v) => `**${md(v.pergunta)}**\n\n${campo(v.campo)}`).join("\n\n")}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  );

  return `${partes.join("\n\n")}\n`;
}
