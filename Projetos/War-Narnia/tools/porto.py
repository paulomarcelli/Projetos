"""Gerador da peça de inspeção do porto. Usa as primitivas de maquete.py."""
from pathlib import Path
base=Path(__file__).parent
exec((base/'maquete.py').read_text('utf8').split('def torre(')[0])
assets=base.parent/'packages/client/public/assets'
def corda(a,b,r=.009,c='bf9059'):haste(a,b,r,c,7)
def largura(x):return .438*(1-.78*(x/1.61)**2)
def casco(x,t,lado):
    return (x,largura(x)*lado*(.59+.41*t),.07+.52*t+.16*(x/1.65)**4)
# Costado curvo, tábuas escalonadas e cintas de latão
for lado in [-1,1]:
 for i in range(32):
    x=-1.5+i*.101
    a,b=casco(x,1,lado),casco(x+.101,1,lado)
    for j in range(11):
        t=j/11
        quad=[casco(x,t,lado),casco(x+.101,t,lado),casco(x+.101,t+.092,lado),casco(x,t+.092,lado)]
        face(quad[::lado],random.choice(['67371f','6b3921','70391c','733c22','834726']))
        corda(*quad[:2],.005,'3a1c13')
    face([a,b,(b[0],0,b[2]),(x,0,a[2])][::lado],random.choice(['a75f32','bc7846','b57744']))
    for nivel in [0,.15]:corda((x,a[1],a[2]+nivel),(b[0],b[1],b[2]+nivel),.014,ouro)
    corda(casco(x,.48,lado),casco(x+.101,.48,lado),.013,ouro)
    if i%2==0:corda(a,(x,a[1],a[2]+.16),.014,bronze)
    if i%3==0:
        ponta=casco(x,.74,lado)
        for r,cor in [(.064,ouro),(.045,sombra)]:
            haste(ponta,(x,ponta[1]+lado*(.08-r*.25),ponta[2]),r,cor,14)
 for i in range(6):
    x=-1.4+i*.116
    caixa(x,lado*.286,.868,.096,.02,.144,'2f2631')
    caixa(x,lado*.304,.868,.008,.02,.144,ouro)
    caixa(x,lado*.308,.934,.1,.017,.009,ouro)
caixa(-1.12,0,.65,.81,.553,.408,madeira)
for z in [.811,.839,1.045,1.083]:caixa(-1.12,0,z,.88,.64,.021,ouro)
for i in range(7):
 caixa(-1.51+i*.125,0,1.116,.122,.66,.058,'4f281e')
for x,y in [(-.32,-.28),(-.47,.18),(.64,-.19),(.89,.21)]:
 cilindro(x,y,.59,.092,.22,'8c4c21',12)
 for z in [.63,.76]:cilindro(x,y,z,.099,.016,tinta,12)
for x in [-1.47,-.79]:
 for y in [-.273,.273]:
    cilindro(x,y,1.14,.047,.143,ouro)
    bola(x,y,1.29,.053,'ffe692')
# Mastro, vergas, estais, escadas, flâmula e ornamento de proa
cilindro(-.04,0,.57,.061,2.06,madeira,16,.61)
for z in [1.07,2.37,2.48,2.59]:cilindro(-.04,0,z,.067,.04,ouro,14)
bola(-.04,0,2.65,.066,ouro)
for i in range(24):
 x=-i*.034
 face([(x,0,2.62+.03*sin(i*.41)),(x-.034,0,2.62+.03*sin((i+1)*.41)),(x-.034,0,2.5+.03*sin((i+1)*.41)),(x,0,2.5+.03*sin(i*.41))],'equipe')
for z in [1.03,2.36]:
 corda((-.95,0,z),(1.05,0,z),.033,madeira)
 for x in [-.95,1.05]:
    bola(x,0,z,.047,ouro)
    corda((-.04,0,2.58),(x,0,z),.007)
for side in [-1,1]:
 for x in [-1.48,1.7]:corda((-.04,0,2.6),(x,.24*side,.8))
 for i in range(5):corda((-.04,0,2.45),(-.8-i*.095,side*.34,.67),.008)
 for i in range(22):
    t=(i+1)/23
    corda((-.04-.76*t,side*.34*t,2.45-1.78*t),(-.04-1.14*t,side*.34*t,2.45-1.78*t),.005)
corda((1.15,0,.57),(1.93,0,1.11),.05,ouro)
for i in range(13):
 bola(1.62+.18*sin(i*.25),0,.62+i*.045,(.071,.096,.08),ouro)
for lado in [-1,1]:
 for i in range(32):
    a=i*.22
    bola(1.53+.23*cos(a)*(1-i/37),lado*.127,.89+.23*sin(a)*(1-i/37),.026,ouro)
fim('nau')
for m in [pintura,equipe]:m.use_backface_culling=False
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Nau.blend'))
bpy.ops.export_scene.gltf(filepath=str(assets/'nau.glb'),export_format='GLB')
