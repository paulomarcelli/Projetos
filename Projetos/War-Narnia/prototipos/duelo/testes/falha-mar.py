"""Simula falha do fundo naval, verifica retorno e nova tentativa em DPR 2."""
exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 p=b.new_page(viewport={'width':1024,'height':768},device_scale_factor=2)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/cenarios/ilhas.webp',lambda r:r.abort())
 start();p.click('[data-ir=preparar]')
 for opcao in ['Voltar ao mapa','Tentar de novo']:
  p.click('#treino-mar')
  p.wait_for_selector('#mar p:text("Não foi possível abrir a batalha.")')
  if opcao=='Tentar de novo':p.unroute('**/cenarios/ilhas.webp')
  p.locator('#mar').get_by_text(opcao).click()
  if opcao=='Voltar ao mapa':p.wait_for_selector('#mar',state='detached')
 p.wait_for_selector('#mar canvas')
 assert p.locator('#mar').count()==1
 assert p.locator('#mar canvas').evaluate('el=>Math.abs(el.width-2*el.clientWidth)<=1')
 snap('recuperado')
 assert not errors,errors
 b.close()
""")
