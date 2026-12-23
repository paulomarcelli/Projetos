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
  norte: { nome: 'Norte Gelado', bonus: 4 },
  oeste: { nome: 'Oeste Selvagem', bonus: 3 },
  narnia: { nome: 'Nárnia Central', bonus: 5 },
  sul: { nome: 'Sul Dourado', bonus: 7 },
  leste: { nome: 'Leste Marítimo', bonus: 4 },
  sub: { nome: 'Subterrâneo', bonus: 3 },
};

// Mapa v3 (docs/referencias/mapa-war-narnia-v3.webp, 1600×900).
// [id, nome, região, x, y (a bolinha do território, em px do mapa), símbolo da carta]
const LINHAS = [
  ['ermo-do-norte', 'Ermo do Norte', 'norte', 343, 167, 'espada'],
  ['castelo-da-feiticeira', 'Castelo da Feiticeira Branca', 'norte', 557, 169, 'escudo'],
  ['campos-de-gelo', 'Campos de Gelo', 'norte', 760, 166, 'lampiao'],
  ['penhascos-do-norte', 'Penhascos do Norte', 'norte', 930, 177, 'espada'],
  ['passagem-do-norte', 'Passagem do Norte', 'norte', 1082, 193, 'escudo'],
  ['ettinsmoor', 'Ettinsmoor', 'norte', 777, 252, 'lampiao'],
  ['ruinas-de-harfang', 'Ruínas de Harfang', 'norte', 1039, 266, 'espada'],

  ['ermo-do-lampiao', 'Ermo do Lampião', 'oeste', 245, 216, 'escudo'],
  ['grandes-bosques', 'Grandes Bosques', 'oeste', 358, 275, 'lampiao'],
  ['charneca-ocidental', 'Charneca Ocidental', 'oeste', 186, 348, 'espada'],
  ['passagem-do-oeste', 'Passagem do Oeste', 'oeste', 419, 376, 'escudo'],
  ['terras-do-oeste', 'Terras do Oeste', 'oeste', 289, 410, 'lampiao'],
  ['montanhas-ocidentais', 'Montanhas Ocidentais', 'oeste', 231, 525, 'espada'],
  ['campina-ocidental', 'Campina Ocidental', 'oeste', 380, 515, 'escudo'],

  ['lantern-waste', 'Lantern Waste', 'narnia', 562, 323, 'lampiao'],
  ['bosque-entre-os-mundos', 'Bosque entre os Mundos', 'narnia', 708, 356, 'espada'],
  ['rio-shribble', 'Rio Shribble', 'narnia', 937, 391, 'escudo'],
  ['colinas-de-arquelandia', 'Colinas de Arquelândia', 'narnia', 553, 421, 'lampiao'],
  ['cair-paravel', 'Cair Paravel', 'narnia', 820, 446, 'espada'],
  ['planicies-de-narnia', 'Planícies de Nárnia', 'narnia', 697, 498, 'escudo'],
  ['ponte-de-beruna', 'Ponte de Beruna', 'narnia', 941, 500, 'lampiao'],

  ['calormania', 'Calormânia', 'sul', 440, 593, 'espada'],
  ['tashbaan', 'Tashbaan', 'sul', 603, 598, 'escudo'],
  ['deserto-do-sul', 'Deserto do Sul', 'sul', 755, 607, 'lampiao'],
  ['costa-dourada', 'Costa Dourada', 'sul', 897, 609, 'espada'],
  ['terras-do-sul', 'Terras do Sul', 'sul', 469, 723, 'escudo'],
  ['floresta-selvagem', 'Floresta Selvagem', 'sul', 681, 741, 'lampiao'],
  ['montanhas-do-sul', 'Montanhas do Sul', 'sul', 853, 735, 'espada'],

  ['galma', 'Galma', 'leste', 1218, 252, 'escudo'],
  ['terebintia', 'Terebintia', 'leste', 1343, 264, 'lampiao'],
  ['ilhas-solitarias', 'Ilhas Solitárias', 'leste', 1093, 403, 'espada'],
  ['mar-oriental', 'Mar Oriental', 'leste', 1283, 357, 'escudo'],
  ['ilha-de-ramandu', 'Ilha de Ramandu', 'leste', 1372, 416, 'lampiao'],
  ['arquipelago-da-manha', 'Arquipélago da Manhã', 'leste', 1234, 503, 'espada'],
  ['fim-do-mundo', 'Fim do Mundo', 'leste', 1477, 533, 'escudo'],

  ['sob-a-terra', 'Sob a Terra', 'sub', 1058, 651, 'lampiao'],
  ['bismo', 'Bismo', 'sub', 1242, 644, 'espada'],
  ['cavernas-profundas', 'Cavernas Profundas', 'sub', 1343, 660, 'escudo'],
  ['reino-de-harfang', 'Reino de Harfang', 'sub', 1044, 768, 'lampiao'],
  ['vale-dos-gigantes', 'Vale dos Gigantes', 'sub', 1194, 764, 'espada'],
  ['poco-das-sombras', 'Poço das Sombras', 'sub', 1352, 771, 'escudo'],
  ['porta-subterranea', 'Porta Subterrânea', 'sub', 1450, 803, 'lampiao'],
];

