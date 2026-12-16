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
def torre(x,y,z,r,h,c,tipo):
    gelo=tipo=='gelo'
    t=z+h
    cilindro(x,y,z,r*1.15,h*.13,c)
    cilindro(x,y,z,r,h,c,8,.93)
    cilindro(x,y,t-.06,r,.065,ouro if tipo=='sul' else c,8,1.19)
    for i in range(4):
        a=i*pi/2
        caixa(x+r*.92*sin(a),y-r*.92*cos(a),t-h*.36,r*.32,.018,h*.2,tinta if tipo!='telmar' else ouro,a)
    if tipo=='telmar':
        for i in range(6):
            a=i*tau/6
            caixa(x+r*cos(a),y+r*sin(a),t,r*.37,r*.5,r*.49,c,a)
    elif tipo=='sul':
        perfil([aro(x,y,t+r*e,r*s,10) for e,s in [(0,1),(.5,1.1),(1,.8),(1.55,.1)]],ouro)
        bola(x,y,t+1.58*r,.019,bronze,5)
    else:
        punta=t+r*(3 if gelo else 2.2)
        cilindro(x,y,t,r*1.35,punta-t,'74bddf' if gelo else '3d6486',8,.025)
        cilindro(x,y,t,r*1.36,.028,neve if gelo else ouro)
        bola(x,y,punta,.021,neve if gelo else ouro,5)
for nome,c,base in [('paravel','e8cf9e','88715d'),('gelo','b5e3f3','6098b0'),('telmar','6a7280','4b4953'),('sul','d89755','ad6644')]:
    cilindro(0,0,0,(.83,.68),.14,base,10,.88)
    cilindro(0,0,.135,(.75,.62),.045,c,10)
    caixa(0,0,.17,1.06,.76,.34,c)
    caixa(0,0,.49,1.1,.8,.05,bronze if nome=='sul' else base)
    for x in (-.49,.49):
        for y in (-.34,.34):
            torre(x,y,.15,.138,.5 if y<0 else .72,c,nome)
    for x in (-.31,.31):
        torre(x,.1,.45,.115,.6,c,nome)
    torre(0,.12,.45,.225,.82,c,nome)
    if nome=='telmar':
        caixa(0,.12,1.27,.28,.28,.18,tinta)
        cilindro(0,.12,1.45,.21,.24,sombra,4,.05)
    caixa(0,-.398,.17,.25,.07,.22,sombra)
    haste((0,-.37,.39),(0,-.434,.39),.125,sombra,10)
    for i in range(9):
        a=pi*i/8
        caixa(.149*cos(a),-.428,.39+.149*sin(a)-.027,.053,.04,.054,ouro if nome!='gelo' else neve,a)
    for x in (-.22,.22):
        caixa(x,-.403,.17,.07,.064,.38,c)
    if nome=='gelo':
        for i in range(9):
            a=tau*i/9
            cilindro(.66*cos(a),.45*sin(a),.12,.078,.25+.31*(i%3),'9ed9f0',5,.04)
    for j in range(14):
        caixa(-.48+j*.074,-.39,.54,.045,.063,.076,c)
    for j in range(5):
        for lado in (-1,1):
            dx=lado*(.26+j*.043)
            caixa(dx,-.386,.26,.018,.024,.109,tinta)
    for lado in (-1,1):
        for j in range(3):
            torre(.29*lado,-.16+j*.22,.54,.077,.34+j*.082,c,nome)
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

# Soldado de infantaria em base de latão
cilindro(0,0,0,.31,.055,bronze,20)
cilindro(0,0,.055,.30,.028,ouro,20,.93)
for i in [-1,1]:
    haste((.104*i,.06*i,.1),(.073*i,0,.45),.063,prata)
    caixa(.104*i,.06*i-.04,.08,.132,.19,.098,sombra)
    haste((.158*i,0,.63),(.226*i,-.12,.42),.068,prata)
    bola(.16*i,0,.63,.087,ouro)
cilindro(0,0,.32,.206,.34,'equipe',10,.68)
cilindro(0,0,.43,.187,.047,ouro)
bola(0,0,.79,(.145,.15,.16),prata,12)
cilindro(0,0,.76,.158,.042,sombra,12)
cilindro(0,0,.81,.163,.027,ouro,12)
bola(0,.05,.935,(.035,.134,.084),'equipe')
haste((-.2,-.19,.46),(-.2,-.23,.46),.212,ouro,12)
haste((-.2,-.23,.46),(-.2,-.25,.46),.186,'equipe',12)
bola(-.2,-.25,.46,.064,ouro)
cilindro(.225,-.13,.082,.019,1.12,madeira)
for i in range(8):
    caixa(.23+.033*i,-.13+.024*sin(i*.71),.95-.016*sin(i*.8),.036,.024,.2,'equipe')
bola(.225,-.13,1.21,.038,ouro)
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
