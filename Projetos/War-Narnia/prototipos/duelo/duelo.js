import { poderBot } from './bots.js';
import { natureza } from './natureza.js';
import { painel, ambiente } from './atmosfera.js';
import { som, trilha } from './som.js';
/* global Phaser */
// Protótipo do duelo: os heróis e soldados de Nárnia, com os sprites tirados dos GIFs
// (ferramentas/gif_para_sprites.py). Resolução interna 640×360, pixel art escalado sem borrar.
import { PODERES, rodadaMagica, dadosDaDefesa, dadosDoAtaque, resolver, rolar } from './regras.js';
import { ligarMapa, cartaInvocacaoHTML, virarCarta } from './mapa.js';

const FUNDOS = ["cair", "bosque", "beruna", "lampiao", "tashbaan", "ilhas", "cavernas", "planicies", "neve"];
const densidade=()=>Math.min(2,window.devicePixelRatio||1);
const larguraAlvo=()=>Math.min(innerWidth,Math.max(752,(innerHeight-318)*1.778))*densidade();
const fator=larguraAlvo()>680?2:larguraAlvo()<470?.75:1;
const L = 640;
const A = 360;
const CHAO = 292; // linha dos pés
const POS = { esquerda: 168, direita: 472 };
const FONTE = 'Georgia, serif'; // legível pequena e com os acentos maiúsculos (Á, É, Ó)
const COR = { ataque: 0xb7552b, defesa: 0xe1b563, texto: '#f1e6cf', sombra: '#000000' };

/**
 * Quem é quem.
 * - `tipo`: 'exercito' (as tropas do War comum, uma por facção) ou 'heroi' (personagem especial).
 * - `impacto`: índice (base 0) do quadro do ataque em que o golpe acerta (ou o tiro sai).
 * - `tiro`: só quem ataca de longe. A textura do projétil e a altura de onde ele sai (acima dos pés).
 * - `fps`: quadros por segundo de cada ação; o que faltar usa FPS_PADRAO.
 */
const FPS_PADRAO = { parado: 8, ataque: 12, defesa: 12, ferido: 12, morte: 10 };
const HEROIS = {
  pedro: { nome: 'REI PEDRO', tipo: 'heroi', faccao: 'Nárnia', alcance: 'perto', impacto: 3 },
  susana: { nome: 'RAINHA SUSANA', tipo: 'heroi', faccao: 'Nárnia', alcance: 'longe', impacto: 3, tiro: { textura: 'flecha', altura: 82 }, fps: { ataque: 14 } },
  edmundo: { nome: 'REI EDMUNDO', tipo: 'heroi', faccao: 'Nárnia', alcance: 'perto', impacto: 3 },
  lucia: { nome: 'RAINHA LÚCIA', tipo: 'heroi', faccao: 'Nárnia', alcance: 'longe', tiro: { textura:'gelo', altura:76 }, impacto: 3 },
  aslan: { nome: 'ASLAM', tipo: 'heroi', faccao: 'Nárnia', alcance: 'perto', impacto: 3 },
  cavaleiro: { nome: 'CAVALEIRO DE NÁRNIA', tipo: 'exercito', faccao: 'Nárnia', alcance: 'perto', impacto: 3 },
  fauno: { nome: 'FAUNO LANCEIRO', tipo: 'exercito', faccao: 'Nárnia', alcance: 'perto', impacto: 3 },
  jadis: { nome: 'FEITICEIRA BRANCA', tipo: 'heroi', faccao: 'Feiticeira Branca', alcance: 'longe', impacto: 3, tiro: { textura: 'gelo', altura: 92 } },
  boggle: { nome: 'BOGGLE DA FEITICEIRA', tipo: 'exercito', faccao: 'Feiticeira Branca', alcance: 'perto', impacto: 3 },
  telmarino: { nome: 'BESTEIRO TELMARINO', tipo: 'exercito', faccao: 'Telmarinos', alcance: 'longe', impacto: 3, tiro: { textura: 'virote', altura: 86 } },
  calormano: { nome: 'GUERREIRO CALORMANO', tipo: 'exercito', faccao: 'Calormanos', alcance: 'perto', impacto: 3 },
};

/** Cor de cada facção: os ícones de exército na batalha (e, no mapa, as peças e os barcos). */
const COR_FACCAO = {
  'Nárnia': 0xe0b03a,
  'Feiticeira Branca': 0xbfe3f5,
  Telmarinos: 0xb0384e,
  Calormanos: 0xe07b39,
};
const MAX_ALMAS = 6; // cada exército perdido vira uma alma; com 6 cheias, as próximas não contam (gastou, zera e volta a juntar)


/** Opções do jogador (tela Opções), salvas no navegador. */
const OPCOES_PADRAO = {
  escala: 1,
  rapido: false,
  movimento: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  regra: true,
};
const opcoes = { ...OPCOES_PADRAO };
try {
  Object.assign(opcoes, JSON.parse(localStorage.getItem('war-narnia-opcoes') || '{}'));
} catch {
  /* sem armazenamento (aba privada, prévia): fica com o padrão */
}
function salvarOpcoes() {
  try {
    localStorage.setItem('war-narnia-opcoes', JSON.stringify(opcoes));
  } catch {
    /* idem */
  }
}

/** A batalha montada na tela "Batalha rápida". No mapa, isso virá do próprio jogo. */
// o que a próxima batalha usa: vem da "Batalha rápida" ou do mapa (modo 'partida', ver mapa.js)
const estado = {
  modo: 'rapida',
  atacanteId: 'fauno',
  defensorId: 'boggle',
  exercitos: { ataque: 6, defesa: 4 },
  almas: { ataque: 0, defesa: 0 },
  lugares: null, // nomes dos territórios, na partida
  aoRolar: null, // (resultado) => void, depois de cada rolada
  aoAcabar: null, // ({ conquistou }) => void, quando a batalha não tem mais como seguir
};

const plural = (n, palavra) => `${n} ${palavra}${n === 1 ? '' : 'S'}`;
const esperar = (cena, ms) => new Promise((ok) => cena.time.delayedCall(ms, ok));
const animar = (cena, cfg) => new Promise((ok) => cena.tweens.add({ ...cfg, onComplete: ok }));

class Duelo extends Phaser.Scene {
  constructor(metas, aoFicarPronta) {
    super('duelo');
    this.metas = metas;
    this.aoFicarPronta = aoFicarPronta;
  }

  create() {
    try {
      for(const [id,img] of Object.entries(this.imagens)){
        const q=this.metas[id]?.quadro;
        if(q || id==='trompa') this.textures.addSpriteSheet(id,img,{frameWidth:q?q.largura*fator:288,frameHeight:q?q.altura*fator:168});
        else this.textures.addImage(id,img);
      }
      this.montar();
    } catch(e){this.falha(e);}
  }

  ajustarTela(){
    const w=Math.max(320,Math.round(document.getElementById('palco').clientWidth*densidade()));
    const h=Math.round(w*A/L);
    this.scale.resize(w,h);
    this.game.context.imageSmoothingQuality="high";
    this.cameras.main.setSize(w,h).setZoom(w/L).centerOn(L/2,A/2);
  }
  montar(){
    this.ajustarTela();
    const tamanho=new ResizeObserver(()=>{if(!espera.hidden||document.getElementById('tela-batalha').hidden)return;this.ajustarTela()});
    tamanho.observe(document.getElementById('palco'));
    this.events.once('destroy',()=>tamanho.disconnect());
    this.paisagem=this.add.image(320,180,'cair').setDisplaySize(640,360);
    this.natureza=natureza(this);
    this.clima=this.add.graphics().setDepth(2);
    this.criarTexturasDosDados();
    this.criarAnimacoes();

    this.ocupado = false;
    this.dadosNaTela = [];

    this.lutadores = {};
    for (const id of Object.keys(HEROIS)) {
      const s = this.add.sprite(0, CHAO, id, 0).setDepth(10);
      const sombra = this.add.ellipse(0, CHAO + 1, 56, 8, 0x000000, 0.45).setDepth(9);
      this.lutadores[id] = { id, s, sombra };
    }

    this.aviso = this.add
      .text(L / 2, 172, '', { fontFamily: FONTE, resolution: 3, fontSize: '16px', color: '#fff4d6', stroke: '#000', strokeThickness: 4, align: 'center' })
      .setOrigin(0.5)
      .setDepth(50);
    this.placar = this.add
      .text(L / 2, 122, '', { fontFamily: FONTE, resolution: 3, fontSize: '12px', color: COR.texto, stroke: '#000', strokeThickness: 3, align: 'center', lineSpacing: 6 })
      .setOrigin(0.5)
      .setDepth(50);

    this.aplicarOpcoes();
    this.novo();
    window.__duelo = this; // para os testes no navegador
    this.events.once('postupdate',()=>this.aoFicarPronta?.());
  }

