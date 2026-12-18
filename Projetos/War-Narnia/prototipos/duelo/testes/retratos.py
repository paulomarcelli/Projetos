exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 url+='Jogar.html';p.set_default_timeout(25000)
 p.set_viewport_size({'width':524,'height':1200})
 start();p.click('[data-ir=nova]');p.click('#comecar-partida');p.click('#ir-mapa')
 p.click('#abrir-compras');p.wait_for_timeout(450)
 cards=p.locator('#loja-invocacoes .grimorio')
 assert cards.count()==6
 p.locator('#loja-invocacoes').screenshot(path=str(out/'Invocacoes.png'))
 for i in range(6):
  card=cards.nth(i);card.click();assert card.get_attribute('aria-pressed')=='true';card.click()
 print(errors);assert not errors
 b.close()
""")
