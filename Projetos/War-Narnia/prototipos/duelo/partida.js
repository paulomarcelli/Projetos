// Partida offline no mapa, com as regras do War (as mesmas de packages/shared/src/engine/rules-config.ts):
// sorteio das cartas de território, 1 exército em cada um, reforço, ataque pelo duelo, ocupação,
// remanejamento, carta no fim do turno em que conquistou e troca de 3 cartas.
// Só a lógica: a tela fica em mapa.js. Tudo aqui é JSON simples, para salvar e testar.

export const FACCOES = {
  narnia: { nome: 'Nárnia', soldado: 'fauno', cor: '#e0b03a', texto: '#2a1d05' },
  feiticeira: { nome: 'Feiticeira Branca', soldado: 'boggle', cor: '#bfe3f5', texto: '#10202a' },
  telmarinos: { nome: 'Telmarinos', soldado: 'telmarino', cor: '#b0384e', texto: '#fff3e0' },
  calormanos: { nome: 'Calormanos', soldado: 'calormano', cor: '#e07b39', texto: '#2a1205' },
};

export const REGIOES = {
  norte: { nome: 'Terras do Norte', bonus: 4 },
  narnia: { nome: 'Reino de Nárnia', bonus: 5 },
  telmar: { nome: 'Terras de Telmar', bonus: 4 },
  arquelandia: { nome: 'Arquelândia', bonus: 3 },
  calormania: { nome: 'Calormânia', bonus: 5 },
  ilhas: { nome: 'Ilhas Orientais', bonus: 3 },
};

// [id, nome, região, x, y (em % do mapa), símbolo da carta]
const LINHAS = [
  ['ettinsmoor', 'Ettinsmoor', 'norte', 620, 128, 'escudo'],
  ['harfang', 'Harfang', 'norte', 800, 118, 'lampiao'],
  ['terras-dos-gigantes', 'Terras dos Gigantes', 'norte', 970, 136, 'espada'],
  ['pico-gelado', 'Pico Gelado', 'norte', 1112, 150, 'lampiao'],
  ['passagem-do-norte', 'Passagem do Norte', 'norte', 685, 200, 'escudo'],
  ['desfiladeiro-branco', 'Desfiladeiro Branco', 'norte', 885, 200, 'espada'],
  ['lago-congelado', 'Lago Congelado', 'norte', 1028, 218, 'escudo'],

  ['lantern-waste', 'Lantern Waste', 'narnia', 604, 322, 'lampiao'],
  ['vaus-de-beruna', 'Vaus de Beruna', 'narnia', 832, 326, 'escudo'],
  ['grande-rio', 'Grande Rio', 'narnia', 946, 322, 'espada'],
  ['cair-paravel', 'Cair Paravel', 'narnia', 1043, 356, 'espada'],
  ['bosques-de-narnia', 'Bosques de Nárnia', 'narnia', 693, 388, 'lampiao'],
  ['mesa-de-pedra', 'Mesa de Pedra', 'narnia', 815, 432, 'escudo'],
  ['how-de-aslan', 'How de Aslan', 'narnia', 950, 436, 'espada'],

  ['castelo-de-telmar', 'Castelo de Telmar', 'telmar', 220, 358, 'escudo'],
  ['ruinas-de-telmar', 'Ruínas de Telmar', 'telmar', 435, 350, 'espada'],
  ['floresta-ocidental', 'Floresta Ocidental', 'telmar', 340, 414, 'escudo'],
  ['vale-telmarino', 'Vale Telmarino', 'telmar', 453, 462, 'espada'],
  ['porto-ocidental', 'Porto Ocidental', 'telmar', 220, 490, 'lampiao'],
  ['fortaleza-do-mar', 'Fortaleza do Mar', 'telmar', 345, 560, 'lampiao'],
  ['montanhas-ocidentais', 'Montanhas Ocidentais', 'telmar', 500, 545, 'escudo'],

  ['anvard', 'Anvard', 'arquelandia', 633, 520, 'lampiao'],
  ['vale-verde', 'Vale Verde', 'arquelandia', 787, 538, 'espada'],
  ['rio-das-colinas', 'Rio das Colinas', 'arquelandia', 928, 540, 'escudo'],
  ['fortaleza-da-fronteira', 'Fortaleza da Fronteira', 'arquelandia', 1050, 536, 'lampiao'],
  ['passagem-sul', 'Passagem Sul', 'arquelandia', 640, 590, 'espada'],
  ['colinas-de-arquelandia', 'Colinas de Arquelândia', 'arquelandia', 803, 596, 'escudo'],
  ['campo-real', 'Campo Real', 'arquelandia', 997, 614, 'lampiao'],

  ['deserto-de-calormania', 'Deserto de Calormânia', 'calormania', 573, 688, 'escudo'],
  ['estrada-das-caravanas', 'Estrada das Caravanas', 'calormania', 800, 698, 'espada'],
  ['rio-calormeno', 'Rio Calormeno', 'calormania', 978, 698, 'espada'],
  ['cidade-murada', 'Cidade Murada', 'calormania', 1118, 702, 'escudo'],
  ['oasis-dourado', 'Oásis Dourado', 'calormania', 686, 772, 'lampiao'],
  ['tashbaan', 'Tashbaan', 'calormania', 903, 782, 'espada'],
  ['costa-sul', 'Costa Sul', 'calormania', 1056, 776, 'lampiao'],

  ['ilhas-solitarias', 'Ilhas Solitárias', 'ilhas', 1236, 298, 'lampiao'],
  ['felimath', 'Felimath', 'ilhas', 1382, 336, 'espada'],
  ['avra', 'Avra', 'ilhas', 1190, 438, 'escudo'],
  ['doorn', 'Doorn', 'ilhas', 1333, 462, 'lampiao'],
  ['terebintia', 'Terebintia', 'ilhas', 1440, 550, 'escudo'],
  ['galma', 'Galma', 'ilhas', 1253, 580, 'espada'],
  ['ilha-oriental', 'Ilha Oriental', 'ilhas', 1397, 700, 'lampiao'],
];

