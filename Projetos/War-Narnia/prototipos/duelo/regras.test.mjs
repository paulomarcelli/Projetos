// node prototipos/duelo/regras.test.mjs
import assert from 'node:assert/strict';
import { dadosDaDefesa, dadosDoAtaque, resolver } from './regras.js';

assert.equal(dadosDoAtaque(1), 0, 'com 1 exército não ataca');
assert.equal(dadosDoAtaque(2), 1);
assert.equal(dadosDoAtaque(4), 3);
assert.equal(dadosDoAtaque(10), 3, 'no máximo 3 dados');
assert.equal(dadosDaDefesa(1), 1);
assert.equal(dadosDaDefesa(7), 3);

// ordena do maior para o menor antes de comparar
let r = resolver([2, 6, 4], [5, 3]);
assert.deepEqual(r.ataque, [6, 4, 2]);
assert.deepEqual(r.defesa, [5, 3]);
assert.equal(r.perdasDefesa, 2);
assert.equal(r.perdasAtaque, 0);
assert.equal(r.pares.length, 2, 'só compara o número de dados do lado com menos');

// empate é da defesa
r = resolver([4, 4, 1], [4, 3, 1]);
assert.deepEqual(r.pares.map((p) => p.venceAtaque), [false, true, false]);
assert.equal(r.perdasAtaque, 2);
assert.equal(r.perdasDefesa, 1);

console.log('regras do duelo: ok');
