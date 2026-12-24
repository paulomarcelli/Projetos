const $=id=>document.getElementById(id),c=$('poster'),g=c.getContext('2d'),pic=new Image(),native=window.Starlet
let s={model:0,month:false,dates:['14 a 20 de dezembro','Dezembro'],name:'Paulo',kind:0,counts:true,grain:35,tracks:['Una Noche Más','Stitches','Somewhere I Belong','Accidentally in Love','Más linda - En vivo'].map((x,i)=>[x,[6,6,5,4,4][i]])}
const blank=()=>Array.from({length:5},()=>['',''])
const noise=document.createElement('canvas');noise.width=noise.height=200
const ng=noise.getContext('2d'),pixels=ng.createImageData(200,200)
for(let i=0;i<pixels.data.length;i+=4){pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=Math.random()*255;pixels.data[i+3]=255}ng.putImageData(pixels,0,0)
const frame=new Image()
const channels=[
 ['Disco','#1E37F6','#F8F8F9','#0c1964','#84DAFF'],
 ['Limão','#FDE9B2','#422817','#C4A45D','#8D6136'],
 ['Fita','#304A55','#F1E8B0','#212017','#B1D7E8'],
 ['Original','#B5C8E3','#142543','#F8F8F9','#BC463C']
]
let swap
const spotifyRanges={
 short_term:['4 semanas','últimas 4 semanas'],
 medium_term:['6 meses','últimos 6 meses'],
 long_term:['1 ano','último ano']
}
function rangeKey(key){return Object.hasOwn(spotifyRanges,key)?key:'short_term'}
function rangeLabel(){return spotifyRanges[rangeKey(s.spotifyRange)]}
function periodText(){return s.spotify?'Spotify · '+rangeLabel()[1]:s.dates[+s.month]}
function leaveSpotify(){
 if(s.spotify)$('info').textContent='Período manual. Confira as datas e o ranking antes de exportar.'
 s.spotify=false
}
function chartHeading(){
 if(s.spotify)return ['MINHAS MÚSICAS','MEUS ARTISTAS','MEUS ÁLBUNS'][s.kind]
 return s.kind?['','ARTISTAS','ÁLBUNS'][s.kind]+(s.month?' DO MÊS':' DA SEMANA'):(s.month?'MEU MÊS':'MINHA SEMANA')+' EM MÚSICA'
}
function draw(){
 const ch=s.channel??0
 if(ch===3&&s.model<4)return original()
 const [,bg,ink,shadow,accent]=channels[ch]
 const strength=Number(s.grain)/100
 g.save()
 g.fillStyle=ch===3?"#91b4d4":bg;g.fillRect(0,0,1080,1920)
 if(ch===2){
  const grad=g.createLinearGradient(0,140,0,1760)
  grad.addColorStop(0,'#193744');grad.addColorStop(.38,'#497280');grad.addColorStop(.8,bg);grad.addColorStop(1,'#212017')
  g.fillStyle=grad;g.fillRect(0,0,1080,1920)
 }
 function type(text,x,y,width,font,color=ink,align='center',offset=0){
  g.save();g.font=font;g.textAlign=align
  if(offset){g.fillStyle=shadow;g.fillText(text,x+offset,y+offset,width)}
  g.fillStyle=color;g.fillText(text,x,y,width);g.restore()
 }
 function rule(y,alpha=.55){
  g.globalAlpha=alpha;g.fillStyle=ink;g.fillRect(164,y,738,2);g.globalAlpha=1
 }
 if(s.model>=4)edition(s.model,ch)
 else {
 const heading=chartHeading()
 type(heading,533,259,720,'bold 37px dm',ink,'center',3)
 rule(290)
 type('Starlet',510,488,740,'bold 259px script',ink,'center',9)
 type(periodText(),533,573,720,'italic 52px editor',ink,'center',4)
 const sx=s.model%2*627,sy=Math.floor(s.model/2)*627
 g.save();g.shadowColor=ch===1?'#78501c88':'#08112699';g.shadowBlur=25;g.shadowOffsetY=22;g.shadowOffsetX=12
 g.drawImage(pic,sx,sy,627,627,303,591,460,460);g.restore()
 type(s.name,533,1092,700,'bold 79px script',ink,'center',4)
 rule(1115)
 const songs=s.tracks.filter(([title])=>title.trim())
 const width=s.counts?523:635
 songs.forEach(([title,count],i)=>{
  const y=1181+94*i
  type('0'+(i+1),165,y,67,'italic bold 49px editor',accent,'left',3)
  g.font='bold 49px editor'
  if(g.measureText(title).width>width*1.22){
   let mid=Math.ceil(title.length/2),cut=title.lastIndexOf(' ',mid+4)
   if(cut<mid-6)cut=mid
   type(title.slice(0,cut),258,y-28,width,'bold 35px dm',ink,'left',2)
   type(title.slice(cut).trim(),258,y+10,width,'bold 35px dm',ink,'left',2)
  }else type(title,258,y,width,g.font,ink,'left',3)
  if(s.counts&&count!=='')type(count+'×',900,y,102,'bold 44px dm',accent,'right',3)
  rule(y+27,.36)
 })
 type('✦    S T A R L E T     •     S T E R E O    ✦',533,1684,710,'bold 27px dm',ink)
 }
 if(strength){
  g.save()
  g.globalAlpha=.14*strength;g.filter='blur(5px)';g.drawImage(c,8,0)
  g.filter='none';g.globalAlpha=.18*strength;g.fillStyle=g.createPattern(noise,'repeat');g.fillRect(0,0,1080,1920)
  g.globalAlpha=.046*strength;g.fillStyle='#081629'
  for(let y=0;y<1920;y+=4.5)g.fillRect(0,y,1080,1.5)
  g.restore()
 }
 const shade=g.createRadialGradient(540,942,260,540,942,1040)
 shade.addColorStop(0,'#0f152400');shade.addColorStop(.72,'#0f152414');shade.addColorStop(1,'#0f152479')
 g.fillStyle=shade;g.fillRect(0,0,1080,1920)
 g.restore();if(ch!==3)g.drawImage(frame,0,0)
}
function tune(index){
 swap?.cancel()
 s.channel=index;sync();change()
 if(index===3||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const flash=$('flash')
 swap=flash.animate([
  {backgroundColor:'#465158',opacity:1,offset:0},
  {backgroundColor:'#0342FB',opacity:1,offset:.18},
  {backgroundColor:'#015FFF',opacity:1,offset:.45},
  {backgroundColor:'#98EBFE',opacity:.66,offset:.54},
  {backgroundColor:'#72CDE2',opacity:.13,offset:.67},
  {backgroundColor:'#7F9FAC',opacity:0,offset:1}
 ],{duration:340,easing:'linear'})
}

function original(){
 const blue='#101f42',red='#be1524'
 const bg=g.createLinearGradient(0,0,1080,1920);bg.addColorStop(0,'#b3cde8');bg.addColorStop(.55,'#d1e5f3');bg.addColorStop(1,'#a6c6e5');g.fillStyle=bg;g.fillRect(0,0,1080,1920)
 function line(t,x,y,w,font,color=blue,align='center'){g.font=font;g.fillStyle=color;g.textAlign=align;g.fillText(t,x,y,w)}
 line('Starlet',524,336,975,'bold 355px script',red)
 g.beginPath();g.moveTo(240,348);g.bezierCurveTo(550,375,875,251,967,307);g.bezierCurveTo(886,270,600,394,240,348);g.fill()
 const period=s.month?'MÊS':'SEMANA'
 line(chartHeading(),540,432,935,'bold 54px editor')
 line(periodText(),540,500,940,'italic 49px editor')
 g.save();g.shadowColor='#0d1d4c66';g.shadowBlur=27;g.shadowOffsetY=24
 g.drawImage(pic,s.model%2*627,Math.floor(s.model/2)*627,627,627,210,515,660,660);g.restore()
 line(s.name,540,1230,860,'bold 86px script')
 s.tracks.forEach(([song,count],i)=>{
 const y=1340+109*i
 if(!song)return
 line('0'+(i+1),65,y,85,'italic bold 57px editor',red,'left')
 const w=s.counts?695:830
 g.font='bold 55px editor'
 if(g.measureText(song).width>w*1.32){
 let mid=Math.round(song.length/2),cut=song.lastIndexOf(' ',mid+5);if(cut<mid-9)cut=mid
 line(song.slice(0,cut),182,y-32,w,'bold 39px editor',blue,'left')
 line(song.slice(cut).trim(),182,y+12,w,'bold 39px editor',blue,'left')
 }else line(song,182,y,w,'bold 55px editor',blue,'left')
 if(s.counts&&count!=='')line(count+'×',1015,y,128,'italic bold 54px editor',red,'right')
 if(i<4){g.fillStyle='#14254377';g.fillRect(65,y+31,950,2)}
 })
 g.globalAlpha=s.grain/720;g.fillStyle=g.createPattern(noise,'repeat');g.fillRect(0,0,1080,1920)
 g.globalAlpha=s.grain/1900;g.fillStyle='#17285a';for(let i=0;i<1920;i+=5)g.fillRect(0,i,1080,1);g.globalAlpha=1
}
let timer
function change(){draw();clearTimeout(timer);timer=setTimeout(async()=>{try{
 if(native)localStorage.setItem('draft',JSON.stringify(s))
 else if(!(await fetch('/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(s)})).ok)throw Error()
 $('saved').textContent='Rascunho salvo neste dispositivo.'
 }catch{$('saved').textContent='Não foi possível salvar o rascunho.'}},350)}
function sync(){
 $('month').textContent=s.spotify?rangeLabel()[0]:'Mensal'
 if(s.spotify)$('info').textContent='Ranking do Spotify de aproximadamente '+rangeLabel()[0]+', sem contagens.'
 const channel=s.channel??0
 document.body.dataset.channel=channel
 $('signal').textContent=$('types').children[s.model].textContent.toUpperCase()+'  /  '+channels[channel][0].toUpperCase()
 ;[...$('channels').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===channel))
 $('name').value=s.name;$('date').value=periodText();$('kind').selectedIndex=s.kind;$('counts').checked=s.counts;$('grain').value=s.grain
 ;[...$('types').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===s.model))
 ;[$('week'),$('month')].forEach((el,i)=>el.setAttribute('aria-pressed',i===+s.month))
 $('list').replaceChildren()
 s.tracks.forEach(([song,count],i)=>{
 const row=document.createElement('div');row.className='row'
 row.innerHTML='<b>0'+(i+1)+'</b><input maxlength="64" aria-label="Título '+(i+1)+'"><input type="number" min="0" max="999999" aria-label="Reproduções '+(i+1)+'">'
 const [a,b]=row.querySelectorAll('input');a.value=song;b.value=count;b.disabled=!s.counts
 a.oninput=()=>{s.tracks[i][0]=a.value;change()};b.oninput=()=>{s.tracks[i][1]=b.value===''?'':Math.min(999999,Math.max(0,Math.floor(+b.value)));change()}
 $('list').append(row)
 });draw()
}
async function init(){
 frame.src='tv.png';pic.src='media.png';await Promise.all([frame.decode(),pic.decode(),...['script','editor','dm'].map(f=>document.fonts.load('40px '+f))])
 try{let old=native?JSON.parse(localStorage.getItem('draft')):await (await fetch('/draft')).json();if(old?.tracks?.length===5)s=old}catch{}
 channels.forEach(([label,bg],i)=>{
  const b=document.createElement('button')
  b.textContent=label;b.style.setProperty('--chip',bg);b.onclick=()=>tune(i)
  $('channels').append(b)
 })
 const selected=s.model
 ;['Vinil','Cassete','Walkman','CD','Recibo','Ingresso','Rádio FM','VHS'].forEach((title,i)=>{
  const b=document.createElement('button'),thumb=document.createElement('canvas')
  thumb.width=126;thumb.height=224
  s.model=i;draw();thumb.getContext('2d').drawImage(c,0,0,126,224)
  b.append(thumb,title);b.onclick=()=>{s.model=i;sync();change()};$('types').append(b)
 })
 s.model=selected
 const strip=$('types'),active=strip.children[selected]
 if(active)strip.scrollLeft=active.offsetLeft-strip.children[0].offsetLeft-(strip.clientWidth-active.offsetWidth)/2
 sync()
}
$('week').onclick=$('month').onclick=e=>{leaveSpotify();s.month=e.target.id==='month';sync();change()}
$('date').oninput=e=>{leaveSpotify();$('month').textContent='Mensal';s.dates[+s.month]=e.target.value;change()}
for(const id of ['grain','name'])$(id).oninput=e=>{s[id]=e.target.value;change()}
$('counts').onchange=e=>{s.counts=e.target.checked;sync();change()}
$('kind').onchange=e=>{s.kind=e.target.selectedIndex;change()}
$('clear').onclick=()=>{if(confirm('Limpar o ranking atual?')){leaveSpotify();s.tracks=blank();sync();change()}}
function exportar(share){
 if(!s.tracks.some(x=>x[0].trim()))return alert('Preencha pelo menos um título.')
 draw()
 if(native)return native.save(c.toDataURL().split(',')[1],share)
 c.toBlob(async blob=>{
 const file=new File([blob],'Starlet.png',{type:'image/png'})
 if(share&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 })
}
$('save').onclick=()=>exportar(false);$('share').onclick=()=>exportar(true)
if(!native)setInterval(()=>fetch('/draft').catch(()=>{}),120000)
if(!native&&!navigator.share)$('share').textContent='Salvar para o Instagram'
$('print').onclick=()=>{$('spotify').close();$('file').click()}
function parse(text){
 let title=[],rows=[]
 for(let l of text.split('\n')){
 l=l.trim().replace(/\|/g,'I')
 if(!/^\d+\s*(?:repro|vezes|plays)/i.test(l))l=l.replace(/^[1-5][.)]?\s+/,'')
 if(!l||/ouvidas|estat.sticas|mais tocad|de dez\.|spotif/i.test(l))continue
 let m=l.match(/(\d+)\s*(?:repro|vezes|plays)/i)
 if(m){if(m.index>1)title.push(l.slice(0,m.index));rows.push(title.join(' ').trim()+' | '+m[1]);title=[]}
 else if(!/^\d$/.test(l))title.push(l)
 }
 return rows.slice(0,5).join('\n')
}
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 const info=$('info');$('print').disabled=true;let worker
 try{
 info.textContent='Lendo a imagem neste dispositivo…'
 const bitmap=await createImageBitmap(f),tmp=document.createElement('canvas')
 tmp.width=Math.min(1500,bitmap.width*2);tmp.height=Math.min(3200,tmp.width*bitmap.height/bitmap.width)
 let ctx=tmp.getContext('2d');ctx.drawImage(bitmap,0,0,tmp.width,tmp.height);bitmap.close()
 const data=ctx.getImageData(0,0,tmp.width,tmp.height),d=data.data
 let avg=0;for(let i=0;i<d.length;i+=64)avg+=d[i+1]
 const dark=avg*16/(tmp.width*tmp.height)<128
 for(let i=0;i<d.length;i+=4){const v=d[i+1];d[i]=d[i+1]=d[i+2]=((dark?255-v:v)-100)*2+100}ctx.putImageData(data,0,0)
 const root=location.origin+'/'
 worker=await Tesseract.createWorker('por',1,{workerPath:root+'worker.min.js',corePath:root+'tesseract-core-lstm.wasm.js',langPath:location.origin,gzip:false,workerBlobURL:false,cacheMethod:'none'})
 await worker.setParameters({tessedit_pageseg_mode:'6'})
 const {data:{text}}=await worker.recognize(tmp)
 $('raw').textContent=text;$('text').value=parse(text)||text.trim();$('error').textContent='';$('review').showModal();info.textContent='Confira os títulos, o período e as contagens antes de exportar.'
 }catch(err){console.error(err);info.textContent='Não consegui ler o print. Tente recortar apenas o ranking ou digite os dados.'}
 finally{worker?.terminate();$('print').disabled=false;e.target.value=''}
}
$('cancel').onclick=()=>$('review').close()
$('apply').onclick=()=>{
 const rows=$('text').value.trim().split('\n').filter(x=>x.trim())
 if(!rows.length||rows.length>5||rows.some(x=>!/^([^|]+)(\|\s*\d{1,6}\s*)?$/.test(x)))return $('error').textContent='Use até cinco linhas no formato Título | 6.'
 let items=blank();rows.forEach((l,i)=>{let [a,b='']=l.split('|');items[i]=[a.trim().slice(0,64),b.trim()]})
 leaveSpotify();s.tracks=items;$('review').close();sync();change()
}
window.studioReady=init()
