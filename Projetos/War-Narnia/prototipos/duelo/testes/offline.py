exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 url+='Jogar.html'
 p.on('requestfailed',lambda r:print(r.url[:120],r.failure))
 p.set_default_timeout(30000);start();p.click('[data-ir=opcoes]');p.locator('#musica').fill('0.17');p.locator('#efeitos').fill('0.25')
 p.reload();p.context.set_offline(True);p.click('.abrir')
 assert p.input_value('#musica')=='0.17' and p.input_value('#efeitos')=='0.25'
 p.click('[data-ir=preparar]');p.click('#treino-mar');p.wait_for_selector('#mar canvas');p.keyboard.press('Escape')
 p.click('#comecar');p.wait_for_function('!!window.__duelo');p.click('#ver-mao');p.locator('#mao-ataque [data-usar=jadis]').click();p.click('#confirmar-mao');p.click('#confirmar-mao')
 p.click('#rolar');p.wait_for_function('!__duelo.ocupado',timeout=18000)
 snap('offline')
 print(errors);assert not errors
 b.close()
""")