export const LARGURA_MAPA = 1600;
export const ALTURA_MAPA = 900;
export const TERRITORIOS = Object.fromEntries(
  LINHAS.map(([id, nome, regiao, x, y, simbolo]) => [id, { id, nome, regiao, x, y, simbolo }]),
);

// Fronteiras de terra (bordas desenhadas no mapa v3) e rotas dos barcos (os tracejados com porto nas pontas).
const TERRA = [
  // Norte Gelado
  'ermo-do-norte castelo-da-feiticeira', 'castelo-da-feiticeira campos-de-gelo', 'castelo-da-feiticeira ettinsmoor',
  'campos-de-gelo penhascos-do-norte', 'campos-de-gelo ettinsmoor', 'penhascos-do-norte passagem-do-norte',
  'penhascos-do-norte ettinsmoor', 'penhascos-do-norte ruinas-de-harfang', 'passagem-do-norte ruinas-de-harfang',
  'ettinsmoor ruinas-de-harfang',
  // Norte ↔ Oeste, Nárnia e Leste
  'ermo-do-norte ermo-do-lampiao', 'ermo-do-norte grandes-bosques', 'ermo-do-norte lantern-waste',
  'castelo-da-feiticeira lantern-waste', 'castelo-da-feiticeira bosque-entre-os-mundos',
  'ettinsmoor bosque-entre-os-mundos', 'ettinsmoor rio-shribble',
  'passagem-do-norte galma', 'ruinas-de-harfang galma', 'ruinas-de-harfang ilhas-solitarias',
  // Oeste Selvagem
  'ermo-do-lampiao grandes-bosques', 'ermo-do-lampiao charneca-ocidental', 'grandes-bosques charneca-ocidental',
  'grandes-bosques passagem-do-oeste', 'charneca-ocidental terras-do-oeste', 'charneca-ocidental montanhas-ocidentais',
  'passagem-do-oeste terras-do-oeste', 'passagem-do-oeste campina-ocidental', 'terras-do-oeste montanhas-ocidentais',
  'terras-do-oeste campina-ocidental', 'montanhas-ocidentais campina-ocidental',
  // Oeste ↔ Nárnia e Sul
  'passagem-do-oeste lantern-waste', 'passagem-do-oeste colinas-de-arquelandia',
  'campina-ocidental colinas-de-arquelandia', 'campina-ocidental calormania',
  // Nárnia Central
  'lantern-waste bosque-entre-os-mundos', 'lantern-waste colinas-de-arquelandia', 'bosque-entre-os-mundos rio-shribble',
  'bosque-entre-os-mundos colinas-de-arquelandia', 'bosque-entre-os-mundos planicies-de-narnia',
  'rio-shribble cair-paravel', 'rio-shribble ponte-de-beruna', 'colinas-de-arquelandia planicies-de-narnia',
  'cair-paravel planicies-de-narnia', 'cair-paravel ponte-de-beruna', 'planicies-de-narnia ponte-de-beruna',
  // Nárnia ↔ Sul e Leste
  'colinas-de-arquelandia calormania', 'planicies-de-narnia calormania', 'planicies-de-narnia tashbaan',
  'planicies-de-narnia deserto-do-sul', 'planicies-de-narnia costa-dourada', 'ponte-de-beruna costa-dourada',
  'ponte-de-beruna ilhas-solitarias',
  // Sul Dourado
  'calormania tashbaan', 'calormania terras-do-sul', 'tashbaan deserto-do-sul', 'tashbaan terras-do-sul',
  'tashbaan floresta-selvagem', 'deserto-do-sul costa-dourada', 'deserto-do-sul floresta-selvagem',
  'deserto-do-sul montanhas-do-sul', 'costa-dourada montanhas-do-sul', 'terras-do-sul floresta-selvagem',
  'floresta-selvagem montanhas-do-sul',
  // Leste Marítimo
  'galma terebintia', 'galma mar-oriental', 'galma ilhas-solitarias', 'terebintia mar-oriental',
  'ilhas-solitarias mar-oriental', 'mar-oriental ilha-de-ramandu', 'mar-oriental arquipelago-da-manha',
  'ilha-de-ramandu arquipelago-da-manha',
  // Subterrâneo
  'sob-a-terra bismo', 'sob-a-terra reino-de-harfang', 'sob-a-terra vale-dos-gigantes', 'bismo cavernas-profundas',
  'bismo vale-dos-gigantes', 'cavernas-profundas vale-dos-gigantes', 'cavernas-profundas poco-das-sombras',
  'cavernas-profundas porta-subterranea', 'reino-de-harfang vale-dos-gigantes', 'vale-dos-gigantes poco-das-sombras',
  'poco-das-sombras porta-subterranea',
];
const MAR = [
  'passagem-do-norte terebintia', 'terebintia ilha-de-ramandu', 'ilhas-solitarias arquipelago-da-manha',
  'arquipelago-da-manha fim-do-mundo', 'ilha-de-ramandu fim-do-mundo', 'costa-dourada sob-a-terra',
  'montanhas-do-sul reino-de-harfang',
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
  rodadasPorEvento: 3, // além de um evento a cada troca de cartas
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
    jogadores: jogadores.map((j, i) => ({ ...j, cartas: [], invocacoes: [], almas: 0, vivo: true, distribuicao: distribuicao[i] })),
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
    objetivos:embaralhar(OBJETIVOS.map((_,i)=>i),aleatorio).slice(0,jogadores.length),
    eventos:embaralhar(EVENTOS.map((_,i)=>i),aleatorio),
    evento:null,
    eventoFim:null, // vez (contada desde o início) em que o evento deixa de valer
  };
  p.reforco = calcularReforco(p, jogadorDaVez(p));
  if(p.frota) turnoNaval(p);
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
  if(p.frota) p.frota.bonus=Math.max(0,p.frota.bonus-n);
  p.reforco -= n;
  return true;
}

