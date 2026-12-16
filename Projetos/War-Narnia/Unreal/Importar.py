"""Gerar a cena inicial com UnrealEditor -ExecutePythonScript. Não sobrescreve um nível editado."""
import json, math, shutil
from pathlib import Path
import unreal as u

raiz=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
fontes=raiz/'Import'
destino='/Game/Mesa'
alvo=destino+'/Tabuleiro'
ferramentas=u.AssetToolsHelpers.get_asset_tools()
editor=u.get_editor_subsystem(u.EditorActorSubsystem)
niveis=u.get_editor_subsystem(u.LevelEditorSubsystem)
assets=u.EditorAssetLibrary
matlib=u.MaterialEditingLibrary
dados=json.loads((fontes/'mesa.json').read_text('utf8'))
assert len(dados['mapa'])==42 and len(dados['rotas'])==89
if assets.does_asset_exist(alvo):
    raise RuntimeError('Tabuleiro já existe. Abra o nível salvo em vez de importar novamente.')
assets.make_directory(destino)

def importar(arquivo,classe):
    atual=destino+'/'+arquivo.stem
    if assets.does_asset_exist(atual):
        return assets.load_asset(atual)
    # Preserva caminhos relativos nos metadados da Unreal.
    if arquivo.suffix.lower()=='.png':
        local=fontes/arquivo.name
        shutil.copyfile(arquivo,local)
        arquivo=local
    t=u.AssetImportTask()
    t.filename=str(arquivo)
    t.destination_path=destino
    t.automated=True
    t.save=True
    t.replace_existing=False
    if arquivo.suffix.lower()=='.fbx':
        op=u.FbxImportUI()
        op.set_editor_property('automated_import_should_detect_type',False)
        op.set_editor_property('mesh_type_to_import',u.FBXImportType.FBXIT_STATIC_MESH)
        op.set_editor_property('import_materials',False)
        op.set_editor_property('import_textures',False)
        op.set_editor_property('import_as_skeletal',False)
        st=op.get_editor_property('static_mesh_import_data')
        st.set_editor_property('combine_meshes',True)
        st.set_editor_property('vertex_color_import_option',u.VertexColorImportOption.REPLACE)
        st.set_editor_property('auto_generate_collision',False)
        t.options=op
    elif arquivo.suffix.lower()=='.png':
        t.factory=u.TextureFactory()
    ferramentas.import_asset_tasks([t])
    for obj in t.get_objects():
        if isinstance(obj,classe):
            return obj
    raise RuntimeError('Falhou a importação de '+arquivo.name)

modelos={p.stem:importar(p,u.StaticMesh) for p in sorted(fontes.glob('*.fbx'))}
# O importador legado evita guardar o nome do computador nas texturas.
u.SystemLibrary.execute_console_command(u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world(),
                                        'Interchange.FeatureFlags.Import.Texture 0')

