import { passoBot } from './bots.js';
import { som, trilha } from './som.js';
import { arena, nau } from './naval.js';
import { PODERES, comprarInvocacao } from './regras.js';
// Telas da partida offline: montar os jogadores, sorteio das cartas, o mapa e a ponte com o duelo.
import {
  OBJETIVOS, EVENTOS, proximaRodadaDeEvento, progressoObjetivo, NAVAL, PORTOS, porto, reserva, ativarNavios, ordemNaval, estaleiro, transportar, desafiar, bloqueado, FACCOES, REGIOES, TERRITORIOS, VIZINHOS, ROTAS, LARGURA_MAPA, ALTURA_MAPA,
  sortearFaccoes, novaPartida, jogadorDaVez, territoriosDe, regioesDominadas, colocar, podeAtacarDe, alvosDe,
  proximaFase, remanejar, registrarRolada, maxOcupar, ocupar, trocaValida, valorDaTroca, trocar, trocaObrigatoria, simboloDe,
} from './partida.js';

const CHAVE = 'war-narnia-partida';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let ctx = null; // { mostrar, estado }
let p = null; // a partida
let selecionado = null;
let batalha = null; // { de, para }
let escolhidas = new Set(); // cartas marcadas para trocar

// ---------- cartas de território (todas no mesmo modelo) ----------
const ICONES = {
  espada: '<path d="M11 1h2v12h-2zM8 13h8v2H8zM11 15h2v5h-2zM10 20h4v2h-4z"/>',
  escudo: '<path d="M4 3h16v8c0 5-4 8-8 10-4-2-8-5-8-10zM7 6v5c0 3 2 5 5 7V6z"/>',
  lampiao: '<path fill-rule="evenodd" d="M10 1h4v2h-4zM7 3h10v3H7zM8 6h8v11H8zM10 8v7h4V8zM6 17h12v3H6zM9 20h6v2H9z"/><path d="M11 10h2v4h-2z"/>',
  coringa: '<path d="M12 1l3 7 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z"/>',
};
const icone = (simbolo, classe = 'simbolo') =>
  `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${ICONES[simbolo]}</svg>`;
const NOME_SIMBOLO = { espada: 'espada', escudo: 'escudo', lampiao: 'lampião', coringa: 'coringa' };

// o recorte do mapa em volta do território vira a imagem da carta
const RECORTE = { l: 220, a: 150 };
function recorte(x, y) {
  const cx = Math.min(Math.max(x - RECORTE.l / 2, 0), LARGURA_MAPA - RECORTE.l);
  const cy = Math.min(Math.max(y + 14 - RECORTE.a / 2, 0), ALTURA_MAPA - RECORTE.a);
  return [
    `background-size:${((LARGURA_MAPA / RECORTE.l) * 100).toFixed(2)}% auto`,
    `background-position:${((cx / (LARGURA_MAPA - RECORTE.l)) * 100).toFixed(2)}% ${((cy / (ALTURA_MAPA - RECORTE.a)) * 100).toFixed(2)}%`,
  ].join(';');
}

export function cartaHTML(carta, { tamanho = '', marcada = false, botao = false } = {}) {
  const coringa = carta.startsWith('coringa');
  const t = TERRITORIOS[carta];
  const simbolo = simboloDe(carta);
  const nome = coringa ? 'CORINGA' : t.nome.toUpperCase();
  const regiao = coringa ? 'vale qualquer símbolo' : REGIOES[t.regiao].nome;
  const img = `background: center / cover url(artes/${coringa?'coringa':carta}.webp)`;
  const tag = botao ? 'button' : 'div';
  const extra = botao ? ` type="button" data-carta="${carta}" aria-pressed="${marcada}"` : '';
  const rotulo = `Carta ${coringa ? 'coringa' : `de ${t.nome}, ${regiao}`}, símbolo ${NOME_SIMBOLO[simbolo]}`;
  return `<${tag} class="carta r-${coringa ? 'coringa' : t.regiao} ${tamanho}${marcada ? ' marcada' : ''}"${extra} aria-label="${esc(rotulo)}">
    <span class="carta-topo">${coringa ? 'CORINGA' : 'TERRITÓRIO'}</span>
    <span class="carta-nome">${esc(nome)}</span>
    <span class="carta-img" style="${img}"></span>
    <span class="carta-pe"><span class="carta-regiao">${esc(regiao)}</span>${icone(simbolo)}</span>
  </${tag}>`;
}

// ---------- montar a partida ----------
function linhaJogador(i) {
  const opcoes = ['<option value="">Sortear</option>', ...Object.entries(FACCOES).map(([id, f]) => `<option value="${id}">${f.nome}</option>`)].join('');
  return `<div class="jogador-linha">
    <label for="nome-${i}">Jogador ${i + 1}</label>
    <canvas class="retrato" width="288" height="168"></canvas><input id="nome-${i}" maxlength="14" value="Jogador ${i + 1}" autocomplete="off" />
    <label class="sr" for="faccao-${i}">Exército do jogador ${i + 1}</label>
    <select id="faccao-${i}">${opcoes}</select>
    <select aria-label="Controle do jogador ${i+1}" id="controle-${i}"><option value="humano">Humano</option><option value="bot">Computador</option></select>
  </div>`;
}

function montarJogadores(n) {
  const guardados = [...document.querySelectorAll('.jogador-linha')].map((_, i) => ({ nome: $(`nome-${i}`).value, controle: $(`controle-${i}`).value, f: $(`faccao-${i}`).value }));
  $('lista-jogadores').innerHTML = Array.from({ length: n }, (_, i) => linhaJogador(i)).join('');
  guardados.slice(0, n).forEach((g, i) => {
    $(`nome-${i}`).value = g.nome;
    $(`faccao-${i}`).value = g.f; $(`controle-${i}`).value=g.controle;
  });
  $('aviso-nova').textContent = '';
}

function comecarPartida() {
  const linhas = [...document.querySelectorAll('.jogador-linha')];
  const escolhas = linhas.map((_, i) => $(`faccao-${i}`).value || null);
  const repetidas = escolhas.filter((f, i) => f && escolhas.indexOf(f) !== i);
  if (repetidas.length) {
    $('aviso-nova').textContent = `Dois jogadores escolheram ${FACCOES[repetidas[0]].nome}. Cada exército só pode ter um dono.`;
    return;
  }
  const faccoes = sortearFaccoes(escolhas);
  const jogadores = linhas.map((_, i) => ({ nome: $(`nome-${i}`).value.trim() || `Jogador ${i + 1}`, bot:$(`controle-${i}`).value==="bot", faccao: faccoes[i] }));
  if(jogadores.every(j=>j.bot)){$('aviso-nova').textContent='Escolha pelo menos um jogador humano.';return}
  for(const j of jogadores)if(j.bot)j.nome='CPU · '+j.nome;
  p = novaPartida(jogadores);
  if($('navios').checked) ativarNavios(p);
  salvar();
  ctx.mostrar('sorteio');
}