export const podeAtacarDe = (p, id) => p.fase === 'atacar' && p.dono[id] === jogadorDaVez(p) && p.exercitos[id] >= 2;
export const alvosDe = (p, id) => [...VIZINHOS[id]].filter((v) => p.dono[v] !== p.dono[id]);
export const podeAtacar = (p, de, para) => podeAtacarDe(p, de) && VIZINHOS[de].has(para) && p.dono[para] !== p.dono[de] && !bloqueado(p,de,para);

/** Passa para a próxima fase; devolve false se ainda falta colocar reforço. */
export function proximaFase(p) {
  if(p.vencedor!=null)return false;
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
  if(p.objetivos && p.rodada>=2 && progressoObjetivo(p,j).completo){
    p.vencedor=j;
    p.vitoriaObjetivo=true;
    anotar(p,p.jogadores[j].nome+' cumpriu '+OBJETIVOS[p.objetivos[j]][0]+'.');
    return true;
  }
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
    if (p.evento!=null && vezAtual(p) >= (p.eventoFim??0)) {p.evento=null;p.eventoFim=null;}
    if (p.vez === 0 && p.eventos && p.rodada % REGRAS.rodadasPorEvento === 0) sortearEvento(p);
  } while (!p.jogadores[jogadorDaVez(p)].vivo);
  p.fase = 'reforcar';
  p.reforco = calcularReforco(p, jogadorDaVez(p))+bonusEvento(p,jogadorDaVez(p));
  if(p.frota) turnoNaval(p);
  return true;
}

