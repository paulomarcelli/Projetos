from boot import *
from pathlib import Path
out=Path('docs/capturas')
p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
p.set_default_timeout(6000)
E=p.evaluate
p.goto(serve('dist/client'))
p.tap('[data-ir=menu]');p.tap('[data-ir=preparo]')
p.select_option('#qtd','6');p.select_option('#bots','0')
p.tap('#jogarLocal')
E("""()=>{
 const s=online;s.order=[0,1];s.turno=2;s.exercitos.forEach((e,i)=>{e.casa=i%2;e.tropas=4})
 s.exercitos[[...vizinhos[8]][0]].casa=1;s.pool=0;s.hands[0]=[0,2,4,6,8,10];s.ships={0:{h:0,hp:3},25:{h:1,hp:3}}
 renderNet();fonte=8;guias()
}""")
for x,y in [(320,568),(390,844),(844,390),(768,1024),(1024,768),(820,1180),(1180,820),(1280,720)]:
 p.set_viewport_size({'width':x,'height':y})
 E('window.scrollTo(0,0)')
 p.wait_for_timeout(160)
 name=str(x)+'x'+str(y)
 def shot(kind):
  if x in (390,844,768,1024):p.screenshot(path=str(out/(name+'-'+kind+'.png')))
 print(name,E('[document.documentElement.scrollWidth, $("atalhos").offsetWidth]'),flush=True)
 assert E('document.documentElement.scrollWidth<=innerWidth+1')
 shot('mapa')
 p.tap('[data-acao=mais]');assert E('z>1')
 p.tap('[data-acao=reset]');assert E('z===1')
 for k in ['arena','baia']:
  if k=='arena':E('arenaReal(8,[...vizinhos[8]][0])')
  else:E('abrirMar(0,25)')
  p.wait_for_selector('#'+k+'[open]')
  p.wait_for_timeout(150)
  shot(k)
  if k=='arena':E("faixa('fimTerra',0,1,true,'Winterfell conquistado');$('ocupacao').innerHTML='<button>1 tropa</button><button>2 tropas</button><button>3 tropas</button>';$('veredito').textContent='ATAQUE PERDE 1 · DEFESA PERDE 2'")
  else:E("faixa('fimMar',0,1,true,'Navio recolhido')")
  rect=E('''k=>{const d=$(k),btn=$(k==='arena'?'rolarTerra':'salva');return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,btn.getBoundingClientRect().bottom-innerHeight]}''',k)
  print(k,rect,flush=True)
  assert rect[0]<3 and rect[2]<=0
  E('$("'+k+'").close()')
  p.wait_for_timeout(100)
b.close()