  // ---------- cenário em pixel art, feito em código ----------
  desenharCenario() {
    const g = this.add.graphics().setDepth(0);
    // céu do entardecer em faixas (sem degradê suave, como pixel art)
    const faixas = [0x1d1631, 0x2a1d43, 0x3b2551, 0x55305a, 0x7a3d5a, 0xa04f52, 0xc86a48, 0xe08f4a];
    const alturaFaixa = 26;
    faixas.forEach((c, i) => g.fillStyle(c).fillRect(0, i * alturaFaixa, L, alturaFaixa));
    g.fillStyle(0xe8a95a).fillRect(0, faixas.length * alturaFaixa, L, 200);
    // estrelas fixas (semente fixa: sempre iguais)
    const rnd = new Phaser.Math.RandomDataGenerator(['narnia']);
    g.fillStyle(0xfff4d6);
    for (let i = 0; i < 40; i++) g.fillRect(rnd.between(0, L), rnd.between(0, 70), 1, 1);
    // sol baixo
    g.fillStyle(0xffd27a).fillRect(296, 176, 48, 8).fillRect(288, 184, 64, 24);
    // montanhas ao longe, em degraus
    const montanha = (x0, base, alt, larg, cor, neve) => {
      for (let y = 0; y < alt; y += 2) {
        const meia = Math.max(1, Math.round((y / alt) * larg)); // estreita no pico, larga na base
        g.fillStyle(cor).fillRect(x0 - meia, base - alt + y, meia * 2, 2);
        if (neve && y < alt * 0.25) g.fillStyle(0xe9e3f0).fillRect(x0 - meia, base - alt + y, meia * 2, 2);
      }
    };
    montanha(60, 236, 90, 90, 0x3d2f5a, true);
    montanha(190, 236, 70, 80, 0x4a3666, false);
    montanha(420, 236, 100, 110, 0x3d2f5a, true);
    montanha(590, 236, 76, 80, 0x4a3666, false);
    // Cair Paravel em silhueta, à direita
    g.fillStyle(0x2b2140);
    g.fillRect(520, 176, 70, 60).fillRect(512, 160, 14, 76).fillRect(584, 160, 14, 76).fillRect(546, 144, 18, 92);
    g.fillRect(509, 154, 20, 6).fillRect(581, 154, 20, 6).fillRect(543, 138, 24, 6);
    g.fillStyle(0xe1b563).fillRect(553, 160, 4, 6).fillRect(530, 190, 4, 6).fillRect(574, 190, 4, 6);
    g.fillStyle(0xb7552b).fillRect(554, 124, 2, 14).fillRect(556, 124, 8, 5);
    // floresta escura no horizonte
    for (let x = 0; x < L; x += 10) {
      const h = 10 + ((x * 7) % 13);
      g.fillStyle(0x1f3a2c).fillRect(x, 236 - h, 10, h).fillRect(x + 3, 236 - h - 4, 4, 4);
    }
    // chão: grama e terra batida da arena
    g.fillStyle(0x2f5a2e).fillRect(0, 236, L, 22);
    g.fillStyle(0x3d7236);
    for (let x = 0; x < L; x += 6) g.fillRect(x, 236 + ((x * 3) % 5), 2, 3);
    g.fillStyle(0x6b4e33).fillRect(0, 258, L, A - 258);
    g.fillStyle(0x7c5c3c).fillRect(0, 258, L, 4);
    g.fillStyle(0x5a412b);
    for (let i = 0; i < 90; i++) g.fillRect(rnd.between(0, L), rnd.between(266, A - 2), rnd.between(2, 6), 2);
    // pedras da arena
    g.fillStyle(0x8b7a66);
    for (let i = 0; i < 14; i++) g.fillRect(rnd.between(0, L), rnd.between(300, A - 6), 6, 3);
  }

  // ---------- dados em pixel art ----------
  criarTexturasDosDados() {
    const pontos = {
      1: [[1, 1]],
      2: [[0, 0], [2, 2]],
      3: [[0, 0], [1, 1], [2, 2]],
      4: [[0, 0], [2, 0], [0, 2], [2, 2]],
      5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
      6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
    };
    const tipos = {
      vermelho: { face: 0xc8362f, luz: 0xe8605a, sombra: 0x7a1c18, ponto: 0xfff4d6 },
      amarelo: { face: 0xe8b52a, luz: 0xffe17a, sombra: 0x9a6f10, ponto: 0x2a1a10 },
    };
    for (const [tipo, c] of Object.entries(tipos)) {
      for (let v = 1; v <= 6; v++) {
        const g = this.make.graphics({ add: false });
        g.fillStyle(0x000000).fillRect(1, 0, 14, 16).fillRect(0, 1, 16, 14); // contorno com canto cortado
        g.fillStyle(c.sombra).fillRect(1, 1, 14, 14);
        g.fillStyle(c.face).fillRect(1, 1, 13, 12);
        g.fillStyle(c.luz).fillRect(2, 1, 11, 1).fillRect(1, 2, 1, 10);
        g.fillStyle(c.ponto);
        for (const [cx, cy] of pontos[v]) g.fillRect(3 + cx * 4, 3 + cy * 4, 2, 2);
        g.generateTexture(`dado-${tipo}-${v}`, 16, 16);
        g.destroy();
      }
    }
    // marca de "perdeu" (X) e flecha em pixel
    const x = this.make.graphics({ add: false });
    x.fillStyle(0x000000);
    for (let i = 0; i < 12; i++) x.fillRect(i, i, 3, 3).fillRect(11 - i, i, 3, 3);
    x.fillStyle(0xffffff);
    for (let i = 1; i < 11; i++) x.fillRect(i, i, 2, 2).fillRect(11 - i, i, 2, 2);
    x.generateTexture('marca-perdeu', 14, 14);
    x.destroy();
    const f = this.make.graphics({ add: false });
    f.fillStyle(0x6b3a1e).fillRect(0, 2, 26, 2);
    f.fillStyle(0xd9d9e3).fillRect(26, 1, 3, 4).fillRect(29, 2, 2, 2);
    f.fillStyle(0xc8362f).fillRect(0, 0, 4, 2).fillRect(0, 4, 4, 2);
    f.generateTexture('flecha', 31, 6);
    f.destroy();
    // virote da besta: curto e grosso
    const v = this.make.graphics({ add: false });
    v.fillStyle(0x3a2a1e).fillRect(0, 2, 16, 3);
    v.fillStyle(0xb8bcc8).fillRect(16, 1, 4, 5).fillRect(20, 2, 2, 3);
    v.fillStyle(0x6b6b6b).fillRect(0, 0, 3, 2).fillRect(0, 5, 3, 2);
    v.generateTexture('virote', 22, 7);
    v.destroy();
    // rajada de gelo da Feiticeira: lasca clara com rastro
    const gz = this.make.graphics({ add: false });
    gz.fillStyle(0x5fa8d8).fillRect(0, 4, 6, 2).fillRect(8, 3, 6, 4);
    gz.fillStyle(0xbfe6ff).fillRect(14, 2, 10, 6).fillRect(24, 3, 4, 4);
    gz.fillStyle(0xffffff).fillRect(18, 4, 8, 2).fillRect(28, 4, 2, 2);
    gz.generateTexture('gelo', 30, 10);
    gz.destroy();
  }

