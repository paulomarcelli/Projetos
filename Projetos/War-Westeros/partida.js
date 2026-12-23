const motor=(()=>{const baseOficiais=oficiais
/*motor*/
return {fresh,play,equip,supply,bonusCartas,validSet,spare,route,challenge}})()
function preparar(){
 portal.className='preparo'
 const opts=(n,start=0)=>Array.from({length:n},(_,i)=>'<option>'+Number(start+i)+'</option>').join('')
 $('pagina').innerHTML='<div class="linha">JOGO OFFLINE</div><h2>Conselho das casas</h2><section id="config"><header><label>Participantes <select id="qtd">'+opts(5,2)+'</select></label><label>Bots <select id="bots"></select></label></header></section><div id="alertaSetup" role="alert"></div><div class="lista"><button class="real" id="jogarLocal">Começar partida</button><button class="volta" data-ir="menu">Voltar ao menu</button></div>'
 const campos=(classe,arr,rotulo)=>'<select aria-label="'+rotulo+'" class="'+classe+'"><option value="-1">'+rotulo+' · sorteio</option>'+arr.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select>'
 const n=()=>+$('qtd').value
 function rotulos(){document.querySelectorAll('#config label.slot').forEach((e,i)=>e.textContent=i<n()-$('bots').value?'Jogador '+(i+1):'Bot '+(i+1-n()+Number($('bots').value)))}
 $('qtd').onchange=()=>{
 $('bots').innerHTML=opts(n());$('bots').value=n()-1
 $('config').querySelectorAll('div').forEach(d=>d.remove())
 for(let i=0;i<n();i++)$('config').insertAdjacentHTML('beforeend','<div><b class="brasaoVaga"></b><label class="slot"></label>'+campos('hc',casas.map(c=>c[0]),'Casa')+campos('cc',oficiais.map(c=>c.nome),'Comandante')+'</div>')
 rotulos();brasoes()}
 function brasoes(){document.querySelectorAll('#config .hc').forEach(el=>{
 const h=+el.value;el.parentNode.querySelector('.brasaoVaga').innerHTML=h<0?'?':'<svg viewBox="-24 -26 48 55" aria-hidden="true">'+escudo(h)+'</svg>'})}
 $('config').addEventListener('change',brasoes)
 $('bots').onchange=rotulos;$('qtd').onchange()
 function escolher(cls){
 const ids=Array.from(document.querySelectorAll(cls),el=>+el.value),fixos=ids.filter(i=>i>=0)
 if(new Set(fixos).size!==fixos.length)throw Error('Cada casa e cada comandante só podem ser escolhidos uma vez.')
 const livres=casas.map((_,i)=>i).filter(i=>!fixos.includes(i))
 return ids.map(i=>i<0?livres.splice(Math.floor(Math.random()*livres.length),1)[0]:i)
 }
 $('jogarLocal').onclick=()=>{
 let order,cmd
 try{order=escolher('.hc');cmd=escolher('.cc')}catch(e){$('alertaSetup').textContent=e.message;return}
 if(partidaAberta&&!confirm('Encerrar a partida atual e começar uma nova?'))return
 clearTimeout(botTimer);botTurn=-1;ultimaMao=-1;comprando=false;espionou=-1
 $('evBtn').textContent='♜ Eventos · 30 cartas'
 const s=motor.equip(motor.fresh())
 Object.assign(s,{order,local:true,started:true,pick:6,turno:n(),players:Array.from(document.querySelectorAll('.slot'),el=>el.textContent),humans:n()-Number($('bots').value),rev:0})
 let bag=s.exercitos.map((_,i)=>order[i%n()])
 s.exercitos.forEach(e=>e.casa=bag.splice(Math.floor(Math.random()*bag.length),1)[0])
 motor.supply(s)
 order.forEach((h,i)=>Object.assign(s.oficiais[cmd[i]],{casa:h,local:s.exercitos.findIndex(e=>e.casa===h)}))
 s.oficiais.forEach(c=>{if(c.casa<0)c.casa=-2})
 online=s;exercitos.splice(0,36,...s.exercitos);distribuirMetas();s.missoes=missoes
 portal.hidden=true;partidaAberta=true;$('sortear').hidden=true;renderNet();window.scrollTo(0,0)
 }
}
const humano=h=>online.order.indexOf(h)<online.humans
const soBots=l=>online.local&&!humano(l.h??exercitos[l.j].casa)&&!humano(l.def??exercitos[l.i].casa)
let cronica='',ultimoReforco=-1
// Bots lutando entre si: o mapa pisca e a barra conta o resultado, sem abrir a batalha.
function narrarBots(l){
 const alvo=l.kind==='occupy'?l.i:l.j,a=casas[l.h??exercitos[l.j].casa][0]
 cronica=l.kind==='land'?a+(l.won?' tomou ':' atacou ')+nome(alvo)+'.':l.kind==='sea'?a+(l.win?' venceu':' perdeu')+' no mar.':a+' ocupou '+nome(alvo)+'.'
 els[alvo].classList.add('golpeada');setTimeout(()=>els[alvo].classList.remove('golpeada'),900)
}
function botVez(){return online?.local&&online.turno%online.order.length>=online.humans}
let botTimer,botTurn=-1,botHits=0
function agirBot(){
 clearTimeout(botTimer)
 if(!botVez()||online.winner!=null)return
 botTimer=setTimeout(()=>{
 if(!botVez()||online.winner!=null)return
 if(!portal.hidden||queimando||document.querySelector('dialog[open]'))return agirBot()
 const h=active(),s=online,ids=aliados(h),ataques=ids.flatMap(i=>[...vizinhos[i]].filter(j=>exercitos[j].casa!==h).map(j=>[i,j])).sort(([a,b],[c,d])=>(exercitos[c].tropas-exercitos[d].tropas)-(exercitos[a].tropas-exercitos[b].tropas))
 if(botTurn!==turno){botTurn=turno;botHits=0}
 const porto=ids.find(i=>i in portas&&!s.ships[i])
 if(!ids.length)return sendNet('pass')
 if(s.pool&&ids.length)return sendNet('deploy',ataques[0]?.[0]??ids[0],s.pool)
 if(porto!=null&&motor.spare(s,h)>0&&s.souls[h])return sendNet('buy',porto)
 const trio=combinar(s.hands[h]);if(trio)return sendNet('trade',trio)
 if(temOrdem()&&s.ordemUsada!==turno){const o=sorte(opcoesOrdem());if(o)return sendNet('order',o.i,o.j)}
 if(rod()>=5&&!impedeVoo()&&atual()?.uso!==rod()&&atual()?.local>=0){
 const alvo=exercitos.map((e,i)=>i).filter(i=>exercitos[i].casa!==h&&!alvoProibido(i,false)).sort((a,b)=>exercitos[b].tropas-exercitos[a].tropas)[0]
 if(alvo!=null)return sendNet('fire',alvo,false)
 }
 const par=ataques.find(([a,b])=>exercitos[a].tropas>1&&(exercitos[b].tropas||ocupantes(b).includes(a)))
 if(par&&botHits++<3){const [a,b]=par;return exercitos[b].tropas?sendNet('land',a,b):sendNet('occupy',b,a)}
 const parMar=duelosMar()[0]
 if(!s.navalBot&&parMar){s.navalBot=true;return sendNet('sea',...parMar)}
 s.navalBot=false;sendNet('pass')
 },750)
}
function combinar(a){for(let i=0;i<a.length;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++){const t=[a[i],a[j],a[k]];if(motor.validSet(t))return t}}
let marcadas=[],comprando=false,ultimaMao=-1
let fonte=-1
$('manobra').onclick=()=>sendNet('maneuver')
function toqueTropa(){
 if(!sonsAtivos||!window.AudioContext)return
 const c=somCtx??=new AudioContext(),o=c.createOscillator(),g=c.createGain(),t=c.currentTime;c.resume()
 o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(130,t+.11);g.gain.setValueAtTime(.08*volumeFx(),t);g.gain.exponentialRampToValueAtTime(.001,t+.11)
 o.connect(g).connect(c.destination);o.start();o.stop(t+.12)
}
function mao(){
 const s=online,h=active()
 if(!s?.started||s.pick<6)return
 $('mao').hidden=false
 if(ultimaMao<0&&innerHeight>560)zoom(0)
 dica(dicaId)
 if(ultimaMao!==turno){marcadas=[];comprando=false;ultimaMao=turno;ultimoReforco=-1}
 if(!botVez())cronica=''
 const eu=minhaCasa(),a=s.hands[eu],pode=minhaVez()&&!botVez()&&s.winner==null,ver=pode||!s.local&&s.winner==null
 const fase=s.pool?0:s.moved?2:1
 $('faseAtual').innerHTML='<div class="vez"><svg viewBox="-22 -23 44 50" aria-hidden="true">'+escudo(h)+'</svg><span><b>Casa '+casas[h][0]+'</b><small>Rodada '+rod()+' · '+escapar(s.players[ownerNet(h)]??'')+'</small></span></div><ol>'+['Reforço','Ataque','Remanejo'].map((n,i)=>'<li'+(i===fase?' aria-current="step"':i<fase?' class="feita"':'')+'>'+n+'</li>').join('')+'</ol>'
 $('recursos').innerHTML='<span title="Tropas por colocar"><b>'+s.pool+'</b> reforços</span><span class="almas" role="img" aria-label="'+s.souls[eu]+' de 6 almas">'+Array.from({length:6},(_,i)=>almaIcone(i<s.souls[eu])).join('')+'</span><span>almas</span>'
 $('manobra').hidden=!pode||!!s.pool||!!s.moved
 if(s.moved&&s.available?.[fonte]===0)fonte=-1;guias()
 $('lojaBtn').disabled=!pode||s.moved
 $('passar').disabled||=!!s.pool
 const reforca=pode&&!!s.pool,destino=ultimoReforco>=0&&s.exercitos[ultimoReforco].casa===h?ultimoReforco:-1
 $('passar').hidden=reforca;$('todas').hidden=!reforca;$('todas').disabled=destino<0
 $('todas').textContent=destino<0?'Toque em um território seu':'Colocar '+(s.pool>1?'os '+s.pool+' restantes':'o último')+' em '+nome(destino)
 $('todas').onclick=()=>{toqueTropa();sendNet('deploy',destino,online.pool)}
 $('trocaBtn').classList.toggle('chama',pode&&!s.moved&&!!combinar(s.hands[eu]))
 $('dragaoRapido').hidden=!pode||$('chama').disabled||$('chama').hidden;$('dragaoRapido').onclick=()=>$('chama').click()
 $('eventoRapido').hidden=!pode||$('acao').disabled||$('acao').hidden;$('eventoRapido').onclick=()=>$('acao').click()
 $('noticia').textContent=s.winner!=null?'Vitória da Casa '+casas[s.winner][0]:!pode?'Vez de '+(s.local?casas[h][0]:s.players[ownerNet(h)]+' ('+casas[h][0]+')')+'. '+cronica:s.pool?'Toque nos seus territórios para colocar as tropas.':s.moved?'Escolha uma origem e toque em um vizinho aliado para mover tropas.':'Escolha um território seu com 2 ou mais tropas para atacar.'
 $('fan').innerHTML=ver?a.map((id,k)=>{
 const v=(k-(a.length-1)/2)/Math.max(1,(a.length-1)/2)
 return '<button data-card="'+id+'" class="mini '+(marcadas.includes(id)?'on':'')+'" style="--a:'+v*7+'deg;--y:'+v*v*9+'px"><em>'+nome(id)+'</em><i class="terraArt" style="background-image:url(cenarios/'+Math.floor(id%12/4)+'.webp);background-position:'+id%2*100+'% '+Math.floor(id%4/2)*100+'%"></i><b>'+['♞','⚔','♜'][id%3]+'</b></button>'
 }).join(''):''
 if(ver){
 $('fan').insertAdjacentHTML('afterbegin','<button class="mini fixa" id="cMeta" style="--a:-9deg;--y:9px"><em>Objetivo</em><i class="terraArt" style="background-image:url(cenarios/0.webp);background-position:0 100%"></i><b>♛</b></button><button class="mini fixa" id="cEvento" style="--a:-5deg;--y:4px"><em>Evento</em><i class="terraArt" style="background-image:url(cenarios/2.webp);background-position:0 100%"></i><b>✦</b></button>')
 $('cMeta').onclick=()=>$('meta').click();$('cEvento').onclick=()=>$('evBtn').click()
 $('cEvento').classList.toggle('vigor',ultimo>=0)
 }
 $('fan').hidden=!ver;$('fan').style.display=ver?'flex':'none'
 $('fan').style.justifyContent=(a.length+2)*81>$('mao').clientWidth?'start':'center'
 $('trocaBtn').disabled=!pode||s.moved||!motor.validSet(marcadas)
 $('trocaBtn').textContent='Trocar '+marcadas.length+'/3 · +'+motor.bonusCartas(s.trades)
 $('fan').querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{if(!pode)return;let i=+b.dataset.card;if(marcadas.includes(i))marcadas=marcadas.filter(x=>x!==i);else if(marcadas.length<3)marcadas.push(i);mao()})
 $('trocaBtn').onclick=()=>{const trio=marcadas;marcadas=[];sendNet('trade',trio)}
 $('lojaBtn').onclick=()=>{
 const ports=aliados(h).filter(i=>i in portas&&!s.ships[i])
 $('loja').innerHTML='<svg viewBox="-40 -35 80 70" style="width:135px;margin:auto">'+miniaturaNaval(h)+'</svg><p>Navio da Casa '+casas[h][0]+' · '+almaIcone(true)+' 1 alma</p><p>'+(!motor.spare(s,h)?'Sem navios na reserva.':!s.souls[h]?'Você ganha uma alma por exército perdido.':!ports.length?'Conquiste um porto para construir seu navio.':'Escolha um porto iluminado no mapa.')+'</p>'
 if(ports.length&&s.souls[h]&&motor.spare(s,h)>0){
 const btn=document.createElement('button');btn.textContent='Escolher porto';btn.onclick=()=>{
 $('compra').close();comprando=true;fonte=-1;guias();mostrar()
 ports.forEach(i=>els[i].classList.add('compravel'))
 $('noticia').innerHTML='Escolha um porto iluminado. <button id="desistir">Cancelar</button>';$('desistir').onclick=cancelarCompra
 $('mapa').scrollIntoView({block:'center'})};$('loja').append(btn)}
 if(!s.built)for(const k of Object.keys(s.ships))if(s.ships[k].h===h){
 const b=document.createElement('button');b.textContent='Recolher · '+nome(+k);b.onclick=()=>{$('compra').close();sendNet('recall',+k)};$('loja').append(b)}
 $('compra').showModal()}
}
function cancelarCompra(){comprando=false;els.forEach(e=>e.classList.remove('compravel'));mao()}
function mapaAcao(id){
 const s=online,h=active(),e=exercitos[id]
 if(comprando){if(id in portas&&e.casa===h&&e.tropas&&!s.ships[id]){cancelarCompra();sendNet('buy',id)}return}
 if(s.pool){if(e.casa===h&&e.tropas){ultimoReforco=id;toqueTropa();sendNet('deploy',id,1)}return}
 if(fonte===id){fonte=-1;mostrar();guias();return}
 if(fonte>=0&&destinosDaFonte(s,fonte).includes(id)){
 if(motor.challenge(s,fonte,id)){abrirMar(fonte,id);return}
 if(s.moved&&e.casa===h&&e.tropas&&s.available[fonte]){toqueTropa();sendNet('move',fonte,[id,1]);return}
 if(!s.moved&&e.casa!==h){if(e.tropas)arenaReal(fonte,id);else if(ocupantes(id).includes(fonte))sendNet('occupy',id,fonte);return}
 }
 if(e.casa===h&&(e.tropas>1||duelosMar().some(([k])=>k===id))&&(!s.moved||s.available[id])){fonte=id;mostrar(id);guias()}
}
let somCtx
function efeitoSonoro(tipo){
 if(!sonsAtivos||!window.AudioContext)return
 const c=somCtx??=new AudioContext();c.resume()
 const som=(f,end,d,t,vol,w)=>{
 const g=c.createGain(),a=c.currentTime+t*((tipo==='mar'||tipo==='afundar')&&reduzir.matches?.25:1)
 let o,fr
 if(w){o=c.createOscillator();o.type=w;fr=o.frequency;o.connect(g)}
 else{const buf=c.createBuffer(1,Math.ceil(c.sampleRate*d),c.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 o=c.createBufferSource();o.buffer=buf;const filter=c.createBiquadFilter();filter.type='bandpass';fr=filter.frequency;o.connect(filter).connect(g)}
 fr.setValueAtTime(f,a);fr.exponentialRampToValueAtTime(end,a+d)
 g.gain.setValueAtTime(.001,a);g.gain.linearRampToValueAtTime(vol*volumeFx(),a+.01);g.gain.exponentialRampToValueAtTime(.001,a+d);g.connect(c.destination);o.start(a);o.stop(a+d)}

 if(tipo==='mar'||tipo==='afundar'){som(125,31,1,.36,.4,'sine');som(640,72,1.3,.39,.68);som(1900,200,1,.86,.45)
 if(tipo==='afundar'){som(280,47,1.4,1,.12,'sawtooth');for(let i=0;i<24;i++)som(220,480+i*18,.32,1+i*.05,.045,'sine')}}
 else{som(950,5400,.44,.38,.31);if(tipo==='flecha')som(1900,440,.4,.46,.066,'sine')
 som(350,86,.52,.79,.4);for(const f of [1150,1930,3120,4600])som(f,f*.98,.66,.8,.05,'sine')}
}
const pausa=ms=>new Promise(resolve=>setTimeout(resolve,reduzir.matches?Math.min(90,ms):ms))
const pontos=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
function face(el,n){
 el.dataset.valor=n;el.setAttribute('aria-label',n)
 el.innerHTML=pontos[n].map(i=>'<i style="grid-area:'+(1+Math.floor(i/3))+' / '+(1+i%3)+'"></i>').join('')
}
// Lado do cubo que precisa girar para a frente em cada valor: [rotateX, rotateY].
const giros=[,[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]]
function cubo3d(die,valor,lado,ordem){
 const meio=die.clientWidth/2,b=document.createElement('b')
 b.className='giro3d'
 for(let n=1;n<=6;n++){
 const f=document.createElement('span'),[x,y]=giros[n]
 face(f,n);f.style.transform='rotateY('+-y+'deg) rotateX('+-x+'deg) translateZ('+meio+'px)';b.append(f)
 }
 die.replaceChildren(b);die.classList.add('girando')
 const [x,y]=giros[valor],s=lado?1:-1,dur=1050+ordem*110,longe=Math.min(230,die.parentNode.clientWidth*.55)/230*s
 b.animate([
 {transform:'rotateX('+(x+720+ordem*90)+'deg) rotateY('+(y-s*(900+ordem*90))+'deg)'},
 {transform:'rotateX('+x+'deg) rotateY('+y+'deg)'}],{duration:dur,easing:'cubic-bezier(.15,.6,.35,1)',fill:'both'})
 die.animate([
 {transform:'translate('+longe*230+'px,-70px)',easing:'ease-in'},
 {transform:'translate('+longe*130+'px,14px)',offset:.3,easing:'ease-out'},
 {transform:'translate('+longe*62+'px,-30px)',offset:.52,easing:'ease-in'},
 {transform:'translate('+longe*18+'px,8px)',offset:.74,easing:'ease-out'},
 {transform:'translate('+longe*6+'px,-7px)',offset:.88,easing:'ease-in'},
 {transform:'none'}],{duration:dur,fill:'both'})
 return dur
}
function novosDados(box,lados){
 box.innerHTML='<div></div><div class="def"></div>'
 return lados.map((vals,k)=>vals.map(v=>{
 const die=document.createElement('span');die.className='cubo';box.children[k].append(die);face(die,v);return die
 }))
}
// Dados parados na mesa, à espera da rolagem.
function dadosEmEspera(box,a,b){
 novosDados(box,[a,b].map(n=>Array.from({length:n},(_,i)=>6-i))).flat().forEach(d=>{d.classList.add('espera');d.removeAttribute('aria-label')})
}
async function rolarFaces(box,a,b,vence=(x,y)=>x>y){
 somDados();const lados=[a,b].map(x=>[...x].sort((a,b)=>b-a)),pares=novosDados(box,lados)
 if(reduzir.matches)await pausa(90)
 else{
 const tempos=pares.flatMap((side,k)=>side.map((die,i)=>cubo3d(die,lados[k][i],k,i)))
 await pausa(Math.max(...tempos)+40)
 }
 pares.forEach((side,k)=>side.forEach((die,i)=>{
 die.getAnimations().forEach(x=>x.cancel());face(die,lados[k][i]);die.classList.remove('girando')
 if(!pares[1-k][i])die.classList.add('livre')
 }))
 for(let i=0;i<Math.min(a.length,b.length);i++){
 await pausa(200)
 const w=vence(lados[0][i],lados[1][i],i)?0:1
 pares[w][i].classList.add('ganha');pares[1-w][i].classList.add('perde')
 }
 await pausa(170)
}
function faixa(id,a,d,win,reason){
 const mine=h=>online.local?online.order.indexOf(h)<online.humans:ownerNet(h)===online.p
 const par=mine(a)===mine(d)
 const bloco=(h,v)=>'<div style="--c:'+casas[h][1]+'">'+(v?'VITÓRIA':'DERROTA')+'<small>'+casas[h][0]+'</small></div>'
 $(id).innerHTML='<section class="faixas">'+(par||mine(a)?bloco(a,win):'')+(par||mine(d)?bloco(d,!win):'')+'</section><div class="motivo">'+reason+'</div>'
}
function encerrarTerra(last){
 const {h,def,i,j,won}=last
 if(!won&&online.exercitos[i].tropas>1)return
 faixa('fimTerra',h,def,won,won?nome(j)+' conquistado':'O ataque parou. Só resta 1 tropa.')
 if(won&&minhaVez()&&online.winner==null){
 const max=Math.min(online.exercitos[i].tropas,3)
 $('ocupacao').textContent='Ocupar com '
 for(let n=1;n<=max;n++){
 const b=document.createElement('button');b.textContent=n+(n===1?' tropa':' tropas')
 b.onclick=()=>{if(n>1)sendNet('garrison',i,n);$('arena').close()}
 $('ocupacao').append(b)
 }
 }
}
// Cartas de invocação: inclua aqui {nome, custo, texto, arte}. O efeito na batalha ainda não existe.
const invocacoes=[]
$('invocar').onclick=()=>{
 const n=online.souls[active()]
 $('almasInvocacoes').innerHTML='<span class="almas">'+Array.from({length:6},(_,i)=>almaIcone(i<n)).join('')+'</span><br>'+casas[active()][0]+' tem '+n+' de 6 almas.'
 $('cartasInvocacao').innerHTML=invocacoes.length
 ?invocacoes.map(c=>'<li><b>'+c.nome+'</b>'+(c.arte?'<img src="'+c.arte+'" alt="">':'')+'<p>'+c.texto+'</p><small>'+c.custo+(c.custo===1?' alma':' almas')+'</small></li>').join('')
 :'<li class="verso"><span>Em breve</span></li>'.repeat(3)
 $('invocacoes').showModal()
}
function travarTerra(on){
 const a=$('arena')
 a.dataset.ocupado=on?'1':'0'
 for(const b of a.querySelectorAll('button:not(#golpe)'))b.disabled=on
 a.oncancel=e=>{if(a.dataset.ocupado==='1')e.preventDefault()}
}
// Os soldados do atlas estão em outra ordem: a casa é achada pelo nome.
const soldado=h=>[...$('esq').options].findIndex(o=>o.text===casas[h][0])
async function arenaReal(i,j,last){
 const a=$('arena')
 if(!a.open){a.classList.add('real');await $('treinar').onclick();if(!a.open){a.classList.remove('real');return}}
 const h=last?.h??exercitos[i].casa,d=last?.def??exercitos[j].casa
 a.dataset.queda=a.dataset.baixas=0
 $('esq').value=soldado(h);$('dir').value=soldado(d);$('local').value=j%12
 paineis(i,j,h,d)
 $('rolarTerra').onclick=()=>{if(a.dataset.ocupado==='1')return;travarTerra(true);$('dadosTerra').classList.add('agitando');sendNet('land',i,j)}
 travarTerra(!!last)
 $('fimTerra').innerHTML=$('ocupacao').innerHTML=''
 $('dadosTerra').classList.remove('agitando');$('dadosTerra').innerHTML='';$('veredito').textContent='';$('rolarTerra').textContent='ROLAR DADOS'
 if(!last){dadosEmEspera($('dadosTerra'),Math.min(3,exercitos[i].tropas-1),Math.min(3,exercitos[j].tropas));$('veredito').textContent=exercitos[i].tropas+' contra '+exercitos[j].tropas;return}
 await rolarFaces($('dadosTerra'),last.red,last.blue)
 $('veredito').textContent='ATAQUE PERDE '+last.la+' · DEFESA PERDE '+last.lb
 a.dataset.baixas=last.lb;a.dataset.queda=Number(last.won)
 $('golpe').click();efeitoSonoro(h===0?'flecha':'terra')
 paineis(i,j,h,d,[online.exercitos[i].tropas,last.won?0:online.exercitos[j].tropas])
 await new Promise(r=>setTimeout(r,1650))
 travarTerra(false);encerrarTerra(last);$('rolarTerra').textContent='ROLAR DE NOVO'
 $('rolarTerra').disabled=last.won||online.exercitos[i].tropas<2||!minhaVez()||online.winner!=null
 if(botVez()||!minhaVez())setTimeout(()=>{if(a.open&&a.classList.contains('real'))a.close()},1750)
}
$('arena').addEventListener('close',()=>$('arena').classList.remove('real'))
function duelosMar(){return rotas.flatMap(([i,j])=>[[i,j],[j,i]]).filter(([i,j])=>motor.challenge(online,i,j))}
function destinosDaFonte(s,i){
 if(i<0||s.pool||s.winner!=null||s.moved&&!s.available[i])return []
 const a=s.exercitos[i],targets=new Set()
 if(a.tropas>1)for(const j of vizinhos[i]){
 const b=s.exercitos[j]
 if(s.moved?b.casa===active()&&b.tropas:b.casa!==active()&&(b.tropas||ocupantes(j).includes(i)))targets.add(j)
 }
 for(const [x,y] of rotas){
 const j=i===x?y:i===y?x:-1;if(j<0)continue
 const b=s.exercitos[j]
 if(s.moved?b.casa===active()&&b.tropas&&s.ships[i]&&!s.used.includes(i):motor.challenge(s,i,j)||a.tropas>1&&b.tropas&&b.casa!==active()&&!s.ships[j])targets.add(j)
 }
 return [...targets]
}
function guias(){
 const s=online,g=$('guias')
 g.replaceChildren()
 els.forEach(el=>el.classList.remove('hostil','aliado','selecionado'))
 if(fonte<0||!s||s.pool||!minhaVez()||s.exercitos[fonte].tropas<2&&!duelosMar().some(([k])=>k===fonte)||s.winner!=null){fonte=-1;return}
 els[fonte].classList.add('selecionado')
 const cor=s.moved?'#45f092':'#ff312a'
 const [x,y]=postos[fonte]
 for(const id of destinosDaFonte(s,fonte)){
 const [a,b]=postos[id]
 els[id].classList.add(s.moved?'aliado':'hostil')
 const rota=rotas.find(r=>r.includes(id)&&r.includes(fonte))
 const d=rota?rota[2]:'M'+x+' '+y+'L'+a+' '+b
 g.insertAdjacentHTML('beforeend','<g data-alvo="'+id+'" stroke-linecap="round" fill="none" '+(rota?'stroke-dasharray="7 7"':'')+'><path d="'+d+'" stroke="#24111d" stroke-width="6"/><path d="'+d+'" stroke="'+cor+'" stroke-width="3.5"/></g>')
 }
}
async function imagensProntas(lista){
 try{await Promise.all(lista.map(im=>im.decode()));return true}
 catch{
 const d=$('falhaArte')
 if(d.open)return false
 d.showModal()
 const retry=await new Promise(resolve=>{d.onclose=()=>resolve(d.returnValue==='retry')})
 if(!retry)return false
 for(const im of lista)if(!im.naturalWidth)im.src=im.src
 return imagensProntas(lista)
 }
}
// Alma: espírito em chama. Cheia brilha; vazia é só o contorno.
const almaIcone=cheia=>'<svg class="alma'+(cheia?' cheia':'')+'" viewBox="0 0 24 32" aria-hidden="true"><use href="#chamaAlma"/>'+(cheia?'<path d="M8.500 15.500q1.700 1.200 1.700 3.200t-1.500 1.500-.2-4.700M15.500 15.500q-1.700 1.200-1.700 3.200t1.500 1.500.2-4.700M12 22.300a1.300 1.900 0 1 0 .01 0"/>':'')+'</svg>'
const lutador=(k,c,id,resto)=>'<b>'+(k?'DEFESA':'ATAQUE')+' · '+casas[c][0]+'</b><strong>'+nome(id)+'</strong><small>'+resto+'</small>'
function paineis(i,j,h,d,tropas=[exercitos[i].tropas,exercitos[j].tropas]){
 $('batalhaNome').innerHTML=[i,j].map((id,k)=>{
 const n=tropas[k],c=k?d:h,dados=Math.min(3,n-1+k)
 return '<section style="--c:'+casas[c][1]+'">'+lutador(k,c,id,plural(n,'tropa')+(dados>0?' · '+plural(dados,'dado'):''))+'</section>'
 }).join('')
}
function somDados(){
 if(!sonsAtivos||!window.AudioContext)return
 const c=somCtx??=new AudioContext();c.resume()
 for(const [i,q] of [0,.07,.3,.36,.42,.72,.78,.86,1,1.12].entries()){
 const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+(reduzir.matches?q/8:q)
 o.type='triangle';o.frequency.value=550+100*(i%3);g.gain.setValueAtTime(.19*volumeFx(),t);g.gain.exponentialRampToValueAtTime(.0001,t+.046)
 o.connect(g).connect(c.destination);o.start(t);o.stop(t+.05)
 }
}
$('atalhos').onclick=e=>{const id=e.target.dataset.acao;if(id)$(id).click()}
const fimAtalho=document.querySelector('[data-acao=passar]')
const syncAtalhos=()=>{fimAtalho.disabled=$('passar').disabled}
new MutationObserver(syncAtalhos).observe($('passar'),{attributes:true,attributeFilter:['disabled']})
syncAtalhos()
function ajustarLeque(){
 const el=$('fan')
 if(el.clientWidth)el.style.justifyContent=el.children.length*(innerWidth<616?71:89)>el.clientWidth-25?'start':'center'
}
new ResizeObserver(ajustarLeque).observe($('fan'))
function moverNota(){
 if(portal.hidden)$('abrirPortal').after(notaBotao)
 else portal.before(notaBotao)
}
new MutationObserver(moverNota).observe(portal,{attributes:true,attributeFilter:['hidden']})
moverNota()

// Tela de vitória: espera a janela do combate fechar para não cobrir o resultado.
let vitoriaVista=false
function celebrar(){
 const s=online
 if(s?.winner==null){vitoriaVista=false;return}
 if(vitoriaVista)return
 const aberta=document.querySelector('dialog[open]')
 if(aberta){aberta.addEventListener('close',celebrar,{once:true});return}
 vitoriaVista=true
 const h=s.winner,terras=aliados(h),alvo=s.missoes?.[h]
 $('brasaoVitoria').innerHTML='<svg viewBox="-24 -26 48 55" aria-hidden="true">'+escudo(h)+'</svg>'
 $('vencedora').textContent='Casa '+casas[h][0]+' venceu'
 $('feito').textContent=alvo?.length>1&&alvo.slice(1).every(i=>exercitos[i]?.casa===h)?'Objetivo cumprido: '+alvo[0]+'.':s.order.every(k=>k===h||s.fora?.includes(k)||!aliados(k).length)?s.fora?.length?'As outras casas deixaram a disputa.':'Nenhuma outra casa ficou de pé.':'Objetivo secreto cumprido.'
 $('feitos').innerHTML=[[terras.length,'territórios'],[terras.reduce((n,i)=>n+exercitos[i].tropas,0),'tropas'],[rod(),rod()===1?'rodada':'rodadas']].map(([n,t])=>'<li><b>'+n+'</b>'+t+'</li>').join('')
 $('vitoria').showModal()
}
$('verMapa').onclick=()=>$('vitoria').close()
$('outraPartida').onclick=()=>{const local=online?.local;$('vitoria').close();if(!local){location.assign(location.pathname);return}if(local){portal.hidden=false;preparar()}else telaPortal('menu')}

// No computador: a roda do mouse aproxima no ponto do cursor e arrastar move o mapa.
{
 const area=$('mapa').parentElement
 let pega=null,arrastou=false
 area.addEventListener('wheel',e=>{
 if(!matchMedia('(pointer:fine) and (min-width:1101px)').matches)return
 e.preventDefault()
 const m=$('mapa'),a=m.getBoundingClientRect(),fx=(e.clientX-a.left)/a.width,fy=(e.clientY-a.top)/a.height
 zoom(z*(e.deltaY<0?1.18:1/1.18))
 const b=m.getBoundingClientRect()
 area.scrollBy(b.left+fx*b.width-e.clientX,b.top+fy*b.height-e.clientY)
 },{passive:false})
 area.addEventListener('pointerdown',e=>{arrastou=false;if(e.pointerType==='mouse'&&e.button===0&&z>1)pega=[e.clientX,e.clientY,area.scrollLeft,area.scrollTop]})
 addEventListener('pointermove',e=>{
 if(!pega)return
 const dx=e.clientX-pega[0],dy=e.clientY-pega[1]
 if(Math.hypot(dx,dy)>5)arrastou=true
 if(arrastou)area.scrollTo(pega[2]-dx,pega[3]-dy)
 })
 addEventListener('pointerup',()=>{pega=null})
 area.addEventListener('click',e=>{if(arrastou){e.stopPropagation();e.preventDefault();arrastou=false}},true)
}
