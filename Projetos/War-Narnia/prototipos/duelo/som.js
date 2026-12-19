// Instrumentos procedurais. Frequências inicial/final, duração, ruído e modulação.
const timbres={
 clique:[640,290,.06,.2],abrir:[240,660,.2,.54],fechar:[420,90,.22,.6],
 virar:[150,420,.26,.87],marcar:[610,815,.14,.1],troca:[350,1046,.46,.13],
 nova:[520,784,.52,.05],tropa:[128,58,.18,.32],tambor:[136,39,.38,.14],
 trombeta:[294,440,.78,.02,5],aco:[1700,1150,.39,.32,37],escudo:[590,260,.32,.44],
 flecha:[1900,450,.23,.65],virote:[1070,220,.19,.52],lanca:[330,112,.3,.89],
 grito:[172,268,.48,.19,19],queda:[132,39,.56,.61],dado:[420,146,.09,.68],
 parar:[260,123,.13,.43],aslan:[104,39,1.4,.27,27],jadis:[2230,610,1.24,.47,14],
 casco:[370,165,.11,.21],onda:[67,85,2.8,.99],madeira:[167,89,.9,.12,10],
 vento:[216,186,1.57,1],balista:[155,41,.45,.44],agua:[358,128,.62,.96],
 sino:[930,929,1.2,.01],afundar:[98,29,1.8,.68,6]
};
let ctx,fx,bgm,canal,timer,tema='menu';
const buffers={},ultimo={};
const partituras={
 menu:[220,330,440,494,523,494,392,330,196,294,392,440,494,392,330,294],
 mapa:[196,247,294,370,392,370,294,247,165,247,330,392,440,392,330,247],
 batalha:[147,220,294,220,147,262,220,165,131,196,262,196,110,165,220,277]
};
function gerar([a,b,d,n,v=0]){
  const buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*d),ctx.sampleRate),arr=buf.getChannelData(0);
  let fase=0,ruido=0;
  for(let i=0;i<arr.length;i++){
    const u=i/arr.length,t=u*d;
    fase+=6.283*(a+(b-a)*u)*(1+(v?.084:0)*Math.sin(t*v*6.283))/ctx.sampleRate;
    ruido+=Math.min(.97,a/1450+.06)*(Math.random()*2-1-ruido);
    const onda=Math.sin(fase)+.37*Math.sin(2.01*fase)+.21*Math.sin(3.04*fase);
    arr[i]=.44*Math.min(1,t/(d>1?.23:.005))*(1-u)**1.6*((1-n)*onda+n*ruido*2);
  }
  return buf;
}
function tocar(buf,dest,delay=0){
  const src=ctx.createBufferSource();src.buffer=buf;src.connect(dest);src.start(ctx.currentTime+delay);
}
export function som(id){
  if(!fx||!buffers[id]||ctx.currentTime-ultimo[id]<.07)return;
  ultimo[id]=ctx.currentTime;
  tocar(buffers[id],fx);
  if(id==='dado'||id==='casco'||id==='tambor'){
    for(const t of id==='dado'?[.11,.21,.29,.36,.42]:[.17])tocar(buffers[id],fx,t);
  }
}
export function trilha(nome){
  const proxima=['mapa','sorteio'].includes(nome)?'mapa':nome==='batalha'?'batalha':'menu';
  if(tema===proxima&&canal)return;
  tema=proxima;
  if(!bgm)return;
  clearInterval(timer);
  const t=ctx.currentTime;
  if(canal)canal.gain.setTargetAtTime(0,t,.25);
  canal=ctx.createGain();canal.connect(bgm);canal.gain.value=0;canal.gain.setTargetAtTime(.35,t,.34);
  let i=0;
  function compasso(){
    if(ctx.state!=='running'||document.hidden)return;
    const notas=partituras[tema];
    tocar(buffers[notas[i]],canal);
    if(i%4===0)tocar(buffers[notas[i]/2],canal);
    if(tema==='batalha'&&i%2===0)tocar(buffers.tambor,canal);
    i=(i+1)%notas.length;
  }
  timer=setInterval(compasso,{menu:490,mapa:660,batalha:252}[tema]);
}
for(const id of ['musica','efeitos']){
  const el=document.getElementById(id);
  try{el.value=localStorage['volume-'+id]??el.value}catch{}
  el.oninput=()=>{
    const bus=id==='musica'?bgm:fx;
    if(bus)bus.gain.setTargetAtTime(+el.value,ctx.currentTime,.025);
    try{localStorage['volume-'+id]=el.value}catch{}
  };
}
document.addEventListener('click',e=>{
  if(!ctx&&window.AudioContext){
    ctx=new AudioContext();fx=ctx.createGain();bgm=ctx.createGain();
    fx.connect(ctx.destination);bgm.connect(ctx.destination);
    for(const id of ['musica','efeitos'])document.getElementById(id).oninput();
    for(const [id,params] of Object.entries(timbres))buffers[id]=gerar(params);
    for(const f of new Set(Object.values(partituras).flat().flatMap(f=>[f,f/2])))buffers[f]=gerar([f,f,1.95,0]);
    trilha(tema);
  }
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  if(e.target.closest('button:not([data-virar])'))som('clique');
},true);
document.addEventListener('tela',e=>trilha(e.detail));