  criarAnimacoes() {
    for (const [id, meta] of Object.entries(this.metas)) {
      for (const [acao, dados] of Object.entries(meta.acoes)) {
        this.anims.create({
          key: `${id}-${acao}`,
          frames: this.anims.generateFrameNumbers(id, { frames: dados.quadros }),
          frameRate: acao === "ataque" ? 15 : 13,
          repeat: acao === 'parado' ? -1 : 0,
        });
      }
    }
  }

  /** Tamanho de fonte em px, já na escala escolhida nas Opções. */
  fs(px) {
    return `${Math.round(px * opcoes.escala)}px`;
  }

  /** Painel de um lado: título, nome, exércitos e dados, ícones dos exércitos e as almas. */
  construirPaineis(){
    this.paineis??={ataque:painel(this,'ataque'),defesa:painel(this,'defesa')};
    this.yDados=101;
    this.placar.setY(133).setFontSize(this.fs(12));
    this.aviso.setY(185).setFontSize(this.fs(16));
  }

  async perderTropas(lado, perdas) {
    som('queda');
    const p = this.paineis[lado];
    const a = this.almas[lado];
    const antes = a.almas;
    a.almas = Math.min(MAX_ALMAS, a.almas + perdas);
    const alvo=this.lutadores[lado==='ataque'?this.atacanteId:this.defensorId].s;
    if(!opcoes.movimento){
      this.fumaca(alvo.x,CHAO-20);
      for(let i=antes;i<a.almas;i++){
        const luz=this.add.circle(alvo.x,CHAO-45,6,0xffe983,.9).setDepth(48).setStrokeStyle(3,0xffaf37,.45);
        this.tweens.add({targets:luz,x:p.xAlmas+i*11+4,y:p.yAlmas+5,scale:.55,duration:380,delay:(i-antes)*45,ease:'Sine.easeInOut',onComplete:()=>luz.destroy()});
      }
    }
    this.atualizarPaineis();
    await esperar(this,opcoes.movimento?70:320);
  }

  /** Aplica as Opções: tamanho da letra, velocidade e movimento. */
  aplicarOpcoes() {
    this.construirPaineis();
    if (this.exercitos) {
      this.atualizarPaineis();
    }
    this.velocidade(opcoes.rapido ? 3 : 1);
  }

  // ---------- estado e posições ----------
  posicionar() {
    for (const { s, sombra } of Object.values(this.lutadores)) {
      this.tweens.killTweensOf([s, sombra]);
      s.stop().setVisible(false);
      sombra.setVisible(false);
    }
    const lugares = [
      [this.atacanteId, POS.esquerda, false],
      [this.defensorId, POS.direita, true],
    ];
    for (const [id, x, virado] of lugares) {
      const { s, sombra } = this.lutadores[id];
      const meta = this.metas[id];
      // a âncora é o centro do corpo; virado, ela espelha
      s.setFlipX(virado).setOrigin(virado ? 1 - meta.ancora.x : meta.ancora.x, meta.ancora.y);
      s.setPosition(x, CHAO).setAlpha(1).clearTint().setVisible(true).setScale(1/fator);
      sombra.setPosition(x, CHAO + 1).setVisible(true).setAlpha(0.45);
      s.setDepth(virado ? 10 : 11); // quem ataca passa na frente
      s.play(`${id}-parado`);
      s.anims.setProgress(Math.random()); // não respiram juntos
    }
  }

  atualizarPaineis() {
    const p = this.paineis;
    const lugares = estado.modo === 'partida' ? estado.lugares : null;
    const ea=this.exercitos.ataque, ed=this.exercitos.defesa;
    for(const lado of ['ataque','defesa']){
      const ataque=lado==='ataque',h=HEROIS[ataque?this.atacanteId:this.defensorId];
      const cor='#'+COR_FACCAO[h.faccao].toString(16).padStart(6,'0');
      p[lado].desenhar(lugares?.[lado]??h.nome,(ataque?'ATAQUE':'DEFESA')+'   ·   '+h.faccao,
        this.exercitos[lado],ataque?dadosDoAtaque(ea):dadosDaDefesa(ed),this.almas[lado].almas,cor,opcoes.escala);
    }
    const podeRolar = !this.ocupado && dadosDoAtaque(ea) > 0 && ed > 0;
    const fim=!dadosDoAtaque(ea)||ed<=0;
    const rolar=document.getElementById('rolar');
    rolar.hidden=fim;
    rolar.disabled=!podeRolar;
    for (const b of document.querySelectorAll('#tela-batalha button:not(#rolar)')) b.disabled = this.ocupado;
    this.exibirEscolha(fim);
  }

  iniciarEscolhas(){
    this.escolhas={};
    this.aberta=false;
    this.rapida=estado.modo==='rapida';
    this.bots=estado.modo==='partida'?estado.bots:{};
    for(const l of ['ataque','defesa'])if(this.bots[l]&&!this.usadas[l]){
      this.escolhas[l]=poderBot(estado.maos[l],this.exercitos[l==='ataque'?'defesa':'ataque'],l==='ataque');
    }
    this.vezPrivada=this.podeInvocar('ataque')?'ataque':this.podeInvocar('defesa')?'defesa':null;
    if(this.vezPrivada && (this.rapida||this.bots.ataque||this.bots.defesa))this.aberta=true;
  }

  podeInvocar(lado){
    return !this.bots[lado]&&!this.usadas[lado]&&(this.rapida||estado.maos[lado]?.length);

  }

  exibirEscolha(fim){
    const painel=document.getElementById('magias');
    const lado=this.vezPrivada;
    painel.hidden=fim||!lado||this.ocupado;
    document.getElementById('recuar').hidden=this.bots.ataque||(!fim&&lado==='defesa')||this.exercitos.defesa<=0;
    for(const l of ['ataque','defesa']){
      const mao=document.getElementById('mao-'+l);
      mao.hidden=painel.hidden||l!==lado||!this.aberta;
      if(mao.hidden)mao.replaceChildren();
    }
    if(painel.hidden)return;
    const nome=this.rapida?'':estado.nomes[lado]+' · ';
    document.getElementById('vez-privada').textContent=nome+(lado==='ataque'?'Ataque':'Defesa');
    const ver=document.getElementById('ver-mao');
    ver.hidden=this.aberta;
    ver.onclick=()=>{this.aberta=true;this.exibirEscolha(false)};
    const trocar=document.getElementById('lado-treino');
    trocar.hidden=!this.rapida||!this.podeInvocar('ataque')||!this.podeInvocar('defesa');
    trocar.onclick=()=>{
      this.vezPrivada=lado==='ataque'?'defesa':'ataque';
      this.aberta=false;
      this.exibirEscolha(false);
    };
    if(!this.aberta)return;
    const mao=document.getElementById('mao-'+lado);
    this.montarLeque(mao,lado);
  }

  confirmarMao(lado){

      this.aberta=false;
      this.vezPrivada=!this.rapida&&lado==='ataque'&&this.podeInvocar('defesa')?'defesa':null;
      this.atualizarPaineis();
  }

  montarLeque(mao,lado){
    const ids=estado.modo==='rapida'?Object.keys(PODERES):estado.maos[lado];
    if(!mao.childElementCount){
      mao.innerHTML='<div class="fila">'+ids.map((id,i)=>`<div class="opcao-duelo" style="--arco:${(i-(ids.length-1)/2)*(ids.length>2?4:9)}deg;--queda:${Math.abs(i-(ids.length-1)/2)**2*2}px">${cartaInvocacaoHTML({id})}<button data-usar="${id}"></button></div>`).join('')+'</div><small></small>';
    }
    mao.querySelector('small').textContent=ids.length?(this.retorno[lado]||''):'Você não tem invocações.';
    for(const btn of mao.querySelectorAll('[data-usar]')){
      const marcada=this.escolhas[lado]===btn.dataset.usar;
      btn.parentElement.classList.toggle('escolhida',marcada);
      btn.textContent=marcada?'✓ Desmarcar':'Selecionar';
      btn.setAttribute('aria-pressed',String(marcada));
      btn.setAttribute('aria-label',btn.textContent+' '+PODERES[btn.dataset.usar].nome);
    }
  }

