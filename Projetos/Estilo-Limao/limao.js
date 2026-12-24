// Estilo Limão: as partes que se mexem. Sem dependências.
export const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// O limão de neon. Fica no lugar do coração, que é um sinal da artista que inspirou o guia.
export const limaoNeon = `<svg class="lm-neon" viewBox="0 -50 1010 750" aria-hidden="true">
<path pathLength="1" d="M540 62C715 62 835 152 886 288C900 322 924 336 958 352C924 370 900 390 886 422C832 556 706 640 522 640C350 640 190 572 130 430C112 392 92 376 52 360C92 342 112 322 130 282C196 122 350 62 512 62"/>
<path pathLength="1" d="M526 60C544 4 610-34 704-26C676 34 610 72 526 60C584 40 630 16 662-4"/></svg>`

// Selo de 28 pontas
const pontas = Array.from({ length: 56 }, (_, i) => {
  const r = i % 2 ? 43 : 50, a = i * Math.PI / 28
  return `${(50 + r * Math.sin(a)).toFixed(2)}% ${(50 - r * Math.cos(a)).toFixed(2)}%`
})
document.documentElement.style.setProperty('--lm-estrela', `polygon(${pontas})`)

function pintar(ctx, cor) {
  const { width: w, height: h } = ctx.canvas, img = ctx.createImageData(w, h)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random(), [r, g, b] = cor(v)
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
}

// Põe a fita por cima da página: borda do tubo, linhas, grão e a faixa que passa de vez em quando.
export function ligarVHS() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  pintar(c.getContext('2d'), v => [v * 255, v * 255, v * 255])
  const el = document.createElement('div')
  el.className = 'lm-vhs'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = '<div class="lm-vhs__grao"></div><div class="lm-vhs__faixa"></div>'
  el.firstChild.style.backgroundImage = `url(${c.toDataURL()})`
  document.body.append(el)
}

// Troca de canal: chuvisco (6 quadros), tela azul (3 quadros), imagem nova.
export function trocarCanal(tv, mudar) {
  clearTimeout(tv._t); cancelAnimationFrame(tv._r); tv.querySelector('canvas')?.remove(); tv.classList.remove('sem-sinal')
  if (parado()) return mudar()
  const c = document.createElement('canvas')
  c.width = 200; c.height = 150; c.style.zIndex = 2
  const ctx = c.getContext('2d')
  tv.querySelector('.lm-tv__tela').append(c)
  const chuvisco = () => { pintar(ctx, v => [30 + v * 70, 48 + v * 92, 30 + v * 68]); tv._r = requestAnimationFrame(chuvisco) }
  chuvisco()
  mudar()
  tv._t = setTimeout(() => {
    cancelAnimationFrame(tv._r); c.remove(); tv.classList.add('sem-sinal')
    tv._t = setTimeout(() => tv.classList.remove('sem-sinal'), 110)
  }, 230)
}