def material(nome,cor=None,imagem=None):
    caminho=destino+'/'+nome
    if assets.does_asset_exist(caminho):
        return assets.load_asset(caminho)
    mat=ferramentas.create_asset(nome,destino,u.Material,u.MaterialFactoryNew())
    mat.set_editor_property('two_sided',True)
    def cria(tipo,x=-380,y=0):
        return matlib.create_material_expression(mat,tipo,x,y)
    if imagem is not None:
        base=cria(u.MaterialExpressionTextureSample)
        base.set_editor_property('texture',imagem)
        if nome!='M_Vela':
            # Distorcer a segunda amostra apenas onde há azul e verde dominantes.
            coords=cria(u.MaterialExpressionTextureCoordinate,-1350,0)
            amostra=cria(u.MaterialExpressionTextureSample,-1080,125)
            amostra.set_editor_property('texture',imagem)
            tempo=cria(u.MaterialExpressionTime,-1080,375)
            onda=cria(u.MaterialExpressionCustom,-705,0)
            onda.set_editor_property('output_type',u.CustomMaterialOutputType.CMOT_FLOAT2)
            entradas=[]
            for identificador in ('P','C','T'):
                entrada=u.CustomInput()
                entrada.set_editor_property('input_name',identificador)
                entradas.append(entrada)
            onda.set_editor_property('inputs',entradas)
            onda.set_editor_property('code','''
                float agua=smoothstep(0.014,0.15,C.b-C.r)*smoothstep(0.009,0.075,C.g-C.r);
                float a=sin(P.y*322.+T*1.83+sin(P.x*93.+T)+P.x*36.);
                float b=sin(P.x*197.+P.y*128.+T+sin(P.y*91.-T));
                return P+agua*float2(a*.00089,b*.00143);
            ''')
            for origem,saida,entrada in [(coords,'','P'),(amostra,'RGB','C'),(tempo,'','T')]:
                if not matlib.connect_material_expressions(origem,saida,onda,entrada):raise ValueError(entrada)
            matlib.connect_material_expressions(onda,'',base,'UVs')
        mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_UNLIT)
        if nome=='M_Vela':
            matlib.connect_material_property(base,'RGB',u.MaterialProperty.MP_EMISSIVE_COLOR)
        else:
            acabamento=cria(u.MaterialExpressionCustom,-90,120)
            acabamento.set_editor_property('output_type',u.CustomMaterialOutputType.CMOT_FLOAT3)
            entradas=[]
            for identificador in ('P','C','T'):
                entrada=u.CustomInput()
                entrada.set_editor_property('input_name',identificador)
                entradas.append(entrada)
            acabamento.set_editor_property('inputs',entradas)
            # Coordenadas na pintura do porto. Os dados e a nau estão nas posições de inspeção.
            acabamento.set_editor_property('code','return C*.58;' if nome=='M_Pintura' else '''
                float2 p=P*float2(1672,941);
                float2 a=(p-float2(1273,877))/float2(78,18);
                float2 b=(p-float2(1453,831))/float2(81,20);
                float sombra=exp(-dot(a,a)*1.4)+exp(-dot(b,b)*1.4);
                float2 casco=(p-float2(953,516))/float2(205,47);
                casco.y-=casco.x*.33;
                float3 luz=C*.56*(1.-.78*sombra)*(1.-.8*exp(-dot(casco,casco)));
                float x=p.x-950.;
                float y=p.y-535.-x*.082+.00089*x*x;
                float marola=sin(p.x*.088+T*3.+sin(p.y*.13))*sin(p.y*.39-T*2.);
                float crista=sin(p.x*.22+p.y*.33+marola+T*2.3)+sin(p.x*.043-p.y*.22+T);
                float ruido=sin(p.x*.31+marola*1.6+crista)*cos(p.y*.53+T*1.6+sin(p.x*.17));
                float espuma=exp(-abs(y+marola*5.+ruido*2.+crista*3.)*.18)*smoothstep(0.,.8,ruido+.5);
                float rastro=p.y-462.-.241*(p.x-785.);
                float cauda=abs(rastro)-.105*(785.-p.x);
                float trilha=exp(-abs(cauda+marola*7.+crista*6.)*.16)*smoothstep(460.,780.,p.x)*(1.-smoothstep(780.,845.,p.x));
                float onda=espuma*(1.-smoothstep(156.,208.,abs(x)))+trilha*(.46+.43*ruido);
                return luz+float3(.58,.87,.99)*onda;
            ''')
            for origem,saida,entrada in [(coords,'','P'),(base,'RGB','C'),(tempo,'','T')]:
                if not matlib.connect_material_expressions(origem,saida,acabamento,entrada):raise ValueError(entrada)
            matlib.connect_material_property(acabamento,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
    else:
        if nome=='M_Mar':
            base=cria(u.MaterialExpressionCustom)
            base.set_editor_property('output_type',u.CustomMaterialOutputType.CMOT_FLOAT3)
            entradas=[]
            for identificador in ('P','C','T'):
                entrada=u.CustomInput()
                entrada.set_editor_property('input_name',identificador)
                entradas.append(entrada)
            base.set_editor_property('inputs',entradas)
            base.set_editor_property('code','''
                float2 v=P*float2(1672.,941.);
                float q=sin(v.x*.054+T+sin(v.y*.11+T)) + sin(v.y*.17-T+v.x*.042);
                float n=sin(.18*v.x-.41*v.y+T)+cos(.42*v.x+.63*v.y+q)+.71*sin(.98*v.x+sin(v.y*1.2)+T);
                float w=sin(v.y*1.42+q*1.74+sin(.16*v.x+T)*2.+T*2.2+n);
                float spec=pow(saturate(w*.45+.12*q+.22*n+.15),16.);
                float caustic=pow(saturate(.55+.45*cos(v.y*.41+q*2.+sin(v.x*.32-T))),7.);
                return C*float3(.38,.47,.59)*(.84+.15*q+caustic*.32+n*.052)+float3(.92,.95,1.)*spec*.5;
            ''')
            for node,port,key in [(u.MaterialExpressionTextureCoordinate,'','P'),(u.MaterialExpressionVertexColor,'RGB','C'),(u.MaterialExpressionTime,'','T')]:
                matlib.connect_material_expressions(cria(node,-800),'RGB' if port else '',base,key)
            mat.set_editor_property('shading_model',u.MaterialShadingModel.MSM_UNLIT)
            matlib.connect_material_property(base,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
            matlib.layout_material_expressions(mat)
            matlib.recompile_material(mat)
            assets.save_loaded_asset(mat)
            return mat
        if cor:
            base=cria(u.MaterialExpressionConstant3Vector)
            base.set_editor_property('constant',u.LinearColor(*cor,1.0))
        else:
            cor_vertice=cria(u.MaterialExpressionVertexColor,-620,50)
            base=cria(u.MaterialExpressionMultiply)
            matlib.connect_material_expressions(cor_vertice,'RGB',base,'A')
            matlib.connect_material_expressions(cor_vertice,'RGB',base,'B')
        matlib.connect_material_property(base,'',u.MaterialProperty.MP_BASE_COLOR)
        asp=cria(u.MaterialExpressionConstant,-280,210)
        asp.set_editor_property('r',.46)
        matlib.connect_material_property(asp,'',u.MaterialProperty.MP_ROUGHNESS)
    matlib.layout_material_expressions(mat)
    matlib.recompile_material(mat)
    assets.save_loaded_asset(mat)
    return mat

mar=material('M_Mar')
alturas=json.loads((fontes/'alturas.json').read_text())
def altura(x,y):return alturas[f'{x},{y}']
pecas=material('M_Miniaturas')
faccoes={k:material('M_'+k,v) for k,v in {
    'vermelho':(.61,.012,.028),'azul':(.018,.144,.65),'verde':(.008,.213,.094),'amarelo':(.97,.49,.014)
}.items()}
imgs=raiz.parent/'packages/client/public/assets'
porto=material('M_Porto',imagem=importar(imgs/'porto.png',u.Texture2D))
vela=material('M_Vela',imagem=importar(imgs/'leao.png',u.Texture2D))
if not niveis.new_level(alvo):raise RuntimeError('Não foi possível criar o nível')
def cria(tipo,pos,rot,label):
    actor=editor.spawn_actor_from_class(tipo,u.Vector(*pos),u.Rotator(roll=0,pitch=rot[0],yaw=rot[1]))
    actor.set_actor_label(label)
    return actor

def peca(nome,x,y,altura,z=0,cor=None,label=None):
    obj=cria(u.StaticMeshActor,(x-836,(y-470.5+.8*z)/.6,z),(0,0 if nome=='Relevo' else 18),label or nome)
    comp=obj.static_mesh_component
    comp.set_static_mesh(modelos[nome])
    esc=altura/100
    obj.set_actor_scale3d(u.Vector(esc,esc,esc))
    for i in range(max(1,comp.get_num_materials())):
        comp.set_material(i,mar if nome=='Relevo' and i==1 else faccoes[cor] if cor and i==1 else pecas)
    if cor:
        comp.set_mobility(u.ComponentMobility.MOVABLE)
    return obj

peca('Relevo',836,470.5,100)
for k,x,y,h,z in [('paravel',971,394,107,3),('gelo',1033,184,91,51),('telmar',310,237,86,6),('sul',1068,620,100,1)]:
    peca(k,x,y,h*1.16,altura(x,y)-3)
for i,local in enumerate(dados['mapa']):
    a=peca('soldado',local['x'],local['y'],56,altura(local['x'],local['y'])+3,local['color'],local['name'])
    a.set_editor_property('tags',[u.Name(local['id']),u.Name(local['region'])])
for i,(x,y) in enumerate([(207,644),(1250,206),(1318,551),(1277,676)]):
    peca('navio',x,y,84,2,list(faccoes)[i])
for pitch,yaw,forca,cor,nome in [(-51,-29,3.18,(255,224,178),'Sol da tarde'),(-28,-152,1.32,(159,203,255),'Luz do oceano')]:
    luz=cria(u.DirectionalLight,(0,0,500),(pitch,yaw),nome)
    c=luz.get_component_by_class(u.DirectionalLightComponent)
    c.set_mobility(u.ComponentMobility.MOVABLE)
    c.set_intensity(forca)
    c.set_light_color(u.LinearColor(*(n/255 for n in cor),1.0))
cam=cria(u.CameraActor,(0,2400,1800),(-36.86989765,-90),'Câmera tática')
cam.set_editor_property('auto_activate_for_player',u.AutoReceiveInput.PLAYER0)
cc=cam.get_component_by_class(u.CameraComponent)
cc.set_editor_property('projection_mode',u.CameraProjectionMode.ORTHOGRAPHIC)
cc.set_editor_property('ortho_width',1672.0)
cc.set_editor_property('aspect_ratio',1672/941)
cc.set_editor_property('constrain_aspect_ratio',True)
# Segundo enquadramento no mesmo nível. As duas câmeras são independentes.
def detalhe(nome,pos,esc,rot,m):
    o=cria(u.StaticMeshActor,pos,rot,nome)
    c=o.static_mesh_component
    c.set_static_mesh(modelos[nome])
    c.set_mobility(u.ComponentMobility.MOVABLE)
    o.set_actor_scale3d(u.Vector(esc,esc,esc))
    for i in range(max(1,c.get_num_materials())):
        c.set_material(i,faccoes['vermelho'] if nome=='nau' and i==1 else m)
    return o
# O cenário fica atrás da peça. A projeção alinha o casco ao plano d'água.
fundo=detalhe('Fundo',(2600,-570,-185.205),1.003,(0,0),porto)
fundo.set_actor_rotation(u.Rotator(roll=-18,pitch=0,yaw=0),False)
detalhe('nau',(2730,0,-55),3.05,(0,22),pecas)
detalhe('Pano',(2730,0,-55),3.05,(0,22),vela)
detalhe('Ataque',(3230,820,-28),1.08,(15,29),pecas)
detalhe('Defesa',(3050,865,-58),1.12,(24,-21),pecas)
inspecao=cria(u.CameraActor,(2600,2853.17,927.05),(-18,-90),'Porto de Cair Paravel')
lente=inspecao.get_component_by_class(u.CameraComponent)
lente.set_editor_property('projection_mode',u.CameraProjectionMode.ORTHOGRAPHIC)
lente.set_editor_property('ortho_width',1672.0)
lente.set_editor_property('aspect_ratio',1672/941)
lente.set_editor_property('constrain_aspect_ratio',True)

if not niveis.save_current_level():raise RuntimeError('Erro ao salvar o mapa')
assets.save_directory(destino)
u.log('MESA_OK | 42 territórios, 4 castelos e 4 navios')
