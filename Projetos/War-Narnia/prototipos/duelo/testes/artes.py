"""python testes/artes.py 1 DIRETORIO [pasta do checkpoint]"""
exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 if len(sys.argv)>3:os.chdir(sys.argv[3])
 for width,height,dpr in [(1920,1080,1),(2560,1440,1),(390,844,2)]:
  p=b.new_page(viewport={'width':width,'height':height},device_scale_factor=dpr)
  p.on('pageerror',lambda e:errors.append(str(e)))
  start();p.click('[data-ir=preparar]');p.click('#comecar');p.wait_for_function('!!window.__duelo')
  p.wait_for_timeout(500)
  for id in p.evaluate('Object.keys(__duelo.lutadores)'):
   p.evaluate('''id=>{const d=__duelo;d.atacanteId=id;d.defensorId=id==='boggle'?'fauno':'boggle';d.posicionar();d.lutadores[id].s.stop().setFrame(0)}''',id)
   p.wait_for_timeout(95)
   im=Image.open(io.BytesIO(p.locator('#palco').screenshot()))
   w,h=im.size
   im.crop((int(w*.03),int(h*.35),int(w*.47),int(h*.87))).save(out/(str(width)+'-'+id+'.png'))
  p.close()
 print(errors);assert not errors
 b.close()
""")
