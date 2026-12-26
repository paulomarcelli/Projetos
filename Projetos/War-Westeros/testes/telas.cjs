// Mede as telas em oito tamanhos. Uso: node build.mjs && NODE_PATH=$(npm root -g) node testes/telas.cjs
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert')
const raiz=path.join(__dirname,'../dist/client'),tipo={html:'text/html',webp:'image/webp',png:'image/png',mp3:'audio/mpeg'}
const srv=http.createServer((q,r)=>fs.readFile(path.join(raiz,q.url.split('?')[0].replace(/\/$/,'/index.html')),(e,d)=>{r.writeHead(e?404:200,{'content-type':tipo[q.url.split('.').pop()]||'text/html'});r.end(d)}))
const tamanhos=[[1280,720],[1920,1080],[390,844,1],[360,640,1],[844,390,1],[667,375,1],[820,1180,1],[1180,820,1]]
// Botão fora da tela, rolagem lateral ou janela que não cabe.
const defeitos=()=>{
 const f=[],alvo=document.querySelector('dialog[open]')||document.querySelector('#portal:not([hidden])')||document.body
 if(document.documentElement.scrollWidth>innerWidth+1)f.push('rola para o lado')
 for(const b of alvo.querySelectorAll('button,select')){const r=b.getBoundingClientRect();if(r.width&&!b.closest('.fan')&&(r.left<-1||r.right>innerWidth+1))f.push('fora: '+b.textContent)}
 if(alvo.tagName==='DIALOG'&&alvo.scrollHeight>alvo.clientHeight+3)f.push('janela rola: '+alvo.id)
 return f
}
srv.listen(0,async()=>{
 const b=await chromium.launch()
 try{await Promise.all(tamanhos.map(async([w,h,toque])=>{
  const p=await(await b.newContext({viewport:{width:w,height:h},isMobile:!!toque,hasTouch:!!toque})).newPage(),erros=[]
  p.on('pageerror',e=>erros.push(e.message))
  const ok=async nome=>{await p.waitForTimeout(250);assert.deepEqual([...await p.evaluate(defeitos),...erros],[],w+'x'+h+' '+nome)}
  await p.goto('http://127.0.0.1:'+srv.address().port+'/')
  await p.click('[data-ir=menu]');await p.click('[data-ir=ajuda]');await ok('como jogar');await p.click('[data-ir=menu]')
  await p.click('[data-ir=preparo]');await p.selectOption('#bots','0');await ok('preparo');await p.click('#jogarLocal');await ok('mesa')
  // Peças e nomes não se cobrem em nenhum território.
  assert.deepEqual(await p.evaluate(()=>{const c=[...document.querySelectorAll('.peca rect,.nomeTerra')].map((e,i)=>{const {left,right,top,bottom,width}=e.getBoundingClientRect();return {i,n:e.textContent||'peça '+i,l:left-(e.matches('rect')?width*.47:0),right,top,bottom,width}}).filter(r=>r.width),mau=[]
   c.forEach((r,i)=>c.slice(0,i).forEach(s=>{const x=Math.min(r.right,s.right)-Math.max(r.l,s.l),y=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);if(x>4&&y>4)mau.push(r.n+' / '+s.n+' '+Math.round(x)+'x'+Math.round(y))}));return mau}),[],w+'x'+h+' mapa')
  await p.evaluate(()=>els[aliados(active())[0]].dispatchEvent(new MouseEvent('click',{bubbles:true})))
  await p.click('#todas');assert.equal(await p.evaluate(()=>online.pool),0)
  await p.evaluate(()=>{sortearEv();exibirEv(false)});await ok('evento');await p.evaluate(()=>$('evDialog').close())
  // Cada casa luta com o próprio soldado, parado até a rolagem, e o derrotado não volta.
  assert(await p.evaluate(()=>casas.every((c,h)=>$('esq').options[soldado(h)].text===c[0])))
  await p.evaluate(()=>{const s=online,[a,d]=s.order;s.missoes=casas.map(()=>['Missão',0,1,2,3,4,5,6,7,8,9]);s.exercitos.forEach((e,i)=>{e.casa=i%2?a:d;e.tropas=1});const j=[...vizinhos[8]][0];s.exercitos[8]={casa:a,tropas:9};s.exercitos[j]={casa:d,tropas:1};s.pool=0;s.moved=false;renderNet();for(const i of [8,j])els[i].dispatchEvent(new MouseEvent('click',{bubbles:true}))})
  await p.waitForSelector('#arena[open]');await ok('batalha');await p.evaluate(()=>{const r=Math.random;let n=0;Math.random=()=>n++<3?.99:0;$('rolarTerra').click();Math.random=r})
  await p.waitForSelector('#ocupacao button',{timeout:15000});await ok('fim da batalha')
  assert.equal(await p.evaluate(()=>$('arena').dataset.queda),'1')
  await p.click('#ocupacao button');await p.evaluate(()=>{online.souls[active()]=2;renderNet();$('lojaBtn').click()});await ok('estaleiro');await p.evaluate(()=>$('compra').close());await p.evaluate(()=>{online.winner=active();celebrar()});await ok('vitória')
  console.log(w+'x'+h+' OK')
 }))}catch(e){console.error(e.message);process.exitCode=1}finally{await b.close();srv.close()}
})
