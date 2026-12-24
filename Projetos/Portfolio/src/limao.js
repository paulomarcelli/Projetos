import './limao.css'
import { ligarVHS, limaoNeon, trocarCanal } from '../../Estilo-Limao/limao.js'
import moldura from '../../Estilo-Limao/tv.png'
import { projetos, filtros } from './data/projetos.js'
import { casos } from './data/casos.js'

const github = 'https://github.com/paulomarcelli'
const substack = 'https://paulomarcelli.substack.com/'
const email = 'paulosvlla@yahoo.com'
const linkedin = 'https://www.linkedin.com/in/paulo-marcelli-06a7bb304/'
const starlet = {cliente:'Starlet', disciplina:'Retrospectivas musicais', foto:'trabalhos/i-starlet.webp', link:github+'/Projetos/tree/main/Projetos/Starlet', filtro:'apps'}
const estudio = projetos.find(p=>p.cliente==='Estúdio 80')
const flashback = {cliente:'FlashBack', disciplina:'Editor de retrospectivas em vídeo', foto:'trabalhos/i-flashback.webp', link:'../FlashBack/', filtro:'apps'}
const trabalhos = [estudio, starlet, flashback, ...projetos.filter(p=>p!==estudio)]
const canais = [
  {...estudio,resumo:'Transforme fotos e vídeos em comerciais dos anos 80. O editor lê as cores da cena, sugere um estilo e preserva o som original.',acao:'Abrir o estúdio'},
  {...starlet,resumo:'Crie uma retrospectiva musical com seu ranking do Spotify. Escolha entre oito modelos, de um ingresso de show a uma fita VHS, e salve para os Stories.',acao:'Conhecer o app'},
  ...casos
]
const el = id => document.getElementById(id)
const categorias = [...filtros, { id: 'apps', nome: 'Apps' }]
const piso = '<div class="lm-piso"><div class="lm-piso__plano"></div></div>'
el('app').innerHTML = `
<section class="abertura lm-abre" id="topo">
  ${piso.replace('"lm-piso"', '"lm-piso lm-cor-chega"')}
  <header class="topo larg"><a class="marca" href="#topo" aria-label="Paulo Marcelli, início"><img src="./favicon.svg" alt="">Paulo M.</a>
    <nav><a href="#projetos">Projetos</a><a href="#sobre">Sobre</a><a href="#contato">Contato</a></nav></header>
  <main class="cartela">
    <div class="letreiro">${limaoNeon}<h1 class="lm-titulo">Paulo <span>Marcelli</span></h1><div class="lm-miuda">Desenvolvedor criativo</div></div>
    <p class="resumo depois">Crio sites, jogos e aplicativos com inteligência artificial em São Paulo.</p>
    <div class="acoes depois"><a class="lm-botao" href="#projetos">Ver projetos</a><a class="lm-botao lm-botao--claro" href="${github}">GitHub</a></div>
  </main>
</section>
<section class="cozinha lm-parede" id="sobre">
  <div class="balcao"></div>
  <div class="larg">
    <div class="texto"><h2 class="lm-nome lm-escorre">Oi, sou o Paulo.</h2>
      <p>Estudo Análise e Desenvolvimento de Sistemas na FECAP e atendo clientes da Europa em português, inglês e espanhol.</p>
      <p>Gosto de entender como as pessoas encontram uma resposta. Na F.R.E.Y.A., isso significa mostrar a fonte de cada previsão. No Estúdio 80, significa sugerir uma estética a partir das cores da própria foto.</p>
      <p><a href="?versao=tunel">Explorar o portfólio em 3D</a></p></div>
    <div class="micro"><img src="./limao/computador.webp" width="1100" height="985" alt="Computador bege com um sorriso de pixels, limões e um disquete vermelho"></div>
  </div>
</section>
<section class="noar lm-forno" id="projetos">
  <div class="larg">
    <div class="aparelho">
      <a class="lm-tv" id="tv"><span class="lm-tv__tela"><img id="tvFoto" alt=""></span><img class="lm-tv__moldura" src="${moldura}" alt=""><b id="canal" aria-hidden="true"></b></a>
      <button class="lm-selo" id="proximo">Troque<br>de canal</button>
      <div class="botoes" id="botoes"></div>
    </div>
    <div class="info" aria-live="polite"><h2 class="lm-nome lm-escorre" id="nome"></h2><p id="resumo"></p><a class="lm-botao" id="abrir"></a></div>
  </div>
</section>
<section class="prateleira" id="indice"><div class="larg">
  <div class="prateleira__topo"><h2 class="lm-nome lm-escorre">Outros canais</h2>
    <div id="filtros" role="group" aria-label="Filtrar projetos">${categorias.map(f => `<button data-filtro="${f.id}">${f.nome}</button>`).join('')}</div></div>
  <div id="grade">${trabalhos.map(p => `<a href="${p.link}" data-tipo="${p.filtro}" class="fita"><div class="lm-quadro"><img loading="lazy" src="./${p.foto}" alt=""></div><h3 class="lm-nome">${p.cliente}</h3><p>${p.disciplina}</p></a>`).join('')}</div>
</div></section>
<footer class="final" id="contato">${piso}
  <div class="letreiro">${limaoNeon}<h2 class="lm-titulo">Vamos <span>conversar?</span></h2></div>
  <div class="acoes"><a class="lm-botao" href="mailto:${email}">${email}</a><a class="lm-botao lm-botao--claro" href="${linkedin}">LinkedIn</a><a class="lm-botao lm-botao--claro" href="${github}">GitHub</a><a class="lm-botao lm-botao--claro" href="${substack}">Substack</a></div>
  <div class="creditos larg"><p>Visual inspirado nos comerciais dos anos 80 e no Lemon Pie, de Sabrina Carpenter.</p></div>
</footer>
<div class="visor"><span id="tempo" aria-hidden="true"></span><button id="vhs"></button></div>`
ligarVHS()

