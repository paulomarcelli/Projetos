const check=(v,m='Ação indisponível.')=>{if(!v)throw Object.assign(Error(m),{jogo:true})}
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
 if(!route(i,j)||a.casa!==h||!a.tropas||b.casa===h||!enemy||s.pool||s.moved||s.turno<s.order.length||s.used.includes(i)||rule==='bloqueio')return ''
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
 const meus=i=>s.exercitos[i].tropas&&s.exercitos[i].casa===h
 s.pool=n?Math.max(3,Math.floor(n/2))+bonus.reduce((t,b,r)=>t+([0,1,2,3,4,5].every(k=>meus(r*6+k))?b:0),0):0
}
// Uma carta a cada troca e uma a cada 3 rodadas. Vale por uma volta: cada casa passa por ela uma vez.
function sortearEvento(s){
 const n=s.order.length,serve=i=>s.turno>=5*n||!['gelo','escorpiao','furia','nevoa','brasas','fogo','paz'].includes(eventos[i][3])
 if(!s.deck?.some(serve))s.deck=eventos.map((_,i)=>i).filter(i=>i!==s.ultimo)
 const podem=s.deck.filter(serve)
 s.ultimo=podem[Math.floor(Math.random()*podem.length)];s.deck.splice(s.deck.indexOf(s.ultimo),1)
 s.evFim=s.turno+n;s.sorteios=(s.sorteios||0)+1;s.ordemUsada=-1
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
const INICIO={kind:'inicio'}
function play(s,p,q){
 equip(s)
 const before=s.exercitos.map(e=>({...e})),size=s.order.length
 const active=()=>s.order[s.turno%size]

 let {turno,ultimo,ordemUsada,exercitos,oficiais,navios,missoes}=s,espionou=-1
 const anotar=()=>{},atual=()=>oficiais.find(c=>c.casa===active()),intacto=i=>navios[i].vida>0
 /*logic*/
 // Só o servidor chama: sorteia os objetivos no início da partida.
 if(q===INICIO){
 do{try{distribuirMetas()}catch{missoes=[]}}while(!s.order.every(k=>missoes[k]))
 s.missoes=missoes;return
 }
 const h=s.pick<6?s.pick:active()
 check(s.local||s.order.indexOf(h)===p,'Aguarde a sua vez.')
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
 s.hands[h]=s.hands[h].filter(x=>!i.includes(x));s.pool+=bonusCartas(s.trades++);sortearEvento(s)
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
 for(let step=0;step<size;step++){s.turno++;if(aliados(active()).length&&!s.fora?.includes(active()))break}
 supply(s)
 if(s.ultimo>=0&&s.turno>=(s.evFim??0))s.ultimo=-1
 const volta=Math.floor(s.turno/size)
 if(volta>Math.floor(turno/size)&&volta%3===0)sortearEvento(s)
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
 check(turno>=5*size&&c.local>=0&&c.uso!==Math.floor(turno/size)&&!impedeVoo()&&Number.isInteger(i)&&!alvoProibido(i,j))
 c.uso=Math.floor(turno/size);s.last.dragon=c.montaria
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
 const sunk=!breach&&regra()!=='sinos'&&(count===0||count===3||regra()==='corrente')
 ;(breach?s.tried:s.used).push(i)
 if(breach&&!win){exercitos[i].tropas--;s.souls[h]=Math.min(6,s.souls[h]+1)}
 else{
 if(sunk)s.lost[s.ships[hit].h]++
 if(regra()==='pirata'){const v=win?h:def;s.souls[v]=Math.min(6,s.souls[v]+1)}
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
 const winner=s.order.find(x=>!s.fora?.includes(x)&&(missoes[x]?.slice(1).every(t=>exercitos[t].casa===x&&exercitos[t].tropas)||aliados(x).length&&s.order.every(k=>k===x||s.fora?.includes(k)||!aliados(k).length)))
 if(winner!=null){s.winner=winner;s.pool=0}
 }
 syncShips(s)
}
function fresh(){
 let exercitos=Array.from({length:36},(_,i)=>({casa:i%6,tropas:1}))
 for(let k=35;k;k--){let j=Math.floor(Math.random()*(k+1));[exercitos[k],exercitos[j]]=[exercitos[j],exercitos[k]]}
 return {players:[],started:false,turno:0,pick:0,ultimo:-1,deck:[],fires:[],ordemUsada:-1,missoes:[],exercitos,oficiais:baseOficiais.map(c=>({...c,casa:-1,local:-1,uso:-1})),navios:casas.map(()=>({vida:0,el:{style:{}}}))}
}
// ---------- salas online ----------
const TEMPO={ativo:14e3,oculto:80e3,vez:60e3,abandono:600e3,sala:864e5}
const LETRAS='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const temTerras=(s,h)=>s.exercitos.some(e=>e.casa===h&&e.tropas)
const daVez=s=>s.order[s.turno%s.order.length]
const livre=(s,campo)=>[0,1,2,3,4,5].find(i=>!s.players.some(u=>u[campo]===i))
const semLugar=m=>{throw Object.assign(Error(m),{jogo:true,fora:true})}
function avisar(s,texto){s.aviso={n:(s.aviso?.n||0)+1,texto}}
function nomeLimpo(v){
 const n=String(v??'').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim()
 check(n,'Digite seu nome.');return [...n].slice(0,20).join('')
}
// Cada pessoa comanda uma casa. A ordem dos turnos é sorteada, como em Nárnia.
function iniciarSala(s,agora){
 for(let k=s.players.length-1;k;k--){const j=Math.floor(Math.random()*(k+1));[s.players[k],s.players[j]]=[s.players[j],s.players[k]]}
 const n=s.players.length
 s.order=s.players.map(u=>u.casa)
 const cartas=Array.from({length:36},(_,i)=>s.order[i%n])
 s.exercitos.forEach(e=>{e.casa=cartas.splice(Math.floor(Math.random()*cartas.length),1)[0];e.tropas=1})
 const vagos=s.oficiais.map((_,i)=>i).filter(i=>!s.players.some(u=>u.cmd===i))
 s.oficiais.forEach(c=>{c.casa=-2})
 for(const u of s.players){
 if(!(u.cmd>=0))u.cmd=vagos.splice(Math.floor(Math.random()*vagos.length),1)[0]
 Object.assign(s.oficiais[u.cmd],{casa:u.casa,local:s.exercitos.findIndex(e=>e.casa===u.casa)})
 }
 equip(s);Object.assign(s,{started:true,pick:6,turno:n,fora:[],n:0,vezDesde:agora})
 play(s,0,INICIO);supply(s)
}
function pular(s,agora){
 s.pool=0;play(s,s.turno%s.order.length,{kind:'pass'});s.n++;s.vezDesde=agora
}
// Quem abandona deixa as terras no mapa, mas não joga mais.
function abandonar(s,p,agora){
 const u=s.players[p],vez=daVez(s)===u.casa
 u.saiu=true;s.fora.push(u.casa);avisar(s,u.name+' deixou a partida.')
 const vivos=s.order.filter(h=>!s.fora.includes(h)&&temTerras(s,h))
 if(vivos.length<=1){s.winner=vivos[0]??s.order.find(h=>!s.fora.includes(h))??u.casa;s.pool=0}
 else if(vez)pular(s,agora)
}
// Sem temporizador no servidor: cada consulta confere os prazos de quem caiu.
function prazos(s,ate,agora){
 if(!s.started||s.winner!=null)return false
 const caiu=u=>Math.max(ate[u.key]??0,s.acordou||0)
 let mudou=false
 s.players.forEach((u,p)=>{if(s.winner==null&&!u.saiu&&agora-caiu(u)>TEMPO.abandono){abandonar(s,p,agora);mudou=true}})
 if(s.winner!=null)return mudou
 const u=s.players[s.turno%s.order.length]
 if(!u.saiu&&agora-Math.max(caiu(u),s.vezDesde)>TEMPO.vez){avisar(s,u.name+' caiu e perdeu a vez.');pular(s,agora);mudou=true}
 return mudou
}
async function tentar(db,q,agora){
 const {key,kind}=q,criar=kind==='create'
 let code=String(q.code??'').trim().toUpperCase(),s,rev=0
 if(criar){code=Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>LETRAS[x%31]).join('');s=fresh()}
 else{
 check(/^[A-Z0-9]{5}$/.test(code),'Confira o código de 5 caracteres.')
 const row=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first()
 if(!row)semLugar('Sala não encontrada. Confira o código com quem convidou você.')
 s=JSON.parse(row.state);rev=row.revision
 }
 const vistos=(await db.prepare('SELECT key,ate FROM presence WHERE code=?').bind(code).all()).results
 const ate=Object.fromEntries(vistos.map(v=>[v.key,v.ate]))
 let p=s.players.findIndex(u=>u.key===key&&!u.saiu),mudou=false
 const marcar=t=>{ate[key]=t;return db.prepare('INSERT INTO presence(code,key,ate) VALUES(?,?,?) ON CONFLICT(code,key) DO UPDATE SET ate=excluded.ate').bind(code,key,t).run()}
 if(kind==='bye'){if(p>=0)await marcar(agora);return {same:true}}
 // A mesa inteira saiu e voltou: os prazos recomeçam agora.
 if(p>=0&&s.started&&s.winner==null&&s.players.every(u=>u.saiu||(ate[u.key]??0)<agora)){s.acordou=agora;mudou=true}
 if(p<0){
 if(!criar&&kind!=='join')semLugar(s.players.some(u=>u.key===key)?'Sua casa já deixou esta partida.':'Você não está nesta sala.')
 check(!s.started,'A partida desta sala já começou. Peça um novo convite.')
 check(s.players.length<6,'Esta sala já tem seis jogadores.')
 const name=nomeLimpo(q.name)
 p=s.players.length;s.players.push({key,name,casa:livre(s,'casa'),cmd:-1});s.host??=key;mudou=true
 }else if(kind==='casa'||kind==='cmd'){
 check(!s.started,'A partida já começou.')
 const i=q.i,quer=Number.isInteger(i)&&i<6&&i>=(kind==='cmd'?-1:0);check(quer)
 check(i<0||!s.players.some((u,k)=>k!==p&&u[kind]===i),kind==='casa'?'Essa casa já foi escolhida.':'Esse comandante já foi escolhido.')
 s.players[p][kind]=i;mudou=true
 }else if(kind==='leave'){
 if(!s.started){
 s.players.splice(p,1)
 if(!s.players.length){await db.prepare('DELETE FROM rooms WHERE code=?').bind(code).run();return {saiu:true}}
 if(s.host===key)s.host=s.players[0].key
 }else if(s.winner==null)abandonar(s,p,agora)
 else s.players[p].saiu=true
 mudou=true
 }else if(kind==='start'){
 check(s.host===key,'Só quem abriu a sala pode iniciar.');check(!s.started,'A partida já começou.')
 check(s.players.length>=2,'São necessários pelo menos 2 jogadores.')
 iniciarSala(s,agora);p=s.players.findIndex(u=>u.key===key);mudou=true
 }else if(!['join','poll'].includes(kind)){
 check(q.rev===rev,'A sala mudou. Tente novamente.');check(s.started)
 const t=s.turno;play(s,p,q);s.n++;if(s.turno!==t)s.vezDesde=agora
 mudou=true
 }
 if(kind!=='leave'){
 const fim=agora+(q.oculto?TEMPO.oculto:TEMPO.ativo)
 if(!(ate[key]>agora+7e3)||q.oculto&&ate[key]<agora+65e3)await marcar(fim)
 }
 if(prazos(s,ate,agora))mudou=true
 if(mudou){
 const r=await (criar?db.prepare('INSERT INTO rooms(state,updated,revision,code) VALUES(?,?,?,?)').bind(JSON.stringify(s),agora,rev+1,code):db.prepare('UPDATE rooms SET state=?,updated=?,revision=? WHERE code=? AND revision=?').bind(JSON.stringify(s),agora,rev+1,code,rev)).run()
 if(!r.meta.changes)return null
 rev++
 }
 if(kind==='leave')return {saiu:true}
 const on=s.players.map(u=>!u.saiu&&(ate[u.key]??0)>=agora)
 if(kind==='poll'&&q.rev===rev)return {same:true,on}
 equip(s)
 const {deck,players,host,acordou,vezDesde,...visao}=s,minha=players[p].casa
 const espia=s.started&&eventos[s.ultimo]?.[3]==='espia'&&daVez(s)===minha?s.order[(s.turno+1)%s.order.length]:-1
 visao.hands=s.hands.map((a,h)=>h===minha?a:[])
 visao.missoes=s.missoes.map((m,h)=>h===minha||h===espia||h===s.winner?m:null)
 return {...visao,p,code,rev,on,host:players.findIndex(u=>u.key===host),players:players.map(u=>u.name),gente:players.map(u=>({casa:u.casa,cmd:u.cmd,saiu:!!u.saiu}))}
}
async function room(db,q,agora=Date.now()){
 check(q&&typeof q.key==='string'&&/^[a-f0-9-]{36}$/.test(q.key)&&typeof q.kind==='string')
 if(q.kind==='create'){
 await db.prepare('DELETE FROM presence WHERE code IN (SELECT code FROM rooms WHERE updated<?)').bind(agora-TEMPO.sala).run()
 await db.prepare('DELETE FROM rooms WHERE updated<?').bind(agora-TEMPO.sala).run()
 }
 // Duas pessoas ao mesmo tempo: quem perde a corrida lê a sala de novo.
 for(let k=0;k<5;k++){const r=await tentar(db,q,agora);if(r)return r}
 check(false,'A sala mudou. Tente novamente.')
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==='/room'&&req.method==='POST'){
 try{let body=await req.text();check(body.length<1000);return Response.json(await room(env.DB,JSON.parse(body)))}
 catch(e){if(!e.jogo)console.error(e);return Response.json({error:e.jogo?e.message:'Falha na sala. Tente de novo.',fora:e.fora},{status:400})}
 }
 if(path==='/')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8'}})
 return new Response('404',{status:404})
}}
