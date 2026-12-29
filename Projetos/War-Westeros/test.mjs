import fs from 'node:fs'
import assert from 'node:assert/strict'
const {room,supply,play,fresh,equip,vizinhos,losses,validSet}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('dist/server/index.js','utf8')+'\nexport {room,supply,play,fresh,equip,vizinhos,losses,validSet}').toString('base64'))
const {DatabaseSync}=await import('node:sqlite')
const base=new DatabaseSync(':memory:')
for(const f of fs.readdirSync('drizzle').sort())base.exec(fs.readFileSync('drizzle/'+f,'utf8'))
const db={prepare:sql=>({bind:(...v)=>({first:async()=>base.prepare(sql).get(...v)??null,all:async()=>({results:base.prepare(sql).all(...v)}),run:async()=>({meta:{changes:Number(base.prepare(sql).run(...v).changes)}})})})}
let agora=1e12
const novaSala=()=>{
 const m={code:'',rev:0,keys:Array.from({length:7},()=>crypto.randomUUID())}
 m.vai=async(k,kind,i,j,mais)=>{const r=await room(db,{code:m.code,rev:m.rev,key:m.keys[k],name:'J'+k,kind,i,j,...mais},agora);if(r.code){m.code=r.code;m.rev=r.rev}return r}
 // quem está na vez, pelo número da pessoa que entrou
 m.vez=s=>Number(s.players[s.turno%s.order.length].slice(1))
 return m
}
// sala de espera
{
 const m=novaSala();let r=await m.vai(0,'create')
 assert.match(m.code,/^[A-HJKMNP-Z2-9]{5}$/);assert.equal(r.host,0);assert.equal(r.gente[0].casa,0)
 await assert.rejects(m.vai(0,'start'),/2 jogadores/)
 await assert.rejects(m.vai(1,'join',null,null,{name:' \u200b '}),/nome/)
 await assert.rejects(m.vai(1,'poll'),/não está/)
 r=await m.vai(1,'join',null,null,{code:m.code.toLowerCase()});assert.deepEqual(r.players,['J0','J1']);assert.equal(r.gente[1].casa,1)
 await assert.rejects(m.vai(1,'casa',0),/já foi escolhida/);await assert.rejects(m.vai(1,'casa',9))
 r=await m.vai(1,'casa',4);assert.equal(r.gente[1].casa,4)
 await m.vai(0,'cmd',3);await assert.rejects(m.vai(1,'cmd',3),/comandante/)
 await assert.rejects(m.vai(1,'start'),/abriu a sala/)
 for(let k=2;k<6;k++)await m.vai(k,'join')
 await assert.rejects(m.vai(6,'join'),/seis/)
 assert.deepEqual(await m.vai(0,'leave'),{saiu:true})
 r=await m.vai(1,'poll');assert.equal(r.host,0);assert.equal(r.players[0],'J1');assert.equal(r.players.length,5)
 // presença
 assert((await m.vai(2,'join')).on.every(Boolean));agora+=20e3
 r=await m.vai(1,'join');assert.equal(r.on.filter(Boolean).length,1)
 r=await m.vai(3,'poll',null,null,{oculto:true});agora+=40e3;r=await m.vai(1,'join');assert.deepEqual(r.on,[true,false,true,false,false])
 await m.vai(3,'bye');agora++;assert.equal((await m.vai(1,'join')).on[2],false)
 assert(!JSON.stringify(r).includes(m.keys[2]));assert(!('deck' in r))
 const antes=m.keys[1];r=await m.vai(1,'start');assert.equal(r.started,true)
 assert.deepEqual([...r.order].sort(),[1,2,3,4,5].map(x=>x).sort());assert(r.oficiais.filter(c=>c.casa>=0).length===5)
 await assert.rejects(m.vai(6,'join'),/já começou/)
 assert.equal(antes,m.keys[1])
}
// partidas inteiras de 2 a 6 pessoas, com segredo, vez e prazos
let jogadas=0,vitorias=0
for(let n=2;n<=6;n++){
 const m=novaSala();await m.vai(0,'create');for(let k=1;k<n;k++)await m.vai(k,'join')
 let s=await m.vai(0,'start')
 assert.equal(s.exercitos.length,36);assert.equal(new Set(s.exercitos.map(e=>e.casa)).size,n)
 for(let k=0;k<n;k++){
 const v=await m.vai(k,'join');assert.equal(v.players[v.p],'J'+k)
 assert.equal(v.missoes.filter(Boolean).length,1+(0));assert(v.missoes[v.order[v.p]])
 assert(v.hands.every((a,h)=>h===v.order[v.p]||!a.length))
 }
 const outro=(m.vez(s)+1)%n
 await assert.rejects(m.vai(outro,'pass'),/sua vez/)
 await assert.rejects(m.vai(m.vez(s),'inicio'));await assert.rejects(m.vai(m.vez(s),'pass'),/reforços/)
 for(let turno=0;turno<60&&s.winner==null;turno++){
 const k=m.vez(s),h=s.order[s.turno%n]
 s=await m.vai(k,'join')
 const minhas=()=>s.exercitos.map((e,i)=>e.casa===h&&e.tropas?i:-1).filter(i=>i>=0)
 if(s.pool)s=await m.vai(k,'deploy',minhas()[turno%minhas().length],s.pool)
 for(let g=0;g<4&&s.winner==null;g++){
 const par=minhas().filter(i=>s.exercitos[i].tropas>1).flatMap(i=>[...vizinhos[i]].filter(j=>s.exercitos[j].casa!==h&&s.exercitos[j].tropas).map(j=>[i,j]))[0]
 if(!par)break
 s=await m.vai(k,'land',...par);jogadas++
 }
 if(s.winner==null)s=await m.vai(k,'pass')
 }
 if(s.winner!=null){vitorias++;s=await m.vai(n-1,'join');assert(s.missoes[s.winner])}
}
// quedas: pula a vez em 60 s, abandona em 10 min, e a mesa que saiu inteira volta sem punição
{
 const m=novaSala();await m.vai(0,'create');await m.vai(1,'join');await m.vai(2,'join')
 let s=await m.vai(0,'start');const caiu=m.vez(s),fica=[0,1,2].filter(k=>k!==caiu),turno=s.turno
 const anda=async ms=>{for(let x=0;x<ms;x+=5e3){agora+=5e3;for(const k of fica)s=await m.vai(k,'join')}}
 await anda(70e3);assert.equal(s.turno,turno)
 await anda(10e3);assert.equal(s.turno,turno+1);assert.match(s.aviso.texto,/perdeu a vez/);assert(s.pool>0)
 const volta=await m.vai(caiu,'join');assert.equal(volta.on.filter(Boolean).length,3)
 await anda(20e3)
 for(let x=0;x<130;x++){await anda(5e3);if(s.fora.length)break}
 assert.equal(s.fora.length,1);assert.equal(s.winner,undefined);assert.match(s.aviso.texto,/deixou/)
 await assert.rejects(m.vai(caiu,'poll'),/já deixou/)
 const terras=s.exercitos.filter(e=>e.casa===s.fora[0]).length;assert(terras>0)
 agora+=36e5;s=await m.vai(fica[0],'join');assert.equal(s.fora.length,1);assert.equal(s.winner,undefined)
 await m.vai(fica[1],'join');await m.vai(fica[1],'leave')
 s=await m.vai(fica[0],'join');assert.equal(s.winner,s.order[s.p])
}
// duas ações com a mesma versão: só a primeira vale
{
 const m=novaSala();await m.vai(0,'create');await m.vai(1,'join');const s=await m.vai(0,'start'),k=m.vez(s),i=s.exercitos.findIndex(e=>e.casa===s.order[s.turno%2])
 const q={code:m.code,rev:m.rev,key:m.keys[k],kind:'deploy',i,j:1}
 const rs=await Promise.allSettled([room(db,q,agora),room(db,q,agora)]);assert.equal(rs.filter(r=>r.status==='fulfilled').length,1)
}
const rev=jogadas
let s=equip(fresh())
Object.assign(s,{local:true,pick:6,turno:6,players:[],missoes:[]})
let j=[...vizinhos[0]][0]
s.exercitos[0]={tropas:20,casa:0};s.exercitos[j]={tropas:1,casa:1}
const run=(kind,i,j)=>play(s,0,{kind,i,j})
let old=Math.random
let seq=[.9,.9,.9,.05];Math.random=()=>seq.shift()
run('land',0,j);Math.random=old
assert.equal(s.souls[1],1);assert.equal(s.souls[0],0);assert.deepEqual(s.hands[0],[j])
let before=structuredClone(s.exercitos);s.exercitos[0].tropas=2;losses(s,before)
assert.equal(s.souls[0],6)
run('buy',0);assert.equal(s.navios[0].vida,3);assert.equal(s.souls[0],5)
assert.throws(()=>run('buy',0))
s.exercitos[25].casa=1;s.ships[25]={h:1,hp:3};run('sea',0,25);assert.equal(Object.keys(s.ships).length,1);assert.throws(()=>run('sea',0,25))
s.hands[0]=[0,1,2,3,6]
assert.throws(()=>run('trade',[0,1,3]))
assert(validSet([0,3,6]))
run('trade',[0,1,2]);assert.equal(s.pool,4)
run('deploy',0,4);run('maneuver');run('move',0,[j,1]);assert.throws(()=>run('move',j,[0,1]));assert.throws(()=>run('land',0,j))
// eventos: um a cada troca e um a cada 3 rodadas, valendo por uma volta
for(const n of [2,3,6]){
 const g=equip(fresh());Object.assign(g,{local:true,pick:6,turno:n,missoes:[],order:[0,1,2,3,4,5].slice(0,n)})
 g.exercitos.forEach((e,i)=>e.casa=i%n)
 const passa=()=>{g.pool=0;play(g,0,{kind:'pass'})}
 while(g.turno<n*12){
 const rodada=Math.floor(g.turno/n)
 assert.equal(g.ultimo>=0,rodada%3===0,'rodada '+rodada);passa()
 }
 const vistos=new Set()
 for(let k=0;k<29;k++){
 while(Math.floor(g.turno/n)%3!==1)passa()
 const h=g.order[g.turno%n],vez=g.turno
 g.ordemUsada=vez;g.hands[h]=[0,1,2];play(g,0,{kind:'trade',i:[0,1,2]})
 assert(g.ultimo>=0);assert.equal(g.ordemUsada,-1);vistos.add(g.ultimo)
 const carta=g.ultimo
 while(g.turno<vez+n-1){passa();assert.equal(g.ultimo,carta)}
 passa();assert.equal(g.ultimo,-1)
 }
 assert(vistos.size>12)
}
console.log('OK',rev,'ataques online,',vitorias,'vitórias')
// Reforço: um a cada dois territórios, no mínimo três, e o bônus de cada região completa.
{
 const s=equip(fresh());Object.assign(s,{local:true,pick:6,turno:6,order:[0,1],missoes:[]})
 const reforco=meus=>{s.exercitos.forEach((e,i)=>{e.casa=meus.includes(i)?0:1;e.tropas=1});supply(s);return s.pool}
 assert.equal(reforco([0,7]),3);assert.equal(reforco([0,7,8,9,13,14,19,20]),4)
 assert.equal(reforco([0,1,2,3,4,5]),3+3);assert.equal(reforco([12,13,14,15,16,17,0]),3+5)
 assert.equal(reforco([0,1,2,3,4,5,12,13,14,15,16,17]),6+8);assert.equal(reforco([]),0)
}
function fleetGame(){
 const s=equip(fresh());Object.assign(s,{local:true,pick:6,turno:6,missoes:[]})
 s.exercitos[0]={casa:0,tropas:6};s.exercitos[25]={casa:1,tropas:1}
 s.ships={0:{h:0,hp:3},25:{h:1,hp:3}}
 return s
}
for(const [values,win,sunk] of [[[6,5,1,5,4,3],true,false],[[3,3,3,3,3,3],false,true],[[6,6,6,1,1,1],true,true]]){
 const game=fleetGame()
 Math.random=()=>(values.shift()-.5)/6
 assert.throws(()=>play(game,0,{kind:'land',i:0,j:25}))
 play(game,0,{kind:'sea',i:0,j:25})
 assert.equal(game.last.win,win);assert.equal(game.last.sunk,sunk)
 assert.equal(game.lost[+win],+sunk)
 assert.throws(()=>play(game,0,{kind:'sea',i:0,j:25}))
 Math.random=old
}
const load=fleetGame();load.exercitos[25].casa=0;delete load.ships[25]
play(load,0,{kind:'maneuver'})
for(let i=0;i<3;i++)play(load,0,{kind:'move',i:0,j:[25,1]})
assert.throws(()=>play(load,0,{kind:'move',i:0,j:[25,1]}))
const breach=fleetGame();delete breach.ships[0];breach.lost[0]=5
Math.random=()=>0;play(breach,0,{kind:'sea',i:0,j:25});Math.random=old
assert.equal(breach.exercitos[0].tropas,5);assert.throws(()=>play(breach,0,{kind:'sea',i:0,j:25}))