const raiz = document.documentElement
function textura(ligada) {
  raiz.classList.toggle('sem-vhs', !ligada)
  el('vhs').textContent = ligada ? 'Desligar VHS' : 'Ligar VHS'
  try { localStorage.setItem('vhs', ligada ? '1' : '0') } catch {}
}
let ligada = true
try { ligada = localStorage.getItem('vhs') !== '0' } catch {}
textura(ligada)
el('vhs').onclick = () => textura(raiz.classList.contains('sem-vhs'))

// a página é um comercial de 30 segundos: descer toca, subir rebobina
let ultimo = scrollY, sentido = '► PLAY', pausa
function visor() {
  const s = Math.min(1, scrollY / Math.max(1, raiz.scrollHeight - innerHeight)) * 30
  el('tempo').textContent = `${sentido} 0:${String(Math.floor(s)).padStart(2, '0')}:${String(Math.floor(s % 1 * 30)).padStart(2, '0')}`
}
addEventListener('scroll', () => {
  if (scrollY !== ultimo) sentido = scrollY < ultimo ? '◄◄ REW' : '► PLAY'
  ultimo = scrollY
  visor()
  clearTimeout(pausa)
  pausa = setTimeout(() => { sentido = '❚❚ PAUSE'; visor() }, 900)
}, { passive: true })
visor()

let atual = 0
const botoes = canais.map((p, i) => {
  const b = document.createElement('button')
  b.ariaLabel = 'Canal ' + (i + 1) + ' · ' + p.cliente
  b.textContent = i + 1
  b.onclick = () => trocar(i)
  el('botoes').append(b)
  new Image().src = './' + p.foto
  return b
})
function mostrar(i) {
  atual = (i + canais.length) % canais.length
  const p = canais[atual]
  el('tvFoto').src = './' + p.foto
  el('tvFoto').alt = 'Prévia de ' + p.cliente
  el('canal').textContent = 'CH ' + String(atual + 1).padStart(2, '0')
  el('nome').textContent = p.cliente
  el('resumo').textContent = p.resumo
  el('abrir').href = el('tv').href = p.link
  el('abrir').textContent = p.acao
  botoes.forEach((b, j) => b.setAttribute('aria-pressed', j === atual))
}
const trocar = i => trocarCanal(el('tv'), () => mostrar(i))
el('proximo').onclick = () => trocar(atual + 1)
mostrar(0)

const filtrosUI = [...el('filtros').children]
for (const b of filtrosUI) b.onclick = () => {
  const id = b.dataset.filtro
  for (const x of filtrosUI) x.setAttribute('aria-pressed', b === x)
  for (const a of el('grade').children) a.hidden = id !== 'todos' && id !== a.dataset.tipo
}
filtrosUI[0].click()
if (['#sobre', '#contato', '#indice', '#projetos'].includes(location.hash)) document.querySelector(location.hash).scrollIntoView({ behavior: 'instant' })
