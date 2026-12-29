"""Blender • relevo geográfico original. Não lê a pintura nem mapas de altura externos."""
import bpy, json, math, random
import numpy as np
from pathlib import Path
from math import pi,cos,sin,tau

base=Path(__file__).resolve().parent
out=base/'Import'
bpy.ops.wm.read_factory_settings(use_empty=True)
pontos=[(p['x'],p['y']) for p in json.loads((out/'mesa.json').read_text('utf8'))['mapa']]
rng=np.random.default_rng(810)
random.seed(421)
y,x=np.mgrid[0:942:3,0:1673:3]
H,W=x.shape
def noise(size):
    u,v=x/size,y/size
    a,b=u.astype(int),v.astype(int)
    m=rng.uniform(-1,1,(b.max()+2,a.max()+2))
    u-=a;v-=b
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (1-v)*((1-u)*m[b,a]+u*m[b,a+1])+v*((1-u)*m[b+1,a]+u*m[b+1,a+1])
large,mid,fine,grain=noise(65),noise(21),noise(8),noise(3)
def smooth(t):
    a=np.clip(t,0,1)
    return a*a*(3-2*a)
def oval(cx,cy,w,h):
    return (1-np.hypot((x-cx)/w,(y-cy)/h))*min(w,h)
dist=np.maximum.reduce([oval(*q) for q in [(710,348,525,243),(354,368,187,186),(866,506,369,194),
    (645,559,206,142),(1060,386,202,181),(787,199,389,97),(306,246,84,73)]])
nearest=np.full(x.shape,1000.)
for i,(px,py) in enumerate(pontos):
    nearest=np.minimum(nearest,np.hypot(x-px,y-py))
    dist=np.maximum(dist,oval(px,py,58+11*(i%3) if i>=35 else 83,43 if i>=35 else 58))
