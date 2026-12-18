exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 p.route('**/sprites/fauno.png',lambda r:r.abort())
 start();p.click('[data-ir=preparar]');p.click('#comecar');p.wait_for_timeout(1400)
 print(p.evaluate("({pronto:!!window.__duelo,erro:document.querySelector('#falhou')?.innerText,arte:window.__duelo?.textures.exists('fauno')})"),errors[:4])
 if p.locator('#repetir-carga').count():
  p.unroute('**/sprites/fauno.png');p.click('#repetir-carga');p.wait_for_function('!!window.__duelo?.textures.exists("fauno")');print('retry ok')
 b.close()
""")
