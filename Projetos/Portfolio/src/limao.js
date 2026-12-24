import './limao.css'
import { projetos, filtros } from './data/projetos.js'
import { casos } from './data/casos.js'

const github = 'https://github.com/paulomarcelli'
const email = 'paulosvlla@yahoo.com'
const linkedin = 'https://www.linkedin.com/in/paulo-marcelli-06a7bb304/'
const starlet = {cliente:'Starlet', disciplina:'Retrospectivas musicais', foto:'trabalhos/i-starlet.webp', link:github+'/Projetos/tree/main/Projetos/Starlet', filtro:'apps'}
const estudio = projetos.find(p=>p.cliente==='Estúdio 80')
const trabalhos = [estudio, starlet, ...projetos.filter(p=>p!==estudio)]
const canais = [
  {...estudio,resumo:'Transforme fotos e vídeos em comerciais dos anos 80. O editor lê as cores da cena, sugere um estilo e preserva o som original.',acao:'Abrir o estúdio'},
  {...starlet,resumo:'Crie uma retrospectiva musical com seu ranking do Spotify. Escolha entre oito modelos, de um ingresso de show a uma fita VHS, e salve para os Stories.',acao:'Conhecer o app'},
  ...casos
]
const el = id => document.getElementById(id)
const estrela = '<svg aria-hidden="true" viewBox="0 0 48 64"><path fill="currentColor" d="M24 0C26 25 30 29 48 32C30 35 26 39 24 64C22 39 18 35 0 32C18 29 22 25 24 0"/></svg>'
const selo = '<img class="fruit" src="./favicon.svg" alt="">'
const categorias = [...filtros,{id:'apps',nome:'Apps'}]
const trilha = ['Sites','Aplicativos','Inteligência artificial','Jogos','Animações 3D']
const nav = '<a href="#projetos">Projetos</a><a href="#sobre">Sobre</a><a class="pill" href="#contato">Contato <span aria-hidden="true"></span></a>'
el('app').innerHTML = `
<div class="opening" id="topo">
<header class="wrap"><a class="logo" href="#topo" aria-label="Paulo Marcelli, início">${selo}Paulo M.</a><nav>${nav}</nav></header>
<main class="wrap">
  <div class="intro">
    <div class="eyebrow"><i></i> Desenvolvedor criativo</div>
    <h1>Paulo<br>Marcelli${estrela}</h1>
    <p>Crio sites, jogos e aplicativos com inteligência artificial em São Paulo.</p>
    <a class="pill" href="#projetos">Ver projetos <span aria-hidden="true"></span></a>
  </div>
  <a class="micro" href="#projetos" aria-label="Conhecer os projetos de Paulo">
   <img fetchpriority="high" src="./limao/micro.webp" alt="Computador bege com um sorriso de pixels, limões e um disquete vermelho">
   ${estrela}${estrela}
  </a>
</main></div>
<div class="tape" aria-hidden="true">${Array.from({length:5},()=>'<div>'+trilha.map(s=>estrela+s).join('')+'</div>').join('')}</div>
<section id="projetos" class="wrap feature">
 <div class="monitor">
  <a id="tvLink"><img id="projectImage" alt=""><img class="frame" src="./limao/tv.png" alt=""><b id="channel"></b></a>
  <div class="controls"><button id="prev" aria-label="Canal anterior">←</button><div id="buttons"></div><button id="next" aria-label="Próximo canal">→</button></div>
 </div>
 <div class="info" aria-live="polite">
  <div class="eyebrow"><i></i> No ar &nbsp; / &nbsp; Projeto em destaque</div>
  <h2 id="projectName"></h2><p id="description"></p>
  <a class="pill" id="visit"></a>
 </div>
</section>
<section class="wrap catalog" id="indice">
 <h2>Outros canais</h2>
 <div id="filters" aria-label="Filtrar projetos">${categorias.map(f=>`<button data-filter="${f.id}">${f.nome}</button>`).join('')}</div>
 <div id="grid">${trabalhos.map((p,i)=>`<a href="${p.link}" data-category="${p.filtro}" class="work"><img loading="lazy" src="./${p.foto}" alt=""><div><small>${String(i+1).padStart(2,'0')} / ${p.disciplina}</small><h3>${p.cliente} <span aria-hidden="true"></span></h3></div></a>`).join('')}</div>
</section>
<section id="sobre"><div class="wrap bio"><div><div class="eyebrow">São Paulo, SP &nbsp; ✦ &nbsp; Brasil</div><h2>Oi, sou o Paulo.</h2>${selo}</div>
 <div><p>Estudo Análise e Desenvolvimento de Sistemas na FECAP e atendo clientes da Europa em português, inglês e espanhol.</p>
 <p>Gosto de entender como as pessoas encontram uma resposta. Na F.R.E.Y.A., isso significa mostrar a fonte de cada previsão. No Estúdio 80, significa sugerir uma estética a partir das cores da própria foto.</p>
 <a href="?versao=tunel">Explorar o portfólio em 3D ↗</a></div></div></section>
<footer id="contato"><div class="wrap"><div class="eyebrow">Contato</div>
<h2>Vamos conversar?</h2>
<a class="pill" href="mailto:${email}">${email} <span aria-hidden="true"></span></a>
<div class="bottom"><a href="${github}">GitHub ↗</a><a href="${linkedin}">LinkedIn ↗</a><a href="https://paulomarcelli.substack.com/">Substack ↗</a><a href="#topo">Topo ↑</a></div>
</div></footer>`
let atual=0
const botoes = canais.map((p,i)=>{
  const b=document.createElement('button')
  b.ariaLabel='Canal '+(i+1)+' · '+p.cliente
  b.textContent=String(i+1).padStart(2,'0')
  b.onclick=()=>trocar(i)
  el('buttons').append(b)
  return b
})
function trocar(i){
  atual=(i+canais.length)%canais.length
  const p=canais[atual]
  el('projectImage').src='./'+p.foto
  el('projectImage').alt='Prévia de '+p.cliente
  el('channel').textContent='CH '+botoes[atual].textContent
  el('projectName').textContent=p.cliente
  el('description').textContent=p.resumo
  el('visit').href=el('tvLink').href=p.link
  el('visit').innerHTML=p.acao+' <span aria-hidden="true"></span>'
  botoes.forEach((b,j)=>b.setAttribute('aria-pressed',j===atual))
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el('projectImage').animate([{opacity:.05,transform:'scaleY(.03)'},{opacity:1,transform:'scaleY(1)'}],280)
}
el('prev').onclick=()=>trocar(atual-1)
el('next').onclick=()=>trocar(atual+1)
trocar(0)
const filtrosUI=[...el('filters').children]
for(const b of filtrosUI)b.onclick=()=>{
  const id=b.dataset.filter
  for(const btn of filtrosUI)btn.setAttribute('aria-pressed',b===btn)
  for(const a of el('grid').children)a.hidden=id!=='todos'&&id!==a.dataset.category
}
filtrosUI[0].click()
if(['#sobre','#contato','#indice','#projetos'].includes(location.hash))document.querySelector(location.hash).scrollIntoView({behavior:'instant'})