export const LARGURA_MAPA = 1600;
export const ALTURA_MAPA = 900;
export const TERRITORIOS = Object.fromEntries(
  LINHAS.map(([id, nome, regiao, x, y, simbolo]) => [id, { id, nome, regiao, x, y, simbolo }]),
);

// Fronteiras desenhadas no mapa novo (terra) e as rotas tracejadas dos barcos (mar).
const TERRA = [
  // Terras do Norte
  'ettinsmoor harfang', 'ettinsmoor passagem-do-norte', 'harfang passagem-do-norte', 'harfang desfiladeiro-branco',
  'harfang terras-dos-gigantes', 'terras-dos-gigantes desfiladeiro-branco', 'terras-dos-gigantes pico-gelado',
  'terras-dos-gigantes lago-congelado', 'pico-gelado lago-congelado', 'desfiladeiro-branco lago-congelado',
  'passagem-do-norte desfiladeiro-branco',
  // Norte ↔ Nárnia e Telmar
  'passagem-do-norte lantern-waste', 'passagem-do-norte vaus-de-beruna', 'desfiladeiro-branco vaus-de-beruna',
  'desfiladeiro-branco grande-rio', 'lago-congelado grande-rio', 'lago-congelado cair-paravel',
  'ettinsmoor ruinas-de-telmar',
  // Reino de Nárnia
  'lantern-waste vaus-de-beruna', 'lantern-waste bosques-de-narnia', 'vaus-de-beruna grande-rio',
  'vaus-de-beruna bosques-de-narnia', 'vaus-de-beruna mesa-de-pedra', 'grande-rio cair-paravel',
  'grande-rio how-de-aslan', 'cair-paravel how-de-aslan', 'bosques-de-narnia mesa-de-pedra', 'mesa-de-pedra how-de-aslan',
  // Terras de Telmar
  'castelo-de-telmar ruinas-de-telmar', 'castelo-de-telmar floresta-ocidental', 'castelo-de-telmar porto-ocidental',
  'ruinas-de-telmar floresta-ocidental', 'ruinas-de-telmar vale-telmarino', 'floresta-ocidental vale-telmarino',
  'floresta-ocidental porto-ocidental', 'floresta-ocidental fortaleza-do-mar', 'porto-ocidental fortaleza-do-mar',
  'fortaleza-do-mar montanhas-ocidentais', 'vale-telmarino montanhas-ocidentais', 'fortaleza-do-mar vale-telmarino',
  // Telmar ↔ Nárnia, Arquelândia e Calormânia
  'ruinas-de-telmar lantern-waste', 'vale-telmarino bosques-de-narnia', 'montanhas-ocidentais anvard',
  'montanhas-ocidentais passagem-sul', 'montanhas-ocidentais deserto-de-calormania',
  // Nárnia ↔ Arquelândia
  'bosques-de-narnia anvard', 'mesa-de-pedra vale-verde', 'how-de-aslan rio-das-colinas', 'how-de-aslan fortaleza-da-fronteira',
  // Arquelândia
  'anvard vale-verde', 'anvard passagem-sul', 'vale-verde rio-das-colinas', 'vale-verde colinas-de-arquelandia',
  'vale-verde passagem-sul', 'passagem-sul colinas-de-arquelandia', 'rio-das-colinas fortaleza-da-fronteira',
  'rio-das-colinas campo-real', 'rio-das-colinas colinas-de-arquelandia', 'colinas-de-arquelandia campo-real',
  'fortaleza-da-fronteira campo-real',
  // Arquelândia ↔ Calormânia
  'passagem-sul deserto-de-calormania', 'colinas-de-arquelandia estrada-das-caravanas',
  'colinas-de-arquelandia rio-calormeno', 'campo-real rio-calormeno', 'campo-real cidade-murada',
  // Calormânia
  'deserto-de-calormania estrada-das-caravanas', 'deserto-de-calormania oasis-dourado', 'estrada-das-caravanas oasis-dourado',
  'estrada-das-caravanas rio-calormeno', 'estrada-das-caravanas tashbaan', 'oasis-dourado tashbaan',
  'rio-calormeno cidade-murada', 'rio-calormeno costa-sul', 'rio-calormeno tashbaan', 'cidade-murada costa-sul',
  'tashbaan costa-sul',
];
const MAR = [
  'fortaleza-do-mar tashbaan', 'cair-paravel ilhas-solitarias', 'cair-paravel avra', 'fortaleza-da-fronteira avra',
  'fortaleza-da-fronteira galma', 'cidade-murada galma', 'cidade-murada ilha-oriental',
  'ilhas-solitarias felimath', 'ilhas-solitarias avra', 'felimath doorn', 'avra doorn', 'avra galma', 'doorn galma',
  'doorn terebintia', 'galma ilha-oriental', 'terebintia ilha-oriental', 'felimath terebintia',
];

