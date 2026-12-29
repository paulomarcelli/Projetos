"""Teste de integração dos recursos gerados no Editor."""
import unreal as u
import json
from pathlib import Path
base=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
level=u.get_editor_subsystem(u.LevelEditorSubsystem)
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
if not level.load_level('/Game/Mesa/Tabuleiro'):
    raise RuntimeError('Falha ao abrir o nível')
lista=actors.get_all_level_actors()
dados=json.loads((base/'Import/mesa.json').read_text('utf8'))
ids={t['id'] for t in dados['mapa']}
tags=[str(t) for o in lista for t in o.get_editor_property('tags') if str(t) in ids]
assert len(tags)==len(ids)==42 and set(tags)==ids
assert len([o for o in lista if isinstance(o,u.CameraActor)])==2
for obj in lista:
    if isinstance(obj,u.StaticMeshActor):
        comp=obj.static_mesh_component
        if comp.get_editor_property('static_mesh') is None or not comp.get_num_materials():
            raise RuntimeError('Peça sem geometria ou material '+obj.get_actor_label())
        if any(comp.get_material(i) is None for i in range(comp.get_num_materials())):
            raise RuntimeError('Material ausente em '+obj.get_actor_label())
        if set(map(str,obj.get_editor_property('tags'))) & ids:
            assert comp.get_num_materials() >= 2
            assert comp.get_material(1).get_name() in {'M_vermelho','M_amarelo','M_azul','M_verde'}
malhas=[a.static_mesh_component.get_editor_property('static_mesh').get_name()
        for a in lista if isinstance(a,u.StaticMeshActor)]
assert malhas.count('soldado')==42 and malhas.count('navio')==4
for nome in ('Relevo','gelo','paravel','telmar','sul','nau','Pano','Fundo','Ataque','Defesa'):
    assert malhas.count(nome)==1, nome
u.log('VALIDACAO_MESA_OK | 42 territórios, quatro navios, quatro castelos, dois dados de inspeção e duas câmeras')
