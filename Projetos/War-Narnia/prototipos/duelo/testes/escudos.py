exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 start();p.click('[data-ir=nova]');p.click('[data-n-jogadores="4"]');p.click('#comecar-partida');p.click('#ir-mapa')
 p.wait_for_selector('.marcador svg')
 assert p.locator('.marcador svg').count()==42
 p.locator('.marcador:not([aria-disabled])').first.click()
 assert p.locator('.marcador svg').count()==42
 snap('Mapa')
 p.set_viewport_size({'width':390,'height':844});snap('Celular')
 p.set_viewport_size({'width':1440,'height':900});p.click('.menu-mini');p.click('[data-ir=preparar]');p.click('#comecar')
 p.wait_for_selector('#rolar');snap('Duelo')
 p.click('#rolar');p.wait_for_function('__duelo.ocupado')
 assert not errors,errors
 b.close()
""")
