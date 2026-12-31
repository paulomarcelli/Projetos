// Página de apresentação do Estúdio 80: a linha de arrastar, o vídeo dentro da TV, as entradas e o botão de cada aparelho.
(() => {
  const raiz = document.documentElement, calmo = matchMedia('(prefers-reduced-motion: reduce)')
  const todos = (s, d = document) => [...d.querySelectorAll(s)], entre = (v, a, b) => Math.min(b, Math.max(a, v))
  raiz.classList.add('js')

  // ---------- a linha ----------
  class Linha {
    constructor(el) {
      this.el = el; this.x = 50; this.ouvintes = []; this.mexeu = false
      this.faixa = el.querySelector('.corda input'); this.giro = (+el.dataset.giro || 0) * Math.PI / 180
      this.faixa.addEventListener('input', () => { this.mexeu = true; el.classList.add('mexido'); raiz.classList.add('ja-arrastou'); this.para(+this.faixa.value) })
      this.ligar(); this.para(50)
    }
    para(v) {
      this.x = entre(v, 0, 100)
      this.el.style.setProperty('--x', this.x.toFixed(2) + '%'); this.el.style.setProperty('--n', this.x.toFixed(2))
      const n = Math.round(this.x)
      this.faixa.value = n; this.faixa.setAttribute('aria-valuetext', `${n}% original, ${100 - n}% ${this.el.dataset.nome}`)
      for (const f of this.ouvintes) f(this.x)
    }
    // leva a linha de um ponto a outro, freando no fim
    anda(ate, ms, de = this.x) {
      cancelAnimationFrame(this.quadro)
      if (calmo.matches) return this.para(ate)
      const t0 = performance.now(), passo = t => {
        const k = entre((t - t0) / ms, 0, 1), s = 1 - Math.pow(1 - k, 4)
        this.para(de + (ate - de) * s)
        if (k < 1) this.quadro = requestAnimationFrame(passo)
      }
      this.para(de); this.quadro = requestAnimationFrame(passo)
    }
    // posição do dedo dentro do quadro, mesmo quando ele está inclinado
    ponto(e) {
      const r = this.el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2)
      const larg = this.el.offsetWidth
      return ((dx * Math.cos(this.giro) + dy * Math.sin(this.giro)) / larg + .5) * 100
    }
    ligar() {
      const el = this.el, inteira = el.matches('.comp,.marca'), vale = t => inteira || t.closest('.quadro,.aparelho,.fio,.alca')
      let id = null, x0, y0, pego
      const pega = e => { pego = true; this.mexeu = true; el.classList.add('mexido'); cancelAnimationFrame(this.quadro); el.classList.add('puxando'); raiz.classList.add('ja-arrastou'); try { el.setPointerCapture(e.pointerId) } catch { } }
      const solta = () => { id = null; pego = false; el.classList.remove('puxando') }
      el.addEventListener('pointerdown', e => {
        if (e.button || id !== null || !vale(e.target) || e.target.closest('a,button')) return
        id = e.pointerId; x0 = e.clientX; y0 = e.clientY; pego = false
        if (e.pointerType === 'mouse') { pega(e); this.para(this.ponto(e)); e.preventDefault() }
      })
      el.addEventListener('pointermove', e => {
        if (e.pointerId !== id) return
        if (!pego && Math.abs(e.clientX - x0) > 5 && Math.abs(e.clientX - x0) > Math.abs(e.clientY - y0)) pega(e)
        if (pego) this.para(this.ponto(e))
      })
      el.addEventListener('pointerup', e => {
        if (e.pointerId !== id) return
        if (!pego && Math.hypot(e.clientX - x0, e.clientY - y0) < 8) { this.mexeu = true; raiz.classList.add('ja-arrastou'); this.anda(this.ponto(e), 420) }
        solta()
      })
      el.addEventListener('pointercancel', e => { if (e.pointerId === id) solta() })
      el.addEventListener('dragstart', e => e.preventDefault())
    }
  }
  const linhas = new Map(todos('[data-linha]').map(el => [el, new Linha(el)]))

  // a frase da abertura quebra nas mesmas palavras dos dois lados da linha
  const frase = document.querySelector('.topo .oitenta .fala'), par = document.querySelector('.topo .hoje .fala')
  const casaFrase = () => {
    const r = document.createRange(), t = frase.textContent; let s = '', y = null
    for (const m of t.matchAll(/\S+/g)) {
      r.setStart(frase.firstChild, m.index); r.setEnd(frase.firstChild, m.index + m[0].length)
      const alto = Math.round(r.getBoundingClientRect().top); s += (y === null ? '' : alto === y ? ' ' : '\n') + m[0]; y = alto
    }
    if (par.textContent !== s) par.textContent = s
  }
  new ResizeObserver(casaFrase).observe(frase); document.fonts.ready.then(casaFrase)

  // na abertura, um link escondido pela linha aparece quando recebe o foco do teclado
  const topo = document.getElementById('topo'), lt = linhas.get(topo)
  topo.querySelector('.oitenta').addEventListener('focusin', e => {
    if (!e.target.matches('a:focus-visible') || innerWidth < 900) return
    const r = e.target.getBoundingClientRect(), t = topo.getBoundingClientRect(), lim = (r.left - t.left - 26) / t.width * 100
    if (lt.x > lim) lt.anda(Math.max(0, lim), 450)
  })

  // ---------- entradas ----------
  if (!calmo.matches) {
    for (const el of todos('.cap,.noite')) el.classList.add('espera')
  }
  const chega = new IntersectionObserver(l => {
    for (const { target, isIntersecting } of l) if (isIntersecting) { chega.unobserve(target); target.classList.remove('espera') }
  }, { rootMargin: '0px 0px -22%' })
  todos('.cap,.noite').forEach(el => chega.observe(el))
  addEventListener('beforeprint', () => todos('.espera').forEach(el => el.classList.remove('espera'))) // no papel, tudo aparece
  // cada comparação faz a primeira passada sozinha, quando aparece
  const passa = new IntersectionObserver(l => {
    for (const { target, isIntersecting } of l) if (isIntersecting) {
      passa.unobserve(target); const ln = linhas.get(target.closest('[data-linha]'))
      if (ln.mexeu) continue
      if (target.closest('.papel')) { ln.para(0); setTimeout(() => ln.mexeu || ln.anda(50, 1500), 2600) } // a Polaroid revela primeiro
      else ln.anda(50, 1700, 100)
    }
  }, { rootMargin: '-32% 0px' })
  if (!calmo.matches) for (const [el, ln] of linhas) if (el !== topo) { ln.para(el.closest('.papel') ? 0 : 100); passa.observe(el.querySelector('.quadro') || el) }
  const vista = new IntersectionObserver(l => { for (const e of l) e.target.classList.toggle('a-vista', e.isIntersecting) }, { rootMargin: '10%' })
  todos('.fita .comp,.noite').forEach(el => vista.observe(el))

  // ---------- neve ----------
  const neve = document.querySelector('.neve')
  if (!calmo.matches) for (let i = 0; i < 34; i++) {
    const f = document.createElement('i'), z = Math.random(), s = f.style
    s.setProperty('left', Math.random() * 100 + '%'); s.setProperty('scale', (.35 + z * .9).toFixed(2)); s.setProperty('opacity', (.45 + z * .5).toFixed(2))
    s.setProperty('--dx', (Math.random() * 160 - 60).toFixed(0) + 'px'); s.setProperty('animation-duration', (15 - z * 8).toFixed(1) + 's'); s.setProperty('animation-delay', (-Math.random() * 15).toFixed(1) + 's')
    neve.append(f)
  }

  // ---------- vídeo dentro da TV: em cima do arquivo está o original, embaixo o mesmo quadro já com o estilo ----------
  const tela = document.querySelector('.tubo .comp'), v = tela.querySelector('video'), c = tela.querySelector('canvas'), g = c.getContext('2d'), toca = document.querySelector('.toca'), ln = linhas.get(tela)
  let quer = !calmo.matches, perto = false
  const pinta = () => {
    if (v.readyState < 2 || !v.videoWidth) return
    const L = c.width, A = c.height, x = Math.round(L * ln.x / 100), w = v.videoWidth, h = v.videoHeight / 2
    g.imageSmoothingQuality = 'high'
    if (x > 0) g.drawImage(v, 0, 0, w * x / L, h - 1, 0, 0, x, A)
    if (x < L) g.drawImage(v, w * x / L, h + 1, w * (L - x) / L, h - 1, x, 0, L - x, A)
    c.classList.add('viva')
  }
  const laco = () => { pinta(); if (!v.paused) v.requestVideoFrameCallback ? v.requestVideoFrameCallback(laco) : requestAnimationFrame(laco) }
  const ajusta = () => {
    if (perto && quer) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => { quer = false; mostra() }) } else v.pause()
    mostra()
  }
  const mostra = () => { toca.classList.toggle('tocando', quer); toca.setAttribute('aria-label', quer ? 'Pausar o vídeo' : 'Tocar o vídeo') }
  v.addEventListener('playing', laco); v.addEventListener('seeked', pinta); ln.ouvintes.push(pinta)
  toca.addEventListener('click', () => { quer = !quer; perto = true; ajusta() })
  new ResizeObserver(() => { const l = Math.min(1280, Math.round(tela.clientWidth * devicePixelRatio)); if (l && c.width !== l) { c.width = l; c.height = Math.round(l * .75); pinta() } }).observe(tela)
  new IntersectionObserver(l => { perto = l[l.length - 1].isIntersecting; ajusta() }, { rootMargin: '25%' }).observe(tela)
  mostra()

  // ---------- fotos: a primeira tela abre leve; depois disso, as outras chegam sozinhas, para ninguém rolar até um quadro vazio ----------
  const traz = () => navigator.connection?.saveData || todos('img[loading=lazy]').forEach(i => { i.loading = 'eager' })
  if (document.readyState === 'complete') traz(); else addEventListener('load', traz)

  // ---------- como usar: o celular mostra a tela do passo escolhido ----------
  const passos = todos('.passos button'), telas = todos('.visor img')
  const escolhe = i => { passos.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); telas.forEach((t, k) => t.classList.toggle('vista', k === i || k === 0)) }
  passos.forEach((b, i) => { b.addEventListener('click', () => escolhe(i)); b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && escolhe(i)); b.addEventListener('focus', () => b.matches(':focus-visible') && escolhe(i)) })

  // ---------- botão do aparelho de quem abriu a página ----------
  const ua = navigator.userAgent, ap = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Windows/i.test(ua) ? 'windows' : /Macintosh|Linux|CrOS/i.test(ua) ? 'pc' : ''
  const meu = ap && document.querySelector(`[data-ap=${ap}]`)
  if (meu) { meu.classList.add('meu'); meu.parentNode.prepend(meu) }
  const direto = { android: ['Baixar para Android', '../baixar/Estudio-80.apk'], windows: ['Baixar para Windows', '../baixar/Estudio-80.exe'] }[ap]
  if (direto) for (const a of todos('[data-baixar]')) { a.textContent = direto[0]; a.href = direto[1]; a.setAttribute('download', '') }
})()