// ---------- sorteio dos territórios ----------
function desenharSorteio() {
  $('sorteio-ordem').textContent = `Ordem dos turnos: ${p.ordem.map((j) => p.jogadores[j].nome).join(' → ')}.`;
  $('sorteio-maos').innerHTML = p.ordem
    .map((j, n) => {
      const jog = p.jogadores[j];
      const f = FACCOES[jog.faccao];
      const cartas = jog.distribuicao.map((c, k) => `<li style="--k:${k}">${cartaHTML(c, { tamanho: 'mini' })}</li>`).join('');
      return `<section class="mao" style="--cor:${f.cor}">
        <h3><span class="ficha" style="background:${f.cor}"></span>${n + 1}º · ${esc(jog.nome)} · ${f.nome} <small>${jog.distribuicao.length} territórios</small></h3>
        <ul class="cartas">${cartas}</ul>
      </section>`;
    })
    .join('');
}

// ---------- o mapa ----------
const FASES = { reforcar: 'REFORÇAR', atacar: 'ATACAR', remanejar: 'REMANEJAR' };

function dica() {
  const j = jogadorDaVez(p);
  const nome = p.jogadores[j].nome;
  if (p.vencedor !== null) return `${p.jogadores[p.vencedor].nome} venceu!`;
  if (p.fase === 'reforcar') {
    if (trocaObrigatoria(p)) return `${nome}: você tem 5 cartas. Troque 3 antes de colocar os exércitos.`;
    if (p.reforco > 0) return `${nome}: coloque ${p.reforco} ${p.reforco === 1 ? 'exército' : 'exércitos'}. Clique nos seus territórios.${p.rodada === 1 ? ' Na 1ª rodada ninguém ataca.' : ''}`;
    return `${nome}: reforço colocado. ${p.rodada === 1 ? 'Passe a vez.' : 'Siga para o ataque.'}`;
  }
  if (p.fase === 'atacar') {
    if (!selecionado) return `${nome}: escolha um território seu com 2 ou mais exércitos para atacar.`;
    return `${TERRITORIOS[selecionado].nome} ataca: escolha um vizinho inimigo (marcado em vermelho).`;
  }
  if (!selecionado) return `${nome}: mova exércitos entre territórios seus vizinhos, ou passe a vez.`;
  return `Clique num vizinho seu para mandar 1 exército de ${TERRITORIOS[selecionado].nome} (${p.podeMover[selecionado] ?? 0} podem sair).`;
}

function alvosAtuais() {
  if (!selecionado) return [];
  if (p.fase === 'atacar') return alvosDe(p, selecionado);
  if (p.fase === 'remanejar') return [...VIZINHOS[selecionado]].filter((v) => p.dono[v] === p.dono[selecionado]);
  return [];
}

const insignias={
  narnia:'M-12 -5L-6 0 0 -8 6 0 12 -5 9 5H-9ZM-9 7H9V9H-9Z',
  feiticeira:'M-1.5 -10H1.5V-3L8 -7 10 -4 3 0 10 4 8 7 1.5 3V10H-1.5V3L-8 7 -10 4 -3 0 -10 -4 -8 -7 -1.5 -3Z',
  telmarinos:'M-10 -8H-6V-4H-2V-8H2V-4H6V-8H10V-1L7 1 9 9H2V3H-2V9H-9L-7 1 -10 -1Z',
  calormanos:'M2 -9A9 9 0 1 0 9 5A8 8 0 0 1 2 -9M7 -9L9 -5 13 -4 9 -2 7 2 5 -2 1 -4 5 -5Z'
};
function brasao(id){
  return `<svg aria-hidden="true" viewBox="0 0 48 60">
    <path fill="#30190c" d="M0 6L24 0 48 6 46 36Q45 50 24 60Q3 50 2 36Z"/>
    <path fill="var(--metal)" d="M3 8L24 3 45 8 43 36Q42 48 24 56Q6 48 5 36Z"/>
    <path fill="var(--cor)" stroke="#422615" stroke-width="2" d="M6 11L24 6 42 11 40 36Q39 46 24 53Q9 46 8 36Z"/>
    <path fill="var(--campo)" d="M6 11L24 6 42 11 41 26H7Z"/>
    <path fill="var(--metal)" transform="translate(24 16) scale(.83)" d="${insignias[id]}"/>
    <path fill="#361709" opacity=".11" d="M24 26H41L40 36Q39 46 24 53Z"/>
    <path stroke="var(--metal)" stroke-width="2" d="M6 25H42"/>
  </svg>`;
}

