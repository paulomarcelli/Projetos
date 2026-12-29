"""Gerar a cena inicial com UnrealEditor -ExecutePythonScript. Não sobrescreve um nível editado."""
import json, math, os, shutil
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
# Relevo.py refaz só os recursos listados aqui, mantendo o nível salvo.
REFAZER=set(os.environ.get('MESA_REFAZER','').split(','))-{''}
if assets.does_asset_exist(alvo) and not REFAZER:
    raise RuntimeError('Tabuleiro já existe. Abra o nível salvo em vez de importar novamente.')
assets.make_directory(destino)

def importar(arquivo,classe):
    atual=destino+'/'+arquivo.stem
    if assets.does_asset_exist(atual) and arquivo.stem not in REFAZER:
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
    t.replace_existing=arquivo.stem in REFAZER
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
        if nome not in REFAZER:
            return assets.load_asset(caminho)
        mat=assets.load_asset(caminho)
        matlib.delete_all_material_expressions(mat)
    else:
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
            uv=cria(u.MaterialExpressionTextureCoordinate)
            tinta=cria(u.MaterialExpressionVectorParameter)
            tinta.set_editor_property('parameter_name','Casa')
            tinta.set_editor_property('default_value',u.LinearColor(.64,.01,.02,0))
            desenho=cria(u.MaterialExpressionCustom)
            desenho.set_editor_property('output_type',u.CustomMaterialOutputType.CMOT_FLOAT3)
            entradas=[]
            for tag in ['C','P','K','Id','T']:
                entrada=u.CustomInput()
                entrada.set_editor_property('input_name',tag)
                entradas.append(entrada)
            desenho.set_editor_property('inputs',entradas)
            desenho.set_editor_property('code','''
                if(Id<.5) return C*.58;
                float2 v=P-.5;
                v.x+=sin(P.y*6.28)*.016*sin(T*3.);
                float a=atan2(v.y,v.x),r=length(v*float2(1.28,1));
                float borda=min(.5-abs(v.x),.5-abs(v.y));
                float filigrana=1.-smoothstep(.003,.008,abs(borda-.044));
                float brasao=0.;
                if(Id<1.5){
                    float x=abs(v.x);
                    float penas=frac(x*26.)*.074;
                    float asas=step(abs(v.y+.63*x+.032),.118-.25*x+penas*.4)*step(x,.204);
                    float corpo=step(x,.024+abs(v.y)*.14)*step(abs(v.y),.188);
                    float cabeca=step(length(v-float2(.014,-.17)),.055);
                    brasao=asas+corpo+cabeca;
                }
                else if(Id<2.5) brasao=step(abs(sin(a*3.))*r,.026)*step(r,.26)+step(abs(r-.13),.012);
                else brasao=step(r,.14)+step(abs(sin(a*8.))*r,.048)*step(r,.235);
                float trama=.61+.17*cos(16.*P.x+sin(P.y*7.+T))+.12*sin(6.*P.y+T)+.055*sin(P.x*305.);
                return lerp(Id>2.5?float3(.46,.126,.002):K,float3(.94,.58,.13),saturate(brasao+filigrana+step(abs(r-.293),.005)))*trama;
            ''')
            for origem,saida,tag in [(base,'RGB','C'),(uv,'','P'),(tinta,'','K'),(tinta,'A','Id'),(cria(u.MaterialExpressionTime),'','T')]:
                if not matlib.connect_material_expressions(origem,saida,desenho,tag):raise ValueError(tag)
            matlib.connect_material_property(desenho,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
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
                float sombra=.32*(exp(-dot(a,a)*1.4)+exp(-dot(b,b)*1.4));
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
                float2 arco=(p-float2(1351,395))/float2(148.,24.);
                luz*=1.-.64*exp(-dot(arco,arco));
                float arco2=exp(-abs(arco.y+.63*arco.x*arco.x+marola*.25)*4.)*(1.-smoothstep(.6,1.14,abs(arco.x)));
                float onda=arco2*max(.0,.36+ruido)+espuma*(1.-smoothstep(156.,208.,abs(x)))+trilha*(.46+.43*ruido);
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
                return C*float3(.29,.34,.49)*(.81+.14*q+caustic*.32+n*.047)+float3(.92,.95,1.)*spec*.17;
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
        if nome=='M_Terra':
            detalhe_solo=cria(u.MaterialExpressionCustom)
            detalhe_solo.set_editor_property('output_type',u.CustomMaterialOutputType.CMOT_FLOAT3)
            entradas=[]
            for nome_pino in ('P','C'):
                pino=u.CustomInput()
                pino.set_editor_property('input_name',nome_pino)
                entradas.append(pino)
            detalhe_solo.set_editor_property('inputs',entradas)
            detalhe_solo.set_editor_property('code','''
                float2 p=P*float2(1672,941);
                float2 uv=floor(p*2.6);
                float3 h=frac(uv.xyx*.1031);
                h+=dot(h,h.yzx+33.33);
                float grao=frac((h.x+h.y)*h.z);
                float manchas=.045*sin(p.x*1.22+p.y*.86+sin(p.x*.21))+.09*sin(p.x*.33-p.y*.52);
                float terra=step(.01,P.x)*step(.01,P.y);
                float grama=step(C.r*.99,C.g)*step(C.b,C.g*.73);
                return C*(1.+terra*(manchas+(grao-.5)*(.26+grama*.36)))+terra*grama*step(.975,grao)*float3(.066,.052,.003);
            ''')
            matlib.connect_material_expressions(cria(u.MaterialExpressionTextureCoordinate),'',detalhe_solo,'P')
            matlib.connect_material_expressions(base,'',detalhe_solo,'C')
            # O alfa do vértice separa terra e mar. O limiar em 0,5 segue a costa
            # interpolada dentro de cada triângulo, sem a escada da grade.
            def custom(saida,pinos,codigo,y):
                no=cria(u.MaterialExpressionCustom,-90,y)
                no.set_editor_property('output_type',saida)
                entradas=[]
                for nome_pino in pinos:
                    pino=u.CustomInput()
                    pino.set_editor_property('input_name',nome_pino)
                    entradas.append(pino)
                no.set_editor_property('inputs',entradas)
                no.set_editor_property('code',codigo)
                return no
            mascara=custom(u.CustomMaterialOutputType.CMOT_FLOAT1,('A',),'return smoothstep(.46,.54,A);',320)
            matlib.connect_material_expressions(cor_vertice,'A',mascara,'A')
            solo=custom(u.CustomMaterialOutputType.CMOT_FLOAT3,('L','A','W','T'),'''
                float2 nv=W.xy+float2(T*9.,T*4.);
                float nuvem=sin(nv.x*.0071+sin(nv.y*.009))*sin(nv.y*.0093-.6)+.55*sin((nv.x-nv.y)*.0137+1.3);
                return L*smoothstep(.46,.54,A)*(1.-.24*smoothstep(.45,.95,nuvem));
            ''',800)
            for origem,saida,pino in [(detalhe_solo,'','L'),(cor_vertice,'A','A'),(cria(u.MaterialExpressionWorldPosition),'','W'),(cria(u.MaterialExpressionTime),'','T')]:
                if not matlib.connect_material_expressions(origem,saida,solo,pino):raise ValueError(pino)
            litoral=custom(u.CustomMaterialOutputType.CMOT_FLOAT3,('P','C','A','T','L','W'),'''
                float m=smoothstep(.46,.54,A);
                float4 ondas[3]={float4(.94,.34,1.25,140.),float4(.37,.93,.72,76.),float4(-.8,.6,.38,41.)};
                float h=0.;float2 g=0.;
                for(int i=0;i<3;i++){
                    float k=6.2831853/ondas[i].w;
                    float f=k*dot(ondas[i].xy,W.xy)-sqrt(9.8*k)*3.1*T;
                    h+=ondas[i].z*sin(f);
                    g+=ondas[i].z*k*cos(f)*ondas[i].xy;
                }
                float2 v=P*float2(1672.,941.);
                float q=sin(v.x*.054+T+sin(v.y*.11+T)) + sin(v.y*.17-T+v.x*.042);
                float n=sin(.18*v.x-.41*v.y+T)+cos(.42*v.x+.63*v.y+q)+.71*sin(.98*v.x+sin(v.y*1.2)+T);
                float w=sin(v.y*1.42+q*1.74+sin(.16*v.x+T)*2.+T*2.2+n);
                float spec=pow(saturate(w*.45+.12*q+.22*n+.15),16.);
                float caustic=pow(saturate(.55+.45*cos(v.y*.41+q*2.+sin(v.x*.32-T))),7.);
                float3 mar=C*float3(.47,.7,.76)*(.86+.08*q+caustic*.22+n*.03)+float3(.92,.95,1.)*spec*.08;
                float vai=.5+.5*sin(T*1.1+v.x*.045+v.y*.031);
                float faixa=(A-.5+.07+.05*vai)/.04;
                float espuma=exp(-faixa*faixa)*(.62+.38*sin(v.x*.9+v.y*.7+T*2.));
                mar+=float3(.5,.58,.58)*espuma*.62*step(.002,A);
                mar*=.94+.05*h+.03*g.x;
                float2 nv=W.xy+float2(T*9.,T*4.);
                float nuvem=sin(nv.x*.0071+sin(nv.y*.009))*sin(nv.y*.0093-.6)+.55*sin((nv.x-nv.y)*.0137+1.3);
                float sombra=1.-.3*smoothstep(.45,.95,nuvem);
                return (L*.085*m+mar*(1.-m))*(.4+.6*sombra);
            ''',480)
            for origem,saida,pino in [(cria(u.MaterialExpressionTextureCoordinate),'','P'),(cor_vertice,'RGB','C'),(cor_vertice,'A','A'),
                                      (cria(u.MaterialExpressionTime),'','T'),(detalhe_solo,'','L'),(cria(u.MaterialExpressionWorldPosition),'','W')]:
                if not matlib.connect_material_expressions(origem,saida,litoral,pino):raise ValueError(pino)
            matlib.connect_material_property(solo,'',u.MaterialProperty.MP_BASE_COLOR)
            matlib.connect_material_property(litoral,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
            matlib.connect_material_property(mascara,'',u.MaterialProperty.MP_SPECULAR)
            onda=custom(u.CustomMaterialOutputType.CMOT_FLOAT3,('W','A','T'),'''
                float4 ondas[3]={float4(.94,.34,1.25,140.),float4(.37,.93,.72,76.),float4(-.8,.6,.38,41.)};
                float h=0.;float2 g=0.;
                for(int i=0;i<3;i++){
                    float k=6.2831853/ondas[i].w;
                    float f=k*dot(ondas[i].xy,W.xy)-sqrt(9.8*k)*3.1*T;
                    h+=ondas[i].z*sin(f);
                    g+=ondas[i].z*k*cos(f)*ondas[i].xy;
                }
                return float3(0,0,h*(1.-smoothstep(.3,.5,A)));
            ''',640)
            for origem,saida,pino in [(cria(u.MaterialExpressionWorldPosition),'','W'),(cor_vertice,'A','A'),(cria(u.MaterialExpressionTime),'','T')]:
                if not matlib.connect_material_expressions(origem,saida,onda,pino):raise ValueError(pino)
            matlib.connect_material_property(onda,'',u.MaterialProperty.MP_WORLD_POSITION_OFFSET)
            base=None
        if base is not None:
            matlib.connect_material_property(base,'',u.MaterialProperty.MP_BASE_COLOR)
        if not cor and base is not None:
            indireta=cria(u.MaterialExpressionMultiply)
            indireta.set_editor_property('const_b',.085)
            matlib.connect_material_expressions(base,'',indireta,'A')
            matlib.connect_material_property(indireta,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
        asp=cria(u.MaterialExpressionConstant,-280,210)
        asp.set_editor_property('r',.46)
        matlib.connect_material_property(asp,'',u.MaterialProperty.MP_ROUGHNESS)
    matlib.layout_material_expressions(mat)
    matlib.recompile_material(mat)
    assets.save_loaded_asset(mat)
    return mat

mar=material('M_Mar')
terra=material('M_Terra')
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
        comp.set_material(i,(mar if i==1 else terra) if nome=='Relevo' else faccoes[cor] if cor and i==1 else pecas)
    if cor:
        comp.set_mobility(u.ComponentMobility.MOVABLE)
    return obj

peca('Relevo',836,470.5,100)
for k,x,y,h,z in [('paravel',917,348,102,3),('gelo',1035,198,80,51),('telmar',321,231,77,6),('sul',1068,603,91,1)]:
    peca(k,x,y,h*1.06,altura(x,y)-4)
for i,local in enumerate(dados['mapa']):
    a=peca('soldado',local['x']+{0:27,12:-46,28:-37,21:-49}.get(i,0),local['y']+{0:-10,12:23,28:14,21:6}.get(i,0),55,altura(local['x'],local['y'])+8+(31 if i in (0,12,28,21) else 0),local['color'],local['name'])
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
