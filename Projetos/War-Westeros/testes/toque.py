from boot import *
p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
p.set_default_timeout(9000)
p.goto(serve('dist')+'/Westeros.html')
E=p.evaluate
for x in ['[data-ir=menu]','[data-ir=preparo]','#jogarLocal']:
 p.tap(x)
E("""()=>{online.pool=10;online.exercitos[8].casa=active();renderNet();$('mapa').scrollIntoView()}""")
x,y=E("()=>{const pt=new DOMPoint(...postos[8]).matrixTransform($('mapa').getScreenCTM());return [pt.x,pt.y]}")
for _ in range(10):p.touchscreen.tap(x,y)
assert E('online.pool===0&&online.exercitos[8].tropas===11')
print('HTML único, 10 toques no mapa OK')
E("""()=>{
 online.exercitos[8].tropas=1;online.pool=10;online.local=false;online.p=0;online.players=['A','B'];online.on=[true,true];online.gente=[{},{}];online.n=0;online.order=[0,1];online.turno=2
 online.exercitos[8].casa=0
 const room=structuredClone(online)
 window.fetch=async(url,args)=>{
 const q=JSON.parse(args.body)
 await new Promise(f=>setTimeout(f,30))
 if(q.kind==='poll')return {json:()=>({same:true})}
 motor.play(room,0,q);room.rev++;room.n++
 return {json:()=>structuredClone(room)}
 }
 renderNet()
 for(let i=0;i<10;i++)els[8].dispatchEvent(new MouseEvent('click',{bubbles:true}))
}""")
p.wait_for_function('online.pool===0&&online.exercitos[8].tropas===11')
print('10 cliques em fila com atraso simulado OK')
b.close()
