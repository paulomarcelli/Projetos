// Printable area inside the television glass, in Story pixels.
function edition(model,ch){
 const [paper,ink,pop]=[
 ['#fff9e8','#13245e','#d83531'],['#fff6d4','#49261a','#ba3919'],
 ['#ffe7b8','#132d38','#be451c'],['#fff8e9','#152747','#b7172c']][ch]
 const mono='monospace', bold='bold ',classic='italic bold '
 const songs=s.tracks.filter(([title])=>title.trim())
 const counts=s.counts&&songs.some(([,n])=>n!=='')
 const all=counts&&songs.every(([,n])=>n!=='')
 function rect(x,y,w,h,col=ink){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function txt(v,y,size,font=mono,col=ink,x=400,w=700,a='center',style=bold){
  g.font=style+size+'px '+font;g.textAlign=a;g.fillStyle=col;g.fillText(v,x,y,w)
 }
 function disc(x,y,r,col){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=col;g.fill()}
 function dash(y,x=46,w=708){for(let i=x;i<x+w-10;i+=23)rect(i,y,13,4)}
 function barcode(y,h){
  let bits=Array.from(s.name+periodText()+'Starlet').map(x=>x.codePointAt(0))
  for(let x=115,i=0;x<680;i++){let n=bits[i%bits.length]+i*7,w=3+(n%4)*3;rect(x,y,w,h);x+=w+3+(n%3)*2}
 }
 function list(start,step,f,fg,accent){
  const w=counts?494:610
  songs.forEach(([title,n],i)=>{
   const y=start+i*step
   txt('0'+(i+1),y,40,mono,accent,46,57,'left')
   g.font='bold 46px '+f
   const chars=Array.from(title)
   if(g.measureText(title).width>w*1.22){
    let mid=Math.ceil(chars.length/2)
    let cut=chars.lastIndexOf(' ',mid+4)
    if(cut<mid-5)cut=mid
    ;[chars.slice(0,cut),chars.slice(cut)].forEach((line,k)=>txt(line.join('').trim(),y-24+38*k,34,f,fg,129,w,'left'))
   }else txt(title,y,46,f,fg,129,w,'left')
   if(counts&&n!=='')txt(n+'×',y,40,mono,accent,754,106,'right')
   g.globalAlpha=.32;rect(46,y+step*.34,708,2,fg);g.globalAlpha=1
  })
 }
 g.save();g.translate(140,190)
 if(model===4){
  g.save();g.shadowColor='#0e122b66';g.shadowBlur=32;g.shadowOffsetY=22;g.shadowOffsetX=11
  g.beginPath()
  for(let i=0;i<=80;i++)g.lineTo(i*10,10*(i%2))
  for(let i=80;i>=0;i--)g.lineTo(i*10,1540-10*(i%2))
  g.closePath();g.fillStyle=paper;g.fill();g.restore()
  txt('★   D I S C O S    &    F I T A S   ★',96,30)
  txt('Starlet',236,168,'script',pop)
  txt('RECIBO MUSICAL',302,47)
  dash(340)
  txt('CLIENTE',403,32,mono,ink,46,165,'left')
  txt(s.name||'—',403,39,mono,ink,754,508,'right')
  txt('PERÍODO',463,32,mono,ink,46,165,'left')
  txt(periodText(),463,36,mono,ink,754,512,'right')
  dash(504)
  txt('Nº',565,31,mono,pop,46,60,'left')
  txt(['MÚSICAS','ARTISTAS','ÁLBUNS'][s.kind],565,31,mono,pop,129,460,'left')
  if(counts)txt('VEZES',565,31,mono,pop,754,130,'right')
  list(655,101,mono,ink,ink)
  dash(1124)
  txt(all?'TOTAL DE REPRODUÇÕES':'TOTAL DE ITENS',1206,40,mono,ink,46,535,'left')
  txt(all?songs.reduce((sum,[,n])=>sum+Number(n),0):songs.length,1206,54,mono,pop,754,154,'right')
  barcode(1260,108)
  txt('0 8  1 9 8 6   •   S T E R E O',1412,28)
  txt('OBRIGADO PELA PREFERÊNCIA!',1483,33)
 }else if(model===5){
  g.save();g.beginPath();g.rect(0,0,800,1540)
  for(let x of [0,800]){g.moveTo(x,1142);g.arc(x,1180,38,-Math.PI/2,x? -Math.PI*1.5:Math.PI/2,!!x)}
  g.clip('evenodd')
  rect(0,0,800,1540,paper);rect(0,0,800,370,pop)
  txt('★   A D M I S S Ã O   Ú N I C A   ★',83,30,mono,paper)
  txt('Starlet',255,216,'script',paper)
  txt('F E S T I V A L     •     S T E R E O',330,27,mono,paper)
  txt(chartHeading(),461,50,'editor',ink,400,706,'center',classic)
  txt(periodText(),520,36,'dm')
  rect(46,561,708,6);list(661,104,'editor',ink,pop)
  dash(1180,42,716)
  txt('PISTA   /   01',1281,35,mono,pop,46,310,'left')
  txt(s.name,1292,79,'script',ink,754,360,'right')
  barcode(1342,99);txt('V Á L I D O   P A R A   U M A   P E S S O A',1501,25)
  g.restore()
 }else if(model===6){
  const light=ch===1||ch===3?ink:paper,signal=ch===1||ch===3?pop:'#ffbf56'
  txt('N O   A R     •     E S T É R E O',81,31,mono,light)
  txt('Starlet',313,254,'script',ch===1?'#ffad49':ch===3?paper:ink,402)
  txt('Starlet',305,254,'script',light,394)
  txt('88.5 FM',437,132,'editor',signal,400,690,'center',classic)
  rect(14,502,772,203,ink)
  for(let i=0;i<=60;i++){
   let x=70+11*i
   rect(x,526,3,i%6===0?71:36,paper)
   if(i%12===0)txt(88+i/6,660,35,mono,paper,x,75)
  }
  rect(96,518,7,174,'#ff5135')
  txt(chartHeading(),820,53,'dm',light)
  txt(periodText(),891,43,'editor',light,400,711,'center',classic)
  list(989,104,'dm',light,signal)
  txt(s.name,1535,93,'script',light)
 }else{
  rect(0,0,800,1540,ink)
  for(let i=0;i<6;i++)rect(0,45+23*i,800,21,['#cd3737','#eb6632','#f29637','#ffd36a','#8eccc0','#628aaa'][i])
  txt('Starlet',365,183,'script',paper,300,482)
  txt('VHS',334,82,'dm',paper,649,176,'center',classic)
  rect(37,422,726,247,'#0f141e')
  for(const x of [170,630]){
   disc(x,545,110,'#393b45');disc(x,545,100,'#15191f');disc(x,545,61,paper);disc(x,545,31,ink)
   for(let i=0;i<6;i++)disc(x+48*Math.sin(i*Math.PI/3),545+48*Math.cos(i*Math.PI/3),8,ink)
  }
  for(let i=0;i<=12;i++)rect(304+i*16,533,3,i%3?18:35,paper)
  rect(0,717,800,729,paper)
  txt(chartHeading(),797,43,'dm')
  txt(periodText(),859,39,'editor',pop,400,683,'center',classic)
  rect(46,889,708,4)
  list(971,99,'dm',ink,pop)
  txt('SP   ●   HI-FI',1511,32,mono,paper,48,276,'left')
  txt(s.name,1520,69,'script',paper,750,386,'right')
 }
 g.restore()
}
