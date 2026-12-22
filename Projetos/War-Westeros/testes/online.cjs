// node testes/online.cjs [pasta das capturas]  (Playwright + Chromium). Seis pessoas em navegadores separados.
const {chromium}=require('playwright'),{spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
const raiz=path.resolve(__dirname,'..'),fotos=process.argv[2]
if(fotos)fs.mkdirSync(fotos,{recursive:true})
;(async()=>{
 const dados=fs.mkdtempSync(path.join(os.tmpdir(),'westeros-'))
 const subir=porta=>new Promise((ok,erro)=>{
  const p=spawn(process.execPath,['--no-warnings','servidor.mjs'],{cwd:raiz,env:{...process.env,PORT:porta,WAR_DADOS:dados}})
  p.stderr.on('data',d=>console.log('servidor:',String(d)));p.on('exit',c=>c&&erro(Error('servidor saiu '+c)))
  p.stdout.on('data',d=>ok({p,url:String(d).match(/http\S+/)[0]+'/'}))
 })
 let {p:srv,url}=await subir(0)
 const b=await chromium.launch(),erros=[]
 try{
 const pessoa=async(i,w=1280,h=800)=>{
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<900}),p=await c.newPage()
  p.setDefaultTimeout(12000);p.on('pageerror',e=>erros.push(i+' '+e.message));p.nome='Pessoa '+(i+1);return p
 }
 const foto=(p,n)=>fotos&&p.screenshot({path:path.join(fotos,n+'.png')})
 const ps=await Promise.all([pessoa(0),pessoa(1,390,844),pessoa(2),pessoa(3,768,1024),pessoa(4),pessoa(5)]),[dono]=ps
 await dono.goto(url);await dono.click('[data-ir=menu]');await dono.click('[data-ir=online]')
 await dono.click('#criar');assert.match(await dono.textContent('#netError'),/nome/);await foto(dono,'1-entrada')
 await dono.fill('#apelido',dono.nome);await dono.click('#criar');await dono.waitForSelector('#codigoSala')
 const codigo=await dono.textContent('#codigoSala'),link=await dono.textContent('#textoLink')
 assert.equal(link,url+'?sala='+codigo);assert(await dono.isDisabled('#startNet'))
 // convite por link
 await ps[1].goto(link);await ps[1].waitForSelector('#codigo');assert.equal(await ps[1].inputValue('#codigo'),codigo);await foto(ps[1],'2-convite')
 await ps[1].fill('#apelido',ps[1].nome);await ps[1].click('#entrar');await ps[1].waitForSelector('#codigoSala')
 // convite por código, em minúsculas
 await ps[2].goto(url);await ps[2].click('[data-ir=menu]');await ps[2].click('[data-ir=online]');await ps[2].fill('#apelido',ps[2].nome)
 await ps[2].fill('#codigo','zzzzz');await ps[2].click('#entrar');await ps[2].waitForFunction(()=>/não encontrada/.test(document.querySelector('#netError').textContent))
 await ps[2].fill('#codigo',codigo.toLowerCase());await ps[2].press('#codigo','Enter');await ps[2].waitForSelector('#codigoSala')
 for(const p of ps.slice(3)){await p.goto(link);await p.fill('#apelido',p.nome);await p.click('#entrar');await p.waitForSelector('#codigoSala')}
 await dono.waitForFunction(()=>document.querySelectorAll('[data-pessoa]').length===6)
 const setimo=await pessoa(6);await setimo.goto(link);await setimo.fill('#apelido','Extra');await setimo.click('#entrar');await setimo.waitForFunction(()=>/seis/.test(document.querySelector('#netError').textContent));await setimo.close()
 console.log('entrada por link e código, limite de seis: OK')
 // troca de casa: libera a do último e a pessoa 2 fica com ela
 await ps[5].click('#sairNet');await foto(ps[5],'3-sair');await ps[5].click('#confirmarSaida');await ps[5].waitForSelector('[data-ir=menu]')
 await ps[1].waitForSelector('[data-casa-sala="5"]:not([disabled])');await ps[1].click('[data-casa-sala="5"]');await ps[1].waitForSelector('[data-casa-sala="5"][aria-pressed=true]')
 await ps[5].goto(link);await ps[5].fill('#apelido','<b>Pessoa 6</b>');await ps[5].click('#entrar');await ps[5].waitForSelector('[data-casa-sala="1"][aria-pressed=true]')
 await ps[2].selectOption('#cmdSala','4');await dono.waitForFunction(()=>document.querySelector('#cmdSala option[value="4"]').disabled&&document.querySelectorAll('[data-pessoa]').length===6)
 assert.equal(await dono.locator('#participantes b b').count(),0)
 await dono.evaluate(()=>{navigator.clipboard.writeText=t=>{window.copiado=t;return Promise.resolve()}});await dono.click('#linkSala');assert.equal(await dono.evaluate('copiado'),link)
 for(const p of ps.slice(0,4))assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
 await foto(dono,'4-sala');await foto(ps[1],'4-sala-celular');await foto(ps[3],'4-sala-tablet')
 assert.equal(await ps[1].locator('#startNet').count(),0);console.log('casas, comandantes e saída da sala: OK')
 await dono.click('#startNet');await Promise.all(ps.map(p=>p.waitForFunction(()=>online?.started&&portal.hidden)))
 const visoes=await Promise.all(ps.map(p=>p.evaluate(()=>({p:online.p,casa:online.order[online.p],metas:online.missoes.map((m,i)=>m?i:-1).filter(i=>i>=0),vez:minhaVez()}))))
 assert.deepEqual(visoes.map(v=>v.p).sort(),[0,1,2,3,4,5]);assert.equal(new Set(visoes.map(v=>v.casa)).size,6);assert.equal(visoes[1].casa,5)
 for(const v of visoes)assert.deepEqual(v.metas,[v.casa])
 assert.equal(visoes.filter(v=>v.vez).length,1)
 const na=async()=>{for(let t=0;t<60;t++){for(const p of ps)if(!p.isClosed()&&await p.evaluate(()=>!!online&&minhaVez()&&!busyNet))return p;await new Promise(r=>setTimeout(r,200))}throw Error('ninguém na vez')}
 let vez=await na(),espera=ps.find(p=>p!==vez&&p!==ps[1])
 await foto(vez,'5-vez');await foto(espera,'5-espera');await foto(ps[1],'5-celular')
 // quem espera vê o próprio objetivo
 assert(!(await espera.isDisabled('#meta')));await espera.evaluate(()=>$('meta').click());assert.match(await espera.textContent('#donoMeta'),/Seu objetivo/);await espera.evaluate(()=>segredo.close())
 // reforço clicado de verdade chega aos outros
 const antes=await espera.evaluate(()=>exercitos.reduce((n,e)=>n+e.tropas,0)),pool=await vez.evaluate(()=>online.pool)
 for(let k=0;k<pool;k++){await vez.evaluate(()=>{const i=exercitos.findIndex(e=>e.casa===active());els[i].dispatchEvent(new MouseEvent('click',{bubbles:true}))})}
 await vez.waitForFunction(()=>online.pool===0);await Promise.all(ps.map(p=>p.waitForFunction(n=>exercitos.reduce((s,e)=>s+e.tropas,0)===n,antes+pool)))
 console.log('segredo, vez e reforço chegam a todos: OK')
 // ataque: os seis veem os mesmos dados
 const alvo=await vez.evaluate(()=>{const i=exercitos.findIndex(e=>e.casa===active()),j=[...vizinhos[i]].find(j=>exercitos[j].casa!==active());return j==null?null:[i,j]})
 if(alvo){
 await vez.evaluate(([i,j])=>arenaReal(i,j),alvo);await vez.waitForSelector('#arena[open]');await vez.click('#rolarTerra')
 await espera.waitForSelector('#arena[open] #dadosTerra .ganha');await foto(espera,'6-dados-de-quem-assiste')
 const ler=p=>p.evaluate(()=>[online.last.red,online.last.blue]);assert.deepEqual(await ler(espera),await ler(vez));assert(await espera.isDisabled('#rolarTerra'))
 await vez.waitForFunction(()=>$('arena').dataset.ocupado==='0');await vez.evaluate(()=>$('arena').close());await Promise.all(ps.map(p=>p.waitForFunction(()=>!$('arena').open)))
 console.log('ataque ao vivo com os mesmos dados: OK')
 }
 // recarregar volta para a mesma partida; o servidor reinicia sem perder a sala
 await vez.reload();await vez.waitForFunction(()=>online?.started&&minhaVez())
 await espera.goto(url);await espera.waitForFunction(()=>online?.started)
 const porta=new URL(url).port;srv.removeAllListeners('exit');srv.kill();await new Promise(r=>srv.once('exit',r))
 await vez.waitForSelector('#avisoRede:not([hidden])');({p:srv}=await subir(porta));await vez.waitForSelector('#avisoRede',{state:'hidden'})
 // clique dado durante uma consulta lenta não se perde
 await vez.route('**/room',async r=>{if(r.request().postData().includes('"poll"'))await new Promise(f=>setTimeout(f,500));await r.continue().catch(()=>{})})
 await vez.waitForFunction(()=>emConsulta,null,{polling:20});await vez.evaluate(()=>$('passar').click());await vez.waitForFunction(()=>!minhaVez());await vez.unroute('**/room')
 console.log('recarregar e reiniciar o servidor: OK')
 // saída no meio da partida e até sobrar um
 const saindo=await na(),casa=await saindo.evaluate(()=>casas[active()][0]);await saindo.evaluate(()=>telaPortal('menu'));await saindo.click('[data-ir=exit]');await saindo.click('#confirmarSaida')
 const resto=ps.filter(p=>p!==saindo);await resto[0].waitForFunction(()=>/deixou a partida/.test($('avisoRede').textContent));await foto(resto[0],'7-alguem-saiu')
 assert.equal(await resto[0].evaluate(()=>online.fora.length),1);await na()
 for(const p of resto.slice(1)){await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());pedirSaida()});await p.click('#confirmarSaida');await p.waitForFunction(()=>!online)}
 await resto[0].waitForFunction(()=>{if($('vitoria').open)return true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())},null,{polling:300});await foto(resto[0],'8-vitoria')
 console.log('saída e vitória de quem ficou: OK',casa)
 assert.deepEqual(erros,[])
 }finally{await b.close();srv.kill();fs.rmSync(dados,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)})
