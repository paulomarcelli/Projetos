/* global Phaser */
// Protótipo do duelo: os heróis e soldados de Nárnia, com os sprites tirados dos GIFs
// (ferramentas/gif_para_sprites.py). Resolução interna 640×360, pixel art escalado sem borrar.
import { dadosDaDefesa, dadosDoAtaque, resolver, rolar } from './regras.js';
import { ligarMapa } from './mapa.js';

const L = 640;
const A = 360;
const CHAO = 292; // linha dos pés
const POS = { esquerda: 168, direita: 472 };
const FONTE = '"Tiny5", monospace'; // legível pequena e com os acentos maiúsculos (Á, É, Ó)
const COR = { ataque: 0xd8403a, defesa: 0xf2c230, texto: '#f1e6cf', sombra: '#000000' };

/**
 * Quem é quem.
 * - `tipo`: 'exercito' (as tropas do War comum, uma por facção) ou 'heroi' (personagem especial).
 * - `impacto`: índice (base 0) do quadro do ataque em que o golpe acerta (ou o tiro sai).
 * - `tiro`: só quem ataca de longe. A textura do projétil e a altura de onde ele sai (acima dos pés).
 * - `fps`: quadros por segundo de cada ação; o que faltar usa FPS_PADRAO.
 */
const FPS_PADRAO = { parado: 8, ataque: 12, defesa: 12, ferido: 12, morte: 10 };
const HEROIS = {
  pedro: { nome: 'REI PEDRO', tipo: 'heroi', faccao: 'Nárnia', alcance: 'perto', impacto: 7 },
  susana: { nome: 'RAINHA SUSANA', tipo: 'heroi', faccao: 'Nárnia', alcance: 'longe', impacto: 8, tiro: { textura: 'flecha', altura: 82 }, fps: { ataque: 14 } },
  edmundo: { nome: 'REI EDMUNDO', tipo: 'heroi', faccao: 'Nárnia', alcance: 'perto', impacto: 3 },
  lucia: { nome: 'RAINHA LÚCIA', tipo: 'heroi', faccao: 'Nárnia', alcance: 'perto', impacto: 3 },
  aslan: { nome: 'ASLAN', tipo: 'heroi', faccao: 'Nárnia', alcance: 'perto', impacto: 6 },
  cavaleiro: { nome: 'CAVALEIRO DE NÁRNIA', tipo: 'exercito', faccao: 'Nárnia', alcance: 'perto', impacto: 4 },
  fauno: { nome: 'FAUNO LANCEIRO', tipo: 'exercito', faccao: 'Nárnia', alcance: 'perto', impacto: 4 },
  jadis: { nome: 'FEITICEIRA BRANCA', tipo: 'heroi', faccao: 'Feiticeira Branca', alcance: 'longe', impacto: 3, tiro: { textura: 'gelo', altura: 92 } },
  boggle: { nome: 'BOGGLE DA FEITICEIRA', tipo: 'exercito', faccao: 'Feiticeira Branca', alcance: 'perto', impacto: 7 },
  telmarino: { nome: 'BESTEIRO TELMARINO', tipo: 'exercito', faccao: 'Telmarinos', alcance: 'longe', impacto: 3, tiro: { textura: 'virote', altura: 86 } },
  calormano: { nome: 'GUERREIRO CALORMANO', tipo: 'exercito', faccao: 'Calormanos', alcance: 'perto', impacto: 6 },
};

