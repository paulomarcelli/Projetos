exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 start();p.click('[data-ir=nova]');p.check('#navios');p.click('#comecar-partida');p.click('#ir-mapa');p.wait_for_selector('.porto')
 assert p.locator('.porto').count()==14
 p.evaluate('''()=>{let s=JSON.parse(localStorage['war-narnia-partida']),j=s.ordem[s.vez];s.dono['passagem-do-norte']=j;s.dono.terebintia=1-j;s.frota.navios={1:1-j};s.reforco=2;s.frota.bonus=0;s.rodada=2;localStorage['war-narnia-partida']=JSON.stringify(s)}''')
 start();p.click('#continuar');p.wait_for_selector('.porto img')
 assert p.locator('.porto svg').count()==13
 assert p.evaluate('Array.from(document.querySelectorAll(".porto")).every(el=>Math.abs(el.offsetWidth-el.offsetHeight)<=1)')
 snap('portos');p.locator('.porto').first.click();snap('rota');print(p.evaluate('Array.from(document.querySelectorAll("dialog[open]"),x=>x.id)'),flush=True);p.get_by_text('Construir',exact=True).first.click();p.click('#proxima')
 p.click('#frota');p.get_by_text('Desafiar',exact=True).first.click();p.wait_for_selector('#mar canvas')
 p.click('#mar button');p.click('#mar button:visible:enabled')
 assert p.evaluate('Object.keys(JSON.parse(localStorage["war-narnia-partida"]).frota.navios).length')==1
 print(errors);assert not errors
 b.close()
""")
