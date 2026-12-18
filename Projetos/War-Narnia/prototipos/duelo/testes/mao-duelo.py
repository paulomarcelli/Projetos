exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 start();p.click('[data-ir=nova]');p.click('#comecar-partida');p.click('#ir-mapa')
 p.wait_for_timeout(400)
 p.evaluate('''()=>{let s=JSON.parse(localStorage['war-narnia-partida']);s.rodada=2;s.fase='atacar';s.reforco=0;for(let id in s.exercitos)s.exercitos[id]=7;for(let [i,j] of s.jogadores.entries())j.invocacoes=i===s.ordem[s.vez]?['susana','pedro']:['lucia','jadis'];localStorage['war-narnia-partida']=JSON.stringify(s)}''')
 start();p.click('#continuar')
 p.locator('.marcador:not([aria-disabled])').first.click();p.locator('.alvo').first.click()
 p.wait_for_function('!!window.__duelo && document.querySelector("#espera").hidden')
 p.set_viewport_size({'width':390,'height':800});p.wait_for_timeout(150)
 assert p.locator('#magias [data-virar]').count()==0
 p.click('#ver-mao');snap('celular')
 for l,id,outro in [('ataque','susana','defesa'),('defesa','jadis','ataque')]:
  if l=='defesa':p.click('#ver-mao')
  assert not p.locator('#mao-'+outro+' [data-virar]').count()
  card=p.locator('#mao-'+l+' [data-virar='+id+']')
  card.click();p.wait_for_timeout(250);snap('verso-'+l)
  assert card.get_attribute('aria-pressed')=='true' and not p.locator('dialog[open]').count()
  assert not p.locator('.escolhida').count()
  card.click();assert card.get_attribute('aria-pressed')=='false'
  p.click('#mao-'+l+' [data-usar='+id+']')
  assert p.locator('.escolhida').count()==1 and p.is_hidden('#rolar')
  p.click('#confirmar-mao')
  assert not p.locator('#magias [data-virar]').count()
  if l=='ataque':
   assert p.is_hidden('#rolar');snap('passagem')
 snap('pronto');p.set_viewport_size({'width':1440,'height':900});snap('mesa')
 p.evaluate('__duelo.velocidade(4)');p.click('#rolar');p.wait_for_function('!__duelo.ocupado',timeout=15000)
 snap('depois');assert p.evaluate('__duelo.usadas.ataque')=='susana'
 p.click('#recuar');print(errors);assert not errors
 b.close()
""")
