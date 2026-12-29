"""Renderiza os dois enquadramentos da maquete sem alterar o mapa salvo."""
from pathlib import Path
import unreal as u

out = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_saved_dir())) / 'Frames'
out.mkdir(exist_ok=True)
level = u.get_editor_subsystem(u.LevelEditorSubsystem)
if not level.load_level('/Game/Mesa/Tabuleiro'):
    raise RuntimeError('Mapa indisponível')
world = u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world()
actors = u.get_editor_subsystem(u.EditorActorSubsystem)
cameras = [a for a in actors.get_all_level_actors() if isinstance(a, u.CameraActor)]
assert len(cameras) == 2

def renderizar():
    salvas = set()
    for cam in cameras:
        nome = 'Porto' if 'Porto' in cam.get_actor_label() else 'Mesa'
        lente = cam.get_component_by_class(u.CameraComponent)
        rt = u.RenderingLibrary.create_render_target2d(world,1672,941,u.TextureRenderTargetFormat.RTF_RGBA8_SRGB)
        rt.set_editor_property('target_gamma',1.62)
        captura = actors.spawn_actor_from_class(u.SceneCapture2D,cam.get_actor_location(),cam.get_actor_rotation(),transient=True)
        comp = captura.get_component_by_class(u.SceneCaptureComponent2D)
        comp.set_editor_property('capture_every_frame',False)
        comp.set_editor_property('projection_type',lente.get_editor_property('projection_mode'))
        comp.set_editor_property('ortho_width',lente.get_editor_property('ortho_width'))
        comp.set_editor_property('capture_source',u.SceneCaptureSource.SCS_FINAL_COLOR_LDR)
        comp.set_editor_property('texture_target',rt)
        comp.capture_scene()
        arquivo = out / (nome+'.png')
        anterior = arquivo.stat().st_mtime_ns if arquivo.exists() else None
        u.RenderingLibrary.export_render_target(world,rt,str(out),nome+'.png')
        actors.destroy_actor(captura)
        if arquivo.stat().st_mtime_ns == anterior or arquivo.stat().st_size < 500000:
            raise RuntimeError('Captura ausente ou incompleta em ' + nome)
        salvas.add(nome)
    if salvas != {'Mesa','Porto'}:
        raise RuntimeError('Câmeras duplicadas')
    u.log('CAPTURAS_CONCLUIDAS')

frames = 0
def aguardar(dt):
    global frames
    frames += 1
    if frames == 65:
        u.unregister_slate_post_tick_callback(handle)
        try:
            renderizar()
        finally:
            u.EditorPythonScripting.set_keep_python_script_alive(False)

u.EditorPythonScripting.set_keep_python_script_alive(True)
handle = u.register_slate_post_tick_callback(aguardar)
