// node partida.test.mjs — regras da partida offline
import assert from 'node:assert/strict';
import * as m from './partida.js';

const p = m.novaPartida([{ nome: 'A', faccao: 'narnia' }, { nome: 'B', faccao: 'feiticeira' }], () => 0.999);
assert.equal(Object.keys(p.dono).length, 42);
assert.deepEqual(p.jogadores.map((j) => j.distribuicao.length), [21, 21]);
assert.equal(p.reforco, 10); // 21 territórios / 2

// 1ª rodada: só reforço
for (let k = 0; k < 2; k++) {
  const j = m.jogadorDaVez(p);
  const t = m.territoriosDe(p, j)[0];
  while (p.reforco) m.colocar(p, t);
  assert.equal(m.proximaFase(p), true);
}
assert.equal(p.rodada, 2);
assert.equal(p.fase, 'reforcar');

// ataque e conquista
const j = m.jogadorDaVez(p);
const de = m.territoriosDe(p, j).find((t) => m.alvosDe(p, t).length);
while (p.reforco) m.colocar(p, de);
m.proximaFase(p);
const para = m.alvosDe(p, de)[0];
assert.ok(m.podeAtacar(p, de, para));
m.registrarRolada(p, de, para, 0, p.exercitos[para]);
const outro = 1 - j;
assert.ok(p.jogadores[outro].almas >= 1);
assert.equal(m.ocupar(p, de, para, 3), true);
assert.equal(p.dono[para], j);
assert.equal(p.exercitos[para], 3);
m.proximaFase(p); // remanejar
m.proximaFase(p); // passa a vez: ganha carta
assert.equal(p.jogadores[j].cartas.length, 1);

// troca: 3 iguais e 3 diferentes valem; 2+1 não
assert.ok(m.trocaValida(['cair-paravel', 'bosque-entre-os-mundos', 'ermo-do-norte'])); // espada x3
assert.ok(m.trocaValida(['cair-paravel', 'rio-shribble', 'lantern-waste'])); // espada, escudo, lampião
assert.ok(!m.trocaValida(['cair-paravel', 'bosque-entre-os-mundos', 'rio-shribble']));
assert.ok(m.trocaValida(['coringa-1', 'bosque-entre-os-mundos', 'rio-shribble']));
assert.deepEqual([0, 1, 5, 6, 7].map(m.valorDaTroca), [4, 6, 15, 20, 25]);
console.log('partida: ok');
