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
// Impactos por ressonância, transientes de ar e harmônicos das invocações.
const especiais=new Set(['aco','escudo','lanca','flecha','virote','corte','gelo','jadis','lucia','edmundo','pedro','trombeta','aslan','grito','queda','balista']);
function efeito(id){
 const sr=ctx.sampleRate,magico=['gelo','jadis','lucia','edmundo','pedro','trombeta','aslan'].includes(id);
 const b=ctx.createBuffer(1,Math.ceil(sr*(magico?1.85:.96)),sr),a=b.getChannelData(0);
 function camada(f,end,ini,d,g,ataque=.002,ar=false){
  let fase=0,baixo=0,grave=0;
  for(let j=0,k=Math.round(ini*sr);j<d*sr&&k<a.length;j++,k++){
   const t=j/sr,u=t/d,hz=end+(f-end)*(1-u)**4;
   fase+=2*Math.PI*hz/sr;
   if(ar){baixo+=Math.min(.94,6*hz/sr)*(Math.random()*2-1-baixo);grave+=.039*(baixo-grave)}
   const env=Math.min(1,t/ataque)*(1-u)**(ar?2:3);
   a[k]+=env*g*(ar?(baixo-grave)*2:Math.sin(fase));
  }
 }
 const nota=(f,t,d,g,at)=>camada(f,f,t,d,g,at);
 const ar=(f,end,t,d,g,at)=>camada(f,end,t,d,g,at,true);
 function metal(freq,ganho,tempo){
  freq.forEach((f,k)=>nota(f,k*.001,tempo/(1+k*.28),ganho/(1+.48*k)));
  ar(8400,2000,0,.068,.41);
 }
 switch(id){
  case 'aco':metal([924,1533,2394,3232,4943,6860],.22,.75);camada(330,100,0,.12,.26);ar(6100,1200,.025,.24,.19);break;
  case 'escudo':metal([331,572,837,1533,2790],.22,.52);camada(188,66,0,.35,.55);ar(2450,390,0,.27,.56);nota(208,.021,.22,.23);break;
  case 'lanca':case 'balista':case 'queda':camada(209,id==='queda'?36:80,0,.43,.6);ar(4400,360,0,.44,.6);nota(337,.018,.13,.19);if(id==='lanca')metal([724,1713,2600],.14,.26);break;
  case 'corte':case 'flecha':case 'virote':ar(650,5800,0,.31,.84,.09);ar(4100,410,.075,.24,.52,.033);if(id!=='corte'){camada(id==='flecha'?780:515,168,0,.14,.25);nota(265,0,.18,.25)}break;
  case 'gelo':case 'jadis':case 'lucia':case 'edmundo':case 'pedro':{
   const notas={gelo:[1976,1568,1318],jadis:[1175,1760,2217,1397,880],lucia:[659,988,1318,1661,1976],edmundo:[392,587,784,1175],pedro:[294,440,587,880]}[id];
   ar(750,4700,0,1.28,.23,.27);
   notas.forEach((f,j)=>{const t=j*(id==='gelo'?.054:.12);nota(f,t,1.07,.16,.014);nota(f*2.006,t,.64,.052);nota(f*.998,t+.16,1,.055,.035)});
   if(id==='pedro'||id==='edmundo')metal([641,1251,2050],.14,.52);
   break;
  }
  case 'trombeta':for(const [f,t] of [[294,0],[440,.34]])for(let k=1;k<=6;k++)camada(f*k*.95,f*k,t,t?1.43:.56,.32/k,.091);break;
  case 'grito':case 'aslan':{
   const d=id==='aslan'?1.6:.46;
   ar(560,180,0,d,.66,.064);
   for(let k=1;k<=8;k++)camada(k*(d>1?102:191),k*(d>1?46:99),0,d,.31/k,.04);
   for(let k=0;k<d*sr;k++)a[k]*=.76+.24*Math.sin(k*174/sr);
  }
 }
 for(let j=a.length-1;j>=0;j--){
  const eco=(a[j-Math.round(.049*sr)]||0)*.13+(a[j-Math.round(.097*sr)]||0)*.07;
  a[j]=.79*Math.tanh((a[j]+eco)*1.4);
 }
 return b;
}
function tocar(buf,dest,delay=0){
  const src=ctx.createBufferSource();src.buffer=buf;if(dest===fx)src.playbackRate.value=.97+.06*Math.random();src.connect(dest);src.start(ctx.currentTime+delay);
}
export function som(id){
  if(!fx||ctx.currentTime-ultimo[id]<.07)return;
  if(!buffers[id]&&especiais.has(id))buffers[id]=efeito(id);
  if(!buffers[id])return;
  ultimo[id]=ctx.currentTime;
  tocar(buffers[id],fx);
  if(id==='dado'||id==='casco'||id==='tambor'){
    for(const t of id==='dado'?[.11,.21,.29,.36,.42]:[.17])tocar(buffers[id],fx,t);
  }
}
const abertura=document.getElementById('trilha-abertura');
let tocandoIntro=false;
function iniciarIntro(){
  const ganho=ctx.createGain();
  ganho.gain.value=.56;
  ctx.createMediaElementSource(abertura).connect(ganho).connect(bgm);
  tocandoIntro=true;
  function concluir(){
    if(!tocandoIntro)return;
    tocandoIntro=false;
    ganho.gain.setTargetAtTime(0,ctx.currentTime,.18);
    setTimeout(()=>abertura.pause(),950);
    abertura.removeEventListener('ended',concluir);
    abertura.removeEventListener('error',concluir);
  }
  abertura.addEventListener('ended',concluir);
  abertura.addEventListener('error',concluir);
  abertura.play().catch(concluir);
  return concluir;
}
let sairDaIntro;
export function trilha(nome){
  const proxima=['mapa','sorteio'].includes(nome)?'mapa':nome==='batalha'?'batalha':'menu';
  if(proxima!=='menu')sairDaIntro?.();
  if(tema===proxima&&canal)return;
  tema=proxima;
  if(!bgm)return;
  clearInterval(timer);
  const t=ctx.currentTime;
  if(canal)canal.gain.setTargetAtTime(0,t,.25);
  canal=ctx.createGain();canal.connect(bgm);canal.gain.value=0;canal.gain.setTargetAtTime(.35,t,.34);
  let i=0;
  function compasso(){
    if(tocandoIntro||ctx.state!=='running'||document.hidden)return;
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
    for(const [id,params] of Object.entries(timbres))if(!especiais.has(id))buffers[id]=gerar(params);
    for(const f of new Set(Object.values(partituras).flat().flatMap(f=>[f,f/2])))buffers[f]=gerar([f,f,1.95,0]);
    if(e.target.closest('.abrir'))sairDaIntro=iniciarIntro();
    trilha(tema);
  }
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  if(e.target.closest('button:not([data-virar])'))som('clique');
},true);
document.addEventListener('tela',e=>trilha(e.detail));
