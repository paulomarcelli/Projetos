exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 start();p.click('[data-ir=nova]');p.check('#navios');p.click('#comecar-partida');p.click('#ir-mapa');p.wait_for_selector('.porto')
 assert p.locator('.porto').count()==14
 p.evaluate('''()=>{let s=JSON.parse(localStorage['war-narnia-partida']),j=s.ordem[s.vez];s.dono['passagem-do-norte']=j;s.dono.terebintia=1-j;s.dono['ilha-de-ramandu']=j;s.frota.navios={1:1-j};s.reforco=2;s.frota.bonus=0;s.rodada=2;localStorage['war-narnia-partida']=JSON.stringify(s)}''')
 start();p.click('#continuar');p.wait_for_selector('.porto img')
 assert p.locator('.porto svg').count()==13
 assert p.evaluate('Array.from(document.querySelectorAll(".porto")).every(el=>Math.abs(el.offsetWidth-el.offsetHeight)<=1)')
 snap('portos');p.click('#abrir-compras');p.click('#comprar-navio')
 assert p.is_hidden('#dlg-compras')
 assert p.is_disabled('[data-porto="1"]')
 assert p.locator('.litoral path[data-costa=passagem-do-norte]').count()==1
 snap('escolha')
 p.click('#cancelar-navio')
 assert p.evaluate('__partida().reforco')==2
 p.set_viewport_size({'width':390,'height':800})
 p.click('#abrir-compras');p.click('#comprar-navio');snap('celular')
 p.click('[data-porto="8"]')
 assert p.evaluate('__partida().frota.navios[8]===__partida().ordem[__partida().vez]')
 p.evaluate('''()=>{let s=__partida();delete s.frota.navios[8];s.reforco=2;localStorage['war-narnia-partida']=JSON.stringify(s)}''')
 p.set_viewport_size({'width':1440,'height':900});start();p.click('#continuar')
 p.click('#abrir-compras');p.click('#comprar-navio')
 p.locator('.litoral path[data-costa=passagem-do-norte]').click(position={'x':24,'y':16})
 assert p.evaluate('__partida().reforco')==0
 assert p.locator('.porto img').count()==2
 p.click('#proxima')
 p.click('#frota');p.get_by_text('Desafiar',exact=True).first.click();p.wait_for_selector('#mar canvas')
 p.click('#mar button');p.click('#mar button:visible:enabled')
 assert p.evaluate('Object.keys(JSON.parse(localStorage["war-narnia-partida"]).frota.navios).length')==1
 print(errors);assert not errors
 b.close()
""")
