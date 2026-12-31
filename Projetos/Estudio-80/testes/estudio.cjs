// Testa o Estúdio 80 no Chromium: tamanhos de tela, recomendação, data, download da foto e do vídeo.
// Uso: node testes/estudio.cjs   (precisa do pacote playwright; não usa nenhuma foto pessoal)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), http = require('http'), os = require('os')
const raiz = path.join(__dirname, '..'), saida = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio80-'))
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' }
let erros = 0
const confere = (nome, ok, extra = '') => { if (!ok) erros++; console.log((ok ? 'ok   ' : 'ERRO ') + nome + (extra ? '  ' + extra : '')) }
;(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) })
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const abrir = async (width, height) => { const p = await nav.newPage({ viewport: { width, height } }); p.on('pageerror', e => confere('sem erro de script', false, e.message)); await p.goto(url); await p.waitForFunction(() => window.estudio80); await p.waitForTimeout(400); return p }
  const tamanhos = [[280, 600], [320, 568], [390, 844], [667, 375], [844, 390], [768, 1024], [1024, 768], [1366, 768], [1920, 1080], [2560, 1440]]
  for (let i = 0; i < tamanhos.length; i += 4) await Promise.all(tamanhos.slice(i, i + 4).map(async ([w, h]) => {
    const p = await abrir(w, h)
    await p.click('#texto'); await p.waitForTimeout(150) // abre os textos prontos, para medir esses botões também
    const m = await p.evaluate(() => { const s = document.getElementById('salvar').getBoundingClientRect(); return { sobra: document.documentElement.scrollWidth - innerWidth, salvar: s.top >= 0 && s.bottom <= innerHeight + 1, pequenos: [...document.querySelectorAll('button:not([hidden]),.arq')].filter(b => { const r = b.getBoundingClientRect(); if (!r.width) return false; return r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 1 }).length } })
    confere(`tela ${w}x${h}`, m.sobra <= 0 && m.salvar && !m.pequenos, JSON.stringify(m)); await p.close()
  }))
  const p = await abrir(1100, 820)
  // cores puras de cada tipo de cena: [r,g,b] e o estilo esperado
  const cenas = [['deserto claro', [[214, 170, 120], [230, 205, 170], [150, 110, 80]], 0], ['noite com neon', [[14, 10, 16], [16, 12, 20], [220, 20, 90]], 1], ['neve clara', [[232, 234, 240], [214, 218, 230], [150, 160, 190]], 2], ['noite azulada', [[30, 40, 90], [50, 70, 150], [90, 110, 180]], 3], ['pessoa em estúdio cinza', [[170, 150, 143], [140, 140, 142], [120, 121, 122], [150, 150, 151], [110, 110, 112]], 4]]
  for (const [nome, px, esperado] of cenas) { const i = await p.evaluate(px => estudio80.analisar(Array.from({ length: 90 }, (_, k) => px[k % px.length])).i, px); confere('recomendação: ' + nome, i === esperado, 'estilo ' + i) }
  // data
  const pixels = () => p.evaluate(() => estudio80.cv.toDataURL())
  for (let e = 0; e < 5; e++) { await p.evaluate(e => estudio80.escolher(e), e); await p.waitForTimeout(200); const antes = await pixels(); await p.click('#data'); await p.fill('#dia', '1987-06-14'); await p.waitForTimeout(400); const com = await pixels(); await p.click('#data'); await p.waitForTimeout(400); confere(`data no estilo ${e}: aparece e some`, antes !== com && antes === await pixels()) }
  // hora e texto
  for (let e = 0; e < 5; e++) for (const [b, c, v] of [['hora', 'relogio', '19:45'], ['texto', 'frase', 'NATAL 86']]) { await p.evaluate(e => estudio80.escolher(e), e); await p.waitForTimeout(200); const antes = await pixels(); await p.click('#' + b); await p.fill('#' + c, v); await p.waitForTimeout(500); const com = await pixels(); await p.click('#' + b); await p.waitForTimeout(400); confere(`${b} no estilo ${e}: aparece e some`, antes !== com && antes === await pixels()) }
  // cortes
  const forma = () => p.evaluate(() => estudio80.cv.width / estudio80.cv.height), inteira = await forma()
  for (const [b, f] of [['quadro', 4 / 3], ['vertical', 9 / 16]]) { await p.click('#' + b); await p.waitForTimeout(300); const com = await forma(); await p.click('#' + b); await p.waitForTimeout(300); confere(`corte ${b}`, Math.abs(com - f) < .02 && await forma() === inteira, com.toFixed(3)) }
  await p.evaluate(() => estudio80.escolher(3))
  // foto
  const baixar = async () => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#salvar')]); const f = path.join(saida, d.suggestedFilename()); await d.saveAs(f); return f }
  let f = await baixar(); let b = fs.readFileSync(f); confere('download da foto', b[0] === 0xff && b[1] === 0xd8 && b.length > 20000, path.basename(f) + ' ' + b.length + ' bytes')
  await p.setInputFiles('#arquivo', f); await p.waitForFunction(() => document.getElementById('exemplo').hidden); confere('abre uma foto', (await p.textContent('#aviso')) === '')
  // vídeo de 2 s feito na hora, sem arquivo externo
  const v = await p.evaluate(() => new Promise(r => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 320; c.height = 240; let n = 0; const t = setInterval(() => { g.fillStyle = `hsl(${n++ * 6} 70% 50%)`; g.fillRect(0, 0, 320, 240) }, 33), m = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm' }), l = []; m.ondataavailable = e => l.push(e.data); m.onstop = async () => { clearInterval(t); const u = new Uint8Array(await new Blob(l).arrayBuffer()); r(Array.from(u)) }; m.start(); setTimeout(() => m.stop(), 2000) }))
  const fv = path.join(saida, 'teste.webm'); fs.writeFileSync(fv, Buffer.from(v)); await p.setInputFiles('#arquivo', fv); await p.waitForFunction(() => document.getElementById('salvar').textContent === 'Salvar vídeo', null, { timeout: 20000 }); await p.waitForTimeout(2500)
  await p.click('#salvar'); await p.waitForFunction(() => document.getElementById('salvar').textContent.includes('Baixar'), null, { timeout: 30000 })
  f = await baixar(); confere('download do vídeo', fs.statSync(f).size > 10000, path.basename(f) + ' ' + fs.statSync(f).size + ' bytes')
  // MP4 com som: tem de sair com exatamente os mesmos dados de áudio e a mesma duração
  const lerSom = () => p.evaluate(async url => { const f = url ? await (await fetch(url)).blob() : window.saida80, m = await Video80.ler(f), u = []; for (const a of m.som.am) u.push(await f.slice(a.o, a.o + a.z).arrayBuffer()); const h = await crypto.subtle.digest('SHA-256', await new Blob(u).arrayBuffer()); return { som: Array.from(new Uint8Array(h)).join(), amostras: u.length, dur: m.video.total / m.video.esc, quadros: m.video.am.length } }, fonteSom)
  let fonteSom = 'testes/clipe-com-som.mp4'
  await p.setInputFiles('#arquivo', path.join(raiz, fonteSom)); await p.waitForFunction(() => document.getElementById('salvar').textContent === 'Salvar vídeo', null, { timeout: 20000 }); await p.waitForTimeout(2500)
  await p.click('#salvar'); await p.waitForFunction(() => document.getElementById('salvar').textContent.includes('Baixar'), null, { timeout: 60000 })
  f = await baixar(); const antes = await lerSom(); await p.evaluate(b => { window.saida80 = new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))]) }, fs.readFileSync(f).toString('base64')); fonteSom = null; const depois = await lerSom()
  confere('vídeo sai com o som original', antes.som === depois.som && antes.amostras > 50, depois.amostras + ' amostras')
  confere('vídeo mantém quadros e duração', antes.quadros === depois.quadros && Math.abs(antes.dur - depois.dur) < .05, `${depois.quadros} quadros, ${depois.dur.toFixed(2)} s`)
  // recorte de pessoa: acha gente na foto de referência, não acha na cena sem ninguém e não conversa com a internet
  const q = await nav.newPage(), fora = []; q.on('request', r => { if (!r.url().startsWith(url) && !/^(blob|data):|^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url())) fora.push(r.url()) }); await q.goto(url)
  confere('recorte de pessoa carrega', await q.evaluate(() => estudio80.carregarIA()))
  const rec = () => q.evaluate(() => { estudio80.escolher(3); estudio80.desenhar(1.2); return estudio80.recorte() }), vazio = await rec()
  await q.setInputFiles('#arquivo', path.join(raiz, 'docs/inspiracao/polaroid.webp')); await q.waitForFunction(() => document.getElementById('exemplo').hidden && !document.getElementById('aviso').textContent); const cheio = await rec()
  confere('recorte separa a pessoa e ignora cena vazia', vazio.gente === 0 && cheio.gente > .9, `sem ninguém ${vazio.gente}, com pessoa ${cheio.gente}`)
  // captura de tela: foto pequena no meio de uma tela alta
  const tela = await q.evaluate(async b => { const i = new Image(); i.src = 'data:image/webp;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = 1080; c.height = 2400; const g = c.getContext('2d'); g.fillStyle = '#1c2333'; g.fillRect(0, 0, 1080, 2400); g.drawImage(i, 190, 500, 700, 700 * i.height / i.width); estudio80.usar(c, 'foto', 'tela'); estudio80.escolher(3); estudio80.desenhar(1.2); return estudio80.recorte() }, fs.readFileSync(path.join(raiz, 'docs/inspiracao/polaroid.webp')).toString('base64'))
  confere('recorte acha a foto dentro de uma captura de tela', tela.gente > .9, `pessoa ${tela.gente}, dúvida ${tela.duvida.toFixed(2)}`)
  confere('estatísticas da biblioteca removidas', !/odml|v1\/log/.test(fs.readFileSync(path.join(raiz, 'ia/visao.js'), 'utf8')))
  confere('página não consegue enviar dados para fora', await q.evaluate(() => fetch('https://example.com/', { mode: 'no-cors' }).then(() => false, () => true)) && fora.length === 0, fora.join(' '))
  await nav.close(); srv.close(); console.log(erros ? erros + ' erro(s)' : 'Tudo certo'); process.exit(erros ? 1 : 0)
})()