function desenharMapa(mudou=null) {
  const j=jogadorDaVez(p);
  const cpu=!!p.jogadores[j].bot&&p.vencedor==null;
  $('tela-mapa').classList.toggle('cpu',cpu);
  for(const el of [$('marcadores'),$('suporte'),$('acoes-cartas'),$('frota'),$('proxima')])el.inert=cpu;
  $('cronicas').hidden=!p.objetivos;
  $('meu-objetivo').disabled=cpu;
  programarBot();
  $('ver-evento').disabled=p.evento==null;
  $('ver-evento').textContent=p.evento==null?`Evento na rodada ${proximaRodadaDeEvento(p)} ou numa troca`:EVENTOS[p.evento][0];
  $('abrir-compras').disabled=p.vencedor!=null;
  const f = FACCOES[p.jogadores[j].faccao];
  $('vez').innerHTML = `<span class="ficha" style="background:${f.cor}"></span>VEZ DE ${esc(p.jogadores[j].nome.toUpperCase())} <small>${f.nome} · rodada ${p.rodada}</small>`;
  for (const li of document.querySelectorAll('#fases li')) {
    li.classList.toggle('atual', li.dataset.fase === p.fase);
    li.classList.toggle('pula', p.rodada === 1 && li.dataset.fase !== 'reforcar');
  }
  $('dica').textContent = dica();

  const alvos = alvosAtuais();
  if(mudou && p.reforco>0){
    const btn=document.querySelector(`[data-t="${mudou}"]`);
    btn.querySelector('b').textContent=p.exercitos[mudou];
    btn.dataset.digitos=String(p.exercitos[mudou]).length;
    btn.title=btn.title.replace(/\d+ exércitos?$/,p.exercitos[mudou]+' exércitos');
    btn.setAttribute('aria-label',btn.title);
  } else {
  $('marcadores').innerHTML = Object.values(TERRITORIOS)
    .map((t) => {
      const dono = p.jogadores[p.dono[t.id]];
      const fc = FACCOES[dono.faccao];
      const classes = ['marcador'];
      if (t.id === selecionado) classes.push('selecionado');
      if (alvos.includes(t.id)) classes.push(p.fase === 'atacar' ? 'alvo' : 'amigo');
      const ativo = clicavel(t.id, alvos);
      const nome = `${t.nome}: ${dono.nome}, ${fc.nome}, ${p.exercitos[t.id]} ${p.exercitos[t.id] === 1 ? 'exército' : 'exércitos'}`;
      return `<button type="button" class="${classes.join(' ')}" data-t="${t.id}" ${ativo ? '' : 'aria-disabled="true"'}
        style="left:${(t.x / LARGURA_MAPA) * 100}%;top:${(t.y / ALTURA_MAPA) * 100}%;--cor:${fc.cor};--txt:${fc.texto}"
        aria-label="${esc(nome)}" title="${esc(nome)}" data-reino="${dono.faccao}" data-digitos="${String(p.exercitos[t.id]).length}">${brasao(dono.faccao)}<b>${p.exercitos[t.id]}</b></button>`;
    })
    .join('');

  }
  // as rotas do território escolhido
  $('rotas').innerHTML = alvos
    .map((v) => {
      const a = TERRITORIOS[selecionado];
      const b = TERRITORIOS[v];
      const mar = ROTAS.some((r) => r.tipo === 'mar' && ((r.a === a.id && r.b === v) || (r.b === a.id && r.a === v)));
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${p.fase === 'atacar' ? 'r-ataque' : 'r-amigo'}${mar ? ' r-mar' : ''}"/>`;
    })
    .join('');

  // placar dos jogadores
  $('jogadores').innerHTML = p.ordem
    .map((idx) => {
      const jog = p.jogadores[idx];
      const fc = FACCOES[jog.faccao];
      const ts = territoriosDe(p, idx);
      const total = ts.reduce((s, t) => s + p.exercitos[t], 0);
      const regioes = regioesDominadas(p, idx).map((r) => REGIOES[r].nome).join(', ');
      const almas = Array.from({ length: 6 }, (_, k) => `<i class="${k < jog.almas ? 'cheia' : ''}"></i>`).join('');
      return `<li class="${idx === j ? 'da-vez' : ''}${jog.vivo ? '' : ' fora'}" style="--cor:${fc.cor}">
        <b>${esc(jog.nome)}<small>${fc.nome}${jog.vivo ? '' : ' · fora do jogo'}</small></b>
        <span>${ts.length} territórios · ${total} exércitos · ${jog.cartas.length} cartas</span>
        <span class="almas" aria-label="${jog.almas} de 6 almas">ALMAS ${almas}</span>
        ${regioes ? `<span class="regioes">Domina: ${esc(regioes)}</span>` : ''}
      </li>`;
    })
    .join('');

  if(!mudou){desenharMao();mapearPortos();}
  const proxima = $('proxima');
  proxima.textContent = p.fase === 'reforcar' && p.rodada > 1 ? 'IR PARA O ATAQUE ›' : p.fase === 'atacar' ? 'IR PARA O REMANEJAMENTO ›' : 'PASSAR A VEZ ›';
  proxima.disabled = p.vencedor !== null || (p.fase === 'reforcar' && (p.reforco > 0 || trocaObrigatoria(p)));
  $('registro').textContent = p.registro.slice(0, 3).join(' ');
}

function clicavel(id, alvos) {
  const j = jogadorDaVez(p);
  if (p.vencedor !== null) return false;
  if (p.fase === 'reforcar') return p.dono[id] === j && p.reforco > 0 && !trocaObrigatoria(p);
  if (p.fase === 'atacar') return podeAtacarDe(p, id) || alvos.includes(id);
  return (p.dono[id] === j && (p.podeMover[id] ?? 0) > 0) || alvos.includes(id);
}

function clicarTerritorio(id) {
  const alvos = alvosAtuais();
  if (!clicavel(id, alvos)) return;
  if (p.fase === 'reforcar') {
    colocar(p, id, 1);
    som('tropa');
  } else if (p.fase === 'atacar') {
    if(alvos.includes(id)&&bloqueado(p,selecionado,id)) return frota(porto(selecionado,id));
    if (alvos.includes(id)) return abrirDuelo(selecionado, id);
    selecionado = selecionado === id ? null : id;
  } else if (alvos.includes(id)) {
    if(p.frota&&porto(selecionado,id)>=0)return frota(porto(selecionado,id));
    remanejar(p, selecionado, id);
    if ((p.podeMover[selecionado] ?? 0) < 1) selecionado = null;
  } else {
    selecionado = selecionado === id ? null : id;
  }
  if(p.fase==='reforcar') {
    clearTimeout(pendente);
    pendente=setTimeout(salvar,100);
    desenharMapa(id);
  } else {salvar();desenharMapa();}
  document.querySelector(`.marcador[data-t="${id}"]`)?.focus();
}

/** Diz se saiu um evento novo desde a foto tirada antes da jogada. */
const fotoEvento = () => p.evento+'/'+p.eventoFim;
const saiuEvento = (antes) => p.evento!=null&&antes!==fotoEvento();

function avancar() {
  const eventoAntes=fotoEvento();
  const antes = jogadorDaVez(p);
  if (!proximaFase(p)) return;
  selecionado = null;
  monteAberto=null;escolhidas.clear();
  const ganhou = p.novaCarta;
  p.novaCarta = null;
  salvar();
  desenharMapa();
  if(p.vitoriaObjetivo)return abrirCronica('vitoria');
  if (jogadorDaVez(p) === antes) return;
  const vez = () => saiuEvento(eventoAntes)?abrirCronica('evento'):anunciar(`Vez de ${p.jogadores[jogadorDaVez(p)].nome}`);
  if (ganhou&&!p.jogadores[antes].bot) revelarCarta(ganhou, vez);
  else vez();
}

/** A carta ganha no fim do turno aparece grande, antes de passar a vez. */
function revelarCarta({ jogador, carta }, depois) {
    som('nova');
  const jog = p.jogadores[jogador];
  $('revelar-quem').textContent = `${jog.nome} conquistou território neste turno e ganhou uma carta`;
  $('revelar-carta').innerHTML = cartaHTML(carta, { tamanho: 'grande' });
  const dlg = $('dlg-revelar');
  dlg.addEventListener('close', depois, { once: true });
  dlg.showModal();
  $('revelar-ok').focus();
}

function anunciar(texto) {
    som('tambor');som('trombeta');
  const el = $('anuncio');
  el.textContent = texto;
  el.classList.remove('mostra');
  void el.offsetWidth;
  el.classList.add('mostra');
}

// ---------- a tábua de madeira: dois montes (território e invocações); clicar abre o leque ----------
let monteAberto = null; // 'territorio' | 'invocacao' | null

// Cartas de invocação
const INVOCACOES = [
  { id: 'aslan', nome: 'Aslam', faccao: 'narnia' },
  { id: 'pedro', nome: 'Rei Pedro', faccao: 'narnia' },
  { id: 'susana', nome: 'Rainha Susana', faccao: 'narnia' },
  { id: 'edmundo', nome: 'Rei Edmundo', faccao: 'narnia' },
  { id: 'lucia', nome: 'Rainha Lúcia', faccao: 'narnia' },
  { id: 'jadis', nome: 'Jadis, a Feiticeira Branca', faccao: 'feiticeira' },
];

