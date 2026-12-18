"""Blender em segundo plano. Prepara o porto, a vela e os dados para inspeção em escala maior."""
import bpy, math
from pathlib import Path
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).parent/'Import'
def salvar(o,nome):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
    bpy.ops.export_scene.fbx(filepath=str(out/(nome+'.fbx')),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',colors_type='SRGB',use_triangles=True,bake_anim=False,path_mode='STRIP')
def pano(nome,w,h,func):
    verts=[]; faces=[]; uv=[]
    for j in range(h+1):
        for i in range(w+1):
            u,v=i/w,j/h
            verts.append(func(u,v))
            uv.append((u,v))
            k=len(verts)-1
            if i*j:
                faces.append((k-w-2,k-w-1,k,k-1))
    m=bpy.data.meshes.new(nome)
    m.from_pydata(verts,[],faces)
    l=m.uv_layers.new()
    for loop in m.loops:l.data[loop.index].uv=uv[loop.vertex_index]
    o=bpy.data.objects.new(nome,m)
    bpy.context.collection.objects.link(o)
    salvar(o,nome)
pano('Pano',48,32,lambda u,v:((u-.5)*.68-.06,-.013-sin(v*pi)*(.144+.011*cos(u*18)),.37+v*.492))
pano('Fundo',1,1,lambda u,v:((u-.5)*16.72,0,(v-.5)*9.41))
for defesa,valor in [(False,5),(True,6)]:
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj=bpy.context.object
    mod=obj.modifiers.new('Bordas','BEVEL')
    mod.width=.114
    mod.segments=7
    bpy.ops.object.modifier_apply(modifier=mod.name)
    cor='eca00b' if defesa else 'bb0a11'
    def pintar(o,c):
        rgb=[(int(c[i:i+2],16)/255) for i in (0,2,4)]
        layer=o.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for ponto in layer.data:ponto.color_srgb=(*rgb,1)
    pintar(obj,cor)
    partes=[obj]
    for k,n in enumerate([valor,7-valor,3,4,7-valor if valor==6 else 1,valor if valor==6 else 6]):
        if valor==6 and k>3:n=2 if k==4 else 5
        for x in (-1,0,1):
            for y in (-1,0,1):
                if not ((x*y==1 and n>=2) or (x*y==-1 and n>=4) or (x==y==0 and n%2) or (n==6 and y==0 and x)):continue
                loc=[.256*x,.256*y,.498 if k%2==0 else -.498]
                eixo=[2,0,1][k//2]
                loc[2],loc[eixo]=loc[eixo],loc[2]
                bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.081,location=loc)
                bola=bpy.context.object
                bola.scale[eixo]=.092
                pintar(bola,'361e12' if defesa else 'ffd979')
                partes.append(bola)
    for o in partes:o.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.join()
    salvar(obj,'Defesa' if defesa else 'Ataque')
