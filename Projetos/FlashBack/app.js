'use strict'
const $=id=>document.getElementById(id),c=$('screen'),g=c.getContext('2d'),tv=new Image(),demo=new Image()
const looks=[['Verão','#d94c23','#ffebbd'],['Disco','#1e37db','#fff8dc'],['Limão','#ffd071','#692e22'],['Fita','#14454d','#ffdea1']]
const msg=t=>$('message').textContent=t,clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>('0'+n).slice(-2)).join(':')
const audio=new Audio(), native=window.FlashBack
let scenes=[],selected=0,look=0,t=0,playing=false,recording=false,epoch=0,active=null,ctx,source,dest,rec,stream,output,cancelled=false,busy=false
const length=()=>Number($('speed').value),duration=()=>4+scenes.length*length()
function canvas(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a}
const grain=canvas(144,256),ng=grain.getContext('2d'),pixels=ng.createImageData(144,256)
for(let i=0;i<pixels.data.length;i+=4){pixels.data.fill(Math.random()*256,i,i+3);pixels.data[i+3]=255}
ng.putImageData(pixels,0,0)
function crop(p,w,h){
 const a=w/h,b=p.w/p.h,W=b>a?p.h*a:p.w,H=b>a?p.h:p.w/a
 return [p.x+(p.w-W)/2,p.y+(p.h-H)/2,W,H]
}
function describe(p){
 const a=canvas(180,135),x=a.getContext('2d')
 x.drawImage(p.media,...crop(p,180,135),0,0,180,135)
 p.thumb=a.toDataURL('image/jpeg',.84)
 const data=x.getImageData(0,0,180,135).data
 let sharp=0,light=0,hist=[]
 for(let i=0;i<data.length;i+=4){
  const v=data[i+1];light+=v
  if(i>=720)sharp+=Math.abs(v-data[i-719])
  if((i/4)%15===0&&Math.floor(i/720)%15===0)hist.push(v)
 }
 p.score=(sharp-Math.abs(light-128*180*135)*.16)/(180*135)
 p.hist=hist;return p
}
function release(p){if(p.video){p.media.pause();p.media.removeAttribute('src');p.media.load()}if(p.url)URL.revokeObjectURL(p.url);p.media.close?.()}
function reset(){
 pause();active=null;scenes.forEach(release)
 const w=demo.width/2,h=demo.height/2
 scenes=['Fim de tarde','Pé na estrada','Sol e mar','Noite no píer'].map((cap,i)=>describe({media:demo,w:w-6,h:h-6,x:i%2*w+3,y:Math.floor(i/2)*h+3,cap,demo:true}))
 $('title').value='Dias de sol';$('date').value='Verão de 1986';$('credits').value='Até a próxima';$('speed').value='2.5';$('vhs').value=40;look=0
 clearMusic();selected=t=0;refresh();msg('Fita de exemplo. Importe suas fotos para começar.')
}
function ready(m,event){
 return new Promise((ok,no)=>{
  const timer=setTimeout(()=>finish(false),10000)
  function finish(v){clearTimeout(timer);m['on'+event]=m.onerror=null;v?ok():no(Error('Arquivo incompatível'))}
  m['on'+event]=()=>finish(true);m.onerror=()=>finish(false)
 })
}
async function read(file){
 const p={video:file.type.startsWith('video/'),date:file.lastModified,x:0,y:0,cap:''}
 try{
  if(p.video){
   const m=p.media=document.createElement('video');m.muted=true;m.playsInline=true;m.preload='auto';m.loop=true
   p.url=URL.createObjectURL(file);const wait=ready(m,'loadeddata');m.src=p.url;await wait
   p.w=m.videoWidth;p.h=m.videoHeight;m.onseeked=()=>{if(active===m&&!playing)draw()}
  }else{
   const img=await createImageBitmap(file),scale=Math.min(1,1600/Math.max(img.width,img.height))
   p.w=Math.round(img.width*scale);p.h=Math.round(img.height*scale)
   p.media=canvas(p.w,p.h);p.media.getContext('2d').drawImage(img,0,0,p.w,p.h);img.close()
  }
  return describe(p)
 }catch{if(p.media)release(p);return null}
}
function period(list){
 const fmt=x=>new Date(x).toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric'})
 const d=list.map(p=>p.date),a=fmt(Math.min(...d)),b=fmt(Math.max(...d))
 return a===b?a:a+' – '+b
}
async function load(files,auto){
 if(!files.length||busy)return
 pause();busy=true;document.querySelector('main').inert=true;$('export').disabled=true
 const first=scenes[0].demo||auto,limit=auto?10:12-(first?0:scenes.length)
 const pool=[];let bad=0
 try{
  if(!limit)return msg('Limite de 12 cenas. Remova uma para incluir outra.')
  for(let i=0;i<files.length;i++){
   if(!auto&&pool.length>=limit)break
   msg('Lendo '+(i+1)+' de '+files.length+'…')
   const p=await read(files[i]);if(!p){bad++;continue}
   if(auto){
    const j=pool.findIndex(q=>q.hist.reduce((a,v,k)=>a+Math.abs(v-p.hist[k]),0)/p.hist.length<13)
    if(j>=0){if(pool[j].score>=p.score){release(p);continue}release(pool.splice(j,1)[0])}
    pool.push(p);pool.sort((a,b)=>b.score-a.score);if(pool.length>limit)release(pool.pop())
   }else pool.push(p)
  }
  if(!pool.length)return msg('Não consegui abrir os arquivos. Tente JPG, PNG ou MP4.')
  if(auto)pool.sort((a,b)=>a.date-b.date)
  if(first){
   if(scenes[0].demo&&$('title').value==='Dias de sol')$('title').value='Minha semana'
   active=null;scenes.forEach(release);scenes=[]
  }
  selected=scenes.length;scenes.push(...pool);$('date').value=period(scenes);t=0;refresh()
  msg(pool.length+' de '+files.length+' arquivos incluídos. '+(bad?bad+' incompatíveis. ':'')+'Confira a data e as legendas.')
 }finally{busy=false;document.querySelector('main').inert=false;$('export').disabled=false}
}
let autoPick=false
for(let id of ['add','auto'])$(id).onclick=()=>{
 autoPick=id==='auto'
 if(autoPick&&!scenes[0].demo&&!confirm('Substituir a sequência pela seleção automática?'))return
 $('files').click()
}
$('files').onchange=e=>{load([...e.target.files],autoPick);e.target.value=''}
function refresh(){
 const list=$('strip');list.replaceChildren()
 scenes.forEach((p,i)=>{
  const b=document.createElement('button');b.style.backgroundImage='url('+p.thumb+')'
  b.innerHTML='<b>'+(p.video?'▶ ':'')+String(i+1).padStart(2,'0')+'</b>';b.ariaLabel='Cena '+(i+1)
  b.setAttribute('aria-pressed',i===selected);b.onclick=()=>select(i);list.append(b)
 })
 const b=list.children[selected];list.scrollLeft=b.offsetLeft-list.children[0].offsetLeft-(list.clientWidth-b.offsetWidth)/2
 $('caption').value=scenes[selected].cap;$('number').textContent='· '+scenes.length
 $('left').disabled=!selected;$('right').disabled=selected===scenes.length-1;$('remove').disabled=scenes.length===1
 ;[...$('looks').children].forEach((b,i)=>b.setAttribute('aria-pressed',look===i))
 $('seek').max=duration();$('total').value=clock(duration());draw()
}
function select(i){pause();selected=i;t=2+i*length()+.38;refresh()}
for(let [id,d] of [['left',-1],['right',1]])$(id).onclick=()=>{scenes.splice(selected+d,0,scenes.splice(selected,1)[0]);select(selected+d)}
$('remove').onclick=()=>{pause();active=null;release(scenes.splice(selected,1)[0]);select(Math.min(selected,scenes.length-1))}
$('reset').onclick=()=>{if(confirm('Recomeçar com a fita de exemplo?'))reset()}
$('caption').oninput=e=>{scenes[selected].cap=e.target.value;pause();t=2+(selected+.5)*length();draw()}
for(let id of ['title','date','credits','speed','vhs'])$(id).oninput=()=>{pause();if(id!=='vhs')t=id==='credits'?duration()-1:0;refresh()}
looks.forEach(([name,color],i)=>{let b=document.createElement('button');b.innerHTML='<i style="background:'+color+'"></i>'+name;b.onclick=()=>{look=i;refresh()};$('looks').append(b)})
const horizontal=new Image()
let wide=false
function format(next){
 if(recording||busy||wide===next)return
 wide=next
 c.width=wide?1440:720;c.height=wide?1080:1280
 c.classList.toggle('wide',wide)
 c.setAttribute('aria-label',wide?'Prévia do vídeo horizontal':'Prévia do vídeo vertical')
 $('portrait').setAttribute('aria-pressed',!wide)
 $('landscape').setAttribute('aria-pressed',wide)
 $('ratio').textContent=(wide?'4:3':'9:16')+'  /  VHS'
 draw()
}
$('portrait').onclick=()=>format(false)
$('landscape').onclick=()=>format(true)
function draw(){
 if(!scenes.length)return
 const intro=t<2,end=t>=duration()-2,index=Math.min(scenes.length-1,Math.max(0,Math.floor((t-2)/length())))
 const p=scenes[index],local=intro?t:end?t-duration()+2:t-2-length()*index
 const [,base,fg]=looks[look],v=$('vhs').value/100
 const current=p.video&&!intro&&!end?p.media:null
 if(active!==current){if(active){active.pause();active.currentTime=0}active=current;if(active&&local>.1)active.currentTime=local%active.duration}
 if(current){if(playing&&current.paused)current.play().catch(()=>{});if(!playing&&!current.seeking&&Math.abs(current.currentTime-local%current.duration)>.06)current.currentTime=local%current.duration}
 const W=wide?960:720,H=wide?720:1280
 g.setTransform(c.width/W,0,0,c.height/H,0,0)
 function rect(color,x=0,y=0,w=W,h=H){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function text(str,y,font,col=fg,width=wide?725:528){
  g.textAlign='center';g.font=font;g.fillStyle='#301712b3';g.fillText(str,W/2+5,y+5,width);g.fillStyle=col;g.fillText(str,W/2,y,width)
 }
 rect(base)
 const m=p.media
 if(!p.video||m.readyState>=2){
  const [x,y,w,h]=crop(p,W,H)
  g.drawImage(m,x,y,w,h,0,0,W,H)
  if(wide&&!intro&&!end&&(p.w/p.h<.92||p.w/p.h>1.75)){
   rect('#150f19bf')
   const ratio=Math.min(838/p.w,608/p.h)
   const dw=p.w*ratio,dh=p.h*ratio
   g.drawImage(m,p.x,p.y,p.w,p.h,(W-dw)/2,(H-dh)/2,dw,dh)
  }else if(!wide&&!intro&&!end&&p.w/p.h>.85){
   rect('#150f19bf')
   const height=640*p.h/p.w
   g.drawImage(m,p.x,p.y,p.w,p.h,40,640-height/2,640,height)
  }
 }
 g.globalAlpha=end?.86:intro?.24:.11;rect(base);g.globalAlpha=1
 const shade=g.createLinearGradient(0,0,0,H);shade.addColorStop(0,'#130a2177');shade.addColorStop(.44,'#190a1400');shade.addColorStop(1,'#120a1acd');rect(shade)
 if(intro){
  text('•   F I T A   D E   M E M Ó R I A S   •',wide?181:398,'bold 23px dm','#fff5d8')
  text($('title').value,wide?396:664,'bold 158px hand','#fff4d4',wide?740:566)
  rect('#fff2c9',W/2-150,wide?430:709,300,2)
  text($('date').value,wide?500:786,'italic bold 38px book','#fff5db')
 }else if(end){
  text('✦',wide?200:472,'65px serif');text($('credits').value,wide?392:677,'bold 134px hand')
  text($('date').value,wide?466:763,'bold 31px dm');text('F L A S H B A C K',wide?565:1037,'bold 22px dm')
 }else{
  text(p.cap,wide?547:1034,'italic bold 53px book','#fff8df')
  text('▶  PLAY    '+String(index+1).padStart(2,'0')+' / '+String(scenes.length).padStart(2,'0')+'     '+clock(t),wide?607:1131,'bold 24px monospace','#fff7d7')
 }
 if(local<.19&&t>1){g.globalAlpha=(1-local/.19)*.87;rect('#89d5f3');rect('#fffddf',0,local*H/.19,W,45);g.globalAlpha=1}
 if(v){g.globalAlpha=.23*v;g.drawImage(grain,0,-(Math.floor(t*24)%7)*8,W,H+70);g.globalAlpha=.22*v;for(let i=0;i<H;i+=5)rect('#120c24',0,i,W,2);g.globalAlpha=1}
 if(end&&local>1.6){g.globalAlpha=Math.min(1,(local-1.6)/.4);rect('#140f16');g.globalAlpha=1}
 g.drawImage(wide?horizontal:tv,0,0,W,H)
 $('time').value=clock(t);$('seek').value=t
}
function clearMusic(){
 audio.pause();if(audio.src)URL.revokeObjectURL(audio.src)
 audio.removeAttribute('src');$('track').textContent='♫  Adicionar música';$('mute').hidden=$('trim').hidden=true
}
$('track').onclick=()=>$('sound').click()
$('mute').onclick=()=>{pause();clearMusic()}
$('sound').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 pause();clearMusic();e.target.value=''
 const wait=ready(audio,'loadedmetadata');audio.src=URL.createObjectURL(f)
 try{
  await wait
  $('track').textContent='♫  '+f.name;$('mute').hidden=$('trim').hidden=false
  $('start').value=0;$('start').max=Math.max(0,audio.duration-1);$('offset').value='00:00'
 }catch{clearMusic();msg('Não foi possível ler a música. Tente MP3 ou WAV.')}
}
$('start').oninput=()=>{pause();t=0;$('offset').value=clock(+$('start').value);draw()}
let raf
function pause(){
 playing=false;cancelAnimationFrame(raf);audio.pause();active?.pause();$('play').textContent='▶';$('play').ariaLabel='Reproduzir'
}
function tick(){
 if(!playing)return
 t=Math.min(duration(),(performance.now()-epoch)/1000);draw()
 if(recording)$('bar').value=t/duration()
 if(t>=duration()){pause();if(recording)stop(false);return}
 raf=requestAnimationFrame(tick)
}
function play(){
 if(t>=duration())t=0
 if(audio.src&&audio.readyState>=1){
  audio.currentTime=(+$('start').value+t)%audio.duration;audio.loop=true
  audio.play().catch(()=>{if(recording)stop(true);msg('Falha ao tocar a música. Escolha outro arquivo.')})
 }
 playing=true;epoch=performance.now()-t*1000;$('play').textContent='Ⅱ';$('play').ariaLabel='Pausar';tick()
}
$('screen').onclick=$('play').onclick=()=>playing?pause():play()
$('seek').oninput=e=>{pause();t=+e.target.value;draw()}
function stop(abort){
 pause();cancelled=abort
 if(rec&&rec.state!=='inactive')rec.stop()
}
$('cancel').onclick=()=>stop(true)
$('progress').oncancel=e=>{e.preventDefault();stop(true)}
document.onvisibilitychange=()=>{if(document.hidden&&playing){if(recording){stop(true);msg('Gravação interrompida. Mantenha o app aberto.')}else pause()}}
function finish(){
 recording=false;stream?.getVideoTracks().forEach(tr=>tr.stop());$('progress').close()
}
$('export').onclick=async()=>{
 if(recording||!scenes.length)return
 pause();t=0;draw();cancelled=false;recording=true;output=null
 $('bar').value=0;$('progress').showModal()
 try{
  stream=c.captureStream(30)
  if(audio.src){
   if(!ctx){
    ctx=new AudioContext();source=ctx.createMediaElementSource(audio)
    dest=ctx.createMediaStreamDestination();source.connect(dest);source.connect(ctx.destination)
   }
   await ctx.resume();stream.addTrack(dest.stream.getAudioTracks()[0])
  }
  const type=[(wide?'video/mp4;codecs=avc1.42E028':'video/mp4;codecs=avc1.42E01F')+(audio.src?',mp4a.40.2':''),'video/mp4','video/webm;codecs=vp8'+(audio.src?',opus':''),'video/webm'].find(v=>MediaRecorder.isTypeSupported(v))
  if(!type)throw Error()
  const chunks=[]
  rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:wide?8500000:5500000})
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  rec.onerror=()=>{stop(true);finish();msg('O aparelho não conseguiu gravar o vídeo.')}
  rec.onstop=()=>{
   finish()
   if(cancelled||!chunks.length)return
   const ext=type.includes('mp4')?'mp4':'webm'
   output=new File(chunks,'FlashBack-'+Date.now()+'.'+ext,{type:'video/'+ext})
   $('share').hidden=!native&&!navigator.canShare?.({files:[output]})
   $('result').textContent=c.width+' × '+c.height+'  ·  '+ext.toUpperCase()+'  ·  '+(output.size/1048576).toFixed(1)+' MB'
   $('done').showModal()
  }
  rec.start();play()
 }catch{finish();msg('Gravação indisponível. Use o Chrome ou WebView atualizado.')}
}
async function save(share){
 if(native){
  try{
   native.begin(output.type)
   for(let n=0;n<output.size;n+=49152){
    const bytes=new Uint8Array(await output.slice(n,n+49152).arrayBuffer())
    native.append(btoa(String.fromCharCode(...bytes)))
   }
   native.complete(share)
  }catch{msg('Falha ao salvar o vídeo.');$('done').close()}
 }else if(share){try{await navigator.share({files:[output]})}catch{}}
 else{
  const link=document.createElement('a');link.download=output.name;link.href=URL.createObjectURL(output);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }
}
$('download').onclick=()=>save(false);$('share').onclick=()=>save(true);$('close').onclick=()=>$('done').close()
horizontal.src='horizontal.png';tv.src='tv.png';demo.src='verao.jpg'
document.querySelector('main').inert=true
$('export').disabled=true
msg('Carregando a fita…')
async function iniciar(){
 try{
  await Promise.all([horizontal.decode(),tv.decode(),demo.decode()])
  reset()
  document.querySelector('main').inert=false
  $('export').disabled=false
  const fonts=document.fonts
  if(fonts)Promise.allSettled(['dm','hand','book'].map(f=>fonts.load('42px '+f))).then(()=>{if(!playing)draw()})
 }catch{
  msg('Não consegui carregar a fita. Confira a conexão e tente novamente.')
  const retry=document.createElement('button')
  retry.textContent='Recarregar editor'
  retry.onclick=()=>location.reload()
  document.querySelector('main').inert=false
  document.querySelector('main').replaceChildren($('message'),retry)
 }
}
iniciar()
function weeklyUI(){
 const enabled=native.configured(),n=native.count()
 $('weekly').hidden=false
 $('weeklyStatus').textContent=enabled?n+' arquivos encontrados.':'Desativada'
 $('folder').hidden=enabled
 $('weekLoad').hidden=!enabled||!n
 $('forget').hidden=$('refresh').hidden=!enabled
}
if(native){
 weeklyUI()
 $('folder').onclick=()=>native.folder()
 $('weekLoad').onclick=()=>{
  if(!scenes[0].demo&&!confirm('Substituir a sequência pelos destaques da semana?'))return
  autoPick=true;native.useWeekly();$('files').click()
 }
 $('refresh').onclick=()=>native.refresh()
 $('forget').onclick=()=>{native.forget();weeklyUI()}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)weeklyUI()})
}
