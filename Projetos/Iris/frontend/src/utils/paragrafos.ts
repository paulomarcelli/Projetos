/**
 * O texto de uma página para ser LIDO. O PDF guarda as linhas como elas caíram no papel, então a frase chega quebrada no
 * meio; aqui as linhas de um mesmo parágrafo voltam a ser uma só. Só muda espaço e quebra de linha: nenhuma letra sai do
 * lugar, e o hífen do fim da linha fica, porque pode ser da palavra (é a mesma regra do servidor, em
 * ingestion/normalization.py).
 */

/** Uma linha maior que isto não foi cortada pela largura de uma página: já é um parágrafo inteiro (HTML, EPUB). */
const LINHA_DE_PAGINA = 150;
/** Item de lista: marcador, traço, "1." ou "a)". */
const ITEM = /^(?:[•·▪◦‣●○■□➢✓*–—-]|\(?\d{1,3}[.)]|\(?[a-z]\))\s/;
const COMECA_NO_MEIO = /^[\p{Ll}(“"]/u;
const FRASE_ABERTA = /[\p{L}\d,;\-–(]$/u;
/** O número da página, sozinho na linha. */
const SO_NUMERO = /^\d{1,4}$/;
/** "2 A pesquisa…": nota de rodapé ou seção numerada, depois de uma frase que terminou. */
const NOTA = /^\d{1,3}\s\p{Lu}/u;
const FRASE_FECHADA = /[.!?:]["”’)\]]?$/;

/** A linha `i` continua a anterior? Vazio entre as duas é quase sempre parágrafo novo, menos quando a frase ficou aberta. */
function continua(linhas: { texto: string; depoisDeVazio: boolean }[], i: number): boolean {
  const { texto, depoisDeVazio } = linhas[i];
  const antes = linhas[i - 1].texto;
  if (antes.length > LINHA_DE_PAGINA || texto.length > LINHA_DE_PAGINA || SO_NUMERO.test(antes) || ITEM.test(texto)) return false;
  if (NOTA.test(texto) && FRASE_FECHADA.test(antes)) return false;
  if (COMECA_NO_MEIO.test(texto) && FRASE_ABERTA.test(antes)) return true;
  if (depoisDeVazio) return false;
  // a linha cheia segue; a curta terminou onde o parágrafo terminou. "Cheia" é perto da maior das linhas vizinhas,
  // porque a mesma página pode ter duas larguras (título, colunas, nota de rodapé)
  const vizinhas = linhas.slice(Math.max(0, i - 4), i + 4).map((l) => l.texto.length);
  return antes.length >= 0.78 * Math.max(...vizinhas);
}

export function paragrafos(texto: string): string[] {
  const linhas: { texto: string; depoisDeVazio: boolean }[] = [];
  let vazio = false;
  for (const crua of texto.split("\n")) {
    const limpa = crua.trim();
    if (limpa) linhas.push({ texto: limpa, depoisDeVazio: vazio });
    vazio = !limpa;
  }
  const saida: string[] = [];
  linhas.forEach((l, i) => {
    if (i === 0 || !continua(linhas, i)) saida.push(l.texto);
    else saida[saida.length - 1] += (/\p{L}-$/u.test(linhas[i - 1].texto) ? "" : " ") + l.texto;
  });
  return saida;
}

/**
 * Onde um trecho literal cai nos parágrafos: `[início, fim]` em cada um, ou `null`. Compara sem os espaços, porque a
 * quebra de linha do trecho é a do arquivo e a dos parágrafos não.
 */
export function acharTrecho(lista: string[], trecho: string | null | undefined): ([number, number] | null)[] {
  const alvo = (trecho ?? "").replace(/\s+/g, "");
  const onde: [number, number][] = [];
  let tudo = "";
  lista.forEach((p, i) => {
    for (let j = 0; j < p.length; j++) {
      if (/\s/.test(p[j])) continue;
      onde.push([i, j]);
      tudo += p[j];
    }
  });
  const pos = alvo ? tudo.indexOf(alvo) : -1;
  const achado: ([number, number] | null)[] = lista.map(() => null);
  if (pos < 0) return achado;
  for (const [i, j] of onde.slice(pos, pos + alvo.length)) achado[i] = [achado[i]?.[0] ?? j, j + 1];
  return achado;
}
