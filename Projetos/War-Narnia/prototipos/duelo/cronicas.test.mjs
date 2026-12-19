import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as m from './partida.js';
import {passoBot} from './bots.js';
const nova=(n=2)=>m.novaPartida(Array.from({length:n},(_,i)=>({nome:'CPU '+i,bot:true})));
test('sorteio, progresso, vitória e salvamento dos 30 objetivos',()=>{
 assert.equal(m.OBJETIVOS.length,30);
 for(let i=0;i<30;i++){
  const p=nova(2+i%3),j=m.jogadorDaVez(p);
  assert.equal(new Set(p.objetivos).size,p.jogadores.length);
  p.objetivos[j]=i;p.fase='remanejar';p.rodada=2;
  assert.ok(!m.progressoObjetivo(p,j).completo);
  for(const id of Object.keys(p.dono)){p.dono[id]=j;p.exercitos[id]=4}
  const s=JSON.parse(JSON.stringify(p));
  m.proximaFase(s);assert.equal(s.vencedor,j);assert.ok(s.vitoriaObjetivo);
 }
});
test('40 eventos em ordem aleatória sem repetição, uma vez por rodada',()=>{
 const p=nova(),cartas=new Set();
 for(let i=0;i<40;i++){
  p.vez=1;p.rodada=1;p.reforco=0;p.fase='reforcar';
  m.proximaFase(p);cartas.add(p.evento);
  assert.ok(m.EVENTOS[p.evento]);assert.ok(p.reforco>=1);
  assert.ok(Object.values(p.exercitos).every(n=>n>=1));
 }
 assert.equal(cartas.size,40);assert.equal(p.eventos.length,0);
});
test('Aurora aplica o bônus só na primeira conquista',()=>{
 const p=nova();p.evento=5;
 const [a,b,c]=Object.keys(p.dono);p.dono[a]=0;p.dono[b]=p.dono[c]=1;
 p.exercitos[a]=10;p.exercitos[b]=p.exercitos[c]=0;
 m.ocupar(p,a,b,2);m.ocupar(p,a,c,2);
 assert.equal(p.exercitos[b],4);assert.equal(p.exercitos[c],2);
});
test('turnos automáticos com e sem navios',()=>{
 for(let i=0;i<12;i++){
  const p=nova(2+i%3);if(i%2)m.ativarNavios(p);
  for(let k=0;k<500&&p.vencedor==null;k++){
    if(p.fase==='reforcar'&&!p.reforco)m.proximaFase(p);
    else if(p.fase==='remanejar'){passoBot(p);m.proximaFase(p)}
    else passoBot(p);
    assert.ok(Object.values(p.exercitos).every(n=>n>0));
    assert.ok(p.jogadores.every(j=>j.almas<=6&&j.almas>=0));
  }
  assert.ok(p.rodada>1);
 }
});