export function remanejar(p, de, para) {
  const j = jogadorDaVez(p);
  if (p.fase !== 'remanejar' || p.dono[de] !== j || p.dono[para] !== j || !VIZINHOS[de].has(para)) return false;
  if ((p.podeMover[de] ?? 0) < 1 || p.exercitos[de] < 2) return false;
  if(p.frota && porto(de,para)>=0) return transportar(p,porto(de,para),1);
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
  if(p.frota) PORTOS.forEach(({territorio},i)=>{
    if(territorio!==para || p.frota.navios[i]==null)return;
    delete p.frota.navios[i];
    if(NAVAL.converter && reserva(p,a)>0){
      p.frota.navios[i]=a;
      p.frota.usados.push(i);
    }
  });
  p.dono[para] = a;
  p.exercitos[de] -= n;
  p.exercitos[para] = n;
  if(p.evento===5&&!p.conquistouNoTurno)p.exercitos[para]+=2;
  if(p.evento===28)p.exercitos[para]++;
  if(p.evento===38&&!p.conquistouNoTurno)p.jogadores[a].almas=Math.min(6,p.jogadores[a].almas+2);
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
  p.reforco += valorDaTroca(p.trocasFeitas)+(p.evento===3?3:0);
  p.trocasFeitas++;
  for (const c of cartas) {
    mao.splice(mao.indexOf(c), 1);
    p.descarte.push(c);
    // +2 direto no território da carta, se ele for seu
    if (!c.startsWith('coringa') && p.dono[c] === j) p.exercitos[c] += REGRAS.bonusCartaNoTerritorio;
  }
  // toda troca revela um evento, e quem trocou já sente o efeito
  if (p.eventos) {
    sortearEvento(p);
    p.reforco = Math.max(1, p.reforco + bonusEvento(p, j));
  }
  return true;
}

export const trocaObrigatoria = (p) => p.fase === 'reforcar' && p.jogadores[jogadorDaVez(p)].cartas.length >= REGRAS.trocaObrigatoriaCom;

export const PORTOS = [
  {
    "territorio": "passagem-do-norte",
    "x": 1195,
    "y": 150
  },
  {
    "territorio": "terebintia",
    "x": 1290,
    "y": 187
  },
  {
    "territorio": "terebintia",
    "x": 1350,
    "y": 302
  },
  {
    "territorio": "ilha-de-ramandu",
    "x": 1364,
    "y": 345
  },
  {
    "territorio": "ilhas-solitarias",
    "x": 1174,
    "y": 407
  },
  {
    "territorio": "arquipelago-da-manha",
    "x": 1274,
    "y": 451
  },
  {
    "territorio": "arquipelago-da-manha",
    "x": 1318,
    "y": 506
  },
  {
    "territorio": "fim-do-mundo",
    "x": 1427,
    "y": 517
  },
  {
    "territorio": "ilha-de-ramandu",
    "x": 1427,
    "y": 421
  },
  {
    "territorio": "fim-do-mundo",
    "x": 1470,
    "y": 470
  },
  {
    "territorio": "costa-dourada",
    "x": 972,
    "y": 572
  },
  {
    "territorio": "sob-a-terra",
    "x": 1030,
    "y": 593
  },
  {
    "territorio": "montanhas-do-sul",
    "x": 928,
    "y": 750
  },
  {
    "territorio": "reino-de-harfang",
    "x": 978,
    "y": 772
  }
];
export const NAVAL={limite:5,custo:2,carga:3,converter:true};
export const porto=(a,b)=>PORTOS.findIndex((v,i)=>v.territorio===a && PORTOS[i^1].territorio===b);
export const bloqueado=(p,a,b)=>!!p.frota && p.frota.navios[porto(b,a)]!=null;
export function ativarNavios(p){
  p.frota={navios:{},perdas:p.jogadores.map(()=>0)};
  turnoNaval(p);
}
function turnoNaval(p){
  Object.assign(p.frota,{usados:[],tentativas:[],construiu:false,
    bonus:regioesDominadas(p,jogadorDaVez(p)).reduce((n,r)=>n+REGIOES[r].bonus,0)});
}
export const reserva=(p,j)=>NAVAL.limite-p.frota.perdas[j]-Object.values(p.frota.navios).filter(x=>x===j).length;