export function cartaInvocacaoHTML(inv) {
  const {nome,titulo,texto,custo}=PODERES[inv.id];
  return `<button type="button" class="grimorio" data-virar="${inv.id}" aria-pressed="false" aria-label="${nome}, ${custo} almas. Ver habilidade">
    <span class="folha">
      <span class="face retrato-carta" style="background:center / cover url(artes/${inv.id}.webp)"></span>
      <span class="face poder"><b>${nome}</b><strong>${titulo}</strong><span>${texto}</span><em>${custo} almas</em></span>
    </span>
    <span class="virar-texto">↻ Ver habilidade</span>
  </button>`;
}

export function virarCarta(event){
    
  const carta=event.target.closest('button[data-virar]');
  if(!carta)return;

  const {nome,titulo,texto,custo}=PODERES[carta.dataset.virar];
  const verso=carta.getAttribute('aria-pressed')!=='true';
  carta.setAttribute('aria-pressed',String(verso));
  carta.setAttribute('aria-label',verso?
    `${nome}. ${titulo}. ${texto} ${custo} almas. Ver frente`:
    `${nome}, ${custo} almas. Ver habilidade`);
  carta.querySelector('.virar-texto').textContent=verso?'↻ Ver frente':'↻ Ver habilidade';
}

function abrirMonte(nome) {
    som(monteAberto===nome?'fechar':'abrir');
  const leque=document.querySelector('.prateleira');
  if(monteAberto===nome && !matchMedia('(prefers-reduced-motion: reduce)').matches && !leque.dataset.saindo){
    leque.dataset.saindo='1';
    leque.animate([{opacity:1},{opacity:0,transform:'scale(.9)'}],130).onfinish=()=>{
      delete leque.dataset.saindo;
      if(monteAberto===nome){monteAberto=null;desenharMao();}
    };
    return;
  }
  monteAberto = monteAberto === nome ? null : nome;
  desenharMao();
  if(monteAberto) requestAnimationFrame(()=>{
    if(leque.getBoundingClientRect().bottom>innerHeight)leque.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  });
}

function desenharMao() {
  const j = jogadorDaVez(p);
  const jog = p.jogadores[j];
  if(jog.bot)monteAberto=null;
  $('n-territorio').textContent = jog.cartas.length;
  $('n-invocacao').textContent = jog.invocacoes?.length ?? 0;
  $('suporte').classList.toggle('chama', trocaObrigatoria(p) || (p.fase === 'reforcar' && temTroca(jog.cartas)));
  $('aviso-cartas').hidden = monteAberto !== 'territorio';
  $('baralho-n').textContent = p.baralho.length;
  $('troca-valor').textContent = `+${valorDaTroca(p.trocasFeitas)+(p.evento===3?3:0)}`;
  $('almas-n').textContent = jog.almas;
  for (const [nome, el] of [['territorio', $('monte-territorio')], ['invocacao', $('monte-invocacao')]]) {
    el.setAttribute('aria-expanded', String(monteAberto === nome));
  }
  $('suporte').dataset.aberto = monteAberto ?? '';
  $('mao').hidden = monteAberto !== 'territorio';
  $('linha-troca').hidden = false;
  $('invocacoes').hidden = monteAberto !== 'invocacao';
  if (monteAberto === 'invocacao') {
    $('invocacoes').style.setProperty('--total',jog.invocacoes?.length||1);
    $('invocacoes').innerHTML = jog.invocacoes?.length ? jog.invocacoes.map(id=>
      `<li>${cartaInvocacaoHTML(INVOCACOES.find(i=>i.id===id),{tamanho:'grande'})}</li>`).join('') :
      '<li class="vazio">Compre uma invocação com almas e escolha a carta antes de rolar os dados do duelo.</li>';
  }
  desenharCartas();
}

function temTroca(mao) {
  for (let a = 0; a < mao.length; a++)
    for (let b = a + 1; b < mao.length; b++)
      for (let c = b + 1; c < mao.length; c++) if (trocaValida([mao[a], mao[b], mao[c]])) return true;
  return false;
}

function distribuirLeque(lista){
  const cartas=lista.querySelectorAll('li:not(.vazio)');
  cartas.forEach((li,i)=>{
    const eixo=(i-(cartas.length-1)/2)/Math.max(2,(cartas.length-1)/2);
    const giro=eixo*11+(cartas.length>1?[.8,-.7,.4,-.3][i%4]:0);
    li.style.setProperty('--giro',giro+'deg');
    li.style.setProperty('--altura',Math.round(22*eixo*eixo)-21+'px');
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
      li.animate([{opacity:0,translate:(-eixo*105)+'px 35px',rotate:'-6deg'},{opacity:1,translate:'0 0',rotate:'0deg'}],
        {duration:260,delay:Math.min(i,8)*36,easing:'ease-out',fill:'backwards'});
    }
  });
}

function desenharCartas(selecao=false) {
  const j = jogadorDaVez(p);
  const mao = p.jogadores[j].cartas;
  for (const c of [...escolhidas]) if (!mao.includes(c)) escolhidas.delete(c);
  if(!selecao) $('mao').innerHTML = mao.length
    ? mao.map((c, k) => `<li style="--giro:${((k - (mao.length - 1) / 2) * 3).toFixed(1)}deg">${cartaHTML(c, { tamanho: 'grande', botao: true, marcada: escolhidas.has(c) })}${p.dono[c] === j ? '<span class="na-carta seu">Seu território · +2</span>' : ''}</li>`).join('')
    : `<li class="vazio"><span class="carta verso grande" aria-hidden="true"><span>WAR</span><span>NÁRNIA</span></span>
        <span>Nenhuma carta ainda. <b>Conquiste pelo menos um território no seu turno</b> e, quando passar a vez, você ganha 1 carta do baralho.</span></li>`;
  if(selecao){
    for(const carta of $('mao').querySelectorAll('[data-carta]')){
      const marcada=escolhidas.has(carta.dataset.carta);
      carta.classList.toggle('marcada',marcada);
      carta.setAttribute('aria-pressed',String(marcada));
    }
  }else if(monteAberto)distribuirLeque($(monteAberto==='territorio'?'mao':'invocacoes'));
  const sel = [...escolhidas];
  $('mao').style.setProperty('--total',mao.length||1);
  for(const li of document.querySelectorAll('#suporte li:not(.vazio)')){
    if(!li.querySelector('.ver')) li.insertAdjacentHTML('beforeend','<button class="ver">Ver</button>');
  }
  const ok = p.fase === 'reforcar' && trocaValida(sel);
  const b = $('trocar-cartas');
  b.disabled = !ok;
  b.textContent = sel.length&&sel.length<3?'TROCAR 3 · '+sel.length+'/3':'TROCAR 3';
  $('aviso-cartas').textContent =
    p.fase !== 'reforcar'
      ? 'A troca só pode ser feita na fase de reforço.'
      : sel.length === 3 && !ok
        ? 'Essas 3 não formam troca: precisam ser 3 símbolos iguais ou 3 diferentes (o coringa vale qualquer um).'
        : 'Marque 3 cartas: 3 símbolos iguais ou 3 diferentes. Território seu na carta ganha +2 exércitos nele.';
}

