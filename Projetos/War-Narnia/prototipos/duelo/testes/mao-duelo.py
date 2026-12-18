exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 start();p.click('[data-ir=nova]');p.click('#comecar-partida');p.click('#ir-mapa')
 p.wait_for_timeout(400)
 p.evaluate('''()=>{let s=JSON.parse(localStorage['war-narnia-partida']);s.rodada=2;s.fase='atacar';s.reforco=0;for(let id in s.exercitos)s.exercitos[id]=7;for(let [i,j] of s.jogadores.entries())j.invocacoes=i===s.ordem[s.vez]?['susana','pedro']:['lucia','jadis'];localStorage['war-narnia-partida']=JSON.stringify(s)}''')
 start();p.click('#continuar')
 p.locator('.marcador:not([aria-disabled])').first.click();p.locator('.alvo').first.click()
 p.wait_for_function('!!window.__duelo && document.querySelector("#espera").hidden')
 p.set_viewport_size({'width':390,'height':800});p.wait_for_timeout(150)
 snap('celular')
 p.click('#mao-ataque [data-virar=susana]');p.wait_for_timeout(300);snap('verso')
 p.click('#fechar-poder');assert not p.locator('.escolhida').count()
 for l,id in [('ataque','susana'),('defesa','jadis')]:
  p.click('#mao-'+l+' [data-virar='+id+']');p.click('#escolher-poder')
 assert p.locator('.escolhida').count()==2
 snap('pronto');p.set_viewport_size({'width':1440,'height':900});snap('mesa')
 p.evaluate('__duelo.velocidade(4)');p.click('#rolar');p.wait_for_function('!__duelo.ocupado',timeout=15000)
 snap('depois');assert p.evaluate('__duelo.usadas.ataque')=='susana'
 p.click('#recuar');print(errors);assert not errors
 b.close()
""")