  cobrirMao(){
    if(!this.aberta)return;
    this.aberta=false;
    this.atualizarPaineis();
  }

  velocidade(v) {
    this.anims.globalTimeScale = v;
    this.tweens.timeScale = v;
    this.time.timeScale = v;
  }

  /** Começa de novo com o que foi montado na tela "Batalha rápida". */
  novo() {
    if (this.ocupado) return;
    const escolhido=estado.modo==='partida'?estado.cenario:document.getElementById('cenario').value;
    const outros=FUNDOS.filter(k=>k!==this.paisagem.texture.key);
    this.paisagem.setTexture(escolhido || Phaser.Utils.Array.GetRandom(outros)).setDisplaySize(640,360);
    document.body.style.setProperty("--vista-duelo","url("+this.paisagem.texture.getSourceImage().src+")");
    this.usadas={};
    this.escolhas={};
    this.retorno={};
    document.getElementById('regra').open=false;
    for(const lado of ['ataque','defesa']){
      const mao=document.getElementById('mao-'+lado);
      mao.onclick=e=>{
        if(this.ocupado||this.vezPrivada!==lado||!this.aberta)return;
        if(e.target.closest('[data-virar]'))return virarCarta(e);
        const id=e.target.closest('[data-usar]')?.dataset.usar;
        if(!id)return;
        this.escolhas[lado]=this.escolhas[lado]===id?'':id;
        this.retorno[lado]='';
        this.exibirEscolha(false);
      };
    }
    this.atacanteId = estado.atacanteId;
    this.defensorId = estado.defensorId;
    this.exercitos = { ...estado.exercitos };
    this.iniciarEscolhas();
    this.almas = { ataque: { almas: estado.almas?.ataque ?? 0 }, defesa: { almas: estado.almas?.defesa ?? 0 } };
    this.limparDados();
    this.aviso.setText('');
    this.placar.setText('');
    this.posicionar();
    this.atualizarPaineis();
  }

  limparDados() {
    for (const d of this.dadosNaTela) d.destroy();
    this.dadosNaTela = [];
  }

  // ---------- o ataque ----------
  async atacar() {
    if(this.ocupado)return;
    if(this.vezPrivada){
      this.confirmarMao(this.vezPrivada);
      if(this.vezPrivada)return;
    }
    const nAtaque = dadosDoAtaque(this.exercitos.ataque);
    const nDefesa = dadosDaDefesa(this.exercitos.defesa);
    if (!nAtaque || !nDefesa) return;
    this.ocupado = true;
    this.atualizarPaineis();
    this.aviso.setText('');
    this.placar.setText('');

    const escolhas={};
    this.limparDados();
    for(const l of ['ataque','defesa']) if(!this.usadas[l]) escolhas[l]=this.escolhas[l];
    const r=rodadaMagica(this.exercitos,escolhas);
    Object.assign(this.usadas,r.gastas);
    for(const efeito of r.efeitos.filter(e=>e.id!=='lucia')){
      await this.invocar(efeito);
      const l=efeito.lado;
      const rival=l==='ataque'?'defesa':'ataque';
      if(efeito.id==='susana')this.exercitos[l]+=3;
      if(efeito.id==='aslan'){
        this.exercitos[rival]-=r.baixas[rival];
        this.almas[rival].almas=Math.min(6,this.almas[rival].almas+r.baixas[rival]);
      }
      this.atualizarPaineis();
    }
    for(const l of ['ataque','defesa'])if(escolhas[l]&&!r.gastas[l]){
      this.escolhas[l]='';
      this.retorno[l]='Carta preservada';
    }
    this.ultimoResultado = r;
    await this.rolarDados(r);
    for(const efeito of r.efeitos.filter(e=>e.id==='lucia')) await this.invocar(efeito);

    const atacante = this.lutadores[this.atacanteId];
    const defensor = this.lutadores[this.defensorId];
    const heroi = HEROIS[this.atacanteId];

    // corpo a corpo: avança até o alvo; à distância: fica e atira
    const origemX = atacante.s.x;
    if (heroi.alcance === 'perto') {
      // para na frente do alvo: metade "útil" de cada quadro (o quadro inclui a arma e os efeitos)
      const folga = ({fauno:132, pedro:116, cavaleiro:112, aslan:101, boggle:88, calormano:103, edmundo:110})[atacante.id] ?? 106;
      await this.correr(atacante, defensor.s.x - folga);
    }

    // O impacto segue o quadro da arma. A recuperação espera a chegada do disparo.
    const perto = heroi.alcance === 'perto';
    som(perto?(atacante.id==='aslan'?'aslan':'corte'):atacante.id==='lucia'?'lucia':heroi.tiro.textura);
    const base = atacante.s.x;
    const efeito = !opcoes.movimento;
    const guarda = () => defensor.s.stop().setFrame(4);
    if (perto) guarda();
    let resposta;
    const golpe = () => {
      if (resposta) return;
      resposta = (async () => {
        if (!perto) {
          guarda();
          await this.atirar(atacante, defensor, heroi.tiro);
        }
        som(!r.perdasDefesa?'escudo':atacante.id==='fauno'?'lanca':perto?'aco':heroi.tiro.textura==='gelo'?'gelo':'queda');
        this.faiscas(defensor.s.x - 27, CHAO - 63, !r.perdasDefesa);
        await this.reagir(r);
      })();
    };
    const arco = async () => {
      if (!efeito) return;
      const dx = perto ? 16 : 4;
      await animar(this,{targets:atacante.s,x:base-8,duration:perto?62:118,ease:'Sine.easeOut'});
      if(perto && !['aslan','fauno'].includes(atacante.id)) this.rastro(base,atacante.id);
      await animar(this,{targets:atacante.s,x:base+dx,duration:perto?73:86,ease:'Cubic.easeIn'});
      await animar(this,{targets:atacante.s,x:base,duration:288,ease:'Sine.easeInOut'});
    };
    const curso = arco();
    await new Promise(ok => {
      const quadro = (_,f) => { if(f.index-1 >= heroi.impacto) golpe(); };
      atacante.s.on('animationupdate',quadro);
      atacante.s.once('animationcomplete',()=>{
        atacante.s.off('animationupdate',quadro);
        golpe();
        atacante.s.play(atacante.id+'-parado');
        ok();
      });
      atacante.s.play(atacante.id+'-ataque');
    });
    await Promise.all([curso,resposta]);

    if (heroi.alcance === 'perto') await this.correr(atacante, origemX);

    if (r.perdasAtaque > 0) {
      await this.ferir(atacante, r.perdasAtaque);
    }

    this.exercitos.ataque -= r.perdasAtaque;
    this.exercitos.defesa -= r.perdasDefesa;
    estado.aoRolar?.(r);
    this.atualizarPaineis();
    await Promise.all([
      r.perdasAtaque ? this.perderTropas('ataque', r.perdasAtaque) : null,
      r.perdasDefesa ? this.perderTropas('defesa', r.perdasDefesa) : null,
    ]);

    if (this.exercitos.defesa <= 0) {
      await this.cair(defensor);
      this.aviso.setText('TERRITÓRIO\nCONQUISTADO!').setColor('#ffd95e');
      const cor=COR_FACCAO[HEROIS[this.atacanteId].faccao];
      const faixa=this.add.rectangle(320,172,250,60,cor,.93).setDepth(49).setStrokeStyle(3,0xffdc72);
      this.dadosNaTela.push(faixa);
      if(!opcoes.movimento)this.pulsar(this.aviso);
    } else if (dadosDoAtaque(this.exercitos.ataque) === 0) {
      this.aviso.setText('O ATAQUE PAROU:\nSÓ RESTA 1 EXÉRCITO').setColor('#ff7a70');
    }

    this.ocupado = false;
    this.iniciarEscolhas();
    this.atualizarPaineis();
    if (this.exercitos.defesa <= 0 || dadosDoAtaque(this.exercitos.ataque) === 0) {
      estado.aoAcabar?.({ conquistou: this.exercitos.defesa <= 0 });
    }
  }

