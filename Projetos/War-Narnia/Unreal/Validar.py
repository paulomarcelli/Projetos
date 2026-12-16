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
        if comp.get_editor_property('static_mesh') is None or comp.get_material(0) is None:
            raise RuntimeError('Peça sem geometria ou material '+obj.get_actor_label())
u.log('VALIDACAO_MESA_OK | 42 peças identificadas e duas câmeras')