// A mesma consulta habilita os comandos do painel e valida as ações do motor.
export function ordemNaval(p,i){
  const f=p.frota,j=jogadorDaVez(p),a=PORTOS[i]?.territorio,b=PORTOS[i^1]?.territorio;
  if(!f||!Number.isInteger(i)||!a||p.vencedor!=null||p.dono[a]!==j)return '';
  if(p.fase==='reforcar'&&!trocaObrigatoria(p)){
    if(f.navios[i]===j)return f.construiu?'':'Recolher';
    if(reserva(p,j)>0 && p.reforco-f.bonus>=NAVAL.custo)return 'Construir';
  }
  if(f.usados.includes(i))return '';
  if(p.fase==='atacar'&&p.rodada>=2&&p.dono[b]!==j&&f.navios[i^1]!=null){
    if(f.navios[i]===j)return 'Desafiar';
    if(f.perdas[j]===NAVAL.limite && p.exercitos[a]>1 && !f.tentativas.includes(i))return 'Romper';
  }
  if(p.fase==='remanejar'&&p.dono[b]===j&&f.navios[i]===j&&p.podeMover[a]>0&&p.exercitos[a]>1)return 'Transportar';
  return '';
}
export function estaleiro(p,i){
  const cmd=ordemNaval(p,i);
  if(cmd==='Recolher')delete p.frota.navios[i];
  else if(cmd==='Construir'){
    p.reforco-=NAVAL.custo;
    p.frota.navios[i]=jogadorDaVez(p);
    p.frota.construiu=true;
  }else return false;
  return true;
}
export function transportar(p,i,n){
  if(ordemNaval(p,i)!=='Transportar')return false;
  const a=PORTOS[i].territorio,b=PORTOS[i^1].territorio;
  if(!Number.isInteger(n)||n<1||n>Math.min(NAVAL.carga,p.podeMover[a],p.exercitos[a]-1))return false;
  p.exercitos[a]-=n;p.exercitos[b]+=n;p.podeMover[a]-=n;
  p.frota.usados.push(i);
  return true;
}
export function combateNaval(romper=false,rng=Math.random){
  const dados=()=>Array.from({length:romper?1:3},()=>1+Math.floor(rng()*6)).sort((a,b)=>b-a);
  const a=dados(),d=dados(),v=a.filter((x,k)=>x>d[k]).length;
  return {a,d,venceu:v>a.length/2,afunda:!romper&&(v===0||v===3),romper};
}
export function desafiar(p,i,rng=Math.random){
  const cmd=ordemNaval(p,i);
  if(!['Romper','Desafiar'].includes(cmd))return null;
  const f=p.frota,r=combateNaval(cmd==='Romper',rng);
  (r.romper?f.tentativas:f.usados).push(i);
  const k=r.venceu?i^1:i;
  if(r.romper&&!r.venceu)p.exercitos[PORTOS[i].territorio]--;
  else{
    if(r.afunda)f.perdas[f.navios[k]]++;
    delete f.navios[k];
  }
  anotar(p,'Mar • '+TERRITORIOS[PORTOS[k].territorio].nome+' perdeu '+(r.afunda?'um navio definitivamente':r.romper&&!r.venceu?'uma tropa':'a posição no porto'));
  return r;
}

