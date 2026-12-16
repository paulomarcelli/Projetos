"""Miniaturas de campanha. Execute com Blender 5.3 em modo de fundo."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
from math import pi, sin, cos, tau
destino=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
random.seed(19)
ouro='e3ae55'; bronze='a46a36'; sombra='312735'; tinta='213543'; marfim='ffe3ac'
madeira='85502f'; folha='447854'; prata='a5bdc7'; neve='ecf8ff'
def material(nome):
    m=bpy.data.materials.new(nome)
    m.use_nodes=True
    nos=m.node_tree.nodes
    p=nos.get('Principled BSDF')
    p.inputs['Roughness'].default_value=.74
    cor=nos.new('ShaderNodeVertexColor')
    cor.layer_name='Color'
    m.node_tree.links.new(cor.outputs[0],p.inputs['Base Color'])
    return m
pintura=material('pintura')
equipe=material('equipe')
V=[]; F=[]; C=[]; objetos=[]
def face(pontos,cor):
    F.append(tuple(range(len(V),len(V)+len(pontos))))
    V.extend(pontos)
    C.append(cor)
def aro(x,y,z,r,n=8,a=0):
    rx,ry=r if isinstance(r,tuple) else (r,r)
    return [(x+rx*cos(a+i*tau/n),y+ry*sin(a+i*tau/n),z) for i in range(n)]
def perfil(aneis,c):
    n=len(aneis[0])
    face(aneis[0][::-1],c)
    for b,t in zip(aneis,aneis[1:]):
        for i in range(n):
            j=(i+1)%n
            face([b[i],b[j],t[j],t[i]],c)
    face(aneis[-1],c)
def cilindro(x,y,z,r,h,c,n=8,f=1):
    r2=tuple(v*f for v in r) if isinstance(r,tuple) else r*f
    perfil([aro(x,y,z,r,n),aro(x,y,z+h,r2,n)],c)
def caixa(x,y,z,w,d,h,c,a=0):
    perfil([[(x+u*w*cos(a)-v*d*sin(a),y+u*w*sin(a)+v*d*cos(a),z+k) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]] for k in (0,h)],c)
def haste(p,q,r,c,n=5,f=1):
    z=(Vector(q)-Vector(p)).normalized()
    x=z.orthogonal().normalized()
    y=z.cross(x)
    perfil([[Vector(o)+s*r*(x*cos(i*tau/n)+y*sin(i*tau/n)) for i in range(n)] for o,s in [(p,1),(q,f)]],c)
def bola(x,y,z,r,c,n=7):
    a,b,h=(r,r,r) if not isinstance(r,tuple) else r
    perfil([aro(x,y,z+h*dz,(a*k,b*k),n,rot) for dz,k,rot in [(-1,.28,0),(-.22,1,.31),(.56,.85,0),(1,.31,.31)]],c)
def fim(nome):
    pts=[Vector(p) for p in V]
    baixo=Vector([min(p[i] for p in pts) for i in range(3)])
    alto=Vector([max(p[i] for p in pts) for i in range(3)])
    centro=(baixo+alto)/2
    centro.z=baixo.z
    mesh=bpy.data.meshes.new(nome)
    mesh.from_pydata([(p-centro)/(alto.z-baixo.z) for p in pts],[],F)
    mesh.materials.append(pintura)
    if 'equipe' in C: mesh.materials.append(equipe)
    cores=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    for pol,c in zip(mesh.polygons,C):
        if c=='equipe':
            pol.material_index=1
            c='ffffff'
        k=random.uniform(.94,1.02)
        rgb=[min(1,k*int(c[i:i+2],16)/255) for i in (0,2,4)]
        for i in pol.loop_indices: cores.data[i].color_srgb=(*rgb,1)
    mesh.update()
    obj=bpy.data.objects.new(nome,mesh)
    bpy.context.collection.objects.link(obj)
    objetos.append(obj)
    print(nome,len(mesh.polygons))
    V.clear(); F.clear(); C.clear()
# Arquitetura das quatro fortalezas. A frente da maquete é -Y.
def arco(x,y,z,r,h,cor,borda,angulo=0):
    def p(u,v,w):
        return (x+u*cos(angulo)-v*sin(angulo),y+u*sin(angulo)+v*cos(angulo),z+w)
    for largura,prof,tom in [(r*1.25,0,borda),(r,-.006,cor)]:
        contorno=[p(-largura,prof,0),p(largura,prof,0)]
        contorno += [p(largura*cos(j*pi/10),prof,h+largura*sin(j*pi/10)) for j in range(11)]
        face(contorno,tom)
    caixa(*p(0,-.006,-.011),r*2.8,.023,.015,borda,angulo)

def flâmula(x,y,z,s,c):
    haste((x,y,z),(x,y,z+.265*s),.008*s,ouro,8)
    bola(x,y,z+.27*s,.015*s,ouro)
    for i in range(10):
        def pano(j,v):
            t=j/10
            return x+(1 if c=="equipe" else -1)*t*.255*s,y+s*.044*sin(7*t),z+s*(.245-.083*v-.04*t+.018*sin(7*t))
        face([pano(i,0),pano(i,1),pano(i+1,1),pano(i+1,0)],c)
        face([pano(i,.86),pano(i,1),pano(i+1,1),pano(i+1,.86)],ouro)

def torre(x,y,z,r,h,tipo,principal=False):
    c,borda,telha,estandarte=paleta[tipo]
    t=z+h
    n=12 if tipo!='telmar' else 8
    perfil([aro(x,y,z+u*h,v*r,n) for u,v in [(0,1.18),(.15,1.08),(.23,1),(.91,.94),(1,1.12)]],c)
    for u,v,cor in [(.14,1.11,borda),(.48,1.01,borda),(.86,1,borda),(.96,1.13,telha),(1,1.14,borda)]:
        cilindro(x,y,z+h*u,r*v,r*.09,cor,n)
    for j in range(n//2):
        a=j*tau/(n//2)
        for k in ([.25,.61] if h>r*3 else [.61]):
            arco(x+r*sin(a),y-r*cos(a),z+h*k,r*.136,min(h*.136,r*.58),'2d2131' if j%3 else 'ffbf44',borda,a)
    if tipo=='telmar':
        for i in range(10):
            a=i*tau/10
            caixa(x+r*cos(a),y+r*sin(a),t,r*.32,r*.36,r*.42,c,a)
        top=t+r*.43
        if principal:
            cilindro(x,y,t,r*.72,r*.74,'423f47',8)
            cilindro(x,y,t+r*.74,r*.96,r*.95,telha,8,.045)
            top=t+r*1.69
    elif tipo=='sul':
        perfil([aro(x,y,t+r*u,r*v,20) for u,v in [(0,.94),(.21,1),(.55,.94),(.87,.74),(1.12,.42),(1.37,.05)]],telha)
        for j in range(12):
            a=tau*j/12
            pts=[(x+v*r*cos(a),y+v*r*sin(a),t+r*u) for u,v in [(.06,1.01),(.52,.97),(.9,.73),(1.33,.07)]]
            for p,q in zip(pts,pts[1:]):haste(p,q,.006,'ffde84')
        top=t+1.42*r
    else:
        H=r*(3.6 if tipo=='gelo' else 2.28)
        for j in range(3):
            cilindro(x,y,t+H*j/3,r*(1.28-j*.4),H*.36,telha if j!=1 else ('247683' if tipo=='paravel' else '81d9fa'),n,[.62,.49,.046][j])
        cilindro(x,y,t,r*1.29,.019,borda,n)
        top=t+H*1.06
    bola(x,y,top,r*.099,ouro if tipo!='gelo' else neve)
    if principal:flâmula(x,y,top,1.05,estandarte)

paleta={'paravel':('e4c692','bb873e','0b4558','9c1428'),'gelo':('b3d9ed','edfaff','4c8cbc','1b5098'),
        'telmar':('706770','be9c72','282637','0b674b'),'sul':('bd6840','ffcc8d','d39122','ba320e')}
for nome,(c,borda,telha,bandeira) in paleta.items():
    # Escarpas de alturas alternadas, pátio, escada e portão com aduelas.
    for j in range(22):
        a=j*tau/22
        r=.126+.04*sin(j*13)
        cilindro(.69*cos(a),.515*sin(a),0,r,.17+.05*cos(9*a),'715445' if nome=='sul' else ['5b5860','786961','514b52'][j%3],6,.67)
    cilindro(0,0,.055,(.76,.58),.16,'655761',22,.97)
    cilindro(0,0,.204,(.748,.566),.034,borda,22)
    for i in range(7):
        caixa(0,-.76+.046*i,.018,.33,.063,.032*(i+1),c)
    caixa(0,-.372,.21,1.08,.23,.336,c)
    for k in range(4):
        caixa(0,-.489,.258+k*.074,1.01,.01,.006,borda)
    for lado in (-1,1):
        caixa(lado*.5,0,.21,.15,.78,.31,c)
        for i in range(7):
            caixa(lado*.5,-.315+.106*i,.51,.16,.067,.085,c)
        for i in range(3):
            arco(lado*(.24+.081*i),-.501,.321,.021,.077,'332831',borda)
        for i in range(5):
            caixa(lado*(.06+.092*i),-.407,.546,.056,.092,.062,c)
        caixa(lado*.179,-.513,.21,.06,.105,.394,borda)
        caixa(lado*.179,-.572,.345,.063,.014,.20,bandeira)
        caixa(lado*.179,-.581,.38,.061,.008,.025,ouro)
        torre(lado*.52,-.334,.186,.144,.47,nome)
        torre(lado*.48,.272,.18,.17,.69 if nome!='telmar' else .52,nome)
    arco(0,-.529,.235,.116,.17,'261a22',borda)
    for i in range(-3,4):caixa(i*.029,-.54,.24,.022,.012,.185-.007*abs(i),'593124')
    for j in range(11):
        a=j*pi/10
        caixa(.143*cos(a),-.535,.39+.143*sin(a),.037,.053,.04,marfim if j%2==0 else borda)
    if nome=='paravel':
        caixa(0,.09,.236,.73,.53,.526,c)
        for i in range(-3,4):
            arco(.087*i,-.18,.551,.027,.115,tinta,borda)
        for i in (-1,1):
            torre(i*.326,-.095,.52,.105,.48,nome)
            torre(i*.211,.21,.66,.109,.538,nome)
        torre(-.032,.11,.713,.167,.64,nome,True)
    elif nome=='gelo':
        for j in range(17):
            a=tau*j/17
            cilindro(.458*cos(a),.244*sin(a),.25,.107,.536+.38*(.5+.5*sin(9*a)),['b4f4ff','5a9bc7','739ab8'][j%3],5,.018)
        for i in (-1,1):torre(i*.234,.134,.38,.137,.646,nome)
        torre(0,.03,.291,.174,1.084,nome,True)
    elif nome=='telmar':
        for j in range(3):
            caixa(0,.105,.212+j*.256,1.01-j*.141,.562-j*.071,.26,c)
            caixa(0,.105,.435+j*.256,1.04-j*.141,.58-j*.071,.044,telha)
            for i in range(-3,4):arco(i*.085,-.184+j*.035,.275+j*.256,.026,.08,tinta,borda)
        torre(-.19,.064,.917,.186,.351,nome,True)
        torre(.206,.134,.87,.155,.231,nome)
    else:
        for i in (-1,1):
            torre(i*.34,-.13,.225,.124,.589,nome)
            torre(i*.339,.239,.219,.072,.885,nome)
        torre(0,.088,.236,.312,.593,nome,True)
    fim(nome)
cilindro(0,0,0,.105,.71,madeira,7,.54)
for i in range(7):
    x=.23*cos(i*tau/7); y=.23*sin(i*tau/7)
    z=.56+.12*(i%2)
    haste((0,0,.24),(x,y,z),.048,madeira,5,.5)
    bola(x,y,z,(.222,.215,.246),['456849','7c984f','578244'][i%3])
bola(0,0,.81,.265,'92ab59')
fim('arvore')
cilindro(0,0,0,.065,.92,madeira,6,.38)
for i in range(4):
    cilindro(0,0,.16+i*.183,.317-.05*i,.41-.03*i,['1c493b','29614b','387959','63915d'][i],9,.036)
fim('pinheiro')
for x,y,h in [(0,.07,1),(-.32,-.09,.57),(.32,-.12,.68)]:
    a=[(x+.53*h*cos(i*tau/9),y+.4*h*sin(i*tau/9),0) for i in range(9)]
    b=[(x+.22*h*cos(i*tau/9),y+.16*h*sin(i*tau/9),h*(.49+random.random()*.23)) for i in range(9)]
    for i in range(9):
        j=(i+1)%9
        face([a[i],a[j],b[j],b[i]],['756e6a','978b7e','9b9994'][i%3])
        face([b[i],b[j],(x+.06,y,h)],neve if i%3 else 'c5dce8')
fim('montanha')
for i in range(7):
    haste((.14*(i/7)**2,0,i*.12),(.14*((i+1)/7)**2,0,(i+1)*.12),.065-i*.004,bronze if i%2 else madeira,7,.84)
for i in range(9):
    a=i*tau/9
    def ponto(t,l,z):return (.14+t*cos(a)-l*sin(a),t*sin(a)+l*cos(a),z)
    p=[ponto(0,0,.83),ponto(.25,-.093,.93),ponto(.47,0,.67+.09*(i%3)),ponto(.25,.093,.93)]
    for j in range(4):
        face([p[j],p[(j+1)%4],ponto(.24,0,1.01)],folha if i%2 else '85a64c')
        face([p[(j+1)%4],p[j],ponto(.24,0,.94)],'376140')
fim('palmeira')

# Guarda de capa longa, postura assimétrica e escudo com borda rebitada.
def esfera(x,y,z,r,c):
    a,b,h=r
    perfil([aro(x,y,z+h*sin(q),(a*cos(q),b*cos(q)),14) for q in [-1.51,-1.04,-.52,0,.52,1.04,1.51]],c)
aco='485568'; luz='bac9cd'; ouro='dba34c'
for z,r,h,cor in [(0,.291,.026,'37232b'),(.026,.306,.031,ouro),(.057,.291,.022,'412834'),(.079,.269,.008,'817469')]:
    cilindro(0,0,z,r,h,cor,32,.98)
for lado in [-1,1]:
    x=lado*.106; y=lado*.067
    esfera(x,y-.03,.119,(.075,.111,.051),'372231')
    joelho=(x,-.041+y*.7,.293)
    haste((x,y,.125),joelho,.047,aco,10,1.23)
    haste(joelho,(x*.62,0,.471),.069,'302b39',10,1.02)
    esfera(x,-.092+y*.7,.295,(.058,.041,.066),ouro)
    cilindro(x,y,.167,.053,.027,ouro,12)
for j in range(18):
    def capa(i,t):
        u=i/18-.5
        return (u*(.32+.26*t)-.066*t*t,.063+.159*t+.032*sin(i*1.36+t)-u*u*.28,.69-t*(.52+.025*cos(i*.57)))
    for k in range(5):
        face([capa(j,k/5),capa(j+1,k/5),capa(j+1,k/5+.2),capa(j,k/5+.2)],'equipe' if j not in [0,17] else ouro)
perfil([aro(0,0,z,(w,d),16) for z,w,d in [(.376,.171,.133),(.475,.119,.09),(.561,.149,.102),(.66,.193,.124),(.695,.166,.103)]],'equipe')
for z,r,h,c in [(.383,.174,.026,ouro),(.465,.142,.043,'45252b'),(.518,.143,.026,ouro),(.666,.175,.042,aco),(.705,.123,.029,ouro)]:
    cilindro(0,0,z,(r,r*.789),h,c,16)
for i in [-1,1]:
    haste((0,-.123,.549),(.131*i,-.061,.665),.021,ouro,7)
    esfera(i*.166,0,.652,(.107,.123,.091),aco)
    cilindro(i*.166,0,.636,(.112,.122),.026,ouro,12)
    haste((i*.171,0,.634),(i*.223,-.049,.513),.059,aco,12)
    haste((i*.223,-.049,.513),(i*.224,-.162,.585),.051,luz,12)
    esfera(i*.224,-.162,.585,(.054,.061,.06),'402732')
esfera(0,-.018,.819,(.127,.126,.155),aco)
cilindro(0,-.018,.788,.129,.042,'160f21',16)
cilindro(0,-.018,.828,.139,.025,ouro,16,.97)
for i in range(-4,5):
    a=i*.208
    haste((.119*sin(a),-.021-.12*cos(a),.802),(.086*sin(a),-.027-.105*cos(a),.72+.004*abs(i)),.014,luz,6,.66)
haste((0,-.164,.789),(0,-.151,.859),.017,ouro)
for j in range(10):
    t=j/9
    esfera(0,.268*t-.04,.949+.099*sin(3.7*t)-.058*t,(.038,.048,.069-.046*t),'equipe')
# Escudo convexo em forma de gota.
for escala,dy,cor in [(1,0,ouro),(.89,-.014,'equipe')]:
    pontos=[(-.161,.132),(0,.188),(.161,.132),(.152,-.034),(.11,-.124),(0,-.22),(-.11,-.124),(-.152,-.034)]
    for j,(x,z) in enumerate(pontos):
        X,Z=pontos[(j+1)%8]
        face([(-.18+x*escala,-.216+dy,.533+z*escala),(-.18+X*escala,-.216+dy,.533+Z*escala),(-.18,-.278+dy,.533)],cor)
        if escala==1:esfera(-.18+x*.947,-.232,.533+z*.947,(.011,.011,.011),marfim)
for i in range(8):
    a=i*tau/8
    haste((-.18,-.299,.533),(-.18+.106*cos(a),-.264,.533+.133*sin(a)),.021,ouro,6,.044)
esfera(-.18,-.301,.533,(.039,.017,.039),marfim)
haste((.224,-.158,.122),(.224,-.158,1.192),.016,madeira,10)
for z in [.154,.642,.904,1.163]:cilindro(.224,-.158,z,.023,.04,ouro,10)
flâmula(.224,-.158,.924,1.04,'equipe')
fim('soldado')
# Galeão com convés, amuradas, mastreação, cordame e pano abaulado
for k in range(6):
    cilindro(0,0,k*.047,(.49+.036*k,.128+.016*k),.05,[sombra,madeira,bronze,madeira,ouro,madeira][k],20,1.055)
cilindro(0,0,.29,(.713,.225),.024,bronze,20)
for i in range(-4,5):
    caixa(0,i*.041,.314,1.33*math.sqrt(1-(i/5.2)**2),.038,.014,'bf864b')
caixa(-.42,0,.322,.33,.27,.18,madeira)
caixa(-.42,0,.50,.36,.31,.024,ouro)
for side in (-1,1):
    for j in range(-4,5):
        x=j*.126
        y=side*.212*math.sqrt(1-(x/.73)**2)
        cilindro(x,y,.317,.012,.091,ouro,6)
        if j<4:
            haste((x,y,.4),(x+.126,side*.212*math.sqrt(1-((x+.126)/.73)**2),.4),.012,madeira)
        bola(x,y*.97,.229,.034,sombra)
    for i in range(3):caixa(-.51+.09*i,side*.14,.368,.054,.016,.079,'ffd479')
for x,h,w in [(-.34,.69,.39),(.16,1.02,.72)]:
    cilindro(x,0,.3,.024,h,madeira)
    bola(x,0,.3+h,.035,ouro)
    for j in range(10):
        caixa(x-.03*j,0,.21+h+.027*sin(j*.75),.036,.018,.087,'equipe')
    for i in (-1,1):
        haste((x,0,.18+h),(x+i*.31,0,.328),.007,marfim)
    for j in range(18):
        t=j/18
        yy=-.14*sin(t*pi)
        z=.46+(h-.31)*t
        caixa(x,yy,z,w,.027,(h-.31)/17,ouro if j in [0,17] else 'equipe')
        for lado in (-1,1):
            caixa(x+lado*w*.485,yy,z,.02,.033,(h-.31)/17,ouro)
    for z in [.46,h+.15]:
        haste((x-w*.57,0,z),(x+w*.57,0,z),.015,bronze)
    for j in range(8):
        a=j*tau/8
        haste((x,-.16,.29+h*.5),(x+cos(a)*w*.195,-.17,.29+h*.5+sin(a)*w*.195),.021,ouro,5,.08)
haste((.5,0,.286),(.94,0,.55),.027,ouro)
fim('navio')
assets=destino.parent/'packages/client/public/assets'
for i,obj in enumerate(objetos):
    obj.location=(i%5*1.75,i//5*2,0)
bpy.ops.wm.save_as_mainfile(filepath=str(destino/'Miniaturas.blend'))
for obj in objetos: obj.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(assets/'miniaturas.glb'),export_format='GLB',export_yup=True)

# Grade de relevo. A projeção da câmera tática corresponde aos pixels da pintura.
from math import exp
bpy.ops.wm.read_factory_settings(use_empty=True)
img=bpy.data.images.load(str(assets/'mesa.png'))
W,H=img.size
pix=img.pixels[:]
nx,ny=208,117
pts=[];uv=[];faces=[]
for j in range(ny+1):
    for i in range(nx+1):
        u,v=i/nx,j/ny
        x,y=u*1672,v*941
        p=4*(min(W-1,int(u*W))+min(H-1,int((1-v)*H))*W)
        r,g,b=pix[p:p+3]
        alto=0
        for cx,cy,l,d,h in [(739,153,349,57,58),(1033,143,109,53,60),(443,154,60,36,42),(1324,290,42,32,42),(610,451,100,38,28),(764,340,55,27,31),(550,569,75,48,32)]:
            alto+=h*exp(-((x-cx)/l)**2-((y-cy)/d)**2)
        if y>205 and b>r*1.65 and b>g: alto=0
        z=alto*(.78+.22*g)
        pts.append((x-836,-(y-470.5+.8*z)/.6,z))
        uv.append((u,1-v))
        if i and j:
            n=len(pts)-1
            faces.append((n,n-nx-1,n-nx-2,n-1))
m=bpy.data.meshes.new('Relevo')
m.from_pydata(pts,[],faces)
layer=m.uv_layers.new()
for loop in m.loops:layer.data[loop.index].uv=uv[loop.vertex_index]
obj=bpy.data.objects.new('Relevo',m)
bpy.context.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=str(assets/'relevo.glb'),export_format='GLB')
mat=bpy.data.materials.new('Cartografia')
mat.use_nodes=True
nodes=mat.node_tree.nodes
tex=nodes.new('ShaderNodeTexImage')
tex.image=img
mat.node_tree.links.new(tex.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
m.materials.append(mat)
img.pack()
bpy.ops.object.camera_add(location=(0,-2400,1800),rotation=(math.atan(4/3),0,0))
cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=1672
cam.data.clip_end=5000
bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='SUN',rotation=(.3,-.5,0))
bpy.context.object.data.energy=3
bpy.ops.wm.save_as_mainfile(filepath=str(destino/'Mapa.blend'))