// O preço é debitado pelo motor apenas ao confirmar um porto válido.
function lojaNaval(){
  $('estaleiro').hidden=!p.frota;
  if(!p.frota)return;
  const j=jogadorDaVez(p),id=p.jogadores[j].faccao;
  const nomes={narnia:'Leão do Oriente',feiticeira:'Coroa de Gelo',telmarinos:'Falcão Escarlate',calormanos:'Sol de Tashbaan'};
  $('modelo-navio').src=iconeDeNavio(id);
  $('nome-navio').textContent=nomes[id];
  const livres=PORTOS.map((_,i)=>i).filter(i=>ordemNaval(p,i)==='Construir');
  const motivo=p.fase!=='reforcar'?'Disponível no reforço':trocaObrigatoria(p)?'Troque as cartas primeiro':
    !reserva(p,j)?'Reserva vazia':p.reforco-p.frota.bonus<NAVAL.custo?'Reforços insuficientes':
    !livres.length?'Nenhum porto livre':'';
  $('preco-navio').textContent=NAVAL.custo+' reforços livres · '+reserva(p,j)+' na reserva';
  const comprar=$('comprar-navio');
  comprar.disabled=!!motivo;
  comprar.textContent=motivo||'Comprar navio';
  comprar.onclick=()=>escolherNoMapa(livres,nomes[id]);
}

// Contornos traçados sobre o mapa v3 em 1200 × 675, com origem deslocada para leste.
const costas={
  'passagem-do-norte':'M271 94L303 99 317 96 342 104 372 107 397 131 389 149 378 154 378 167 353 175 330 158 310 155 293 145 284 149 286 133 270 117Z',
  'terebintia':'M478 174L496 163 505 156 528 154 546 162 560 161 575 182 559 202 557 216 540 221 523 217 510 222 491 211 477 194Z',
  'ilha-de-ramandu':'M502 282L519 271 515 263 536 254 561 264 588 260 595 279 589 300 576 322 539 331 520 317 503 312Z',
  'ilhas-solitarias':'M303 274L311 261 332 256 349 246 364 268 380 297 363 309 342 319 324 315 318 304 310 308Z',
  'arquipelago-da-manha':'M376 320L411 308 432 318 449 311 463 322 461 335 491 342 511 367 525 393 502 403 509 413 476 419 460 428 413 421 394 403 408 385 394 374Z',
  'fim-do-mundo':'M589 367L603 357 605 346 638 349 659 368 666 405 652 430 613 434 591 415 596 390Z',
  'costa-dourada':'M124 423L145 404 172 394 191 404 207 418 231 421 259 438 260 454 238 462 225 475 201 474 182 481 149 477 142 452 125 443Z',
  'sob-a-terra':'M276 458L294 444 321 441 344 438 350 457 339 482 343 498 331 526 309 511 291 499Z',
  'montanhas-do-sul':'M111 505L132 488 152 479 190 491 208 505 216 532 206 558 188 575 161 582 132 595 102 592 107 563 95 545Z',
  'reino-de-harfang':'M245 542L276 524 309 528 334 530 347 558 338 598 341 624 306 638 262 619 216 620 203 597 233 580Z'
};
let compraNaval=null;
function escolherNoMapa(livres,nome){
  $('dlg-compras').close();
  monteAberto=null;
  desenharMao();
  compraNaval={livres,nome};
  const ids=new Set(livres.map(i=>PORTOS[i].territorio));
  const paths=[...ids].map(t=>'<path data-costa="'+t+'" d="'+costas[t]+'"/>').join('');
  $('costas').innerHTML='<defs><mask id="mar-livre"><rect x="-480" width="1200" height="675" fill="white"/><g fill="black">'+paths+'</g></mask></defs><rect x="-480" width="1200" height="675" fill="#160e09" opacity=".48" mask="url(#mar-livre)"/><g class="litoral">'+paths+'</g>';
  $('tela-mapa').classList.add('atracando');
  $('destino-navio').hidden=false;
  for(const b of $('marcadores').children){
    const ativo=b.dataset.t?ids.has(b.dataset.t):livres.includes(Number(b.dataset.porto));
    b.disabled=!ativo;
    b.classList.toggle('disponivel',ativo);
    if(ativo)b.removeAttribute('aria-disabled');
  }
  for(const el of document.querySelectorAll('.lateral,#suporte'))el.inert=true;
  const caixa=document.querySelector('.mapa-caixa');
  const mapa=caixa.querySelector('.mapa');
  compraNaval.vista={largura:mapa.style.width,x:caixa.scrollLeft,y:caixa.scrollTop};
  if(caixa.clientWidth<660)mapa.style.width='190%';
  caixa.scrollLeft=caixa.scrollWidth;
  caixa.scrollTop=0;
  $('destino-navio').scrollIntoView({block:'nearest'});
  caixa.scrollIntoView({block:'center'});
  $('cancelar-navio').focus({preventScroll:true});
}
function sairDaCompra(){
  const vista=compraNaval.vista;
  compraNaval=null;
  $('costas').replaceChildren();
  $('tela-mapa').classList.remove('atracando');
  const caixa=document.querySelector('.mapa-caixa');
  caixa.querySelector('.mapa').style.width=vista.largura;
  caixa.scrollLeft=vista.x;caixa.scrollTop=vista.y;
  $('destino-navio').hidden=true;
  for(const el of document.querySelectorAll('.lateral,#suporte'))el.inert=false;
  desenharMapa();
}
function atracarNoMapa(i){
  if(!compraNaval?.livres.includes(i)||ordemNaval(p,i)!=='Construir'||!estaleiro(p,i))return;
  const nome=compraNaval.nome;
  selecionado=null;salvar();sairDaCompra();
  som('sino');anunciar(nome+' · '+TERRITORIOS[PORTOS[i].territorio].nome);
}
function escolherCosta(t,e){
  const candidatos=compraNaval.livres.filter(i=>PORTOS[i].territorio===t);
  if(!candidatos.length)return;
  // Se há duas saídas, vale a mais próxima do toque. Os selos escolhem a rota exata.
  const r=$('marcadores').getBoundingClientRect();
  const distancia=i=>Math.hypot(r.left+PORTOS[i].x*r.width/1600-e.clientX,r.top+PORTOS[i].y*r.height/900-e.clientY);
  atracarNoMapa(candidatos.sort((a,b)=>distancia(a)-distancia(b))[0]);
}
$('costas').onclick=e=>{
  if(compraNaval&&e.target.dataset.costa)escolherCosta(e.target.dataset.costa,e);
};
$('cancelar-navio').onclick=sairDaCompra;
document.addEventListener('keydown',e=>{if(compraNaval&&e.key==='Escape')sairDaCompra()});

