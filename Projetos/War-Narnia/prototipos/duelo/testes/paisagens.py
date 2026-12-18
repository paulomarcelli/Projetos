"""python testes/paisagens.py 1 DIRETORIO"""
exec(open('testes/navegador.py').read().split(' start();p.click')[0]+"""
 import base64
 url+='Jogar.html'
 p.set_default_timeout(30000)
 start();p.click('[data-ir=preparar]');p.click('#comecar')
 p.wait_for_function('!!window.__duelo && document.querySelector("#espera").hidden')
 p.context.set_offline(True)
 for i,id in enumerate(['bosque','ilhas','neve','beruna','lampiao','cavernas','planicies','tashbaan','cair']):
  p.evaluate('''id=>{document.querySelector('#cenario').value=id;__duelo.novo()}''',id)
  p.wait_for_timeout(220)
  for j in range(24):
   data=p.evaluate('''async()=>{await new Promise(r=>setTimeout(r,65));return document.querySelector('#palco canvas').toDataURL('image/jpeg',.91).split(',')[1]}''')
   (out/('%03d.jpg'%(i*24+j))).write_bytes(base64.b64decode(data))
 print(errors);assert not errors
 b.close()
""")
