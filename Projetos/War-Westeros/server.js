const check=(v,m='Ação indisponível.')=>{if(!v)throw Error(m)}
function fleet(s){
 if(!s.ships){
 s.ships={}
 s.navios.forEach((n,h)=>{if(n.vida&&n.port in portas)s.ships[n.port]={h,hp:n.vida}})
 }
 s.lost??=casas.map(()=>0);s.used??=[];s.tried??=[]
}
function spare(s,h){return 5-s.lost[h]-Object.values(s.ships).filter(n=>n.h===h).length}
function route(i,j){return rotas.some(([a,b])=>a===i&&b===j||b===i&&a===j)}
function challenge(s,i,j){
 const a=s.exercitos[i],b=s.exercitos[j],h=s.order[s.turno%s.order.length],enemy=s.ships[j],mine=s.ships[i],rule=eventos[s.ultimo]?.[3]
 if(!route(i,j)||a.casa!==h||!a.tropas||b.casa===h||!enemy||s.pool||s.moved||s.turno<s.order.length||s.used.includes(i)||rule==='bloqueio'||rule==='sinos'&&(enemy.hp===1||mine?.hp===1))return ''
 if(mine?.h===h)return 'Desafiar'
 if(s.lost[h]===5&&a.tropas>1&&!s.tried.includes(i))return 'Romper'
 return ''
}
function syncShips(s){
 s.navios.forEach((n,h)=>{
 const k=Object.keys(s.ships).find(k=>s.ships[k].h===h)
 n.vida=k==null?0:s.ships[k].hp
 if(k!=null){n.port=+k;n.built=true}
 })
}
function equip(s){
 fleet(s)
 s.order??=[0,1,2,3,4,5]
 s.souls??=casas.map(()=>0)
 s.hands??=casas.map(()=>[])
 if(s.moved&&!s.available)s.available=s.exercitos.map(()=>0)
 s.trades??=0;s.pool??=0
 return s
}
function bonusCartas(n){return [4,6,8,10,12,15][n]??20+5*(n-6)}
function validSet(cards){return cards.length===3&&new Set(cards).size===3&&new Set(cards.map(i=>i%3)).size!==2}
function supply(s){
 const h=s.order[s.turno%s.order.length],n=s.exercitos.filter(e=>e.tropas&&e.casa===h).length
 s.pool=Math.floor(n/2)
}
function losses(s,before){
 before.forEach((e,i)=>{
 const now=s.exercitos[i],lost=e.tropas-(now.casa===e.casa?now.tropas:0)
 if(lost>0)s.souls[e.casa]=Math.min(6,s.souls[e.casa]+lost)
 if(now.tropas&&(now.casa!==e.casa||!e.tropas)){
 s.hands=s.hands.map(a=>a.filter(k=>k!==i));s.hands[now.casa].push(i)
 }
 })
}
function play(s,p,q){
 equip(s)
 const before=s.exercitos.map(e=>({...e})),size=s.order.length
 const active=()=>s.order[s.turno%size]

 let {turno,ultimo,ordemUsada,exercitos,oficiais,navios,missoes}=s,espionou=-1
 const anotar=()=>{},atual=()=>oficiais.find(c=>c.casa===active()),intacto=i=>navios[i].vida>0
 /*logic*/
 const h=s.pick<6?s.pick:active()
 check(s.local||h%s.players.length===p,'Aguarde a sua vez.')
 check(s.winner==null,'Partida encerrada.')
 if(s.pool)check(['deploy','trade','buy','recall'].includes(q.kind),'Distribua os reforços primeiro.')
 if(s.moved)check(['move','pass','transport'].includes(q.kind),'Encerre seu turno.')
 const i=q.i,j=q.j,prior=s.last
 s.last={kind:q.kind,i,j}
 if(s.pick<6){
 check(q.kind==='pick'&&Number.isInteger(i)&&Number.isInteger(j)&&exercitos[j]&&oficiais[i]?.casa===-1)
 Object.assign(oficiais[i],{casa:h,local:j});s.pick++
 if(s.pick===6){distribuirMetas();s.missoes=missoes;s.turno=size;supply(s)}
 }else if(q.kind==='deploy'){
 check(Number.isInteger(i)&&exercitos[i]?.casa===h&&exercitos[i].tropas&&Number.isInteger(j)&&j>0&&j<=s.pool)
 exercitos[i].tropas+=j;s.pool-=j
 }else if(q.kind==='buy'){
 check(Number.isInteger(i)&&i in portas&&exercitos[i]?.casa===h&&exercitos[i].tropas&&!s.ships[i]&&spare(s,h)>0&&s.souls[h]>0)
 s.souls[h]--;s.ships[i]={h,hp:3};s.built=true
 }else if(q.kind==='recall'){
 check(s.ships[i]?.h===h&&!s.built);delete s.ships[i]
 }else if(q.kind==='trade'){
 check(Array.isArray(i)&&validSet(i)&&i.every(x=>s.hands[h].includes(x)))
 s.hands[h]=s.hands[h].filter(x=>!i.includes(x));s.pool+=bonusCartas(s.trades++)
 }else if(q.kind==='land'){
 const a=exercitos[i],b=exercitos[j]
 check(Number.isInteger(i)&&Number.isInteger(j)&&a?.casa===h&&a.tropas>1&&b?.tropas&&b.casa!==h&&(vizinhos[i].has(j)||route(i,j)&&!s.ships[j]))
 const dice=n=>Array.from({length:Math.min(3,n)},()=>1+Math.floor(Math.random()*6)).sort((x,y)=>y-x)
 const red=dice(a.tropas-1),blue=dice(b.tropas),def=b.casa
 let la=0,lb=0
 for(let k=0;k<Math.min(red.length,blue.length);k++)red[k]>blue[k]?lb++:la++
 a.tropas-=la;b.tropas-=lb
 const won=!b.tropas
 if(won){b.casa=h;b.tropas=1;a.tropas--;retirar(j)}
 before[i].tropas-=Number(won)
 Object.assign(s.last,{red,blue,la,lb,won,h,def})
 }else if(q.kind==='maneuver'){
 s.moved=true;s.available=exercitos.map(e=>e.casa===h?Math.max(0,e.tropas-1):0)
 }else if(q.kind==='garrison'){
 check(prior?.kind==='land'&&prior.won&&i===prior.i&&Number.isInteger(j)&&j>=2&&j<=Math.min(3,exercitos[i].tropas))
 exercitos[i].tropas-=j-1;exercitos[prior.j].tropas+=j-1
 }else if(q.kind==='move'){
 const [to,num]=j
 check(Number.isInteger(i)&&Number.isInteger(to)&&s.moved&&s.available[i]>0&&num===1&&(vizinhos[i].has(to)||route(i,to)&&s.ships[i]?.h===h&&!s.used.includes(i))&&exercitos[i].casa===h&&exercitos[to].casa===h&&exercitos[to].tropas&&exercitos[i].tropas>num)
 if(route(i,to)){s.load??={};s.load[i]=(s.load[i]||0)+1;if(s.load[i]>=3)s.used.push(i)}
 exercitos[i].tropas-=num;exercitos[to].tropas+=num;s.available[i]--
 }else if(q.kind==='pass'){
 s.moved=false;s.available=null;s.built=false;s.used=[];s.tried=[];s.load={}
 check(!s.pool,'Distribua os reforços primeiro.')
 for(let step=0;step<size;step++){s.turno++;if(aliados(active()).length)break}
 supply(s)
 if(Math.floor(s.turno/size)>Math.floor(turno/size)){
 if(!s.deck.length)s.deck=eventos.map((_,i)=>i)
 s.ultimo=sorte(s.deck.filter(i=>s.turno>=4*size||!['gelo','escorpiao','furia','nevoa','brasas','fogo','paz'].includes(eventos[i][3])))
 s.deck.splice(s.deck.indexOf(s.ultimo),1)
 }
 s.fires=s.fires.filter(f=>f.end>s.turno)
 }else if(q.kind==='order'){
 check(temOrdem()&&ordemUsada!==turno)
 const o=opcoesOrdem().find(o=>o.i===i&&o.j===j);check(o)
 s.last.result=o.fn()||o.msg;s.ordemUsada=turno
 const n=navios[h]
 if(['casco','ouro'].includes(regra())&&n.port in portas&&exercitos[n.port].casa===h){
 if(!s.ships[n.port]&&spare(s,h)<=0&&s.lost[h])s.lost[h]--
 s.ships[n.port]={h,hp:n.vida}
 }
 }else if(q.kind==='occupy'){
 check(ocupantes(i).includes(j));exercitos[j].tropas--;exercitos[i]={casa:h,tropas:1};retirar(i)
 }else if(q.kind==='fire'){
 const c=atual()
 check(turno>=4*size&&c.local>=0&&c.uso!==Math.floor(turno/size)+1&&!impedeVoo()&&Number.isInteger(i)&&!alvoProibido(i,j))
 c.uso=Math.floor(turno/size)+1;s.last.dragon=c.montaria
 if(j){const port=q.port??navios[i].port;check(s.ships[port]?.h===i);delete s.ships[port];s.lost[i]++;s.last.port=port}
 else{
 const e=exercitos[i];e.tropas=Math.max(regra()==='brasas'?1:0,e.tropas-danoVoo())
 if(!e.tropas)retirar(i)
 s.fires=s.fires.filter(f=>f.i!==i);s.fires.push({i,end:turno+size,d:c.montaria})
 }
 }else if(q.kind==='sea'){
 const cmd=challenge(s,i,j);check(cmd)
 const breach=cmd==='Romper',def=s.ships[j].h
 const dice=()=>Array.from({length:breach?1:3},()=>1+Math.floor(Math.random()*6)).sort((a,b)=>b-a)
 const red=dice(),blue=dice()
 const wins=red.map((x,k)=>x===blue[k]?regra()==='mare':regra()==='bruma'?x<blue[k]:x>blue[k])
 const count=wins.filter(Boolean).length,win=count>red.length/2,hit=win?j:i
 const sunk=!breach&&(count===0||count===3||regra()==='corrente'&&s.ships[hit].hp<=2)
 ;(breach?s.tried:s.used).push(i)
 if(breach&&!win){exercitos[i].tropas--;s.souls[h]=Math.min(6,s.souls[h]+1)}
 else{
 if(sunk){s.lost[s.ships[hit].h]++;if(regra()==='pirata')s.ships[win?i:j].hp=3}
 delete s.ships[hit]
 }
 Object.assign(s.last,{red,blue,wins,win,h,def,breach,sunk})
 }else check(false)
 if(['land','fire','occupy','order'].includes(q.kind)){
 if(q.kind==='occupy')before[j].tropas--
 if(q.kind==='order'&&['rio','banco','muralha','casco','marco'].includes(regra()))before[i].tropas=exercitos[i].tropas
 for(const k of Object.keys(s.ships)){
 const e=exercitos[k]
 if(!e.tropas)delete s.ships[k]
 else if(s.ships[k].h!==e.casa){delete s.ships[k];if(spare(s,e.casa)>0){s.ships[k]={h:e.casa,hp:3};s.used.push(+k)}}
 }
 losses(s,before)
 const winner=s.order.find(x=>missoes[x]?.slice(1).every(t=>exercitos[t].casa===x&&exercitos[t].tropas)||aliados(x).length&&s.order.every(k=>k===x||!aliados(k).length))
 if(winner!=null){s.winner=winner;s.pool=0}
 }
 syncShips(s)
}
function fresh(){
 let exercitos=Array.from({length:36},(_,i)=>({casa:i%6,tropas:1}))
 for(let k=35;k;k--){let j=Math.floor(Math.random()*(k+1));[exercitos[k],exercitos[j]]=[exercitos[j],exercitos[k]]}
 return {players:[],started:false,turno:0,pick:0,ultimo:-1,deck:[],fires:[],ordemUsada:-1,missoes:[],exercitos,oficiais:baseOficiais.map(c=>({...c,casa:-1,local:-1,uso:-1})),navios:casas.map(()=>({vida:0,el:{style:{}}}))}
}
async function room(db,q){
 const {key,kind}=q
 check(typeof key==='string'&&/^[a-f0-9-]{36}$/.test(key))
 let code=q.code,s,rev=0,create=kind==='create'
 if(create){code=Array.from(crypto.getRandomValues(new Uint8Array(7)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');s=fresh()}
 else{
 check(typeof code==='string'&&/^[A-Z0-9]{7}$/.test(code),'Confira o código de 7 caracteres.')
 const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first()
 check(row,'Sala não encontrada.');s=JSON.parse(row.state);rev=row.revision
 }
 let p=s.players.findIndex(u=>u.key===key),changed=false
 if(p<0){
 check((create||kind==='join')&&!s.started&&s.players.length<6,'Sala fechada ou lotada.')
 p=s.players.length;s.players.push({key,name:String(q.name||'Jogador').slice(0,20)});changed=true
 }else if(!['join','poll'].includes(kind)){
 check(q.rev===rev,'A sala mudou. Tente novamente.')
 if(kind==='start'){check(p===0&&!s.started&&s.players.length>=2);s.started=true}
 else{check(s.started);play(s,p,q)}
 changed=true
 }
 if(changed){
 const r=await (create?db.prepare('INSERT INTO rooms(state,updated,revision,code) VALUES(?,?,?,?)').bind(JSON.stringify(s),Date.now(),rev+1,code):db.prepare('UPDATE rooms SET state=?,updated=?,revision=? WHERE code=? AND revision=?').bind(JSON.stringify(s),Date.now(),rev+1,code,rev)).run()
 check(r.meta.changes,'A sala mudou. Tente novamente.');rev++
 }
 if(kind==='poll'&&q.rev===rev)return {same:true}
 equip(s);const {deck,players,...safe}=s; safe.hands=s.hands.map((a,i)=>i%players.length===p?a:[])
 safe.missoes=s.missoes.map((m,i)=>i%players.length===p||(eventos[s.ultimo]?.[3]==='espia'&&s.turno%6%players.length===p&&i===(s.turno+1)%6)?m:null)
 return {...safe,p,code,rev,players:players.map(u=>u.name)}
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==='/room'&&req.method==='POST'){
 try{let body=await req.text();check(body.length<1000);return Response.json(await room(env.DB,JSON.parse(body)))}
 catch(e){return Response.json({error:e.message.length<64?e.message:'Falha na sala.'},{status:400})}
 }
 if(path==='/')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8'}})
 return new Response('404',{status:404})
}}