function abrirCompras() {
  lojaNaval();
  const jog = p.jogadores[jogadorDaVez(p)];
  $('compras-almas').textContent = `${jog.nome} tem ${jog.almas} ${jog.almas === 1 ? 'alma' : 'almas'} (máximo 6).`;
  const mao=jog.invocacoes??=[];
  $('loja-invocacoes').innerHTML=INVOCACOES.map(inv=>{
    const {custo}=PODERES[inv.id];
    const motivo=mao.includes(inv.id)?'Na mão':mao.length>=2?'Mão cheia':jog.almas<custo?'Faltam almas':'';
    return `<li>${cartaInvocacaoHTML(inv,{tamanho:'grande'})}
      <button data-comprar="${inv.id}" ${motivo?'disabled':''}>${motivo||'Comprar · '+custo+' almas'}</button></li>`;
  }).join('');
  if(!$('dlg-compras').open){$('dlg-compras').showModal();$('dlg-compras').scrollTop=0;}
}

// ---------- a ponte com o duelo ----------
function abrirDuelo(de, para) {
    som('trombeta');
  const a = p.jogadores[p.dono[de]];
  const d = p.jogadores[p.dono[para]];
  batalha = { de, para };
  const e = ctx.estado;
  e.modo = 'partida';
  const locais={'cair-paravel':'cair','ponte-de-beruna':'beruna','rio-shribble':'beruna',
    'bosque-entre-os-mundos':'bosque','grandes-bosques':'bosque','floresta-selvagem':'bosque',
    'lantern-waste':'lampiao','costa-dourada':'ilhas'};
  e.cenario=locais[para] || ({norte:'neve',oeste:'lampiao',narnia:'planicies',sul:'tashbaan',leste:'ilhas',sub:'cavernas'})[TERRITORIOS[para].regiao];
  e.atacanteId = FACCOES[a.faccao].soldado;
  e.defensorId = FACCOES[d.faccao].soldado;
  e.exercitos = { ataque: p.exercitos[de], defesa: p.exercitos[para] };
  e.almas = { ataque: a.almas, defesa: d.almas };
  e.lugares = { ataque: TERRITORIOS[de].nome.toUpperCase(), defesa: TERRITORIOS[para].nome.toUpperCase() };
  e.bots={ataque:!!a.bot,defesa:!!d.bot};
  e.nomes={ataque:a.nome,defesa:d.nome};
  e.maos={ataque:a.invocacoes??[],defesa:d.invocacoes??[]};
  e.aoRolar = (r) => {
    for(const [l,j,t] of [['ataque',a,de],['defesa',d,para]]){
      if(r.gastas[l]) j.invocacoes=(j.invocacoes??[]).filter(id=>id!==r.gastas[l]);
      p.exercitos[t]+=r.extras[l]-r.baixas[l];
      j.almas=Math.min(6,j.almas+r.baixas[l]);
    }
    registrarRolada(p, de, para, r.perdasAtaque, r.perdasDefesa);
    salvar();
  };
  e.aoAcabar = ({ conquistou }) => {
    if(a.bot){
      if(conquistou)ocupar(p,de,para,maxOcupar(p,de));
      batalha=null;salvar();ctx.mostrar('mapa');
      if(p.vencedor!=null)celebrar();
      return;
    }
    if (conquistou) mostrarOcupar();
    else atualizarBotoesDaBatalha();
  };
  $('ocupar').hidden = true;
  $('titulo-batalha').textContent = `${a.nome}  ⚔  ${d.nome}`;
  selecionado = null;
  ctx.mostrar('batalha');
  atualizarBotoesDaBatalha();
}

function atualizarBotoesDaBatalha() {
  $('recuar').textContent = p.exercitos[batalha.de] < 2 ? 'Voltar ao mapa' : 'Recuar';
}

let ocupando = 1;
function mostrarOcupar() {
  ocupando = maxOcupar(p, batalha.de);
  $('ocupar').hidden = false;
  $('rolar').hidden = true;
  $('recuar').hidden = true;
  $('ocupar-onde').textContent = `Quantos exércitos de ${TERRITORIOS[batalha.de].nome} entram em ${TERRITORIOS[batalha.para].nome}? (de 1 a ${maxOcupar(p, batalha.de)})`;
  desenharOcupar();
  $('ocupar-ok').focus();
}
function desenharOcupar() {
  $('n-ocupar').textContent = ocupando;
}

function confirmarOcupar() {
  ocupar(p, batalha.de, batalha.para, ocupando);
  batalha = null;
  salvar();
  ctx.mostrar('mapa');
  if (p.vencedor !== null) celebrar();
}

// ---------- guardar a partida neste navegador ----------
let pendente;
window.addEventListener('pagehide',()=>{if(pendente)salvar()});
function salvar() {
  clearTimeout(pendente);pendente=null;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p));
  } catch {
    /* sem armazenamento: a partida só vive nesta aba */
  }
}
function carregar() {
  try {
    const s = localStorage.getItem(CHAVE);
    const p = s ? JSON.parse(s) : null;
    // partida salva num mapa antigo: territórios que não existem mais, então não dá para continuar
    if (p && !Object.keys(p.dono ?? {}).every((id) => TERRITORIOS[id])) return null;
    return p;
  } catch {
    return null;
  }
}
function atualizarMenu() {
  const guardada = carregar();
  $('continuar').hidden = !guardada || guardada.vencedor !== null;
}

