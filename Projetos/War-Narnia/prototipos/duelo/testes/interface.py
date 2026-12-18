exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 start();p.click('[data-ir=nova]');p.check('#navios');p.click('#comecar-partida');p.click('#ir-mapa')
 p.wait_for_timeout(600)
 p.evaluate('''()=>{let s=JSON.parse(localStorage['war-narnia-partida']);for(let j of s.jogadores){j.cartas=['cair-paravel','rio-shribble','lantern-waste','galma','terebintia'];j.invocacoes=['lucia','susana']}localStorage['war-narnia-partida']=JSON.stringify(s)}''')
 start();p.click('#continuar');snap('fechada');p.click('#monte-territorio');snap('cinco')
 for i in range(3):p.locator('#mao [data-carta]').nth(i).click()
 snap('troca');p.locator('#mao .ver').first.click();snap('lupa');p.click('#ampliada button:last-child')
 p.click('#monte-invocacao');snap('invocacoes')
 p.locator('#invocacoes .ver').first.click();p.click('#ampliada .grimorio');snap('poder');p.keyboard.press('Escape')
 p.set_viewport_size({'width':390,'height':844});p.click('#monte-territorio');p.locator('#suporte').scroll_into_view_if_needed();snap('celular')
 p.set_viewport_size({'width':1440,'height':900});p.click('#frota');snap('portos');p.keyboard.press('Escape')
 p.click('.menu-mini');p.click('[data-ir=preparar]')
 for i,(a,d) in enumerate([('fauno','boggle'),('telmarino','calormano')]):
  p.select_option('#quem-ataque',a);p.select_option('#quem-defesa',d);p.click('#treino-mar');p.wait_for_selector('#mar canvas');snap('naval'+str(i))
  p.click('#mar button');p.wait_for_timeout(650);snap('tiro'+str(i));p.click('#mar button:visible:enabled')
 print(errors);assert not errors
 b.close()
""")
