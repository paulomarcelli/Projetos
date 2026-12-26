from boot import *
url=serve('dist/client')
p.goto(url)
p.click('[data-ir=menu]');p.click('[data-ir=ajuste]')
assert p.locator('input[type=range]').count()==2
p.check('[type=checkbox]')
assert E('reduzir.matches')
p.click('[data-ir=menu]');p.click('[data-ir=preparo]')
p.click('#jogarLocal')
order=E('online.order')
p.reload()
p.click('[data-ir=menu]');p.click('[data-ir=voltar]')
assert E('online.order')==order
E("""()=>{
 online.humans=1
 for(const win of [true,false])for(const id of ['fimTerra','fimMar'])for(const defender of [true,false]){
 const a=online.order[+defender],d=online.order[+!defender]
 faixa(id,a,d,win,'Teste')
 if(!$(id).textContent.includes(win!==defender?'VITÓRIA':'DERROTA'))throw Error('perspectiva')
 }
}""")
print('retomada, volumes, redução de movimento e perspectivas OK',flush=True)
p.route('**/casas.png',lambda route:route.abort())
p.goto(url);p.click('[data-ir=menu]');p.click('[data-ir=treino]')
p.wait_for_selector('#falhaArte[open]')
assert not E("$('arena').open")
p.unroute('**/casas.png')
p.click('[value=retry]')
p.wait_for_selector('#arena[open]')
print('falha e recarga de arte OK',flush=True)
b.close()