// ---------- ligar tudo ----------
export function ligarMapa(contexto) {
  ctx = contexto;
  montarJogadores(2);
  for (const b of document.querySelectorAll('[data-n-jogadores]')) {
    b.addEventListener('click', () => {
      for (const o of document.querySelectorAll('[data-n-jogadores]')) o.setAttribute('aria-pressed', String(o === b));
      montarJogadores(Number(b.dataset.nJogadores));
    });
  }
  $('comecar-partida').addEventListener('click', comecarPartida);
  $('ir-mapa').addEventListener('click', () => ctx.mostrar('mapa'));
  $('continuar').addEventListener('click', () => {
    p = carregar();
    if (p) ctx.mostrar('mapa');
  });
  $('marcadores').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]');
    if(b&&compraNaval)return escolherCosta(b.dataset.t,e);
    if (b) clicarTerritorio(b.dataset.t);
  });
  $('proxima').addEventListener('click', avancar);
  $('monte-territorio').addEventListener('click', () => abrirMonte('territorio'));
  $('monte-invocacao').addEventListener('click', () => abrirMonte('invocacao'));
  for(const id of ['loja-invocacoes','invocacoes']) $(id).addEventListener('click',virarCarta);
  $('loja-invocacoes').addEventListener('click',event=>{
    const id=event.target.closest('[data-comprar]')?.dataset.comprar;
    if(id && comprarInvocacao(p.jogadores[jogadorDaVez(p)],id)){
    som('nova');
      salvar();desenharMapa();abrirCompras();
    }
  });
  $('abrir-compras').addEventListener('click', abrirCompras);
  $('fechar-compras').addEventListener('click', () => $('dlg-compras').close());
  $('revelar-ok').addEventListener('click', () => $('dlg-revelar').close());
  $('mao').addEventListener('click', (e) => {
    const b = e.target.closest('[data-carta]');
    if (!b) return;
    const c = b.dataset.carta;
    som('marcar');
    if (escolhidas.has(c)) escolhidas.delete(c);
    else if (escolhidas.size < 3) escolhidas.add(c);
    desenharCartas(true);
  });
  $('trocar-cartas').addEventListener('click', () => {
    const eventoAntes=fotoEvento();
    if (trocar(p, [...escolhidas])) {
    som('troca');
      escolhidas = new Set();
      salvar();
      desenharMapa();
      if(saiuEvento(eventoAntes))abrirCronica('evento');
    }
  });
  $('recuar').addEventListener('click', () => {
    batalha = null;
    ctx.mostrar('mapa');
  });
  for (const b of document.querySelectorAll('[data-ocupar]')) {
    b.addEventListener('click', () => {
      ocupando = Math.min(Math.max(ocupando + Number(b.dataset.ocupar), 1), maxOcupar(p, batalha.de));
      desenharOcupar();
    });
  }
  $('ocupar-ok').addEventListener('click', confirmarOcupar);

  document.addEventListener('tela', (e) => {
    const nome = e.detail;
    clearTimeout(relogioBot);
    const naPartida = ctx.estado.modo === 'partida';
    document.body.classList.toggle('em-partida', nome === 'batalha' && naPartida);
    if (nome === 'menu') {if(pendente)salvar();atualizarMenu();}
    if (nome === 'sorteio') desenharSorteio();
    if (nome === 'mapa') {
      ctx.estado.modo = 'rapida';
      ctx.estado.aoRolar = ctx.estado.aoAcabar = null;
      $('rolar').hidden = false;
      $('recuar').hidden = false;
      desenharMapa();
    }
    if (nome === 'preparar') {
      ctx.estado.modo = 'rapida';
      ctx.estado.lugares = null;
      ctx.estado.almas = { ataque: 0, defesa: 0 };
      ctx.estado.aoRolar = ctx.estado.aoAcabar = null;
    }
  });
  atualizarMenu();
  window.__partida = () => p; // para os testes no navegador
}

const lupa=document.createElement('dialog');
lupa.id='ampliada';
document.body.append(lupa);
lupa.onclick=e=>{
  if(e.target.closest('.grimorio')) virarCarta(e);
  else lupa.close();
};
document.addEventListener('click',e=>{
  if(!monteAberto || e.composedPath().some(el=>el===lupa||el===$('suporte')||el===$('acoes-cartas')))return;
  abrirMonte(monteAberto);
});
$('suporte').addEventListener('click',e=>{
  if(!e.target.closest('.ver'))return;
  lupa.replaceChildren(e.target.closest('li').querySelector('.carta,.grimorio').cloneNode(true));
  lupa.insertAdjacentHTML('beforeend','<p><button>FECHAR</button></p>');
  lupa.showModal();
});

const faccaoDoPorto=i=>p.jogadores[p.dono[PORTOS[i].territorio]].faccao;
// Vinheta marítima em tinta sépia, independente das fontes do aparelho.
const seloPorto=`<svg viewBox="0 0 48 48" aria-hidden="true" fill="#492716">
  <circle cx="24" cy="24" r="22" fill="#f6dfaa" stroke="#492716" stroke-width="2.5"/>
  <circle cx="24" cy="24" r="19" fill="none" stroke="#b28445" stroke-width="1.4"/>
  <path d="M23 30V8h2v22zM24 9l-10 2 10 3zM21 14Q14 20 11 27l10-1zM27 13q8 5 10 14l-10-2z"/>
  <path d="M8 28q15 4 32-1l-7 7H15zM12 36q3 2 6 0t6 0 6 0 6 0" stroke="#492716" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`;
const iconesDeNavio=new Map();
function iconeDeNavio(id){
  if(!iconesDeNavio.has(id))iconesDeNavio.set(id,nau(id,2).toDataURL());
  return iconesDeNavio.get(id);
}
function mapearPortos(){
  $('frota').hidden=!p.frota;
  if(!p.frota)return;
  $('frota').textContent='FROTA · '+reserva(p,jogadorDaVez(p))+' na reserva';
  PORTOS.forEach(({x,y,territorio},i)=>{
    const el=document.createElement('button'),ocupado=p.frota.navios[i]!=null;
    el.className='porto';el.dataset.porto=i;
    el.style.left=x/16+'%';el.style.top=y/9+'%';
    el.title=TERRITORIOS[territorio].nome+(ocupado?' • entrada bloqueada':' • porto livre');
    if(ocupado){
      const img=new Image();img.src=iconeDeNavio(faccaoDoPorto(i));img.alt=el.title;el.append(img);
    }else el.innerHTML=seloPorto;
    el.title+=' → '+TERRITORIOS[PORTOS[i^1].territorio].nome;
    el.setAttribute('aria-label',el.title);
    el.onclick=()=>compraNaval?atracarNoMapa(i):frota(p.dono[territorio]===jogadorDaVez(p)?i:i^1);
    $('marcadores').append(el);
  });
}
$('frota').onclick=()=>frota();
function frota(foco){
  const j=jogadorDaVez(p),f=p.frota,d=document.createElement('dialog');
  d.id='painel-frota';document.body.append(d);d.onclose=()=>d.remove();
  const dica={
    reforcar:trocaObrigatoria(p)?'Troque as cartas primeiro.':'Recolha antes de construir. Cada navio custa '+NAVAL.custo+' reforços livres. Disponíveis agora — '+(p.reforco-f.bonus),
    atacar:'Desafie o bloqueio com um navio livre na outra ponta. Sem bloqueio, ataque pelo mapa.',
    remanejar:'Um navio livre leva até '+NAVAL.carga+' tropas entre portos aliados uma vez por turno.'
  };
  d.setAttribute('aria-labelledby','titulo-frota');
  d.innerHTML='<h2 id="titulo-frota">Frota</h2><p class="contagem"><span><b>'+reserva(p,j)+'</b> na reserva</span><span><b>'+f.perdas[j]+'</b> perdidos</span></p><p>'+dica[p.fase]+'</p>';
  const rotasNavais=document.createElement('div');rotasNavais.className='rotas-navais';d.append(rotasNavais);
  const meus=PORTOS.map((_,i)=>i).filter(i=>p.dono[PORTOS[i].territorio]===j);
  if(!meus.length)d.insertAdjacentHTML('beforeend','<p>Conquiste um território com porto para operar sua frota.</p>');
  for(const i of meus.sort((a,b)=>Number(b===foco)-Number(a===foco))){
    const a=PORTOS[i].territorio,b=PORTOS[i^1].territorio,cmd=ordemNaval(p,i);
    const linha=document.createElement('div');
    linha.innerHTML='<span>'+TERRITORIOS[a].nome+' → '+TERRITORIOS[b].nome+'<br><small>'+
      (f.navios[i]==null?'Sem navio':f.usados.includes(i)?'Navio usado':'Navio pronto')+' • '+
      (p.dono[b]===j?'Aliado':f.navios[i^1]!=null?'Bloqueio inimigo':'Entrada livre')+'</small></span>';
    if(cmd){linha.className='pode';rotasNavais.prepend(linha)}else rotasNavais.append(linha);
    if(!cmd)continue;
    const n=cmd==='Transportar'?Math.min(NAVAL.carga,p.podeMover[a],p.exercitos[a]-1):1;
    for(let k=1;k<=n;k++){
      const btn=document.createElement('button');
      btn.textContent=cmd==='Transportar'?'Levar '+k:cmd;
      linha.append(btn);
      btn.onclick=()=>{
        d.close();
        const atualizar=()=>{selecionado=null;salvar();desenharMapa()};
        if(['Desafiar','Romper'].includes(cmd)){
          arena(faccaoDoPorto(i),faccaoDoPorto(i^1),()=>{
            const r=desafiar(p,i);atualizar();return r;
          },cmd==='Romper');
        }else{
          if(cmd==='Transportar')transportar(p,i,k);
          else estaleiro(p,i);
          atualizar();
        }
      };
    }
  }
  d.insertAdjacentHTML('beforeend','<button class="primario">VOLTAR AO MAPA</button>');
  d.lastChild.onclick=()=>d.close();d.showModal();
}
$('treino-mar').onclick=()=>{
  const lado=l=>Object.keys(FACCOES).find(id=>FACCOES[id].soldado===$('quem-'+l).value)||'narnia';
  arena(lado('ataque'),lado('defesa'));
};

