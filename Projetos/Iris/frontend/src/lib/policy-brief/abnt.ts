/**
 * Referências no estilo da ABNT (NBR 6023), do jeito possível com o que a Fonte da Iris guarda: autor (opcional),
 * título, veículo, data, URL. Não há local de publicação nem data de acesso no contrato, então:
 *   - o local fica de fora (a NBR aceita a omissão quando não se sabe; [S. l.] polui uma lista de notícias);
 *   - "Acesso em" fica para o grupo preencher, a não ser que a data venha em `acesso`. A data de acesso é a de quem
 *     conferiu a fonte, e quem entrega o trabalho é o grupo.
 * Destaque (negrito) no veículo, como em matéria de jornal ou revista. Funções puras.
 */
import type { Fonte } from "../../types/fonte";

const ACESSO_A_PREENCHER = "[a preencher pelo grupo]";

const MESES = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

/** "2026-03-14" → "14 mar. 2026"; "2026-10" → "out. 2026"; "2026" → "2026"; ilegível → "[s. d.]". */
export function dataAbnt(data: string): string {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(data.trim());
  if (!m) return "[s. d.]";
  const [, ano, mes, dia] = m;
  const mm = mes ? Number(mes) : 0;
  if (!mes || mm < 1 || mm > 12) return ano;
  const nomeMes = MESES[mm - 1];
  return dia ? `${Number(dia)} ${nomeMes} ${ano}` : `${nomeMes} ${ano}`;
}

function dataDeAcessoAbnt(d: Date): string {
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

/** A data de um instante (com hora) no fuso de quem lê; uma data sem hora fica como veio. */
export const dataDoInstanteAbnt = (iso: string) => (iso.includes("T") && !Number.isNaN(Date.parse(iso)) ? dataDeAcessoAbnt(new Date(iso)) : dataAbnt(iso));

/** Palavras que indicam autor institucional (entidade): o nome vai inteiro em maiúsculas. */
const ENTIDADE =
  /\b(tribunal|minist[ée]rio|secretaria|ag[êe]ncia|instituto|universidade|conselho|banco|organiza[çc][ãa]o|funda[çc][ãa]o|governo|senado|c[âa]mara|supremo|comiss[ãa]o|assembleia|congresso|presid[êe]ncia|departamento|escrit[óo]rio|centro|associa[çc][ãa]o|federa[çc][ãa]o|confedera[çc][ãa]o|uni[ãa]o|naç[õo]es|fundo|programa|observat[óo]rio|faculdade|escola|grupo|rede|comit[êe]|parlamento|reda[çc][ãa]o)\b/i;

const PARTICULAS = new Set(["filho", "filha", "júnior", "junior", "jr.", "neto", "neta", "sobrinho"]);

function pessoaAbnt(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].toLocaleUpperCase("pt-BR");
  // "Filho", "Júnior", "Neto" entram no sobrenome: "SILVA FILHO, João".
  let corte = partes.length - 1;
  if (PARTICULAS.has(partes[corte].toLocaleLowerCase("pt-BR")) && corte > 1) corte -= 1;
  const sobrenome = partes.slice(corte).join(" ").toLocaleUpperCase("pt-BR");
  return `${sobrenome}, ${partes.slice(0, corte).join(" ")}`;
}

/** "Ana Maria Souza" → "SOUZA, Ana Maria"; instituições em maiúsculas; vários autores separados por "; ". */
export function autorAbnt(autor: string): string {
  const limpo = autor.trim();
  if (!limpo) return "";
  if (ENTIDADE.test(limpo)) return limpo.toLocaleUpperCase("pt-BR");
  const nomes = limpo.split(/\s*;\s*|\s*,\s*|\s+e\s+/).filter(Boolean);
  return nomes.map(pessoaAbnt).join("; ");
}

const ARTIGOS = new Set(["o", "a", "os", "as", "um", "uma", "uns", "umas", "the", "an", "el", "la", "los", "las"]);
const curtaOuArtigo = (p: string) => ARTIGOS.has(p.toLocaleLowerCase("pt-BR")) || p.length <= 2;

