"""python testes/navegador.py 50 /tmp/depois  (Playwright + Chromium + Pillow)"""
from playwright.sync_api import sync_playwright
import io,sys,json,threading,os,itertools
from pathlib import Path
from PIL import Image,ImageStat
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
os.chdir(Path(__file__).resolve().parents[1])
n=int(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/'%server.server_port
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':1440,'height':900})
 errors=[];failed=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' and '404' not in m.text else None)
 p.set_default_timeout(8000)
 def start():
  p.goto(url);p.click('.abrir')
 def snap(name):
  p.wait_for_timeout(370);p.screenshot(path=str(out/(name+'.png')))
 start();p.click('[data-ir=nova]');p.click('#comecar-partida');p.click('#ir-mapa')
 p.evaluate("""()=>{let s=JSON.parse(localStorage['war-narnia-partida']);s.rodada=2;s.fase='atacar';s.reforco=0;for(let id in s.exercitos)s.exercitos[id]=7;for(let j of s.jogadores){j.cartas=['cair-paravel','rio-shribble','lantern-waste','galma','terebintia'];j.invocacoes=['lucia','susana']}localStorage['war-narnia-partida']=JSON.stringify(s)}""")
 start();p.click('#continuar')
 p.evaluate("""()=>{window.times=[];let t=performance.now();function f(now){times.push([now,now-t]);t=now;requestAnimationFrame(f)}requestAnimationFrame(f)}""")
 p.wait_for_timeout(500)
 p.click('#monte-territorio');p.wait_for_timeout(400)
 if p.locator('#mao').is_visible():p.click('#monte-territorio')
 p.locator('.marcador:not([aria-disabled])').first.click();p.locator('.alvo').first.click()
 p.wait_for_function('!!window.__duelo');p.wait_for_timeout(650);p.click('#recuar');p.wait_for_timeout(500)
 values=p.evaluate('times.slice(2)');ms=[round(t,2) for _,t in values];(out/'quadros.json').write_text(json.dumps(values))
 print('perfil',len(ms),sum(x>16 for x in ms),sum(x>50 for x in ms),max(ms),round(len(ms)*1000/sum(ms),1),flush=True)
 p.click('.menu-mini');p.click('#continuar');snap('fechada')
 if not p.locator('#mao').is_visible():p.click('#monte-territorio')
 snap('mao')
 p.click('.menu-mini');p.click('[data-ir=preparar]')
 ps=list(itertools.permutations(['fauno','boggle','telmarino','calormano'],2))
 for i in range(n):
  a,d=ps[i%12]
  if i%10==0:start();p.click('[data-ir=preparar]')
  p.select_option('#quem-ataque',a);p.select_option('#quem-defesa',d)
  p.select_option('#cenario',index=i%9)
  try:
   p.click('#comecar')
   p.wait_for_function("""([a,d])=>window.__duelo?.atacanteId===a && __duelo.defensorId===d && !document.querySelector('#tela-batalha').hidden && !document.querySelector('#espera:not([hidden])')""",arg=[a,d])
   p.wait_for_timeout(370)
   im=Image.open(io.BytesIO(p.locator('#palco').screenshot())).convert('RGB')
   assert max(ImageStat.Stat(im).stddev)>15,'tela uniforme'
   if i<12:im.save(out/('arena%02d.png'%i))
   if i<12:
    p.evaluate("__duelo.velocidade(6)")
    p.click("#confirmar-mao");p.click("#confirmar-mao");p.click("#rolar");p.wait_for_function("!__duelo.ocupado")
   assert p.evaluate('''()=>{let d=__duelo;return [d.atacanteId,d.defensorId].every(id=>d.lutadores[id].s.visible && d.textures.exists(id))}''')
   p.click('#tela-batalha [data-ir=preparar]')
  except Exception as e:
   failed.append([i,str(e)[:180]]);start();p.click('[data-ir=preparar]')
 print('batalhas',n,'falhas',failed,'console',errors,flush=True)
 b.close()
 assert not failed and not errors
