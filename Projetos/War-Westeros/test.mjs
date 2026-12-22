import fs from 'node:fs'
import assert from 'node:assert/strict'
const {room,play,fresh,equip,vizinhos,losses,validSet}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('dist/server/index.js','utf8')+'\nexport {room,play,fresh,equip,vizinhos,losses,validSet}').toString('base64'))
let row
const db={prepare(){return {bind(state,updated,revision){return {first:()=>row,run:()=>{row={state,revision};return {meta:{changes:1}}}}}}}}
let code,rev
const keys=Array.from({length:6},()=>crypto.randomUUID())
async function go(h,kind,i,j){let r=await room(db,{code,rev,key:keys[h],kind,i,j});code=r.code;rev=r.rev;return r}
await go(0,'create')
for(let i=1;i<6;i++)await go(i,'join')
await go(0,'start')
await assert.rejects(go(1,'pick',0,1))
for(let i=0;i<6;i++)await go(i,'pick',i,i)
for(let i=0;i<6;i++){let s=await go(i,'join');assert.equal(s.missoes.filter(Boolean).length,1);assert(s.missoes[i])}
let init=await go(0,'join')
assert(init.exercitos.every(e=>e.tropas===1))
assert(init.navios.every(n=>!n.vida))
assert.equal(init.pool,3)
await assert.rejects(go(0,'buy',0))
for(let i=0;i<180;i++){
 const h=i%6
 let s=await go(h,'join')
 if(s.pool)await go(h,'deploy',s.exercitos.findIndex(e=>e.casa===h),s.pool)
 await go(h,'pass')
}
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
console.log('OK',rev)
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