// Crônicas. Apenas os identificadores e a pilha restante entram no salvamento.
export const OBJETIVOS=[
  ['A coroa de Cair Paravel',['cair-paravel','tashbaan','reino-de-harfang']],
  ['O trono de gelo',['castelo-da-feiticeira','campos-de-gelo','passagem-do-norte']],
  ['Guardiões das passagens',['ponte-de-beruna','passagem-do-oeste','porta-subterranea']],
  ['Senhores do mar',['galma','ilhas-solitarias','fim-do-mundo']],
  ['A aliança das florestas',['grandes-bosques','floresta-selvagem','bosque-entre-os-mundos']],
  ['Os seis horizontes',[]],
  ['A estrada dos gigantes',['vale-dos-gigantes','ettinsmoor','ruinas-de-harfang']],
  ['O caminho do lampião',['ermo-do-lampiao','lantern-waste','grandes-bosques']],
  ['As três montanhas',['montanhas-ocidentais','montanhas-do-sul','penhascos-do-norte']],
  ['Portos do amanhecer',['terebintia','ilha-de-ramandu','arquipelago-da-manha']],
  ['O pacto das sombras',['poco-das-sombras','cavernas-profundas','bismo']],
  ['Rota das especiarias',['calormania','deserto-do-sul','costa-dourada']],
  ['O rio dos reis',['rio-shribble','ponte-de-beruna','cair-paravel']],
  ['Caravanas do poente',['terras-do-oeste','campina-ocidental','charneca-ocidental']],
  ['O mar sem fim',['mar-oriental','ilha-de-ramandu','fim-do-mundo']],
  ['A chave do abismo',['sob-a-terra','porta-subterranea','costa-dourada']],
  ['Os vales livres',['planicies-de-narnia','colinas-de-arquelandia','terras-do-sul']],
  ['Da neve ao mar',['ermo-do-norte','passagem-do-norte','galma']],
  ...['Soberania do gelo','Reino do crepúsculo','O coração do reino','Império de areia','Almirante do leste','Senhor das profundezas'].map((nome,i)=>
    [nome,Object.keys(TERRITORIOS).filter(t=>TERRITORIOS[t].regiao===Object.keys(REGIOES)[i]),'regiao']),
  ['A muralha real',['cair-paravel','ponte-de-beruna'],'forte'],
  ['A vigília do norte',['penhascos-do-norte','castelo-da-feiticeira'],'forte'],
  ['As sentinelas do mar',['ilhas-solitarias','terebintia'],'forte'],
  ['Guarda do deserto',['tashbaan','deserto-do-sul'],'forte'],
  ['Defensores da mata',['grandes-bosques','ermo-do-lampiao'],'forte'],
  ['Bastiões de pedra',['reino-de-harfang','poco-das-sombras'],'forte'],
];
export const EVENTOS=[
  ['Colheita dourada','Todos recebem mais 3 reforços livres no início do turno.'],
  ['Inverno implacável','Cada jogador recebe 2 reforços livres a menos, com um mínimo de 1. Os bônus regionais continuam valendo.'],
  ['A pena da fênix','Cada jogador ganha 2 almas ao iniciar o turno, até o limite de 6.'],
  ['Caravana de Tashbaan','Cada troca de cartas rende mais 3 reforços livres.'],
  ['Cavalaria da alvorada','Quem começar o turno com menos territórios que a média dos jogadores ativos recebe 5 reforços livres extras.'],
  ['Aurora boreal','A primeira conquista de cada jogador nesta rodada recebe 2 exércitos extras imediatamente.'],
  ...Object.values(REGIOES).map(r=>['Aliança · '+r.nome,'Quem tiver ao menos 2 territórios em '+r.nome+' recebe 3 reforços extras.']),
  ...Object.values(REGIOES).map(r=>['Revolta · '+r.nome,'No início do turno, cada território seu em '+r.nome+' perde 1 exército, preservando a última tropa.']),
  ...Object.values(REGIOES).map(r=>['Milícia · '+r.nome,'No início do turno, cada território seu em '+r.nome+' com apenas 1 exército ganha mais 1.']),
  ['O chamado do rei','Quem controla Cair Paravel recebe 4 reforços extras.'],
  ['Conselho dos sábios','Quem tem menos de 2 almas ganha 2 ao iniciar o turno.'],
  ['Eclipse','Cada jogador perde 1 alma ao iniciar o turno, se tiver alguma.'],
  ['Arquivos reais','Cada jogador compra uma carta de território ao iniciar seu turno, se houver cartas.'],
  ['Marcha forçada','Cada conquista recebe 1 exército extra no território ocupado.'],
  ['A grande dispersão','Cada território seu com 6 ou mais tropas perde 2 no início do turno.'],
  ['Pacto dos pequenos','Quem não domina nenhuma região inteira recebe 2 reforços extras.'],
  ['Tributo das coroas','Cada região inteira sob seu domínio dá mais 2 reforços.'],
  ['Rota dos navegantes','Receba 1 reforço por território com porto, até 4.'],
  ['Fortuna do viajante','Quem começar a vez sem cartas de território compra 2, se disponíveis.'],
  ['Recrutas da fronteira','Até 3 territórios seus com 1 tropa e vizinhos inimigos recebem 1 exército cada, por ordem do mapa.'],
  ['A guarda de Beruna','O dono da Ponte de Beruna recebe 4 exércitos nela ao iniciar seu turno.'],
  ['Refúgio nas colinas','Quem tiver ao menos 5 territórios com uma só tropa recebe 4 reforços.'],
  ['Festival das lanternas','Ganhe 1 alma por invocação na mão ao iniciar o turno, até 6 almas.'],
  ['Mensageiros da vitória','A primeira conquista do turno rende 2 almas, até o limite de 6.'],
  ['A marcha dos livres','Receba 1 reforço por região em que tenha presença.'],
];
export function progressoObjetivo(p,j){
  const [nome,locais,tipo]=OBJETIVOS[p.objetivos[j]];
  const meus=territoriosDe(p,j);
  const minimo=Math.floor(Object.keys(p.dono).length/p.jogadores.length)+5;
  const requisitos=tipo==='regiao'?[[REGIOES[TERRITORIOS[locais[0]].regiao].nome+' · '+locais.filter(t=>p.dono[t]===j).length+'/'+locais.length,locais.every(t=>p.dono[t]===j)]]:
    locais.length?locais.map(id=>[TERRITORIOS[id].nome,p.dono[id]===j&&(tipo!=='forte'||p.exercitos[id]>=4)]):
    Object.entries(REGIOES).map(([id,r])=>[r.nome,meus.filter(t=>TERRITORIOS[t].regiao===id).length>=2]);
  return {nome,tipo,minimo,total:meus.length,requisitos,completo:meus.length>=minimo&&requisitos.every(r=>r[1])};
}
const vezAtual=p=>p.rodada*p.ordem.length+p.vez;
export const proximaRodadaDeEvento=p=>(Math.floor(p.rodada/REGRAS.rodadasPorEvento)+1)*REGRAS.rodadasPorEvento;
/** O evento vale por uma volta completa na mesa: cada jogador passa por ele uma vez. */
function sortearEvento(p){
  if(!p.eventos.length){
    p.eventos=embaralhar(EVENTOS.map((_,i)=>i));
    const fim=p.eventos.length-1;
    if(p.eventos[0]===p.evento)[p.eventos[0],p.eventos[fim]]=[p.eventos[fim],p.eventos[0]];
  }
  p.evento=p.eventos.shift();
  p.eventoFim=vezAtual(p)+p.ordem.length;
  anotar(p,'Rodada '+p.rodada+' · '+EVENTOS[p.evento][0]);
}
function bonusEvento(p,j){
  if(p.evento===0)return 3;
  if(p.evento===1){
    const base=Math.max(REGRAS.minimoReforco,Math.floor(territoriosDe(p,j).length/REGRAS.territoriosPorExercito));
    return -Math.min(2,base-1);
  }
  if(p.evento===2)p.jogadores[j].almas=Math.min(MAX_ALMAS,p.jogadores[j].almas+2);
  if(p.evento===4&&territoriosDe(p,j).length*p.jogadores.filter(x=>x.vivo).length<Object.keys(p.dono).length)return 5;
  const id=p.evento;
  if(id==null)return 0;
  const jogador=p.jogadores[j],meus=territoriosDe(p,j);
  const almas=n=>jogador.almas=Math.min(6,Math.max(0,jogador.almas+n));
  function comprar(n){
    for(let i=0;i<n;i++){
      const c=comprarCarta(p);
      if(c)jogador.cartas.push(c);
    }
  }
  if(id>=6&&id<24){
    const regiao=Object.keys(REGIOES)[(id-6)%6];
    const locais=meus.filter(t=>TERRITORIOS[t].regiao===regiao);
    if(id<12)return locais.length>=2?3:0;
    for(const t of locais){
      if(id<18)p.exercitos[t]=Math.max(1,p.exercitos[t]-1);
      else if(p.exercitos[t]===1)p.exercitos[t]++;
    }
  }
  switch(id){
    case 24:return meus.includes('cair-paravel')?4:0;
    case 25:if(jogador.almas<2)almas(2);break;
    case 26:almas(-1);break;
    case 27:comprar(1);break;
    case 29:for(const t of meus)if(p.exercitos[t]>=6)p.exercitos[t]-=2;break;
    case 30:return regioesDominadas(p,j).length?0:2;
    case 31:return regioesDominadas(p,j).length*2;
    case 32:return Math.min(4,meus.filter(t=>PORTOS.some(a=>a.territorio===t)).length);
    case 33:if(!jogador.cartas.length)comprar(2);break;
    case 34:for(const t of Object.keys(TERRITORIOS).filter(t=>p.dono[t]===j&&p.exercitos[t]===1&&alvosDe(p,t).length).slice(0,3))p.exercitos[t]++;break;
    case 35:if(p.dono['ponte-de-beruna']===j)p.exercitos['ponte-de-beruna']+=4;break;
    case 36:return meus.filter(t=>p.exercitos[t]===1).length>=5?4:0;
    case 37:almas(jogador.invocacoes.length);break;
    case 39:return new Set(meus.map(t=>TERRITORIOS[t].regiao)).size;
  }
  return 0;
}
