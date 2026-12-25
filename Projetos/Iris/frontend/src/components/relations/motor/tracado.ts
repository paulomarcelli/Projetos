/**
 * O traçado do mapa: junta câmera, nós, linhas, nomes e símbolos num desenho. A ordem importa, e é ela que deixa o
 * mapa calmo:
 *
 * 1. O MUNDO sai com as ligações de todas as vistas, sem olhar para a vista nem para a seleção. Por isso a mesma
 *    relação fica no mesmo lugar em Hoje, A, B e C, e dá para comparar.
 * 2. O PAÍS ABERTO encaixa os atores de dentro dele nas sobras.
 * 3. A SELEÇÃO só escreve o texto em cima das linhas dela.
 *
 * Durante um gesto nada é escolhido de novo: o desenho parado acompanha a câmera.
 */
import type { Vista } from "../../../types/cenario";
import {
  abrirInternos,
  abrirTextos,
  caixaDoNo,
  curvaEntre,
  escolherDobras,
  pontoDaCurva,
  porNomes,
  porNos,
  porSimbolos,
  type Camera,
  type Curva,
  type NoPosto,
  type Pilula,
  type Retangulo,
  type Tela,
} from "./geometria";
import { grauDoTraco, rotuloDaLigacao, type Ligacao, type LigacaoNaVista, type Rede } from "./rede";

/** Uma linha desenhada: a relação na vista e a curva dela, já no sentido da seta. */
export interface Traco {
  x: LigacaoNaVista;
  curva: Curva;
  grau: 0 | 1 | 2;
  seta: boolean;
}
export interface Desenho {
  nos: NoPosto[];
  /** As linhas que aparecem: as que têm um dos lados no quadro, e sempre as do que foi escolhido. */
  curvas: Traco[];
  pilulas: Map<string, Pilula>;
  dobras: Map<string, number>;
  itens: LigacaoNaVista[];
  ligado: (x: LigacaoNaVista) => boolean;
}

/** Onde tudo fica, antes de saber a vista: nós com nome, dobra de cada linha e as caixas já ocupadas. */
export interface Lugares {
  postos: NoPosto[];
  dobras: Map<string, number>;
  caixas: Retangulo[];
}

const FOLGA_DA_SETA = 5;

/** As linhas possíveis entre os nós postos, com a dobra escolhida (sem sentido: serve para desviar). */
function curvasDe(ligacoes: Ligacao[], postos: NoPosto[], dobras: Map<string, number>): { l: Ligacao; id: string; curva: Curva }[] {
  const pos = new Map(postos.map((p) => [p.no.id, p]));
  return ligacoes.flatMap((l) => {
    const [a, b, dobra] = [pos.get(l.de), pos.get(l.para), dobras.get(l.id)];
    return a && b && dobra !== undefined ? [{ l, id: l.id, curva: curvaEntre(a, b, dobra) }] : [];
  });
}

/** O passo 1. `ligacoes` são as de todas as vistas; `comInternos` marca quantos atores de dentro cada país guarda. */
export function lugaresDoMundo(rede: Rede, cam: Camera, tela: Tela, opcoes: { reservado?: Retangulo[]; comInternos?: boolean } = {}): Lugares {
  const postos = porNos(rede.nos, cam, tela, rede.foco, opcoes.reservado);
  if (opcoes.comInternos)
    for (const p of postos) {
      const n = p.no.especie === "pais" ? rede.nos.filter((x) => x.especie === "interno" && x.pais === p.no.id).length : 0;
      if (n) p.extra = `+${n}`;
    }
  const ligacoes = rede.tracadas ?? rede.ligacoes;
  const dobras = escolherDobras(ligacoes, postos, tela);
  const caixas = [...(opcoes.reservado ?? []), ...postos.map(caixaDoNo)];
  const nomes = porNomes(postos, curvasDe(ligacoes, postos, dobras).map((c) => c.curva), tela, { foco: rede.foco, ocupado: caixas });
  return { postos, dobras, caixas: [...caixas, ...nomes] };
}

/** O passo 2: abre um país. Nada do que já estava no mapa muda de lugar. */
export function abrirPais(m: Lugares, rede: Rede, iso: string, tela: Tela): Lugares {
  const pais = m.postos.find((p) => p.no.id === iso);
  const internos = rede.nos.filter((n) => n.especie === "interno" && n.pais === iso);
  if (!pais || pais.fora || !internos.length) return m;
  const ligacoes = rede.tracadas ?? rede.ligacoes;
  const prontas = curvasDe(ligacoes, m.postos, m.dobras);
  const novos = abrirInternos(internos, pais, { postos: m.postos, curvas: prontas.map((c) => c.curva), caixas: m.caixas }, tela);
  const postos = [...m.postos.map((p) => (p === pais ? { ...p, extra: undefined } : p)), ...novos];
  const faltam = ligacoes.filter((l) => !m.dobras.has(l.id));
  const dobras = new Map([...m.dobras, ...escolherDobras(faltam, postos, tela, prontas)]);
  const caixas = [...m.caixas, ...novos.map(caixaDoNo)];
  const nomes = porNomes(novos, curvasDe(ligacoes, postos, dobras).map((c) => c.curva), tela, { foco: null, ocupado: caixas, obrigatorio: true });
  return { postos, dobras, caixas: [...caixas, ...nomes] };
}

