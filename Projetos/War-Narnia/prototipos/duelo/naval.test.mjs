import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as m from './partida.js';
const [a,b]=m.PORTOS.map(x=>x.territorio);
function partida(){
 const p=m.novaPartida([{nome:'A',faccao:'narnia'},{nome:'B',faccao:'telmarinos'}]);
 p.ordem=[0,1];p.vez=0;p.dono[a]=0;p.dono[b]=1;p.rodada=2;p.exercitos[a]=5;p.reforco=20;
 m.ativarNavios(p);return p;
}
test('legado e sete rotas',()=>{
 const p=partida();delete p.frota;p.fase='atacar';
 assert.ok(m.podeAtacar(JSON.parse(JSON.stringify(p)),a,b));
 for(const r of m.ROTAS.filter(x=>x.tipo==='mar'))assert.ok(m.porto(r.a,r.b)>=0);
});
test('limite, custo, porto único e bônus',()=>{
 const p=partida();p.frota.bonus=19;assert.ok(!m.estaleiro(p,0));p.frota.bonus=0;
 for(let i=0;i<6;i++){p.dono[m.PORTOS[i].territorio]=0;assert.equal(m.estaleiro(p,i),i<5);assert.ok(!m.estaleiro(p,i))}
 assert.equal(p.reforco,10);
});
for(const [nome,dados,ganha,afunda] of [['2×1',[6,5,1,5,4,3],true,false],['empate',[2,2,2,2,2,2],false,true],['3×0',[6,6,6,1,1,1],true,true]]){
 test(nome,()=>{
  const p=partida();m.estaleiro(p,0);p.frota.navios[1]=1;p.fase='atacar';
  assert.ok(!m.podeAtacar(p,a,b));assert.ok(!m.bloqueado(p,m.PORTOS[3].territorio,b));
  const r=m.desafiar(p,0,()=>(dados.shift()-.5)/6);
  assert.equal(r.venceu,ganha);assert.equal(r.afunda,afunda);
  assert.equal(m.podeAtacar(p,a,b),ganha);assert.equal(m.reserva(p,+ganha),afunda?4:5);
  assert.equal(m.desafiar(p,0),null);
 });
}
test('conversão e transporte',()=>{
 const p=partida();p.frota.navios[1]=1;p.exercitos[b]=0;
 m.ocupar(p,a,b,1);assert.equal(p.frota.navios[1],0);assert.ok(p.frota.usados.includes(1));
 m.estaleiro(p,0);p.fase='atacar';m.proximaFase(p);
 assert.ok(!m.transportar(p,0,4));assert.ok(m.transportar(p,0,3));assert.ok(!m.remanejar(p,a,b));
});
test('frota destruída pode romper uma vez',()=>{
 const p=partida();p.frota.perdas[0]=5;p.frota.navios[1]=1;p.fase='atacar';
 assert.ok(m.desafiar(p,0,()=>0).romper);assert.equal(p.exercitos[a],4);assert.equal(m.desafiar(p,0),null);
});
