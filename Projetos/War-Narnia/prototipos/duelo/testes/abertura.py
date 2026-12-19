exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 p.set_default_timeout(20000)
 p.add_init_script('''window.notas=0;const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){notas++;return start.apply(this,args)}''')
 for arquivo in ['','Jogar.html']:
  p.goto(url+arquivo)
  assert p.evaluate("notas===0 && !document.querySelector('audio')")
  p.click('.abrir')
  p.wait_for_function('notas>=3')
  p.click('[data-ir=nova]');p.click('#comecar-partida')
  p.click('#ir-mapa');p.click('.menu-mini')
 print(errors);assert not errors
 b.close()
""")
