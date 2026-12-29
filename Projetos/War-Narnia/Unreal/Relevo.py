"""Refaz o relevo e o material M_Terra dentro do nível salvo, sem recriar a cena.
Rode depois de Terreno.py no Blender. Uso: ./Unreal/Gerar.ps1 -Relevo"""
import os
from pathlib import Path
import unreal as u

os.environ['MESA_REFAZER']='Relevo,M_Terra'
raiz=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
fonte=(raiz/'Importar.py').read_text('utf8')
# Só a parte de importação e materiais. O restante monta um nível novo.
ambiente={'__name__':'importar_relevo'}
exec(compile(fonte[:fonte.index('alturas=json.loads')],str(raiz/'Importar.py'),'exec'),ambiente)
terra=ambiente['terra']
niveis=u.get_editor_subsystem(u.LevelEditorSubsystem)
editor=u.get_editor_subsystem(u.EditorActorSubsystem)
if not niveis.load_level('/Game/Mesa/Tabuleiro'):raise RuntimeError('Falha ao abrir o nível')
relevo=[a for a in editor.get_all_level_actors() if a.get_actor_label()=='Relevo']
if len(relevo)!=1:raise RuntimeError('Ator Relevo não encontrado')
comp=relevo[0].static_mesh_component
comp.set_static_mesh(ambiente['modelos']['Relevo'])
comp.set_editor_property('override_materials',[])
for i in range(max(1,comp.get_num_materials())):
    comp.set_material(i,terra)
if not niveis.save_current_level():raise RuntimeError('Erro ao salvar o mapa')
u.EditorAssetLibrary.save_directory('/Game/Mesa')
u.log('RELEVO_OK | relevo e M_Terra refeitos, %d material(is)'%comp.get_num_materials())
