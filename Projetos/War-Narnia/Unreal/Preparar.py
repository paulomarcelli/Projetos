"""Blender 5.3 -b -P Preparar.py. Exporta peças isoladas com UV e cores de vértices."""
import bpy,json,math
from pathlib import Path
base=Path(__file__).resolve().parent
src=base.parent/'tools'
out=base/'Import'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(str(src/'Miniaturas.blend')) as (lib,data):
    data.objects=lib.objects
with bpy.data.libraries.load(str(src/'Nau.blend')) as (lib,data):
    data.objects=lib.objects
with bpy.data.libraries.load(str(src/'Mapa.blend')) as (lib,data):
    data.objects=['Relevo']
context=bpy.context
for obj in list(bpy.data.objects):
    if obj.type!='MESH':continue
    context.scene.collection.objects.link(obj)
    obj.location=(0,0,0)
    if obj.name=='Relevo':
        obj.data.materials.clear()
        for v in obj.data.vertices:v.co*=.01
    obj.select_set(True)
    context.view_layer.objects.active=obj
    bpy.ops.export_scene.fbx(filepath=str(out/(obj.name+'.fbx')),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',colors_type='SRGB',use_triangles=True,bake_anim=False,path_mode='STRIP')
    obj.select_set(False)
print('Peças exportadas:',len(list(out.glob('*.fbx'))))

