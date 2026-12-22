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
s.navios[1].vida=3;run('sea',1);assert.equal(s.navios[0].vida+s.navios[1].vida,5)
s.hands[0]=[0,1,2,3,6]
assert.throws(()=>run('trade',[0,1,3]))
assert(validSet([0,3,6]))
run('trade',[0,1,2]);assert.equal(s.pool,4)
run('deploy',0,4);run('maneuver');run('move',0,[j,1]);assert.throws(()=>run('move',j,[0,1]));assert.throws(()=>run('land',0,j))
console.log('OK',rev)
