// Conversão de vídeo sem gravar a tela: lê o MP4/MOV por partes, passa cada quadro pelo efeito,
// codifica de novo e copia o som sem mexer. Usa WebCodecs, sem biblioteca externa.
const Video80 = (() => {
  const txt = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3))
  const ver = async (f, a, b) => new DataView(await f.slice(a, b).arrayBuffer())
  // caixas filhas entre [a, b) de um DataView
  function caixas(d, a = 0, b = d.byteLength) {
    const l = []
    while (a + 8 <= b) {
      let n = d.getUint32(a), c = 8
      if (n === 1) { n = Number(d.getBigUint64(a + 8)); c = 16 } else if (n === 0) n = b - a
      if (n < c || a + n > b) break
      l.push({ t: txt(d, a + 4), i: a + c, f: a + n }); a += n
    }
    return l
  }
  const achar = (d, cx, ...cam) => { let r = cx; for (const t of cam) { r = caixas(d, r.i, r.f).find(x => x.t === t); if (!r) return null } return r }
  const bytes = (d, c) => new Uint8Array(d.buffer, d.byteOffset + c.i, c.f - c.i).slice()
  const h2 = n => n.toString(16).padStart(2, '0')

  async function moovDe(f) {
    let a = 0
    while (a + 8 <= f.size) {
      const d = await ver(f, a, a + 16); if (d.byteLength < 8) break
      let n = d.getUint32(0); if (n === 1) n = Number(d.getBigUint64(8)); else if (n === 0) n = f.size - a
      if (n < 8) break
      if (txt(d, 4) === 'moov') return ver(f, a, a + n)
      a += n
    }
    throw Error('formato')
  }

  function lerFaixa(d, trak, escFilme) {
    const mdia = achar(d, trak, 'mdia'), hdlr = achar(d, mdia, 'hdlr'), tipo = txt(d, hdlr.i + 8)
    if (tipo !== 'vide' && tipo !== 'soun') return null
    const mdhd = achar(d, mdia, 'mdhd'), v1 = d.getUint8(mdhd.i) === 1, esc = d.getUint32(mdhd.i + (v1 ? 20 : 12))
    const stbl = achar(d, mdia, 'minf', 'stbl'), q = t => achar(d, stbl, t), stsd = q('stsd')
    const ent = caixas(d, stsd.i + 8, stsd.f)[0]; if (!ent) return null
    const r = { tipo, esc, cod: ent.t }
    // atraso (edição vazia) e início dentro da mídia
    let atraso = 0, media = 0
    const elst = achar(d, trak, 'edts', 'elst')
    if (elst) { const v = d.getUint8(elst.i), n = d.getUint32(elst.i + 4); let o = elst.i + 8
      for (let i = 0; i < n; i++) { const du = v ? Number(d.getBigUint64(o)) : d.getUint32(o), m = v ? Number(d.getBigInt64(o + 8)) : d.getInt32(o + 4); o += v ? 20 : 12; if (m < 0) atraso += du / escFilme; else { media = m; break } } }
    r.atraso = atraso; r.media = media
    // tabelas de amostras
    const stsz = q('stsz'), fixo = d.getUint32(stsz.i + 4), n = d.getUint32(stsz.i + 8)
    const tam = i => fixo || d.getUint32(stsz.i + 12 + i * 4)
    const co = q('stco'), c64 = q('co64'), nc = d.getUint32((co || c64).i + 4), pos = i => co ? d.getUint32(co.i + 8 + i * 4) : Number(d.getBigUint64(c64.i + 8 + i * 8))
    const stsc = q('stsc'), ns = d.getUint32(stsc.i + 4), am = Array(n); let k = 0
    for (let c = 0, s = 0; c < nc && k < n; c++) {
      while (s + 1 < ns && d.getUint32(stsc.i + 8 + (s + 1) * 12) <= c + 1) s++
      let o = pos(c); for (let j = d.getUint32(stsc.i + 12 + s * 12); j && k < n; j--) { const z = tam(k); am[k++] = { o, z, chave: false }; o += z }
    }
    am.length = k
    const stts = q('stts'), nt = d.getUint32(stts.i + 4); let t = 0, a = 0
    for (let i = 0; i < nt; i++) { const c = d.getUint32(stts.i + 8 + i * 8), du = d.getUint32(stts.i + 12 + i * 8); for (let j = 0; j < c && a < k; j++, a++) { am[a].dts = am[a].pts = t; am[a].d = du; t += du } }
    r.total = t
    const ctts = q('ctts'); if (ctts) { const m = d.getUint32(ctts.i + 4); a = 0; for (let i = 0; i < m; i++) { const c = d.getUint32(ctts.i + 8 + i * 8), v = d.getInt32(ctts.i + 12 + i * 8); for (let j = 0; j < c && a < k; j++, a++) am[a].pts += v } }
    const stss = q('stss'); if (stss) { const m = d.getUint32(stss.i + 4); for (let i = 0; i < m; i++) { const x = am[d.getUint32(stss.i + 8 + i * 4) - 1]; if (x) x.chave = true } } else am.forEach(x => x.chave = true)
    r.am = am
    if (tipo === 'vide') {
      const tk = achar(d, trak, 'tkhd'), m = tk.i + (d.getUint8(tk.i) === 1 ? 52 : 40)
      r.giro = (Math.round(Math.atan2(d.getInt32(m + 4), d.getInt32(m)) / (Math.PI / 2)) * 90 + 360) % 360
      r.w = d.getUint16(ent.i + 24); r.h = d.getUint16(ent.i + 26)
      const ex = caixas(d, ent.i + 78, ent.f), cx = x => ex.find(e => e.t === x), avc = cx('avcC'), hvc = cx('hvcC'), vpc = cx('vpcC'), av1 = cx('av1C')
      if (avc) { const b = bytes(d, avc); r.desc = b; r.codec = 'avc1.' + h2(b[1]) + h2(b[2]) + h2(b[3]) }
      else if (hvc) {
        const b = bytes(d, hvc), v = new DataView(b.buffer); let c = v.getUint32(2), inv = 0; for (let i = 0; i < 32; i++) { inv = inv * 2 + (c & 1); c >>>= 1 }
        const res = [...b.slice(6, 12)]; while (res.length && !res[res.length - 1]) res.pop()
        r.desc = b; r.codec = `hvc1.${['', 'A', 'B', 'C'][b[1] >> 6]}${b[1] & 31}.${inv.toString(16)}.${b[1] & 32 ? 'H' : 'L'}${b[12]}` + res.map(x => '.' + x.toString(16)).join('')
      } else if (vpc) { const b = bytes(d, vpc), p = n => String(n).padStart(2, '0'); r.codec = `vp09.${p(b[4])}.${p(b[5])}.${p(b[6] >> 4)}` }
      else if (av1) { const b = bytes(d, av1); r.codec = `av01.${b[1] >> 5}.${String(b[1] & 31).padStart(2, '0')}${b[2] & 128 ? 'H' : 'M'}.${b[2] & 64 ? '10' : '08'}` }
    } else {
      const v = d.getUint16(ent.i + 8); r.canais = d.getUint16(ent.i + 16); r.taxa = d.getUint16(ent.i + 24)
      const ini = ent.i + 28 + (v === 1 ? 16 : v === 2 ? 36 : 0), ex = caixas(d, ini, ent.f), w = ex.find(e => e.t === 'wave'), es = ex.find(e => e.t === 'esds') || (w && caixas(d, w.i, w.f).find(e => e.t === 'esds'))
      if (ent.t === 'mp4a' && es) r.esds = bytes(d, es)
    }
    return r
  }

  async function ler(f) {
    const d = await moovDe(f), raiz = { i: 8, f: d.byteLength }
    if (achar(d, raiz, 'mvex')) throw Error('formato')
    const mv = achar(d, raiz, 'mvhd'), esc = d.getUint32(mv.i + (d.getUint8(mv.i) === 1 ? 20 : 12))
    const fx = caixas(d, raiz.i, raiz.f).filter(x => x.t === 'trak').map(t => { try { return lerFaixa(d, t, esc) } catch { return null } }).filter(x => x && x.am.length)
    const video = fx.find(x => x.tipo === 'vide' && x.codec), sons = fx.filter(x => x.tipo === 'soun'), som = sons.find(x => x.esds) || null
    if (!video || (sons.length && !som)) throw Error('formato')
    return { video, som }
  }

  // ---------- escrita ----------
  const u8 = (...n) => new Uint8Array(n), u16 = n => u8(n >> 8 & 255, n & 255), u32 = n => u8(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255)
  const junta = l => { const r = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let o = 0; for (const b of l) { r.set(b, o); o += b.length } return r }
  const asc = s => Uint8Array.from(s, c => c.charCodeAt(0)), cx = (t, ...l) => { const c = junta(l); return junta([u32(c.length + 8), asc(t), c]) }, z = n => new Uint8Array(n)
  const tabela = l => { const r = new Uint8Array(l.length * 4), d = new DataView(r.buffer); l.forEach((v, i) => d.setUint32(i * 4, v)); return r }
  const rle = l => { const r = []; for (const v of l) { if (r.length && r[r.length - 1] === v) r[r.length - 2]++; else r.push(1, v) } return r }
  const MAT = junta([u32(65536), z(12), u32(65536), z(12), u32(0x40000000)])
  // fx: {video, esc, w, h, ent, dur:[...], tam:[...], chaves|null, blocos:[[posição, quantas]], atraso(s), media}
  function moov(fxs, base) {
    const seg = f => f.dur.reduce((a, b) => a + b, 0) / f.esc, tot = Math.max(...fxs.map(f => seg(f) + f.atraso))
    return cx('moov', cx('mvhd', z(12), u32(1000), u32(Math.round(tot * 1000)), u32(65536), u16(256), z(10), MAT, z(24), u32(fxs.length + 1)), ...fxs.map((f, i) => {
      const s = seg(f), ms = Math.round((s - f.media / f.esc) * 1000), vazio = Math.round(f.atraso * 1000), sc = []
      f.blocos.forEach(([, n], k) => { if (!sc.length || sc[sc.length - 2] !== n) sc.push(k + 1, n, 1) })
      const ed = vazio || f.media ? [cx('edts', cx('elst', z(4), u32(vazio ? 2 : 1), ...(vazio ? [u32(vazio), u32(0xffffffff), u32(65536)] : []), u32(ms), u32(f.media), u32(65536)))] : []
      const tt = rle(f.dur)
      return cx('trak', cx('tkhd', u32(3), z(8), u32(i + 1), z(4), u32(ms + vazio), z(12), u16(f.video ? 0 : 256), z(2), MAT, u32(f.video ? f.w * 65536 : 0), u32(f.video ? f.h * 65536 : 0)), ...ed,
        cx('mdia', cx('mdhd', z(12), u32(f.esc), u32(Math.round(s * f.esc)), u16(0x55c4), z(2)), cx('hdlr', z(8), asc(f.video ? 'vide' : 'soun'), z(13)),
          cx('minf', f.video ? cx('vmhd', u32(1), z(8)) : cx('smhd', z(8)), cx('dinf', cx('dref', z(4), u32(1), cx('url ', u32(1)))),
            cx('stbl', cx('stsd', z(4), u32(1), f.ent), cx('stts', z(4), u32(tt.length / 2), tabela(tt)), ...(f.chaves ? [cx('stss', z(4), u32(f.chaves.length), tabela(f.chaves))] : []),
              cx('stsc', z(4), u32(sc.length / 3), tabela(sc)), cx('stsz', z(8), u32(f.tam.length), tabela(f.tam)), cx('stco', z(4), u32(f.blocos.length), tabela(f.blocos.map(b => b[0] + base)))))))
    }))
  }
  const entVideo = (t, w, h, conf) => cx(t, z(6), u16(1), z(16), u16(w), u16(h), u32(0x480000), u32(0x480000), z(4), u16(1), z(32), u16(24), u16(65535), conf)

  async function codificador(w, h, fps, bitrate) {
    for (const codec of ['avc1.640033', 'avc1.64002a', 'avc1.4d0033', 'avc1.42e033', 'avc1.42e028', 'avc1.42e01f', 'vp09.00.51.08', 'vp09.00.40.08']) {
      for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
      const c = { codec, width: w, height: h, bitrate, framerate: fps, hardwareAcceleration, latencyMode: 'quality', ...(codec[0] === 'a' ? { avc: { format: 'avc' } } : {}) }
      if ((await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) return c
      }
    }
    throw Error('codificador')
  }
  const espera = o => new Promise(r => { const t = setTimeout(f, 60); function f() { clearTimeout(t); o.removeEventListener?.('dequeue', f); r() } o.addEventListener?.('dequeue', f) })

  async function preparar(f) {
    if (!self.VideoEncoder || !self.VideoDecoder) throw Error('navegador')
    const m = await ler(f), v = m.video, c = { codec: v.codec, codedWidth: v.w, codedHeight: v.h, ...(v.desc ? { description: v.desc } : {}) }
    if (!(await VideoDecoder.isConfigSupported(c).catch(() => ({}))).supported) throw Error('decodificador')
    return { ...m, conf: c, f }
  }

  // pintar(quadro, segundos) desenha no canvas de saída; andamento(0..1); parar() → true cancela
  async function converter({ f, video: v, som, conf }, { canvas, pintar, andamento, parar, bitrate }) {
    const w = canvas.width, h = canvas.height, base = v.media / v.esc, dur = v.total / v.esc, media = v.am.length / Math.max(dur, .001), fps = Math.min(30, media), passo = media > 33 ? 1 / 30 : 0
    const ce = await codificador(w, h, fps || 30, bitrate)
    let partes = [], junto = [], pend = 0, pos = 0, erro = null, extra = null, prox = -1, ultChave = -9, quadros = 0
    const guarda = b => { junto.push(b); pend += b.length; pos += b.length; if (pend > 8e6) { partes.push(new Blob(junto)); junto = []; pend = 0 } }
    const sv = { video: true, esc: 90000, w, h, ts: [], dur: [], tam: [], chaves: [], blocos: [], atraso: 0, media: 0 }
    const enc = new VideoEncoder({ error: e => erro = e, output: (c, m) => {
      const b = new Uint8Array(c.byteLength); c.copyTo(b); if (m?.decoderConfig?.description) { const x = m.decoderConfig.description; extra = new Uint8Array(ArrayBuffer.isView(x) ? x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) : x.slice(0)) }
      sv.ts.push(c.timestamp); sv.tam.push(b.length); if (c.type === 'key') sv.chaves.push(sv.tam.length); sv.blocos.push([pos, 1]); guarda(b) } })
    enc.configure(ce)
    const giro = v.giro ? document.createElement('canvas') : null, gg = giro?.getContext('2d')
    const dec = new VideoDecoder({ error: e => erro = e, output: q => {
      try {
        const t = q.timestamp / 1e6
        if (erro || t < -1e-4 || (passo && t < prox - .004)) return
        prox = passo ? Math.max(prox + passo, t + passo / 2) : 0
        let img = q
        if (giro) { const a = q.displayWidth, b = q.displayHeight, d = v.giro % 180; giro.width = d ? b : a; giro.height = d ? a : b; gg.translate(giro.width / 2, giro.height / 2); gg.rotate(v.giro * Math.PI / 180); gg.drawImage(q, -a / 2, -b / 2); gg.resetTransform(); img = giro }
        pintar(img, t); const n = new VideoFrame(canvas, { timestamp: q.timestamp }), chave = t - ultChave >= 2; if (chave) ultChave = t
        enc.encode(n, { keyFrame: chave }); n.close(); quadros++; andamento(Math.min(1, t / dur))
      } catch (e) { erro = e } finally { q.close() } } })
    dec.configure(conf)
    const buscar = async l => { let a = Infinity, b = 0, s = 0; for (const x of l) { a = Math.min(a, x.o); b = Math.max(b, x.o + x.z); s += x.z }
      if (b - a < Math.max(s * 3, 4e6) && b - a < 48e6) { const u = new Uint8Array(await f.slice(a, b).arrayBuffer()); return l.map(x => u.subarray(x.o - a, x.o - a + x.z)) }
      return Promise.all(l.map(async x => new Uint8Array(await f.slice(x.o, x.o + x.z).arrayBuffer()))) }
    const sa = som && { video: false, esc: som.esc, dur: som.am.map(x => x.d), tam: [], chaves: null, blocos: [], atraso: som.atraso, media: som.media, ent: cx('mp4a', z(6), u16(1), z(8), u16(som.canais), u16(16), z(4), u32(som.taxa * 65536), cx('esds', som.esds)) }
    let ia = 0
    const somAte = async t => { if (!som) return; const l = []; while (ia < som.am.length && som.am[ia].dts / som.esc <= t) l.push(som.am[ia++]); if (!l.length) return; const bs = await buscar(l), u = junta(bs); sa.blocos.push([pos, l.length]); l.forEach(x => sa.tam.push(x.z)); guarda(u) }
    try {
      for (let i = 0; i < v.am.length;) {
        const l = []; let s = 0; while (i < v.am.length && l.length < 30 && (s < 6e6 || !l.length)) { s += v.am[i].z; l.push(v.am[i++]) }
        const bs = await buscar(l)
        for (let k = 0; k < l.length; k++) {
          while (!erro && !parar() && (dec.decodeQueueSize > 10 || enc.encodeQueueSize > 6)) await espera(enc.encodeQueueSize > 6 ? enc : dec)
          if (erro) throw erro; if (parar()) throw Error('cancelado')
          dec.decode(new EncodedVideoChunk({ type: l[k].chave ? 'key' : 'delta', timestamp: Math.round((l[k].pts / v.esc - base) * 1e6), duration: Math.round(l[k].d / v.esc * 1e6), data: bs[k] }))
        }
        await somAte(l[l.length - 1].dts / v.esc)
      }
      await dec.flush(); await enc.flush(); if (erro) throw erro; if (parar()) throw Error('cancelado'); await somAte(Infinity)
      if (!quadros) throw Error('vazio')
    } finally { if (dec.state !== 'closed') dec.close(); if (enc.state !== 'closed') enc.close() }
    if (sv.ts.some((t, i) => i && t <= sv.ts[i - 1])) throw Error('ordem')
    const t9 = sv.ts.map(t => Math.round(t * .09)); sv.dur = t9.map((t, i) => i + 1 < t9.length ? t9[i + 1] - t : Math.round(90000 / (fps || 30))); sv.atraso = v.atraso + sv.ts[0] / 1e6
    sv.ent = ce.codec[0] === 'a' ? entVideo('avc1', w, h, cx('avcC', extra)) : entVideo('vp09', w, h, cx('vpcC', u32(0x1000000), u8(0, +ce.codec.slice(8, 10), 0x82, 1, 1, 1, 0, 0)))
    if (junto.length) partes.push(new Blob(junto))
    const fxs = sa ? [sv, sa] : [sv], ft = cx('ftyp', asc('isom'), u32(512), asc('isomiso2mp41')), n = ft.length + moov(fxs, 0).length + 8
    return new Blob([ft, moov(fxs, n), u32(pos + 8), asc('mdat'), ...partes], { type: 'video/mp4' })
  }
  return { ler, preparar, converter }
})()