/** Fim da partida: anuncia e abre a tela de vitória. */
function celebrar(){
  anunciar(p.jogadores[p.vencedor].nome+' venceu!');
  abrirCronica(p.vitoriaObjetivo?'vitoria':'conquista');
}
function abrirCronica(tipo){
  const dlg=$('cronica'),conteudo=$('conteudo-cronica'),ver=$('revelar-meta');
  const j=jogadorDaVez(p),nome=p.jogadores[j].nome;
  const evento=tipo==='evento',privado=tipo==='objetivo';
  dlg.dataset.tipo=tipo;
  $('tipo-cronica').textContent=evento?'Evento · Rodada '+p.rodada:privado?'Objetivo secreto':tipo==='conquista'?'Vitória por conquista':'Vitória por objetivo';
  ver.hidden=!privado;
  const pintar=(indice,titulo,miolo)=>{
    const especial=evento&&p.evento>=24;
    const regional=evento&&p.evento>=6&&!especial;
    const quadro=especial?p.evento-24:indice;
    const col=especial?4:3;
    let fundo='background-position:'+quadro%col*100/(col-1)+'% '+Math.floor(quadro/col)*100/3+'%';
    if(regional||(!evento&&indice>=6)){
      const art=regional?Object.keys(TERRITORIOS).filter(id=>TERRITORIOS[id].regiao===Object.keys(REGIOES)[p.evento%6])[Math.floor(p.evento/6)-1]:OBJETIVOS[indice][1][0];
      fundo=`background-image:url(artes/${art}.webp);background-size:cover;background-position:center`;
    }
    conteudo.innerHTML=`<div class="gravura${especial?' iluminura':''}" style="${fundo}"></div>
      <h2 tabindex="-1">${titulo}</h2><div class="arabesco" aria-hidden="true">✦</div>${miolo}`;
    if(privado)conteudo.querySelector('h2').focus({preventScroll:true});
    dlg.scrollTop=0;
  };
  function mostrarMeta(){
    ver.hidden=true;
    const m=progressoObjetivo(p,j);
    const itens=m.requisitos.map(([t,ok])=>`<li class="${ok?'feito':''}"><span aria-label="${ok?'Cumprido':'Pendente'}">${ok?'✓':'◇'}</span>${t}</li>`).join('');
    const regra=m.tipo==='forte'?'Mantenha ao menos 4 tropas em cada fortaleza.':m.tipo==='regiao'?'Controle toda a região.':m.requisitos.length===6?'Domine ao menos 2 territórios em cada região.':'Controle também estes três territórios.';
    pintar(p.objetivos[j],m.nome,`<div class="meta"><b>Territórios</b><strong>${m.total} / ${m.minimo}</strong></div>
      <div class="progresso"><i style="width:${Math.min(100,m.total/m.minimo*100)}%"></i></div>
      <p>${regra}</p><ul>${itens}</ul>
      <footer>${privado?'Cumpra as duas metas ao fim do turno, a partir da 2ª rodada.':esc(nome)+' venceu!'}</footer>`);
  }
  if(tipo==='conquista'){
    const v=p.vencedor,jog=p.jogadores[v],ts=territoriosDe(p,v),art='cair-paravel';
    conteudo.innerHTML=`<div class="gravura" style="background-image:url(artes/${art}.webp);background-size:cover;background-position:center"></div>
      <h2 tabindex="-1">${esc(jog.nome)} venceu</h2><div class="arabesco" aria-hidden="true">✦</div>
      <p>${FACCOES[jog.faccao].nome} derrotou todos os outros exércitos.</p>
      <ul class="feitos"><li><b>${ts.length}</b>territórios</li><li><b>${ts.reduce((s,t)=>s+p.exercitos[t],0)}</b>exércitos</li><li><b>${p.rodada}</b>rodadas</li></ul>`;
  }else if(evento){
    const [titulo,efeito]=EVENTOS[p.evento];
    pintar(6+p.evento,titulo,'<p>'+efeito+'</p><footer>Vale por uma volta completa: cada jogador passa por ele uma vez.</footer>');
  }else if(privado){
    conteudo.innerHTML='<div class="segredo"></div><p>Somente <b>'+esc(nome)+'</b> deve olhar.</p>';
    ver.onclick=mostrarMeta;
  }else mostrarMeta();
  dlg.showModal();
  dlg.scrollTop=0;
}
$('meu-objetivo').onclick=()=>abrirCronica('objetivo');
$('ver-evento').onclick=()=>abrirCronica('evento');
$('guardar-cronica').onclick=()=>$('cronica').close();
$('cronica').onclose=()=>{$('conteudo-cronica').replaceChildren();$('revelar-meta').onclick=null};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&$('cronica').open&&$('cronica').dataset.tipo==='objetivo')$('cronica').close();
});

let relogioBot;
function programarBot(){
  clearTimeout(relogioBot);
  if(!p?.jogadores[jogadorDaVez(p)].bot||p.vencedor!=null||$('tela-mapa').hidden)return;
  relogioBot=setTimeout(()=>{
    if($('tela-mapa').hidden||p.vencedor!=null)return;
    if(document.hidden||document.querySelector('dialog[open]'))return programarBot();
    if(p.fase==='reforcar'&&!p.reforco){avancar();return}
    const eventoAntes=fotoEvento();
    const alvo=passoBot(p);
    if(alvo){salvar();abrirDuelo(alvo.de,alvo.para);return}
    if(p.fase==='remanejar'){
      passoBot(p);avancar();return;
    }
    salvar();desenharMapa();
    if(p.vencedor!=null)celebrar();
    else if(saiuEvento(eventoAntes))abrirCronica('evento');
  },780);
}
