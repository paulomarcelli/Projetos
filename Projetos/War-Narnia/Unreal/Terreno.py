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
peaks=smooth((ridge+large*31+mid*10)/65)*(21+43*(1-abs(mid))+fine*8+grain*2)
height=(13+8*large+3*mid+1.4*fine+.28*grain+peaks)*smooth(dist/15)
height=np.maximum(0,height)
for _ in range(3):
    height=(height*4+np.roll(height,1,0)+np.roll(height,-1,0)+np.roll(height,1,1)+np.roll(height,-1,1))/8
frost=smooth((218-y+17*mid+20*large)/51)
dune=smooth((y-482+mid*20+large*23)/73)
def rgb(t):return np.array(list(bytes.fromhex(t)),float)
def mix(a,b,t):return a+(b-a)*t[...,None]
col=mix(rgb('3b632d'),rgb('a1ac43'),smooth(.55+.6*large+.35*mid))
col=mix(col,rgb('d59b46'),dune)
col=mix(col,rgb('91afbc'),frost)
col=mix(col,rgb('83705e'),smooth((peaks-8)/21))
col=mix(col,rgb('e5f6fc'),smooth(frost*1.38+(peaks-27)*.019+fine*.23))
col=mix(rgb('edce89'),col,smooth((dist-1)/7))
col*=np.clip(1+.12*mid+.1*fine+.11*grain,.58,1.38)[...,None]
sea=mix(rgb('08283a'),rgb('068482'),np.clip(np.exp(np.minimum(dist,0)/30)+mid*.14+fine*.085,0,1))
sea=mix(sea,rgb('aee5d6'),smooth(1+dist/5))
col=np.where((dist<=0)[...,None],sea,col)
# Chanfradura de nogueira e dois filetes de latão, com veios contínuos.
edge=np.minimum.reduce([x,1672-x,y,941-y])
wood=rgb('75402a')*(1+large*.14+grain*.12+.14*np.sin(y*.83+mid*2+x*.022))[...,None]
wood[(edge<6)|((edge>=21)&(edge<25))]=rgb('d99c42')
col=np.where((edge<29)[...,None],wood,col)
height=np.where(edge<29,5+7*smooth((29-edge)/7),height)
def xyz(a,b,z):
    return ((a-836)*.01,-(b-470.5+.8*z)/60,z*.01)
points=np.stack(((x-836)*.01,-(y-470.5+.8*height)/60,height*.01),-1).reshape(-1,3).tolist()
colors=np.clip(col,0,255).reshape(-1,3).tolist()
uv=np.stack([x/1672,1-y/941],-1).reshape(-1,2).tolist()
idx=np.arange(W*H).reshape(H,W)[:-1,:-1].ravel()
faces=np.stack([idx,idx+W,idx+W+1,idx+1],-1).tolist()
is_water=((dist[:-1,:-1]<=0)&(edge[:-1,:-1]>=29)).flatten()
# Florestas em grupos e cristas rochosas integradas em uma malha.
def cone(a,b,z,r,h,shade,top,n=6):
    k=len(points)
    for j in range(n):
        ang=tau*j/n
        points.append((a+r*cos(ang),b+r*sin(ang),z))
        colors.append(shade); uv.append((0,0))
        faces.append((k+j,k+(j+1)%n,k+n))
    points.append((a+.075*r,b,z+h));colors.append(top);uv.append((0,0))
for _ in range(9600):
    i=random.randrange(H);j=random.randrange(W)
    px,py=x[i,j],y[i,j]
    if dist[i,j]<9 or nearest[i,j]<31 or dune[i,j]>.6:continue
    if large[i,j]+mid[i,j]*.69<.035:continue
    X,Y,Z=xyz(px,py,height[i,j])
    h=random.uniform(.09,.262)
    if peaks[i,j]>24:
        if random.random()<.52:
            cone(X,Y,Z-.075,h*.62,h*.79,[83,76,69],[237,248,255] if py<222 else [184,158,116],7)
    else:
        for k in range(3):
            cone(X,Y,Z+h*(k*.26-.04),h*(.36-k*.069),h*.64,[19,53,38],
                 [213,238,247] if frost[i,j]>.64 else [87+18*k,134+12*k,44])
mesh=bpy.data.meshes.new('Relevo')
mesh.from_pydata(points,[],faces)
mesh.update()
mesh.materials.append(bpy.data.materials.new('Terra'))
mesh.materials.append(bpy.data.materials.new('Mar'))
indices=np.zeros(len(faces),dtype=np.int32)
indices[:len(is_water)]=is_water
mesh.polygons.foreach_set('material_index',indices)
loop=np.empty(len(mesh.loops),dtype=np.int32)
mesh.loops.foreach_get('vertex_index',loop)
attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
rgba=np.ones((len(loop),4),np.float32)
rgba[:,:3]=np.array(colors)[loop]/255
attr.data.foreach_set('color_srgb',rgba.ravel())
layer=mesh.uv_layers.new()
layer.data.foreach_set('uv',np.array(uv,dtype=np.float32)[loop].ravel())
obj=bpy.data.objects.new('Relevo',mesh)
bpy.context.collection.objects.link(obj)
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.export_scene.fbx(filepath=str(out/'Relevo.fbx'),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',colors_type='SRGB',use_triangles=True,bake_anim=False,path_mode='STRIP')
def altitude(a,b):return round(float(height[round(b/3),round(a/3)]),2)
(out/'alturas.json').write_text(json.dumps({f'{a},{b}':altitude(a,b) for a,b in pontos+[(971,394),(1033,184),(310,237),(1068,620)]},indent=2)+'\n')
print('TERRENO_OK',len(faces))
