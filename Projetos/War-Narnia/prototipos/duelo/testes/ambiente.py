"""Verifica cada fundo em movimento e o modo reduzido. Executar na pasta do jogo."""
exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 start();p.click('[data-ir=preparar]');p.click('#comecar')
 p.wait_for_function('!!window.__duelo && document.querySelector("#espera").hidden')
 for i in range(9):
  nome=p.evaluate('''i=>{const d=__duelo;document.querySelector('#cenario').selectedIndex=i;d.novo();
    d.almas.ataque.almas=4;d.almas.defesa.almas=2;d.atualizarPaineis();
    return d.paisagem.texture.key}''',i)
  p.wait_for_timeout(210)
  p.locator('#palco').screenshot(path=str(out/(nome+'.png')))
  first=p.evaluate('JSON.stringify(__duelo.clima.commandBuffer)')
  p.wait_for_timeout(150)
  assert first!=p.evaluate('JSON.stringify(__duelo.clima.commandBuffer)'),nome
 p.evaluate('__jogo.opcoes.movimento=true')
 p.wait_for_timeout(200)
 assert p.evaluate('__duelo.clima.commandBuffer.length')<10
 p.evaluate('__jogo.opcoes.movimento=false;__duelo.velocidade(3)')
 p.click('#confirmar-mao');p.click('#confirmar-mao');p.click('#rolar');p.wait_for_function('!__duelo.ocupado')
 p.locator('#palco').screenshot(path=str(out/'dados.png'))
 print(errors);assert not errors
 b.close()
""")
