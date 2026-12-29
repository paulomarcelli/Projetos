// Servidor das salas: node build.mjs && node servidor.mjs. Usa só o que vem no Node 22.13 ou mais novo.
import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {readFileSync,readdirSync,mkdirSync} from 'node:fs'
import {dirname,extname,join,normalize,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
const aqui=dirname(fileURLToPath(import.meta.url)),site=join(aqui,'dist/client')
const dados=process.env.WAR_DADOS||join(aqui,'dados'),porta=Number(process.env.PORT??3000)
const jogo=(await import('./dist/server/index.js')).default
mkdirSync(dados,{recursive:true})
const base=new DatabaseSync(join(dados,'salas.sqlite'))
base.exec('PRAGMA journal_mode=WAL;PRAGMA busy_timeout=3000')
for(const f of readdirSync(join(aqui,'drizzle')).sort())base.exec(readFileSync(join(aqui,'drizzle',f),'utf8').replace(/CREATE TABLE /g,'CREATE TABLE IF NOT EXISTS '))
// Mesma forma do banco D1, para o motor servir nos dois lugares.
const DB={prepare:sql=>({bind:(...v)=>({
 first:async()=>base.prepare(sql).get(...v)??null,
 all:async()=>({results:base.prepare(sql).all(...v)}),
 run:async()=>({meta:{changes:Number(base.prepare(sql).run(...v).changes)}})
})})}
const tipos={'.html':'text/html;charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'}
const conta=new Map();setInterval(()=>conta.clear(),1000).unref()
const servidor=createServer(async(req,res)=>{
 try{
 const {pathname}=new URL(req.url,'http://local')
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin')
 if(pathname==='/healthz')return res.end('ok')
 if(pathname==='/room'){
 if(req.method!=='POST'){res.statusCode=405;return res.end()}
 let corpo=''
 for await(const c of req){corpo+=c;if(corpo.length>1000){res.statusCode=413;return res.end()}}
 const chave=corpo.match(/"key":"([a-f0-9-]{36})"/)?.[1]??'',n=(conta.get(chave)||0)+1;conta.set(chave,n)
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store')
 if(n>20){res.statusCode=429;return res.end('{"error":"Muitos pedidos seguidos. Espere um instante."}')}
 const r=await jogo.fetch(new Request('http://local/room',{method:'POST',body:corpo}),{DB})
 res.statusCode=r.status;return res.end(await r.text())
 }
 const arq=normalize(join(site,decodeURIComponent(pathname==='/'?'/index.html':pathname)))
 if(!arq.startsWith(site+sep)||!(await stat(arq)).isFile())throw Object.assign(Error(),{code:'ENOENT'})
 res.setHeader('Content-Type',tipos[extname(arq)]||'application/octet-stream')
 res.setHeader('Cache-Control',arq.endsWith('.html')?'no-cache':'public,max-age=86400')
 res.end(await readFile(arq))
 }catch(e){if(e.code!=='ENOENT'&&!(e instanceof URIError))console.error(e);res.statusCode=404;res.end('404')}
})
servidor.listen(porta,()=>console.log('Westeros em http://localhost:'+servidor.address().port))
