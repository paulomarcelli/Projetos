from boot import *
from pathlib import Path
from time import sleep
path=Path('docs/capturas');path.mkdir(exist_ok=True,parents=True)
def snap(name):
 p.screenshot(path=str(path/(name+'.png')))
def click(id):p.locator('#'+id).click()
p.goto(serve('dist/client'))
p.click('[data-ir=menu]')
p.click('[data-ir=preparo]')
E("$('bots').value=0")
click('jogarLocal')
E("""()=>{
 const s=online
 s.order=[0,1];s.humans=2;s.turno=2;s.missoes=casas.map(()=>['Missão',0,1,2,3,4,5,6,7,8,9])
 s.exercitos.forEach((e,i)=>{e.casa=i%2;e.tropas=1})
 s.pool=10;renderNet()
 window.sel=()=>[...vizinhos[8]]
 window.press=i=>els[i].dispatchEvent(new MouseEvent('click',{bubbles:true}))
 window.seedDice=(...vals)=>{const saved=Math.random;Math.random=()=>{const v=vals.shift();if(!vals.length)Math.random=saved;return (v-.5)/6}}
 window.prep=(h=0,k=1,na=5,nd=3)=>{
 const s=online;s.order=[h,k];s.turno=2;s.winner=null;s.moved=false;s.pool=0;s.humans=2;s.used=[];s.ships={};fonte=-1
 s.exercitos.forEach((e,i)=>{e.casa=i%2?k:h;e.tropas=2})
 const j=sel()[0];s.exercitos[8]={casa:h,tropas:na};s.exercitos[j]={casa:k,tropas:nd}
 s.exercitos[0]={casa:h,tropas:4};s.exercitos[25]={casa:k,tropas:4}
 s.ships={0:{h,hp:3},25:{h:k,hp:3}}
 renderNet();return j
 }
 for(let i=0;i<10;i++)press(8)
}""")
for h in [0,2,4,6]:
 if h==6:
  E('prep();press(0);press(25)')
  p.wait_for_selector('#baia[open]')
 else:
  E(f'prep({h},{h+1});press(8);press(sel()[0])')
  p.wait_for_selector('#arena[open]')
 state="JSON.stringify([online.rev,exercitos,online.ships,$('arena').dataset.golpes,combate?.inicio,$('veredito').textContent])"
 old=E(state)
 p.wait_for_timeout(30000)
 assert E(state)==old
 assert E("!document.querySelector('.cubo:not(.espera)')")
 print('30s sem combate',h,flush=True)
 E("document.querySelector('dialog[open]').close()")
b.close()
