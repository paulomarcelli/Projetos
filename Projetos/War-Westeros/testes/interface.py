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
assert E("[online.pool,exercitos[8].tropas,document.querySelectorAll('dialog[open]').length]")==[0,11,0]
print('reforço OK',flush=True)
E("""()=>{const j=sel()[0];online.exercitos[j].casa=0;renderNet();$('manobra').click();press(8);for(let i=0;i<10;i++)press(j)}""")
assert E('[exercitos[8].tropas,exercitos[sel()[0]].tropas,online.available[sel()[0]]]')==[1,11,0]
print('remanejamento OK',flush=True)
E("prep();press(8)")
assert E("JSON.stringify([...document.querySelectorAll('#guias [data-alvo]')].map(e=>+e.dataset.alvo).sort())===JSON.stringify(sel().filter(j=>exercitos[j].casa===1).sort())")
E('window.scrollTo(0,270)');snap('01-mapa');E('window.scrollTo(0,0)')
E('press(sel()[0])')
p.wait_for_selector('#arena[open]')
p.wait_for_timeout(640);snap('02-repouso')
E("seedDice(6,4,2,5,4,1);$('rolarTerra').click();$('rolarTerra').click()")
p.wait_for_timeout(2150);snap('03-dados')
p.wait_for_timeout(1900)
assert E("[$('arena').dataset.golpes,online.last.la,online.last.lb,$('fimTerra').textContent]")==['1',1,2,'']
assert E("[...document.querySelectorAll('#dadosTerra .cubo')].map(e=>e.children.length)")==[6,4,2,5,4,1]
assert E("document.querySelectorAll('#dadosTerra .def .ganha').length")==1
print('pares e golpe único OK',flush=True)
E("seedDice(6,5,4,1);$('rolarTerra').click()")
p.wait_for_timeout(4000);snap('04-vitoria')
assert E("online.last.won&&$('fimTerra').textContent.includes('VITÓRIA')")
p.click('#ocupacao button:last-child')
assert E('exercitos[sel()[0]].tropas')==3
E('prep(1,0,2,3);online.humans=1;press(8);press(sel()[0])')
p.wait_for_selector('#arena[open]')
E("seedDice(1,6,6,6);$('rolarTerra').click()")
p.wait_for_timeout(4000);snap('05-derrota')
assert E("$('fimTerra').textContent.includes('DERROTA')")
E("$('arena').close();prep();press(0)")
assert E("!!document.querySelector('#guias [stroke-dasharray][data-alvo=\"25\"]')")
E('press(25)')
p.wait_for_selector('#baia[open]')
E("seedDice(6,6,6,1,1,1);$('salva').click();$('salva').click()")
p.wait_for_timeout(3000);snap('06-mar')
p.wait_for_timeout(1940);snap('07-naufragio')
assert E("online.last.sunk&&online.lost[1]===1&&$('fimMar').textContent.includes('DERROTA')")
print('resultado e mar OK',flush=True)
E("$('baia').close()")
for width,height in [(1920,1080),(390,844)]:
 p.set_viewport_size({'width':width,'height':height})
 E("prep();press(8);press(sel()[0])")
 p.wait_for_selector('#arena[open]');p.wait_for_timeout(320)
 snap('repouso-'+str(width))
 assert E("$('arena').scrollWidth<=$('arena').clientWidth+1")
 E("$('arena').close()")
print('resoluções OK',flush=True)
b.close()