export const VIZINHOS = Object.fromEntries(Object.keys(TERRITORIOS).map((id) => [id, new Set()]));
export const ROTAS = [];
for (const [lista, tipo] of [[TERRA, 'terra'], [MAR, 'mar']]) {
  for (const par of lista) {
    const [a, b] = par.split(' ');
    if (!TERRITORIOS[a] || !TERRITORIOS[b]) throw new Error(`fronteira com território desconhecido: ${par}`);
    VIZINHOS[a].add(b);
    VIZINHOS[b].add(a);
    ROTAS.push({ a, b, tipo });
  }
}

export const REGRAS = {
  minimoReforco: 3,
  territoriosPorExercito: 2,
  maxOcupar: 3,
  trocas: [4, 6, 8, 10, 12, 15],
  trocaDepois: 5,
  bonusCartaNoTerritorio: 2,
  trocaObrigatoriaCom: 5,
  coringas: 2,
};

const MAX_ALMAS = 6;

export function embaralhar(lista, aleatorio = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Facções escolhidas; `null` = sortear entre as que sobraram. */
export function sortearFaccoes(escolhas, aleatorio = Math.random) {
  const livres = embaralhar(Object.keys(FACCOES).filter((f) => !escolhas.includes(f)), aleatorio);
  return escolhas.map((f) => f ?? livres.pop());
}

/**
 * Nova partida: as cartas de território são embaralhadas e distribuídas uma a uma (como no War de mesa);
 * cada jogador fica com os territórios das cartas, com 1 exército em cada. Depois as cartas voltam
 * para o baralho, junto com os coringas, e a mão de todo mundo começa vazia.
 */
export function novaPartida(jogadores, aleatorio = Math.random) {
  const ordem = embaralhar(jogadores.map((_, i) => i), aleatorio); // quem começa é sorteado
  const cartasDistribuidas = embaralhar(Object.keys(TERRITORIOS), aleatorio);
  const dono = {};
  const exercitos = {};
  const distribuicao = jogadores.map(() => []);
  cartasDistribuidas.forEach((id, i) => {
    const j = ordem[i % ordem.length];
    dono[id] = j;
    exercitos[id] = 1;
    distribuicao[j].push(id);
  });
  const baralho = embaralhar([...Object.keys(TERRITORIOS), ...Array.from({ length: REGRAS.coringas }, (_, i) => `coringa-${i + 1}`)], aleatorio);
  const p = {
    jogadores: jogadores.map((j, i) => ({ ...j, cartas: [], almas: 0, vivo: true, distribuicao: distribuicao[i] })),
    ordem,
    vez: 0, // índice em `ordem`
    rodada: 1,
    fase: 'reforcar', // reforcar → atacar → remanejar; na 1ª rodada só reforcar
    dono,
    exercitos,
    baralho,
    descarte: [],
    trocasFeitas: 0,
    conquistouNoTurno: false,
    podeMover: {},
    vencedor: null,
    registro: [],
  };
  p.reforco = calcularReforco(p, jogadorDaVez(p));
  return p;
}

export const jogadorDaVez = (p) => p.ordem[p.vez];
export const territoriosDe = (p, j) => Object.keys(p.dono).filter((id) => p.dono[id] === j);

export function regioesDominadas(p, j) {
  return Object.keys(REGIOES).filter((r) => Object.values(TERRITORIOS).every((t) => t.regiao !== r || p.dono[t.id] === j));
}

/** Reforço do turno: metade dos territórios (mínimo 3) mais o bônus das regiões inteiras. */
export function calcularReforco(p, j) {
  const base = Math.max(REGRAS.minimoReforco, Math.floor(territoriosDe(p, j).length / REGRAS.territoriosPorExercito));
  const bonus = regioesDominadas(p, j).reduce((s, r) => s + REGIOES[r].bonus, 0);
  return base + bonus;
}

function anotar(p, texto) {
  p.registro.unshift(texto);
  p.registro.length = Math.min(p.registro.length, 30);
}

export function colocar(p, id, n = 1) {
  const j = jogadorDaVez(p);
  if (p.fase !== 'reforcar' || p.dono[id] !== j || p.reforco < n) return false;
  p.exercitos[id] += n;
  p.reforco -= n;
  return true;
}

export const podeAtacarDe = (p, id) => p.fase === 'atacar' && p.dono[id] === jogadorDaVez(p) && p.exercitos[id] >= 2;
export const alvosDe = (p, id) => [...VIZINHOS[id]].filter((v) => p.dono[v] !== p.dono[id]);
export const podeAtacar = (p, de, para) => podeAtacarDe(p, de) && VIZINHOS[de].has(para) && p.dono[para] !== p.dono[de];

/** Passa para a próxima fase; devolve false se ainda falta colocar reforço. */
export function proximaFase(p) {
  if (p.fase === 'reforcar') {
    if (p.reforco > 0) return false;
    if (p.rodada === 1) return passarVez(p); // na 1ª rodada ninguém ataca
    p.fase = 'atacar';
    return true;
  }
  if (p.fase === 'atacar') {
    p.fase = 'remanejar';
    // só move quem já estava lá no começo do remanejamento (cada exército anda uma vez)
    p.podeMover = Object.fromEntries(territoriosDe(p, jogadorDaVez(p)).map((id) => [id, p.exercitos[id] - 1]));
    return true;
  }
  return passarVez(p);
}

function comprarCarta(p) {
  if (!p.baralho.length) {
    p.baralho = embaralhar(p.descarte);
    p.descarte = [];
  }
  return p.baralho.pop();
}

function passarVez(p) {
  const j = jogadorDaVez(p);
  if (p.conquistouNoTurno) {
    const carta = comprarCarta(p);
    if (carta) {
      p.jogadores[j].cartas.push(carta);
      p.novaCarta = { jogador: j, carta }; // a tela mostra a carta ganha antes de passar a vez
    }
  }
  p.conquistouNoTurno = false;
  do {
    p.vez = (p.vez + 1) % p.ordem.length;
    if (p.vez === 0) p.rodada++;
  } while (!p.jogadores[jogadorDaVez(p)].vivo);
  p.fase = 'reforcar';
  p.reforco = calcularReforco(p, jogadorDaVez(p));
  return true;
}

export function remanejar(p, de, para) {
  const j = jogadorDaVez(p);
  if (p.fase !== 'remanejar' || p.dono[de] !== j || p.dono[para] !== j || !VIZINHOS[de].has(para)) return false;
  if ((p.podeMover[de] ?? 0) < 1 || p.exercitos[de] < 2) return false;
  p.exercitos[de]--;
  p.exercitos[para]++;
  p.podeMover[de]--;
  return true;
}

/** Resultado de uma rolada no duelo: grava os exércitos e as almas (exércitos perdidos, até 6). */
export function registrarRolada(p, de, para, perdasAtaque, perdasDefesa) {
  const a = p.dono[de];
  const d = p.dono[para];
  p.exercitos[de] -= perdasAtaque;
  p.exercitos[para] -= perdasDefesa;
  p.jogadores[a].almas = Math.min(MAX_ALMAS, p.jogadores[a].almas + perdasAtaque);
  p.jogadores[d].almas = Math.min(MAX_ALMAS, p.jogadores[d].almas + perdasDefesa);
}

export const maxOcupar = (p, de) => Math.min(REGRAS.maxOcupar, p.exercitos[de] - 1);

/** Defesa zerou: o atacante ocupa com 1 a 3 exércitos. Pode eliminar o defensor e acabar o jogo. */
export function ocupar(p, de, para, n) {
  const a = p.dono[de];
  const d = p.dono[para];
  if (p.exercitos[para] > 0 || n < 1 || n > maxOcupar(p, de)) return false;
  p.dono[para] = a;
  p.exercitos[de] -= n;
  p.exercitos[para] = n;
  p.conquistouNoTurno = true;
  anotar(p, `${p.jogadores[a].nome} conquistou ${TERRITORIOS[para].nome}.`);
  if (!territoriosDe(p, d).length) {
    p.jogadores[d].vivo = false;
    // quem elimina fica com as cartas do eliminado
    p.jogadores[a].cartas.push(...p.jogadores[d].cartas);
    p.jogadores[d].cartas = [];
    anotar(p, `${p.jogadores[d].nome} foi eliminado.`);
  }
  const vivos = p.jogadores.filter((x) => x.vivo);
  if (vivos.length === 1) p.vencedor = p.jogadores.indexOf(vivos[0]);
  return true;
}

// ---------- cartas ----------
export const simboloDe = (carta) => (carta.startsWith('coringa') ? 'coringa' : TERRITORIOS[carta].simbolo);

/** Troca válida: 3 cartas de símbolos iguais ou 3 diferentes (o coringa vale qualquer um). */
export function trocaValida(cartas) {
  if (cartas.length !== 3) return false;
  const s = cartas.map(simboloDe).filter((x) => x !== 'coringa');
  const distintos = new Set(s).size;
  return distintos <= 1 || distintos === s.length;
}

export function valorDaTroca(n) {
  const v = REGRAS.trocas;
  return n < v.length ? v[n] : v[v.length - 1] + REGRAS.trocaDepois * (n - v.length + 1);
}

export function trocar(p, cartas) {
  const j = jogadorDaVez(p);
  const mao = p.jogadores[j].cartas;
  if (p.fase !== 'reforcar' || !trocaValida(cartas) || !cartas.every((c) => mao.includes(c))) return false;
  p.reforco += valorDaTroca(p.trocasFeitas);
  p.trocasFeitas++;
  for (const c of cartas) {
    mao.splice(mao.indexOf(c), 1);
    p.descarte.push(c);
    // +2 direto no território da carta, se ele for seu
    if (!c.startsWith('coringa') && p.dono[c] === j) p.exercitos[c] += REGRAS.bonusCartaNoTerritorio;
  }
  return true;
}

export const trocaObrigatoria = (p) => p.fase === 'reforcar' && p.jogadores[jogadorDaVez(p)].cartas.length >= REGRAS.trocaObrigatoriaCom;
