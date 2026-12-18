import assert from 'node:assert/strict';
import {comprarInvocacao,rodadaMagica,resolver,PODERES} from './regras.js';
const j={almas:6};
assert.ok(comprarInvocacao(j,'pedro'));
assert.ok(!comprarInvocacao(j,'pedro'));
assert.ok(!comprarInvocacao(j,'susana'));
assert.ok(comprarInvocacao(j,'lucia'));
assert.equal(j.almas,0);
j.almas=6;
assert.ok(!comprarInvocacao(j,'jadis'));
const r=rodadaMagica({ataque:2,defesa:1},{ataque:'susana',defesa:'edmundo'},()=>0);
assert.deepEqual(r.ataque,[1,1,1]);assert.deepEqual(r.defesa,[6]);
assert.equal(r.extras.ataque,3);
const v=rodadaMagica({ataque:2,defesa:1},{ataque:'aslan',defesa:'aslan'});
assert.deepEqual(v.gastas,{});
const t=rodadaMagica({ataque:5,defesa:3},{ataque:'lucia',defesa:'jadis'},()=>.55);
assert.equal(t.perdasAtaque,1);assert.equal(t.salvos.ataque,2);assert.deepEqual(t.ataque,[4,4,1]);
const dados=[1,2,4,6,3,3,5];
const u=rodadaMagica({ataque:6,defesa:4},{ataque:'pedro'},()=> (dados.shift()-.5)/6);
assert.deepEqual(u.ataque,[6,4,2]);
for(const ataque of ['',...Object.keys(PODERES)])for(const defesa of ['',...Object.keys(PODERES)]){
 for(let a=2;a<=8;a++)for(let d=1;d<=8;d++){
 const r=rodadaMagica({ataque:a,defesa:d},{ataque,defesa});
 assert.ok(a+r.extras.ataque-r.baixas.ataque-r.perdasAtaque>=1);
 assert.ok(d+r.extras.defesa-r.baixas.defesa-r.perdasDefesa>=0);
 assert.equal(r.perdasAtaque+r.perdasDefesa+r.salvos.ataque+r.salvos.defesa,r.pares.length);
 assert.ok(r.ataque.length<=3&&r.defesa.length<=3);
 }}