/**
 * Entrada pelo título (quando não há autor): a primeira palavra em maiúsculas; se ela for artigo ou monossílabo, a
 * palavra seguinte também (NBR 6023). Aspas e sinais iniciais ficam onde estão.
 */
function entradaPeloTitulo(titulo: string): string {
  const PALAVRA = /^([^\p{L}\p{N}]*)([\p{L}\p{N}][\p{L}\p{N}'’-]*)(\s+)([\p{L}\p{N}][\p{L}\p{N}'’-]*)?/u;
  const m = PALAVRA.exec(titulo);
  const maiuscula = (s: string) => s.toLocaleUpperCase("pt-BR");
  if (!m) return titulo.replace(/^([^\p{L}\p{N}]*)([\p{L}\p{N}][\p{L}\p{N}'’-]*)/u, (_, a: string, p: string) => a + maiuscula(p));
  const [todo, antes, primeira, espaco, segunda] = m;
  const inicio = curtaOuArtigo(primeira) && segunda ? `${antes}${maiuscula(primeira)}${espaco}${maiuscula(segunda)}` : `${antes}${maiuscula(primeira)}${espaco}${segunda ?? ""}`;
  return inicio + titulo.slice(todo.length);
}

/** Termina a frase com ponto, sem duplicar a pontuação final que já existe. */
export const comPonto = (s: string) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/** A referência em três partes: o que vem antes do destaque, o destaque (o veículo ou, sem ele, o título) e o que vem depois. */
export interface ReferenciaAbnt {
  id: string;
  antes: string;
  destaque: string;
  depois: string;
}

export function referenciaAbnt(f: Fonte, opcoes: { acesso?: Date } = {}): ReferenciaAbnt {
  const autor = f.autor ? autorAbnt(f.autor) : "";
  const titulo = f.titulo.trim().replace(/\s+/g, " ");
  const veiculo = f.veiculo.trim();
  // documento enviado por alguém não tem veículo: o destaque é do título, quando a entrada é pelo autor
  const tituloEmDestaque = !veiculo && !!autor;
  const antes = !autor ? `${comPonto(entradaPeloTitulo(titulo))} ` : tituloEmDestaque ? `${comPonto(autor)} ` : `${comPonto(autor)} ${comPonto(titulo)} `;
  const destaque = tituloEmDestaque ? titulo : veiculo;
  let depois = `${veiculo ? ", " : tituloEmDestaque ? comPonto(titulo).slice(titulo.length) + " " : ""}${dataAbnt(f.data)}.`;
  if (f.url.trim()) {
    const acesso = opcoes.acesso ? dataDeAcessoAbnt(opcoes.acesso) : ACESSO_A_PREENCHER;
    depois += ` Disponível em: ${f.url.trim()}. Acesso em: ${acesso}.`;
  }
  if (f.demonstrativa) depois += " [Referência ilustrativa].";
  return { id: f.id, antes, destaque, depois };
}

export const textoDaReferencia = (r: ReferenciaAbnt) => `${r.antes}${r.destaque}${r.depois}`;

/** Lista de referências: uma por fonte (sem repetir o id), em ordem alfabética, como pede a NBR 6023. */
export function referenciasAbnt(fontes: Fonte[], opcoes: { acesso?: Date } = {}): ReferenciaAbnt[] {
  const vistas = new Set<string>();
  const unicas = fontes.filter((f) => (vistas.has(f.id) ? false : (vistas.add(f.id), true)));
  // a ordem alfabética começa na primeira letra: aspas e sinais iniciais não contam
  const chave = (r: ReferenciaAbnt) => textoDaReferencia(r).replace(/^[^\p{L}\p{N}]+/u, "");
  return unicas.map((f) => referenciaAbnt(f, opcoes)).sort((a, b) => chave(a).localeCompare(chave(b), "pt-BR", { sensitivity: "base" }));
}
