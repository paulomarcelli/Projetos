exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 p.set_default_timeout(20000)
 for arquivo in ['','Jogar.html']:
  p.goto(url+arquivo)
  p.evaluate("window.intro=document.querySelector('#trilha-abertura')")
  assert p.evaluate('intro.paused')
  p.click('.abrir')
  p.wait_for_function('intro.currentTime>.4 && !intro.paused')
  print(arquivo,p.evaluate('[intro.duration,intro.currentTime]'),flush=True)
  p.click('[data-ir=nova]');p.click('#comecar-partida')
  p.wait_for_function('intro.paused')
  p.click('#ir-mapa');p.click('.menu-mini');p.wait_for_timeout(600)
  assert p.evaluate('intro.paused')
 print(errors);assert not errors
 b.close()
""")