/** Cor de cada facção: os ícones de exército na batalha (e, no mapa, as peças e os barcos). */
const COR_FACCAO = {
  'Nárnia': 0xe0b03a,
  'Feiticeira Branca': 0xbfe3f5,
  Telmarinos: 0xb0384e,
  Calormanos: 0xe07b39,
};
const MAX_ALMAS = 6; // cada exército perdido vira uma alma; com 6 cheias, as próximas não contam (gastou, zera e volta a juntar)
const ICONES_POR_LINHA = 20;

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

  preload() {
    for (const [id, meta] of Object.entries(this.metas)) {
      this.load.spritesheet(id, `sprites/${meta.imagem}`, {
        frameWidth: meta.quadro.largura,
        frameHeight: meta.quadro.altura,
      });
    }
  }

  create() {
    this.desenharCenario();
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
    this.aoFicarPronta?.();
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
    g.fillStyle(0xf2c230).fillRect(553, 160, 4, 6).fillRect(530, 190, 4, 6).fillRect(574, 190, 4, 6);
    g.fillStyle(0xd8403a).fillRect(554, 124, 2, 14).fillRect(556, 124, 8, 5);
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
    // ícone de exército: soldadinho de elmo e escudo, branco com contorno (o tint pinta na cor da facção)
    const t = this.make.graphics({ add: false });
    t.fillStyle(0x000000).fillRect(2, 0, 5, 1).fillRect(1, 1, 7, 4).fillRect(0, 5, 9, 5).fillRect(1, 10, 3, 2).fillRect(5, 10, 3, 2);
    t.fillStyle(0xffffff).fillRect(2, 1, 5, 3).fillRect(1, 6, 7, 3).fillRect(2, 10, 1, 1).fillRect(6, 10, 1, 1);
    t.fillStyle(0x000000).fillRect(3, 2, 3, 1); // viseira
    t.fillStyle(0xbfbfbf).fillRect(1, 8, 7, 1); // sombra do escudo
    t.generateTexture('tropa', 9, 12);
    t.destroy();
    // alma: chama azul-clara
    const a = this.make.graphics({ add: false });
    a.fillStyle(0x0d2a3d).fillRect(3, 0, 3, 1).fillRect(2, 1, 5, 2).fillRect(1, 3, 7, 6).fillRect(2, 9, 5, 2);
    a.fillStyle(0x9fd8ff).fillRect(3, 1, 3, 2).fillRect(2, 3, 5, 6).fillRect(3, 9, 3, 1);
    a.fillStyle(0xffffff).fillRect(3, 4, 1, 2).fillRect(5, 4, 1, 2); // olhinhos
    a.generateTexture('alma', 9, 11);
    a.destroy();
    const vz = this.make.graphics({ add: false }); // espaço vazio de alma
    vz.fillStyle(0x3a3346).fillRect(2, 1, 5, 2).fillRect(1, 3, 7, 6).fillRect(2, 9, 5, 2);
    vz.generateTexture('alma-vazia', 9, 11);
    vz.destroy();
  }

  criarAnimacoes() {
    for (const [id, meta] of Object.entries(this.metas)) {
      for (const [acao, dados] of Object.entries(meta.acoes)) {
        this.anims.create({
          key: `${id}-${acao}`,
          frames: this.anims.generateFrameNumbers(id, { frames: dados.quadros }),
          frameRate: HEROIS[id].fps?.[acao] ?? FPS_PADRAO[acao] ?? 10,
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
  criarPainel(x, lado) {
    const cor = lado === 'ataque' ? COR.ataque : COR.defesa;
    const lh = Math.round(13 * opcoes.escala); // altura da linha de texto
    const larg = 236;
    const yIcones = 14 + lh * 3 + 3;
    const yAlmas = yIcones + Math.max(15, Math.round(12 * opcoes.escala) + 4);
    const alt = yAlmas + Math.max(14, Math.round(11 * opcoes.escala) + 6) - 10;
    const g = this.add.graphics().setDepth(40);
    g.fillStyle(0x000000).fillRect(x - 2, 8, larg + 4, alt + 4);
    g.fillStyle(0x221d2b).fillRect(x, 10, larg, alt);
    g.fillStyle(cor).fillRect(x, 10, larg, 3).fillRect(x, 10, 3, alt).fillRect(x + larg - 3, 10, 3, alt).fillRect(x, 10 + alt - 3, larg, 3);
    const estilo = (c, px = 12) => ({ fontFamily: FONTE, resolution: 3, fontSize: this.fs(px), color: c });
    const titulo = this.add.text(x + 10, 14, lado === 'ataque' ? 'ATAQUE' : 'DEFESA', estilo(lado === 'ataque' ? '#ff7a70' : '#ffd95e')).setDepth(41);
    const nome = this.add.text(x + 10, 14 + lh, '', estilo(COR.texto)).setDepth(41);
    const tropas = this.add.text(x + 10, 14 + lh * 2, '', estilo('#b9a98c')).setDepth(41);
    const rotuloAlmas = this.add.text(x + 10, yAlmas - 1, 'ALMAS', estilo('#9fd8ff', 10)).setDepth(41);
    const xAlmas = x + 14 + rotuloAlmas.width;
    return { x, larg, fundo: 10 + alt, yIcones, yAlmas, xAlmas, objs: [g, titulo, nome, tropas, rotuloAlmas], titulo, nome, tropas, icones: [], almas: [] };
  }

  construirPaineis() {
    for (const p of Object.values(this.paineis ?? {})) {
      for (const o of [...p.objs, ...p.icones, ...p.almas]) o.destroy();
    }
    this.paineis = {
      ataque: this.criarPainel(12, 'ataque'),
      defesa: this.criarPainel(L - 12 - 236, 'defesa'),
    };
    // dados, placar e aviso descem junto quando a letra cresce
    this.yDados = this.paineis.ataque.fundo + 26;
    this.placar.setY(this.yDados + 32).setFontSize(this.fs(12));
    this.aviso.setY(this.yDados + 84).setFontSize(this.fs(16));
  }

  /** Desenha os soldadinhos de cada lado: um por exército, na cor da facção. */
  desenharTropas() {
    for (const lado of ['ataque', 'defesa']) {
      const p = this.paineis[lado];
      for (const o of p.icones) o.destroy();
      p.icones = [];
      const id = lado === 'ataque' ? this.atacanteId : this.defensorId;
      const cor = COR_FACCAO[HEROIS[id].faccao];
      const n = this.exercitos[lado];
      const cabem = n > ICONES_POR_LINHA ? ICONES_POR_LINHA - 1 : n;
      for (let i = 0; i < cabem; i++) {
        p.icones.push(this.add.image(p.x + 10 + i * 11, p.yIcones, 'tropa').setOrigin(0, 0).setTint(cor).setDepth(42));
      }
      if (n > cabem) {
        p.icones.push(
          this.add.text(p.x + 10 + cabem * 11, p.yIcones - 1, `+${n - cabem}`, { fontFamily: FONTE, resolution: 3, fontSize: this.fs(10), color: COR.texto }).setDepth(42),
        );
      }
    }
  }

  /** As 6 almas de cada lado, cheias e vazias. */
  desenharAlmas() {
    for (const lado of ['ataque', 'defesa']) {
      const p = this.paineis[lado];
      for (const o of p.almas) o.destroy();
      p.almas = [];
      const { almas } = this.almas[lado];
      for (let i = 0; i < MAX_ALMAS; i++) {
        p.almas.push(this.add.image(p.xAlmas + i * 11, p.yAlmas, i < almas ? 'alma' : 'alma-vazia').setOrigin(0, 0).setDepth(42));
      }
    }
  }

  /** Os exércitos perdidos saem da fila piscando e viram almas. */
  async perderTropas(lado, perdas) {
    const p = this.paineis[lado];
    const somem = p.icones.filter((o) => o.type === 'Image').slice(-perdas);
    for (const o of somem) o.setTintFill(0xffffff);
    await esperar(this, 80);
    await Promise.all(somem.map((o) => animar(this, { targets: o, alpha: 0, y: o.y - 6, duration: 260, ease: 'Stepped', easeParams: [3] })));
    const a = this.almas[lado];
    const antes = a.almas;
    a.almas = Math.min(MAX_ALMAS, a.almas + perdas);
    this.desenharTropas();
    this.desenharAlmas();
    // as almas novas dão um pulinho
    for (const o of p.almas.slice(antes, a.almas)) this.tweens.add({ targets: o, y: o.y - 4, duration: 120, yoyo: true, repeat: 1 });
  }

  /** Aplica as Opções: tamanho da letra, velocidade e movimento. */
  aplicarOpcoes() {
    this.construirPaineis();
    if (this.exercitos) {
      this.desenharTropas();
      this.desenharAlmas();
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
      s.setPosition(x, CHAO).setAlpha(1).clearTint().setVisible(true).setScale(1);
      sombra.setPosition(x, CHAO + 1).setVisible(true).setAlpha(0.45);
      s.setDepth(virado ? 10 : 11); // quem ataca passa na frente
      s.play(`${id}-parado`);
      s.anims.setProgress(Math.random()); // não respiram juntos
    }
  }

  atualizarPaineis() {
    const p = this.paineis;
    const lugares = estado.modo === 'partida' ? estado.lugares : null;
    p.ataque.titulo.setText(lugares ? `ATAQUE · ${HEROIS[this.atacanteId].faccao.toUpperCase()}` : 'ATAQUE');
    p.defesa.titulo.setText(lugares ? `DEFESA · ${HEROIS[this.defensorId].faccao.toUpperCase()}` : 'DEFESA');
    p.ataque.nome.setText(lugares?.ataque ?? HEROIS[this.atacanteId].nome);
    p.defesa.nome.setText(lugares?.defesa ?? HEROIS[this.defensorId].nome);
    const ea = this.exercitos.ataque;
    const ed = this.exercitos.defesa;
    p.ataque.tropas.setText(`${plural(ea, 'EXÉRCITO')} · ${plural(dadosDoAtaque(ea), 'DADO')}`);
    p.defesa.tropas.setText(`${plural(ed, 'EXÉRCITO')} · ${plural(dadosDaDefesa(ed), 'DADO')}`);
    const podeRolar = !this.ocupado && dadosDoAtaque(ea) > 0 && ed > 0;
    document.getElementById('rolar').disabled = !podeRolar;
    for (const b of document.querySelectorAll('#tela-batalha button:not(#rolar)')) b.disabled = this.ocupado;
  }

  velocidade(v) {
    this.anims.globalTimeScale = v;
    this.tweens.timeScale = v;
    this.time.timeScale = v;
  }

  /** Começa de novo com o que foi montado na tela "Batalha rápida". */
  novo() {
    if (this.ocupado) return;
    this.atacanteId = estado.atacanteId;
    this.defensorId = estado.defensorId;
    this.exercitos = { ...estado.exercitos };
    this.almas = { ataque: { almas: estado.almas?.ataque ?? 0 }, defesa: { almas: estado.almas?.defesa ?? 0 } };
    this.limparDados();
    this.aviso.setText('');
    this.placar.setText('');
    this.posicionar();
    this.desenharTropas();
    this.desenharAlmas();
    this.atualizarPaineis();
  }

  limparDados() {
    for (const d of this.dadosNaTela) d.destroy();
    this.dadosNaTela = [];
  }

  // ---------- o ataque ----------
  async atacar() {
    if (this.ocupado) return;
    const nAtaque = dadosDoAtaque(this.exercitos.ataque);
    const nDefesa = dadosDaDefesa(this.exercitos.defesa);
    if (!nAtaque || !nDefesa) return;
    this.ocupado = true;
    this.atualizarPaineis();
    this.aviso.setText('');
    this.placar.setText('');

    const r = resolver(rolar(nAtaque), rolar(nDefesa));
    this.ultimoResultado = r;
    await this.rolarDados(r);

    const atacante = this.lutadores[this.atacanteId];
    const defensor = this.lutadores[this.defensorId];
    const heroi = HEROIS[this.atacanteId];

    // corpo a corpo: avança até o alvo; à distância: fica e atira
    const origemX = atacante.s.x;
    if (heroi.alcance === 'perto') {
      // para na frente do alvo: metade "útil" de cada quadro (o quadro inclui a arma e os efeitos)
      const folga = (this.metas[this.atacanteId].quadro.largura + this.metas[this.defensorId].quadro.largura) * 0.22;
      await this.correr(atacante, defensor.s.x - folga);
    }

    await new Promise((ok) => {
      let acertou = false;
      const aoAtualizar = (_anim, quadro) => {
        if (!acertou && quadro.index - 1 >= heroi.impacto) {
          acertou = true;
          if (heroi.alcance === 'longe') this.atirar(atacante, defensor, heroi.tiro).then(() => this.reagir(r));
          else this.reagir(r);
        }
      };
      atacante.s.on('animationupdate', aoAtualizar);
      atacante.s.once('animationcomplete', () => {
        atacante.s.off('animationupdate', aoAtualizar);
        atacante.s.play(`${this.atacanteId}-parado`);
        ok();
      });
      atacante.s.play(`${this.atacanteId}-ataque`);
    });
    await esperar(this, 500);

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
      this.pulsar(this.aviso);
    } else if (dadosDoAtaque(this.exercitos.ataque) === 0) {
      this.aviso.setText('O ATAQUE PAROU:\nSÓ RESTA 1 EXÉRCITO').setColor('#ff7a70');
    }

    this.ocupado = false;
    this.atualizarPaineis();
    if (this.exercitos.defesa <= 0 || dadosDoAtaque(this.exercitos.ataque) === 0) {
      estado.aoAcabar?.({ conquistou: this.exercitos.defesa <= 0 });
    }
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
    dA.forEach((d, i) => d.setTexture(`dado-vermelho-${r.ataque[i]}`).setAngle(0).setY(this.yDados));
    dD.forEach((d, i) => d.setTexture(`dado-amarelo-${r.defesa[i]}`).setAngle(0).setY(this.yDados));
    await esperar(this, 250);

    // compara par a par: quem perde ganha um X
    for (const [i, p] of r.pares.entries()) {
      const perdedor = p.venceAtaque ? dD[i] : dA[i];
      const vencedor = p.venceAtaque ? dA[i] : dD[i];
      perdedor.setTint(0x8c8c8c);
      // o X fica no canto, para o número do dado continuar visível
      const x = this.add.image(perdedor.x + 13, perdedor.y - 13, 'marca-perdeu').setDepth(46);
      this.dadosNaTela.push(x);
      this.tweens.add({ targets: vencedor, y: this.yDados - 6, duration: 120, yoyo: true });
      await esperar(this, 220);
    }
    // dados sem par (o lado com mais dados) ficam apagados
    for (const d of [...dA.slice(r.pares.length), ...dD.slice(r.pares.length)]) d.setAlpha(0.4);

    this.placar.setText(
      `ATAQUE PERDE ${r.perdasAtaque} · DEFESA PERDE ${r.perdasDefesa}` + (r.pares.some((p) => p.ataque === p.defesa) ? '\nEMPATE É DA DEFESA' : ''),
    );
    await esperar(this, 350);
  }

  async correr(lutador, x) {
    const { s, sombra } = lutador;
    const dist = Math.abs(s.x - x);
    const tempo = Math.max(160, dist * 1.6);
    // passos curtos: o sprite não tem corrida, então o corpo "quica" enquanto desliza
    this.tweens.add({ targets: s, y: CHAO - 3, duration: tempo / 6, yoyo: true, repeat: 2, ease: 'Stepped', easeParams: [2] });
    await Promise.all([
      animar(this, { targets: s, x, duration: tempo, ease: 'Quad.easeInOut' }),
      animar(this, { targets: sombra, x, duration: tempo, ease: 'Quad.easeInOut' }),
    ]);
    s.y = CHAO;
  }

  async atirar(atacante, defensor, tiro) {
    const dir = atacante.s.flipX ? -1 : 1;
    const f = this.add.image(atacante.s.x + dir * 70, CHAO - tiro.altura, tiro.textura).setScale(2).setDepth(20).setFlipX(dir < 0);
    await animar(this, { targets: f, x: defensor.s.x - dir * 18, duration: 180, ease: 'Linear' });
    f.destroy();
  }

  reagir(r) {
    const defensor = this.lutadores[this.defensorId];
    if (r.perdasDefesa > 0) {
      this.ferir(defensor, r.perdasDefesa);
      return;
    }
    // defendeu tudo
    if (this.metas[this.defensorId].acoes.defesa) {
      defensor.s.play(`${this.defensorId}-defesa`);
      defensor.s.once('animationcomplete', () => defensor.s.play(`${this.defensorId}-parado`));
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
      // o GIF tem a reação: toca a animação com o tremor e o número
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

  async cair(lutador) {
    const { s, sombra, id } = lutador;
    if (this.metas[id].acoes.morte) {
      // o GIF tem a queda: toca até o fim e o corpo fica no chão, apagado
      await new Promise((ok) => {
        s.once('animationcomplete', ok);
        s.play(`${id}-morte`);
      });
      await animar(this, { targets: s, alpha: 0.55, duration: 400, ease: 'Stepped', easeParams: [3] });
      sombra.setVisible(false);
      return;
    }
    s.anims.pause();
    s.setTintFill(0xffffff);
    await esperar(this, 90);
    s.setTint(0x8a6a6a);
    // afunda e some em degraus (sem rotação, que estraga o pixel art)
    await Promise.all([
      animar(this, { targets: s, alpha: 0, y: CHAO + 10, duration: 700, ease: 'Stepped', easeParams: [6] }),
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
const TELAS = ['menu', 'online', 'opcoes', 'nova', 'sorteio', 'mapa', 'preparar', 'batalha'];
let metas = null;
let jogo = null;
let cena = null;
let cenaPronta = null;

function mostrar(nome) {
  for (const t of TELAS) document.getElementById(`tela-${t}`).hidden = t !== nome;
  window.scrollTo(0, 0);
  document.dispatchEvent(new CustomEvent('tela', { detail: nome })); // mapa.js ouve
  if (nome === 'preparar') atualizarPreparo();
  if (nome === 'batalha') abrirBatalha();
  // o foco vai para o título da tela, para quem navega pelo teclado ou leitor de tela
  document.querySelector(`#tela-${nome} h1, #tela-${nome} h2`)?.setAttribute('tabindex', '-1');
  document.querySelector(`#tela-${nome} h1, #tela-${nome} h2`)?.focus({ preventScroll: true });
}

/** O Phaser só nasce quando a batalha aparece pela primeira vez (escondido, o palco não tem tamanho). */
async function abrirBatalha() {
  if (!jogo) {
    cenaPronta = new Promise((ok) => {
      cena = new Duelo(metas, ok);
    });
    jogo = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'palco',
      width: L,
      height: A,
      pixelArt: true,
      roundPixels: true,
      backgroundColor: '#14121a',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: cena,
    });
    await cenaPronta;
    return;
  }
  await cenaPronta;
  jogo.scale.refresh();
  cena.novo();
}

// ---------- preparar a batalha ----------
function preencherSeletores() {
  for (const [lado, sel] of [['ataque', 'quem-ataque'], ['defesa', 'quem-defesa']]) {
    const el = document.getElementById(sel);
    const grupos = {};
    // primeiro os exércitos (as tropas do War comum), depois os heróis
    for (const tipo of ['exercito', 'heroi']) {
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
  document.getElementById('rolar').addEventListener('click', () => cena?.atacar());
  document.getElementById('nova').addEventListener('click', () => cena?.novo());
  window.addEventListener('keydown', (e) => {
    if (document.getElementById('tela-batalha').hidden) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!document.getElementById('rolar').disabled) cena?.atacar();
    }
    if ((e.key === 'r' || e.key === 'R') && !cena?.ocupado && estado.modo === 'rapida') cena?.novo();
  });
}

async function iniciar() {
  const ids = Object.keys(HEROIS);
  const lidos = await Promise.all(ids.map((n) => fetch(`sprites/${n}.json`).then((r) => r.json())));
  metas = Object.fromEntries(ids.map((id, i) => [id, lidos[i]]));
  // espera a fonte de pixel (até 2 s); sem ela, cai no monospace
  await Promise.race([document.fonts.load('12px "Tiny5"'), new Promise((ok) => setTimeout(ok, 2000))]);
  for (const b of document.querySelectorAll('[data-ir]')) b.addEventListener('click', () => mostrar(b.dataset.ir));
  ligarPreparo();
  ligarOpcoes();
  ligarBatalha();
  ligarMapa({ mostrar, estado });
  aplicarOpcoesNaPagina();
  window.__jogo = { mostrar, estado, opcoes, cena: () => cena }; // para os testes no navegador
}

iniciar();