dist+=large*21+mid*12+fine*6+grain*2
# Rios e estuários, com margens contínuas.
river=np.full(x.shape,1000.)
for path in [[(836,184),(873,251),(854,311),(792,360),(803,394),(847,429),(883,516),(941,557),(920,595),(982,663),(1024,728)],
             [(538,208),(522,300),(609,341),(638,391),(705,395),(792,360)],
             [(432,337),(474,408),(452,461),(505,519),(441,608)]]:
    for (a,b),(c,d) in zip(path,path[1:]):
        t=np.clip(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
        river=np.minimum(river,np.hypot(x-a-(c-a)*t,y-b-(d-b)*t))
river+=fine*1.7+mid*3
dist=np.minimum(dist,river-5+np.clip(22-nearest,0,22))
ridge=np.maximum.reduce([oval(*q) for q in [(763,145,433,75),(344,335,73,165),(1120,364,156,83),(584,498,144,45)]])
peaks=smooth((ridge+large*31+mid*10)/65)*(18+24*(1-abs(mid))+fine*4+grain)
height=(13+8*large+3*mid+1.4*fine+.28*grain+peaks)*smooth(dist/15)
height=np.maximum(0,height)
dune=smooth((y-482+mid*20+large*23)/73)
height+=dune*smooth(dist/16)*(1+np.cos(.17*y+.04*x+large*2+mid*.55))*2
height+=smooth(dist/5)*(1-smooth(dist/24))*2.5
for px,py in pontos:
    w=smooth((35-np.hypot(x-px,y-py))/24)
    height=height*(1-w)+height[round(py/3),round(px/3)]*w
for _ in range(5):
    height=(height*4+np.roll(height,1,0)+np.roll(height,-1,0)+np.roll(height,1,1)+np.roll(height,-1,1))/8
frost=smooth((218-y+17*mid+20*large)/51)
def rgb(t):return np.array(list(bytes.fromhex(t)),float)
def mix(a,b,t):return a+(b-a)*t[...,None]
col=mix(rgb('25462c'),rgb('84953b'),smooth(.55+.6*large+.35*mid))
col=mix(col,rgb('c28442'),dune)
col=mix(col,rgb('91afbc'),frost)
col=mix(col,rgb('83705e'),smooth((peaks-8)/21))
col=mix(col,rgb('e5f6fc'),smooth(frost*1.38+(peaks-27)*.019+fine*.23))
col=mix(rgb('c8975c'),col,smooth((dist-1)/7))
col=mix(col,rgb('784536'),dune*smooth((np.sin(.17*y+.04*x+large*2+mid*.55)+1)*.41)*.4)
for px,py in pontos+[(920,350),(1030,152),(304,196),(1073,586)]:
    r=19 if (px,py) in pontos else 58
    col*=1-.51*np.exp(-((x-px-4)**2+(y-py)**2*2.9)/r**2)[...,None]
col*=np.clip(1+.12*mid+.1*fine+.11*grain,.58,1.38)[...,None]
sea=mix(rgb('061e33'),rgb('08766f'),np.clip(np.exp(np.minimum(dist,0)/30)+mid*.14+fine*.085,0,1))
sea=mix(sea,rgb('aee5d6'),smooth(1+dist/5))
col=np.where((dist<=0)[...,None],sea,col)
# Chanfradura de nogueira e dois filetes de latão, com veios contínuos.
edge=np.minimum.reduce([x,1672-x,y,941-y])
wood=rgb('75402a')*(1+large*.14+grain*.12+.14*np.sin(y*.83+mid*2+x*.022))[...,None]
wood[(edge<6)|((edge>=21)&(edge<25))]=rgb('d99c42')
col=np.where((edge<29)[...,None],wood,col)
height=np.where(edge<29,5+7*smooth((29-edge)/7),height)
# Alfa do vértice: 1 em terra, 0 no mar. A costa fica no meio-termo 0,5,
# e o material desenha o contorno pela interpolação, sem degraus da grade.
mascara=np.where(edge<29,1.,np.clip(.5+dist/12,0,1))
def xyz(a,b,z):
    return ((a-836)*.01,-(b-470.5+.8*z)/60,z*.01)
points=np.stack(((x-836)*.01,-(y-470.5+.8*height)/60,height*.01),-1).reshape(-1,3).tolist()
colors=np.clip(col,0,255).reshape(-1,3).tolist()
uv=np.stack([x/1672,1-y/941],-1).reshape(-1,2).tolist()
idx=np.arange(W*H).reshape(H,W)[:-1,:-1].ravel()
faces=np.stack([idx,idx+W,idx+W+1,idx+1],-1).tolist()
# Florestas em grupos e cristas rochosas integradas em uma malha.
def cone(a,b,z,r,h,shade,top,n=6):
    k=len(points)
    for j in range(n):
        ang=tau*j/n
        points.append((a+r*cos(ang),b+r*sin(ang),z))
        colors.append(shade); uv.append((0,0))
        faces.append((k+j,k+(j+1)%n,k+n))
    points.append((a+.075*r,b,z+h));colors.append(top);uv.append((0,0))
# Colinas de folhagem, com troncos e rochas de contorno quebrado.
botanica=random.Random(685)
def bloco(a,b,z,r,h,tom,folhas=False):
    n=7 if folhas else 6
    start=len(points)
    fase=botanica.random()*tau
    raios=[botanica.uniform(.71,1.25) for _ in range(n)]
    for f,(larg,alt,luz) in enumerate([(.54,-.68,.47),(1,-.05,.81),(.76,.62,1.13)]):
        for j in range(n):
            v=tau*j/n+fase+f*.135
            R=r*larg*raios[j]
            points.append((a+cos(v)*R,b+sin(v)*R,z+h*(alt+botanica.uniform(-.18,.18))))
            l=luz*botanica.uniform(.88,1.13)
            colors.append([min(255,m*l) for m in tom]);uv.append((0,0))
            k=start+f*n+j;q=start+f*n+(j+1)%n
            if f:faces.append((k-n,q-n,q,k))
            if f==2:faces.append((k,q,start+3*n))
    points.append((a+.12*r,b-.16*r,z+h*.85))
    colors.append([min(255,m*1.32) for m in tom]);uv.append((0,0))
def arvore(X,Y,Z,h,quente):
    tom=botanica.choice([(165,57,17),(204,109,18),(223,148,23)]) if quente else botanica.choice([(49,97,39),(93,134,42),(120,146,45)])
    cone(X,Y,Z-.03,h*.094,h*1.03,[56,27,17],[165,107,55],7)
    fase=botanica.random()*tau
    for j in range(5):
        a=fase+j*2.4
        r=h*(.32-j*.055)
        bloco(X+r*cos(a),Y+r*sin(a),Z+h*(.47+.107*j),h*(.214+.084*botanica.random()),h*.202,tom,True)
    for j in range(7):
        a=fase+j*2.4;r=h*botanica.uniform(.2,.49)
        bloco(X+r*cos(a),Y+r*sin(a),Z+h*botanica.uniform(.43,.82),h*.112,h*.105,tom,True)
total=0
for _ in range(13900):
    i=random.randrange(H);j=random.randrange(W)
    px,py=x[i,j],y[i,j]
    if dist[i,j]<6 or nearest[i,j]<30:continue
    if large[i,j]+mid[i,j]*.69<.035:continue
    X,Y,Z=xyz(px,py,height[i,j])
    h=random.uniform(.064,.226)
    if dune[i,j]>.55:
        if (px-846)**2+(py-591)**2<4500 or dist[i,j]<14:
            cone(X,Y,Z-.02,h*.42,h*.38,[130,63,29],[242,161,97],6)
        continue
    if peaks[i,j]>19 or dist[i,j]<14:
        if random.random()<.84:
            bloco(X,Y,Z+.007,h*.68,h*.55,[197,215,228] if py<222 else [122,109,95])
            if py>227 and dist[i,j]<18:
                bloco(X+.018,Y,Z+h*.28,h*.4,h*.16,[104,126,58])
    elif py>227 and botanica.random()<.4 and h>.107:
        arvore(X,Y,Z,h*1.27,large[i,j]+fine[i,j]*.27<.26 or 620<px<733 or 1050<px<1133)
        total+=1
    else:
        for k in range(3):
            cone(X,Y,Z+h*(k*.26-.04),h*(.3-k*.059),h*.57,[19,53,38],
                 [213,238,247] if frost[i,j]>.64 else [87+18*k,134+12*k,44])
print('Árvores de copa em camadas:',total)
for _ in range(285):
    i=botanica.randrange(H);j=botanica.randrange(W)
    if 6<dist[i,j]<74 and nearest[i,j]>28 and 224<y[i,j]<502:
        X,Y,Z=xyz(x[i,j],y[i,j],height[i,j])
        for m in range(5):
            cone(X+botanica.uniform(-.083,.083),Y+botanica.uniform(-.073,.073),Z,.02,.043,[56,96,38],[230,159,83],5)
for j in range(34):
    a=j*tau/34
    X,Y,Z=xyz(843+(52+9*sin(a*8))*cos(a),593+33*sin(a),12)
    h=.125+.139*random.random()
    cone(X,Y,Z-.05,.02,h,[114,51,26],[153,101,43])
    for k in range(7):
        ang=k*tau/7
        fac=h*(.49+.18*sin(3*k))
        right=fac*.29
        index=len(points)
        for dx,dy,dz in [(0,0,0),(.45,right,.1),(1,0,-.17),(.45,-right,.1),(.48,0,.21)]:
            points.append((X+cos(ang)*dx*fac-sin(ang)*dy,Y+sin(ang)*dx*fac+cos(ang)*dy,Z+h*(.86+dz)))
            colors.append([59,111+int(25*sin(k*j)),38]);uv.append((0,0))
        for m in range(4):faces.append((index+m,index+4,index+(m+1)%4))
mesh=bpy.data.meshes.new('Relevo')
mesh.from_pydata(points,[],faces)
mesh.update()
for f in mesh.polygons:
    if f.index>=len(idx):break
    f.use_smooth=True
mesh.materials.append(bpy.data.materials.new('Terra'))
loop=np.empty(len(mesh.loops),dtype=np.int32)
mesh.loops.foreach_get('vertex_index',loop)
attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
rgba=np.ones((len(loop),4),np.float32)
rgba[:,:3]=np.array(colors)[loop]/255
alfa=np.ones(len(points),np.float32)
alfa[:W*H]=mascara.ravel()
rgba[:,3]=alfa[loop]
attr.data.foreach_set('color_srgb',rgba.ravel())
layer=mesh.uv_layers.new()
layer.data.foreach_set('uv',np.array(uv,dtype=np.float32)[loop].ravel())
obj=bpy.data.objects.new('Relevo',mesh)
bpy.context.collection.objects.link(obj)
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.export_scene.fbx(filepath=str(out/'Relevo.fbx'),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',colors_type='SRGB',use_triangles=True,bake_anim=False,path_mode='STRIP')
def altitude(a,b):return round(float(height[round(b/3),round(a/3)]),2)
(out/'alturas.json').write_text(json.dumps({f'{a},{b}':altitude(a,b) for a,b in pontos+[(917,348),(1035,198),(321,231),(1068,603)]},indent=2)+'\n')
print('TERRENO_OK',len(faces))