  async invocar({id,lado,detalhe}){
    som(id==='susana'?'trombeta':id);
    const esquerda=lado==='ataque',dir=esquerda?1:-1;
    const aliado=this.lutadores[esquerda?this.atacanteId:this.defensorId];
    const rival=this.lutadores[esquerda?this.defensorId:this.atacanteId];
    const x=aliado.s.x+dir*82,y=CHAO;
    const grupo=this.add.container(0,0).setDepth(55);
    const add=o=>{grupo.add(o);return o};
    const cor=({jadis:0x89dcff,lucia:0x93f3ba,edmundo:0x87e3ad})[id]??0xffd677;
    const placa=add(this.add.rectangle(320,115,358,51,0x27160d,.94).setStrokeStyle(2,cor));
    const palavra=(texto,h,tamanho)=>add(this.add.text(320,h,texto,{fontFamily:FONTE,fontSize:tamanho+'px',resolution:3,color:'#ffedbd',fontStyle:'bold'}).setOrigin(.5));
    palavra(PODERES[id].nome+' · '+PODERES[id].titulo,106,15);
    palavra(detalhe,125,13);
    const heroi=add(this.add.sprite(x,y,id==='susana'?'trompa':id,0).setFlipX(!esquerda).setOrigin(.5,160/168).setScale(id==="susana"?1:1/fator).setAlpha(0));
    const aro=(cx,cy,raio,delay=0)=>{
      const o=add(this.add.circle(cx,cy,raio).setStrokeStyle(2,cor).setScale(.12));
      this.tweens.add({targets:o,scale:1,alpha:0,duration:480,delay,ease:'Quad.easeOut'});
    };
    const feixe=(cx,cy)=>{
      for(let i=0;i<20;i++){
        const p=add(this.add.star(cx+(i*29%69)-34,cy,4,1,3,cor));
        this.tweens.add({targets:p,y:cy-55-i*3,alpha:0,duration:450,delay:i*10,ease:'Sine.easeOut'});
      }
    };
    if(!opcoes.movimento)feixe(x,y);
    await animar(this,{targets:heroi,alpha:1,duration:150});
    const frames=id==='susana'?[1,2,3,4]:[1,2];
    for(const f of frames){heroi.setFrame(f);await esperar(this,95);}
    if(id==='susana'){
      for(let k=0;k<3;k++){
        aro(x+dir*48,y-117,45+k*9,90*k);
        const tropa=add(this.add.sprite(esquerda?-55:695,y,aliado.id,0).setOrigin(.5,160/168).setFlipX(!esquerda).setScale(.73/fator));
        this.tweens.add({targets:tropa,x:aliado.s.x-dir*(35+k*40),duration:480,delay:k*100,ease:'Cubic.easeOut'});
      }
    }else if(id==='aslan'){
      for(let k=0;k<3;k++)aro(x+dir*54,y-69,170,k*90);
      if(!opcoes.movimento)this.cameras.main.shake(230,.005);
      this.tweens.add({targets:rival.s,x:rival.s.x+dir*15,yoyo:true,duration:135});
    }else if(id==='lucia'){
      feixe(aliado.s.x,y);
      for(let i=0;i<4;i++){
        const cruz=add(this.add.text(aliado.s.x-33+i*18,y-48,'✚',{color:'#93ffbe',fontSize:'19px',stroke:'#215137',strokeThickness:2}));
        this.tweens.add({targets:cruz,y:y-130,alpha:0,delay:i*75,duration:550});
      }
    }else if(id==='jadis'){
      if(!opcoes.movimento)for(let i=1;i<=8;i++){
        const cristal=add(this.add.star(x+(rival.s.x-x)*i/9,y-5,6,3,10,0xcdfbff));
        cristal.setScale(0);
        this.tweens.add({targets:cristal,scale:1,delay:i*26,duration:120});
      }
      const gelo=add(this.add.star(x+dir*53,y-72,8,6,18,0xb5faff));
      await animar(this,{targets:gelo,x:rival.s.x,angle:180,duration:220});
      gelo.setVisible(false);rival.s.setTint(0x7cdbff);
      for(let k=-2;k<=2;k++){
        const ponta=add(this.add.triangle(rival.s.x+k*16,y,0,0,11,-55+(k*k*7),22,0,0x8edfff,.83).setOrigin(.5,0).setScale(1,.1));
        this.tweens.add({targets:ponta,scaleY:1,duration:160,delay:40*Math.abs(k)});
      }
    }else{
      const dado=add(this.add.image(x+dir*68,y-91,'dado-'+(esquerda?'vermelho':'amarelo')+'-6').setScale(2));
      const foco=dado.x;
      if(id==='edmundo'){
        for(const v of [2,4,6]){
          dado.setTexture('dado-'+(esquerda?'vermelho':'amarelo')+'-'+v);
          await animar(this,{targets:dado,angle:dado.angle+120,duration:85});
        }
        aro(foco,y-91,48);
      }else{
        dado.setTexture('dado-'+(esquerda?'vermelho':'amarelo')+'-'+detalhe.slice(-1));
        palavra('+1 dado',157,14);
        this.tweens.add({targets:dado,y:y-45,angle:180,alpha:0,duration:630});
        feixe(foco,y-40);
      }
    }
    await esperar(this,760);
    rival.s.clearTint();heroi.setFrame(id==='susana'?5:3);
    await animar(this,{targets:grupo,alpha:0,duration:210});
    grupo.destroy();
  }

  async rolarDados(r) {
    this.limparDados();
    const criar = (tipo, valores, cx) =>
      valores.map((_, i) => {
        const x = cx + (i - (valores.length - 1) / 2) * 40;
        const d = this.add.image(x, this.yDados, `dado-${tipo}-1`).setScale(2).setDepth(45);
        this.dadosNaTela.push(d);
        return d;
      });
    const dA = criar('vermelho', r.ataque, 130);
    som('dado');
    const dD = criar('amarelo', r.defesa, L - 130);

    // rolando: troca de face e pula, depois assenta
    const todos = [...dA.map((d) => ['vermelho', d]), ...dD.map((d) => ['amarelo', d])];
    for (const [i, [, d]] of todos.entries()) {
      if (opcoes.movimento) continue; // menos movimento: os dados só trocam de face
      this.tweens.add({ targets: d, y: this.yDados - 12, duration: 90, yoyo: true, repeat: 3, delay: i * 30, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: d, angle: { from: -12, to: 12 }, duration: 90, yoyo: true, repeat: 3, delay: i * 30 });
    }
    for (let passo = 0; passo < 9; passo++) {
      for (const [tipo, d] of todos) d.setTexture(`dado-${tipo}-${Phaser.Math.Between(1, 6)}`);
      await esperar(this, 70);
    }
    // valores finais, já em ordem decrescente (é assim que o War compara)
    for (const [, d] of todos) this.tweens.killTweensOf(d);
    som('parar');
    dA.forEach((d, i) => d.setTexture(`dado-vermelho-${r.ataque[i]}`).setAngle(0).setY(this.yDados));
    dD.forEach((d, i) => d.setTexture(`dado-amarelo-${r.defesa[i]}`).setAngle(0).setY(this.yDados));
    await esperar(this, 250);

    const curas={...r.salvos};
    for (const [i, p] of r.pares.entries()) {
      const perdedor = p.venceAtaque ? dD[i] : dA[i];
      const vencedor = p.venceAtaque ? dA[i] : dD[i];
      const perdente=p.venceAtaque?'defesa':'ataque';
      if(curas[perdente]>0){
        curas[perdente]--;perdedor.setTint(0x8dfbc1);
        this.flutuar(perdedor.x,this.yDados+25,'+1','#91ffb1');
        await esperar(this,220);continue;
      }
      perdedor.setTint(0x8c8c8c);
      const halo=this.add.rectangle(vencedor.x,vencedor.y,35,35).setStrokeStyle(3,p.venceAtaque?0xff432c:0xffda46).setDepth(44);
      this.dadosNaTela.push(halo);
      // o X fica no canto, para o número do dado continuar visível
      const x = this.add.image(perdedor.x + 13, perdedor.y - 13, 'marca-perdeu').setDepth(46);
      this.dadosNaTela.push(x);
      this.tweens.add({ targets: vencedor, y: this.yDados - 6, duration: 120, yoyo: true });
      await esperar(this, 220);
    }
    // dados sem par (o lado com mais dados) ficam apagados
    for (const d of [...dA.slice(r.pares.length), ...dD.slice(r.pares.length)]) d.setAlpha(0.4);

    this.placar.setText(
      `ATAQUE PERDE ${r.perdasAtaque+r.baixas.ataque} · DEFESA PERDE ${r.perdasDefesa+r.baixas.defesa}` + (r.pares.some((p) => p.ataque === p.defesa) ? '\nEMPATE É DA DEFESA' : ''),
    );
    if(!opcoes.movimento)this.tweens.add({targets:this.placar,scale:1.25,yoyo:true,duration:155});
    await esperar(this, 350);
  }