/** Uma linha entre dois lugares fora do quadro só atravessa a tela sem dizer nada: fica de fora (continua na lista). */
function linhasDaVista(itens: LigacaoNaVista[], nos: NoPosto[], dobras: Map<string, number>, ligado: (x: LigacaoNaVista) => boolean): Traco[] {
  const pos = new Map(nos.map((p) => [p.no.id, p]));
  return itens.flatMap((x) => {
    const [a, b, dobra] = [pos.get(x.l.de), pos.get(x.l.para), dobras.get(x.l.id)];
    if (!a || !b || dobra === undefined || (a.fora && b.fora && !ligado(x))) return [];
    const seta = x.e.direcao !== "bidirecional" && x.e.existe;
    const folga = seta ? FOLGA_DA_SETA : 0;
    // a mesma dobra vista do outro lado troca de sinal: a linha não muda de lugar quando a seta inverte
    const curva = x.e.direcao === "destino_para_origem" ? curvaEntre(b, a, -dobra, folga) : curvaEntre(a, b, dobra, folga);
    return [{ x, curva, grau: grauDoTraco(x.e), seta }];
  });
}

/** O desenho parado. `ligado` diz quais linhas são do que foi escolhido; sem seleção, nenhuma. */
export function desenhar(
  m: Lugares,
  itens: LigacaoNaVista[],
  opcoes: { vista: Vista; foco: string | null; tela: Tela; escolhidos: Set<string>; ligado: (x: LigacaoNaVista) => boolean; comTexto: boolean },
): Desenho {
  const { vista, foco, tela, escolhidos, ligado } = opcoes;
  const nos = m.postos.map((p) => ({ ...p }));
  const curvas = linhasDaVista(itens, nos, m.dobras, ligado);
  let { caixas } = m;
  // o nome do que foi escolhido aparece sempre, mesmo onde não coube
  const semNome = nos.filter((n) => !n.rotulo && escolhidos.has(n.no.id));
  if (semNome.length) caixas = [...caixas, ...porNomes(semNome, curvas.map((c) => c.curva), tela, { foco, ocupado: caixas, obrigatorio: true })];

  const todas = curvas.map((c) => ({ id: c.x.l.id, curva: c.curva }));
  const comSimbolo = curvas.filter((c) => vista === "presente" || c.x.muda || ligado(c.x));
  let pilulas = porSimbolos(
    comSimbolo.map((c) => ({ id: c.x.l.id, curva: c.curva, prioridade: (c.x.muda ? 8 : 0) + c.grau + (c.x.l.de === foco || c.x.l.para === foco ? 2 : 0) })),
    todas,
    tela,
    caixas,
  );
  const minhas = comSimbolo.filter((c) => ligado(c.x));
  if (opcoes.comTexto && minhas.length) pilulas = abrirTextos(pilulas, minhas.map((c) => ({ id: c.x.l.id, curva: c.curva, texto: rotuloDaLigacao(c.x.e) })), todas, tela, caixas);
  return { nos, curvas, pilulas, dobras: m.dobras, itens, ligado };
}

/** O mesmo desenho visto por outra câmera, no meio de um gesto: nomes, símbolos e atores de dentro vão junto. */
export function acompanhar(antes: Desenho, rede: Rede, cam: Camera, tela: Tela, reservado?: Retangulo[]): Desenho {
  const nos = porNos(rede.nos, cam, tela, rede.foco, reservado);
  const agora = new Map(nos.map((p) => [p.no.id, p]));
  const velho = new Map(antes.nos.map((p) => [p.no.id, p]));
  for (const n of antes.nos) {
    if (n.no.especie !== "interno") continue;
    const [p, q] = [agora.get(n.no.pais!), velho.get(n.no.pais!)];
    if (p && q) nos.push({ ...n, x: p.x + n.x - q.x, y: p.y + n.y - q.y, rotulo: null });
  }
  for (const p of nos) {
    const v = velho.get(p.no.id);
    p.extra = v?.extra;
    if (v?.rotulo && v.fora === p.fora) p.rotulo = { ...v.rotulo, x: p.x + v.rotulo.x - v.x, y: p.y + v.rotulo.y - v.y };
  }
  const curvas = linhasDaVista(antes.itens, nos, antes.dobras, antes.ligado);
  const pilulas = new Map<string, Pilula>();
  for (const c of curvas) {
    const v = antes.pilulas.get(c.x.l.id);
    if (v) pilulas.set(v.id, { ...v, ...pontoDaCurva(c.curva, v.t) });
  }
  return { ...antes, nos, curvas, pilulas };
}
