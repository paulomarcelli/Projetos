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
