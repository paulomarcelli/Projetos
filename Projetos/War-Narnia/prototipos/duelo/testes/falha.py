exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 p.route('**/*/fauno.*',lambda r:r.abort())
 start();p.click('[data-ir=preparar]');p.click('#comecar');p.wait_for_timeout(1400)
 print(p.evaluate("({pronto:!!window.__duelo,erro:document.querySelector('#falhou')?.innerText,arte:window.__duelo?.textures.exists('fauno')})"),errors[:4])
 assert 'Não foi possível abrir a batalha.' in p.inner_text('#falhou')
 assert p.is_visible('#repetir-carga') and p.is_visible('#cancelar-carga')
 p.unroute('**/*/fauno.*');p.click('#repetir-carga');p.wait_for_function('!!window.__duelo?.textures.exists("fauno")');print('retry ok')
 b.close()
""")