  update(time) {
    if (!this.lutadores) return;
    if(opcoes.movimento){this.clima.clear();this.natureza(this.paisagem.texture.key,0);}
    else if(!this.instante||time-this.instante>=33){
      this.natureza(this.paisagem.texture.key,time/1000);
      ambiente(this.clima,this.paisagem.texture.key,time/1000);
      this.instante=time;
    }
    for (const { s } of Object.values(this.lutadores)) {
      if (!s.visible || !s.anims.isPlaying || !s.anims.currentAnim?.key.endsWith('-parado')) continue;
      const resp = opcoes.movimento ? 0 : (1+Math.sin(time*.0038+(s.flipX?2:0)))*.008;
      s.scaleY = (1+resp)/fator;
    }
  }

  rastro(x,id) {
    const g = this.add.graphics().setDepth(12);
    const t = {p:0};
    const gelo=id==='boggle';
    const cor=gelo?0x9ae9ff:0xffe6a2;
    this.tweens.add({targets:t,p:1,duration:195,onUpdate:()=>{
      g.clear();
      const fim=Math.min(1,t.p*1.65);
      for(let i=0;i<16;i++){
        const u=Math.max(0,fim-(15-i)*.033);
        const a=-1.84+u*(gelo?2.52:1.85);
        const raio=gelo?74:89;
        g.fillStyle(cor,(1-t.p)*i/18);
        g.fillRect(Math.round(x+10+Math.cos(a)*raio),Math.round(CHAO-70+Math.sin(a)*raio),4,4);
      }
    },onComplete:()=>g.destroy()});
  }

  faiscas(x,y,bloqueio) {
    if (opcoes.movimento) return;
    const onda=this.add.circle(x,y,8,0xffe09e,.25).setStrokeStyle(1.2,bloqueio?0xaef1ff:0xffd787).setDepth(22);
    this.tweens.add({targets:onda,scale:4,alpha:0,duration:235,ease:'Quad.easeOut',onComplete:()=>onda.destroy()});
    for(let i=0;i<10;i++) {
      const a = i*2.4, r = 16+3*i;
      const p=this.add.rectangle(x,y,6,2,bloqueio?0xffdc62:0xfff6d3).setDepth(24).setRotation(a);
      this.tweens.add({targets:p,x:x+r*Math.cos(a),y:y+r*Math.sin(a),alpha:0,
        duration:170+i*11,ease:'Quad.easeOut',onComplete:()=>p.destroy()});
    }
  }

  async correr({s,sombra,id},x) {
    if(id==='fauno')som('casco');
    const volta=x<s.x;
    const duracao=opcoes.movimento?100:(volta?300:265);
    const salto=opcoes.movimento?0:(id==='aslan'?22:9);
    s.stop().setFrame(volta?3:0);
    if(!opcoes.movimento){
      const gelo=['neve','lampiao'].includes(this.paisagem.texture.key);
      for(let i=0;i<6;i++){
        const po=this.add.ellipse(s.x,CHAO-2,6+i,3+i*.5,gelo?0xe3f4ff:0xf5d9a4,.55).setDepth(8);
        this.tweens.add({targets:po,x:s.x+(volta?1:-1)*(10+6*i),y:CHAO-5-i*2,alpha:0,scale:1.55,duration:220+i*30,onComplete:()=>po.destroy()});
      }
    }
    this.time.delayedCall(duracao*.42,()=>s.setFrame(volta?6:1));
    await Promise.all([
      animar(this,{targets:[s,sombra],x,duration:duracao,ease:'Sine.easeInOut'}),
      animar(this,{targets:s,y:CHAO-salto,duration:duracao/2,yoyo:true,ease:'Sine.easeOut'})
    ]);
    s.y=CHAO;
    if (volta) s.play(id+'-parado');
  }

  async atirar(atacante, defensor, tiro) {
    const dir = atacante.s.flipX ? -1 : 1;
    const f = this.add.image(atacante.s.x + dir * 72, CHAO - ({jadis:65,lucia:68,telmarino:69,susana:80}[atacante.id] ?? tiro.altura), tiro.textura).setScale(2).setDepth(20).setFlipX(dir < 0);
    if(atacante.id==='lucia') f.setTintFill(0xffc23a);
    if(!opcoes.movimento){
      const rastro=this.add.triangle(f.x,f.y,0,2,64,0,64,4,tiro.textura==='gelo'?0x92efff:0xffd784,.75).setDepth(19).setOrigin(1,.5);
      this.tweens.add({targets:rastro,x:defensor.s.x-dir*27,y:CHAO-63,duration:185,onComplete:()=>rastro.destroy()});
    }
    await animar(this, { targets: f, x: defensor.s.x - dir * 27, y:CHAO-63, duration: 185, ease: 'Linear' });
    f.destroy();
  }

  async reagir(r) {
    const defensor = this.lutadores[this.defensorId];
    if (r.perdasDefesa > 0) {
      await this.ferir(defensor, r.perdasDefesa);
      return;
    }
    if(!opcoes.movimento){
      const a=this.lutadores[this.atacanteId].s;
      const guarda=this.add.arc(defensor.s.x,CHAO-58,43,106,256,false,0xf6cc55,.18).setStrokeStyle(3,0xffee99).setDepth(20);
      this.tweens.add({targets:guarda,y:CHAO-74,alpha:0,duration:330,onComplete:()=>guarda.destroy()});
      this.tweens.add({targets:a,x:a.x-13,duration:110,yoyo:true});
    }
    // defendeu tudo
    if (this.metas[this.defensorId].acoes.defesa) {
      const s=defensor.s;
      if (!opcoes.movimento) this.tweens.add({targets:s,x:s.x+9,duration:110,yoyo:true,ease:'Sine.easeOut'});
      await new Promise(ok=>{s.once('animationcomplete',ok);s.play(defensor.id+'-defesa');});
      s.play(defensor.id+'-parado');
    } else {
      // sem animação de defesa no GIF: recua, clarão branco e volta
      const dir = defensor.s.flipX ? 1 : -1;
      defensor.s.setTintFill(0xffffff);
      this.time.delayedCall(70, () => defensor.s.clearTint());
      this.tweens.add({ targets: defensor.s, x: defensor.s.x + dir * -6, duration: 80, yoyo: true, ease: 'Stepped', easeParams: [3] });
    }
    this.flutuar(defensor.s.x, CHAO - 134, 'DEFENDEU!', '#ffd95e');
  }

  async ferir(lutador, perdas) {
    const { s, id } = lutador;
    if (this.metas[id].acoes.ferido) {
      if(!opcoes.movimento) this.tweens.add({targets:s,x:s.x+(s.flipX?13:-13),duration:90,yoyo:true,ease:'Quad.easeOut'});
      if (!opcoes.movimento) this.cameras.main.shake(140, 0.006);
      this.flutuar(s.x, CHAO - 134, `-${perdas}`, '#ff7a70');
      s.setTintFill(0xffffff);
      this.time.delayedCall(60, () => s.clearTint());
      await new Promise((ok) => {
        s.once('animationcomplete', ok);
        s.play(`${id}-ferido`);
      });
      s.play(`${id}-parado`);
      return;
    }
    const recuo = s.flipX ? 8 : -8;
    if (!opcoes.movimento) this.cameras.main.shake(140, 0.006);
    this.flutuar(s.x, CHAO - 134, `-${perdas}`, '#ff7a70');
    for (let i = 0; i < 3; i++) {
      s.setTintFill(i % 2 ? 0xff4040 : 0xffffff);
      await esperar(this, 60);
      s.clearTint();
      await esperar(this, 50);
    }
    await animar(this, { targets: s, x: s.x + recuo, duration: 90, yoyo: true, ease: 'Stepped', easeParams: [3] });
  }

  fumaca(x,y){
    if(opcoes.movimento)return;
    for(let i=0;i<9;i++){
      const poeira=this.add.circle(x+(i-4)*6,y,5, i%2?0xb29781:0xe8dcc8,.58).setDepth(17);
      this.tweens.add({targets:poeira,y:y-19-i%3*11,alpha:0,scale:2,duration:400+i*19,onComplete:()=>poeira.destroy()});
    }
  }
  async cair(lutador) {
    const { s, sombra, id } = lutador;
    if (this.metas[id].acoes.morte) {
      // o GIF tem a queda: toca até o fim e o corpo fica no chão, apagado
      await new Promise((ok) => {
        s.once('animationcomplete', ok);
        s.play(`${id}-morte`);
      });
      this.fumaca(s.x,CHAO-5);
      await animar(this, { targets: s, alpha: 0, duration: 400, ease: 'Stepped', easeParams: [3] });
      sombra.setVisible(false);
      return;
    }
    s.anims.pause();
    s.setTintFill(0xffffff);
    await esperar(this, 90);
    s.setTint(0x8a6a6a);
    // afunda e some em degraus (sem rotação, que estraga o pixel art)
    await Promise.all([
      animar(this, { targets: s, alpha: 0, y: CHAO + 10, duration: 700, ease: 'Sine.easeOut' }),
      animar(this, { targets: sombra, alpha: 0, duration: 700 }),
    ]);
  }

  flutuar(x, y, texto, cor) {
    const t = this.add
      .text(x, y, texto, { fontFamily: FONTE, resolution: 3, fontSize: this.fs(16), color: cor, stroke: '#000', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(60);
    this.tweens.add({ targets: t, y: y - 24, alpha: 0, duration: 900, delay: 300, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  pulsar(alvo) {
    this.tweens.add({ targets: alvo, scale: 1.08, duration: 300, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' });
  }
}

// ---------- telas: menu, online, opções, preparar e batalha ----------
const TELAS = ['inicio','menu', 'online', 'opcoes', 'nova', 'sorteio', 'mapa', 'preparar', 'batalha'];
let metas = null;
let jogo = null;
let cena = null;
let cenaPronta = null;

function mostrar(nome) {
  for (const t of TELAS) document.getElementById(`tela-${t}`).hidden = t !== nome;
  if(nome==='mapa'&&!opcoes.movimento)document.getElementById('tela-mapa').animate([{opacity:.5},{opacity:1}],220);
  window.scrollTo(0, 0);
  document.dispatchEvent(new CustomEvent('tela', { detail: nome })); // mapa.js ouve
  if (nome === 'preparar') atualizarPreparo();
  if (['mapa','preparar','sorteio'].includes(nome)) {
    carregarArte().catch(()=>{recursos=null});
  }
  if(jogo && nome!=='batalha') jogo.loop.sleep();
  if (nome === 'batalha') abrirBatalha();
  // o foco vai para o título da tela, para quem navega pelo teclado ou leitor de tela
  document.querySelector(`#tela-${nome} h1, #tela-${nome} h2`)?.setAttribute('tabindex', '-1');
  document.querySelector(`#tela-${nome} h1, #tela-${nome} h2`)?.focus({ preventScroll: true });
}

/** O Phaser só nasce quando a batalha aparece pela primeira vez (escondido, o palco não tem tamanho). */
const espera=document.getElementById('espera');
let recursos;
async function decodificar(src){
  const imagem=new Image();
  imagem.src=src;
  await imagem.decode();
  if(!imagem.naturalWidth)throw Error('Imagem vazia');
  return imagem;
}
const variante=nome=>nome+'.webp';
async function prepararArte(){
  const ids=Object.keys(HEROIS);
  const lidos=await Promise.all(ids.map((n) => fetch(`sprites/${n}.json`).then((r) => r.json())));
  metas=Object.fromEntries(ids.map((id,i)=>[id,lidos[i]]));
  const fontes={trompa:'sprites/trompa.png'};
  for(const id of FUNDOS) fontes[id]=fator===2?`cenarios/${id}.webp`:variante(fator===1?'hd/base-'+id:'movel/'+id);
  for(const [id,meta] of Object.entries(metas)) fontes[id]=fator===1?`sprites/${meta.imagem}`:variante((fator===2?'hd/':'movel/')+id);
  return Object.fromEntries(await Promise.all(Object.entries(fontes).map(async ([id,url])=>{
    const img=await decodificar(url);
    const m=metas[id];
    if(m && (img.width!==m.total*m.quadro.largura*fator || img.height!==m.quadro.altura*fator)) throw Error('Folha incompleta: '+id);
    return [id,img];
  })));
}
function carregarArte(){return recursos??=prepararArte();}
const quadro=()=>new Promise(ok=>requestAnimationFrame(ok));
async function abrirBatalha(){
  const falha=document.getElementById('falhou'),texto=document.getElementById('preparando');
  espera.hidden=false;falha.hidden=true;texto.hidden=false;
  let limite;
  const prazo=new Promise((_,erro)=>{limite=setTimeout(()=>erro(Error('Tempo de carga excedido')),15000)});
  try{
    await quadro();
    const imagens=await Promise.race([carregarArte(),prazo]);
    if(!jogo){
      cenaPronta=new Promise((ok,erro)=>{
        cena=new Duelo(metas,ok);cena.imagens=imagens;cena.falha=erro;
      });
      jogo=new Phaser.Game({type:Phaser.CANVAS,parent:'palco',width:L,height:A,
        pixelArt:false,antialias:true,roundPixels:false,scale:{mode:Phaser.Scale.NONE},scene:cena});
      await Promise.race([cenaPronta,prazo]);
    }else{
      jogo.loop.wake();cena.ajustarTela();cena.novo();
    }
    await quadro();await quadro();
    espera.hidden=true;
  }catch(e){
    console.warn('Falha ao abrir duelo',e);
    jogo?.destroy(true);jogo=cena=recursos=window.__duelo=null;
    document.getElementById('palco').replaceChildren();
    texto.hidden=true;falha.hidden=false;
    for(const btn of falha.querySelectorAll('button'))btn.disabled=false;
  }finally{clearTimeout(limite);}
}
document.getElementById('repetir-carga').onclick=abrirBatalha;
document.getElementById('cancelar-carga').onclick=()=>mostrar(estado.modo==='partida'?'mapa':'preparar');

// ---------- preparar a batalha ----------
function preencherSeletores() {
  for (const [lado, sel] of [['ataque', 'quem-ataque'], ['defesa', 'quem-defesa']]) {
    const el = document.getElementById(sel);
    const grupos = {};
    // primeiro os exércitos (as tropas do War comum), depois os heróis
    for (const tipo of ['exercito']) {
      for (const [id, h] of Object.entries(HEROIS)) {
        if (h.tipo !== tipo) continue;
        const grupo = tipo === 'exercito' ? 'Exércitos' : `Heróis · ${h.faccao}`;
        (grupos[grupo] ??= []).push([id, tipo === 'exercito' ? `${h.nome} (${h.faccao})` : h.nome]);
      }
    }
    for (const [nomeGrupo, itens] of Object.entries(grupos)) {
      const g = document.createElement('optgroup');
      g.label = nomeGrupo;
      for (const [id, nome] of itens) g.append(new Option(nome, id));
      el.append(g);
    }
    el.addEventListener('change', () => escolher(lado, el.value));
  }
}

function escolher(lado, id) {
  const chave = lado === 'ataque' ? 'atacanteId' : 'defensorId';
  const outra = lado === 'ataque' ? 'defensorId' : 'atacanteId';
  // escolheu quem já está do outro lado: os dois trocam de lugar
  if (estado[outra] === id) estado[outra] = estado[chave];
  estado[chave] = id;
  atualizarPreparo();
}

function atualizarPreparo() {
  const { ataque, defesa } = estado.exercitos;
  retratos();
  document.getElementById('quem-ataque').value = estado.atacanteId;
  document.getElementById('quem-defesa').value = estado.defensorId;
  document.getElementById('n-ataque').textContent = ataque;
  document.getElementById('n-defesa').textContent = defesa;
  document.getElementById('d-ataque').textContent = `🎲 Rola ${plural(dadosDoAtaque(ataque), 'dado').toLowerCase()} (1 exército fica no território; até 3).`;
  document.getElementById('d-defesa').textContent = `🎲 Rola ${plural(dadosDaDefesa(defesa), 'dado').toLowerCase()} (1 por exército; até 3).`;
}

function ligarPreparo() {
  preencherSeletores();
  for (const b of document.querySelectorAll('[data-lado]')) {
    b.addEventListener('click', () => {
      const lado = b.dataset.lado;
      const minimo = lado === 'ataque' ? 2 : 1; // com 1 exército não dá para atacar
      estado.exercitos[lado] = Phaser.Math.Clamp(estado.exercitos[lado] + Number(b.dataset.passo), minimo, 30);
      atualizarPreparo();
    });
  }
  document.getElementById('trocar').addEventListener('click', () => {
    [estado.atacanteId, estado.defensorId] = [estado.defensorId, estado.atacanteId];
    atualizarPreparo();
  });
  document.getElementById('comecar').addEventListener('click', () => mostrar('batalha'));
}

// ---------- opções ----------
function aplicarOpcoesNaPagina() {
  document.documentElement.style.setProperty('--escala', opcoes.escala);
  document.getElementById('regra').hidden = !opcoes.regra;
  cena?.aplicarOpcoes?.();
}

function ligarOpcoes() {
  for (const r of document.querySelectorAll('input[name="escala"]')) {
    r.checked = Number(r.value) === Number(opcoes.escala);
    r.addEventListener('change', () => {
      opcoes.escala = Number(r.value);
      salvarOpcoes();
      aplicarOpcoesNaPagina();
    });
  }
  for (const [id, chave] of [['op-rapido', 'rapido'], ['op-movimento', 'movimento'], ['op-regra', 'regra']]) {
    const el = document.getElementById(id);
    el.checked = !!opcoes[chave];
    el.addEventListener('change', () => {
      opcoes[chave] = el.checked;
      salvarOpcoes();
      aplicarOpcoesNaPagina();
    });
  }
  const aviso = document.getElementById('op-tela-cheia-aviso');
  document.getElementById('op-tela-cheia').addEventListener('click', async () => {
    aviso.textContent = '';
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      aviso.textContent = 'Este navegador não deixou abrir em tela cheia aqui.';
    }
  });
}

// ---------- batalha ----------
function ligarBatalha() {
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!document.getElementById('tela-batalha').hidden)cena?.cobrirMao();
  });
  document.getElementById('rolar').addEventListener('click', () => cena?.atacar());
  document.getElementById('nova').addEventListener('click', () => cena?.novo());
  window.addEventListener('keydown', (e) => {
    if (document.querySelector("dialog[open]")||!espera.hidden||document.getElementById('tela-batalha').hidden) return;
    if (e.target.closest("button,summary") && e.code==="Space" && e.target.id!=="rolar") return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!document.getElementById('rolar').disabled) cena?.atacar();
    }
    if ((e.key === 'r' || e.key === 'R') && !cena?.ocupado && estado.modo === 'rapida') cena?.novo();
  });
}

async function iniciar() {
  const rede=document.getElementById('servidor-online');
  rede.onsubmit=e=>{
    e.preventDefault();
    const url=new URL(rede.querySelector('input').value);
    if(!['https:','http:'].includes(url.protocol))return;
    location.assign(url.origin+'/online'+url.search);
  };
  for (const b of document.querySelectorAll('[data-ir]')) b.addEventListener('click', () => {
    if(b.dataset.ir==='online') location.assign(location.pathname==='/jogo'?'/online':'https://narnia-mesa-dos-reinos.oakbirch32.chatgpt.site/online');
    else mostrar(b.dataset.ir);
  });
  ligarPreparo();
  ligarOpcoes();
  ligarBatalha();
  ligarMapa({ mostrar, estado });
  aplicarOpcoesNaPagina();
  window.__jogo = { mostrar, estado, opcoes, cena: () => cena }; // para os testes no navegador
}

const placarUI=document.querySelector(".placar");
const estreito=matchMedia("(max-width:1000px)");
placarUI.open=!estreito.matches;
estreito.addEventListener("change",()=>placarUI.open=!estreito.matches);
const folhasUI = {};
function retratos(){
  for (const el of document.querySelectorAll('.lado,.jogador-linha')){
    let c=el.querySelector('canvas');
    if(!c){c=document.createElement('canvas');c.width=288;c.height=168;c.className='retrato';el.querySelector('h3').after(c);}
    const id=el.classList.contains('lado')?(el.classList.contains('amarelo')?estado.defensorId:estado.atacanteId):({narnia:'fauno',feiticeira:'boggle',telmarinos:'telmarino',calormanos:'calormano'})[el.querySelector('select').value];
    const ctx=c.getContext('2d');ctx.clearRect(0,0,288,168);
    c.dataset.heroi=id||'';
    if(!id){ctx.font='bold 95px Georgia';ctx.fillStyle='#855327';ctx.textAlign='center';ctx.fillText('?',144,122);continue;}
    const img=folhasUI[id]??=new Image();
    const pintar=()=>{if(c.dataset.heroi===id)ctx.drawImage(img,0,0,288,168,0,0,288,168)};
    if(!img.src) img.src='sprites/'+id+'.png';
    if(img.complete&&img.naturalWidth)pintar();else img.addEventListener('load',pintar,{once:true});
  }
}
new MutationObserver(retratos).observe(document.getElementById('lista-jogadores'),{childList:true});
document.getElementById('lista-jogadores').addEventListener('change',retratos);
const caixa=document.querySelector('.mapa-caixa'),tabuleiro=caixa.querySelector('.mapa');
function zoom(k){
 const centro=(caixa.scrollLeft+caixa.clientWidth/2)/tabuleiro.clientWidth;
 const meio=(caixa.scrollTop+caixa.clientHeight/2)/tabuleiro.clientHeight;
 tabuleiro.style.width=k?Math.min(Math.max(caixa.clientWidth,tabuleiro.offsetWidth*k),Math.max(1800,caixa.clientWidth*2))+'px':'100%';
 caixa.scrollLeft=centro*tabuleiro.offsetWidth-caixa.clientWidth/2;
 caixa.scrollTop=meio*tabuleiro.offsetHeight-caixa.clientHeight/2;
}
document.getElementById('ampliar').onclick=()=>zoom(1.45);
document.getElementById('reduzir').onclick=()=>zoom(.7);
document.getElementById('ajustar').onclick=()=>zoom(0);
document.addEventListener('tela',e=>{if(e.detail==='mapa')requestAnimationFrame(()=>{if(!tabuleiro.style.width&&caixa.clientWidth<660)zoom(2.45);});});
document.addEventListener('keydown',e=>{if(!document.getElementById('tela-inicio').hidden&&['Enter',' '].includes(e.key)){e.preventDefault();mostrar('menu')}});
iniciar();
