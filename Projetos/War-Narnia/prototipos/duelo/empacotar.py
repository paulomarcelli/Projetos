from pathlib import Path
import base64,json,re
base=Path(__file__).resolve().parent
def data(p):
 return 'data:image/'+p.suffix[1:]+';base64,'+base64.b64encode(p.read_bytes()).decode()
doc=(base/'index.html').read_text()
doc=doc.replace('artes/verso.webp',data(base/'artes/verso.webp')).replace('mapa/mapa.webp',data(base/'mapa/mapa.webp'))
css=(base/'ui/estilo.css').read_text()
for f in (base/'ui').glob('*.webp'):
 css=css.replace('url('+f.name+')','url('+data(f)+')')
doc=doc.replace('<link rel="stylesheet" href="ui/estilo.css">','<style>'+css+'</style>').replace('ui/logo.webp',data(base/'ui/logo.webp'))
doc=doc.replace('src="abertura.mp3"','src="data:audio/mpeg;base64,'+base64.b64encode((base/'abertura.mp3').read_bytes()).decode()+'"')
code=''
for n in ['som','partida','naval','regras','bots','mapa','atmosfera','natureza','duelo']:
 s=(base/(n+'.js')).read_text()
 exports=re.findall(r'export (?:const|function|let) (\w+)',s)
 s=re.sub(r"import (\{[^}]*\}) from './(\w+).js';",r'const \1 = lib_\2;',s).replace('export ','')
 code+='const lib_'+n+'=(()=>{\n'+s+'\nreturn {'+','.join(exports)+'};})();\n'
meta={p.stem:json.loads(p.read_text()) for p in (base/'sprites').glob('*.json')}
imgs={p.name:data(p) for p in (base/'sprites').glob('*.png')}
arts={p.stem:data(p) for p in (base/'artes').glob('*.webp')}
code=code.replace("'sprites/trompa.png'","IMAGENS['trompa.png']").replace("'sprites/'+id+'.png'","IMAGENS[id+'.png']").replace("`cenarios/${id}.webp`","FUNDOS_IMG[id]").replace("fetch(`sprites/${n}.json`).then((r) => r.json())","METAS[n]").replace('`sprites/${meta.imagem}`','IMAGENS[meta.imagem]').replace("'neve.webp'",repr(data(base/'neve.webp'))).replace("artes/${coringa?'coringa':carta}.webp","${ARTES[coringa?'coringa':carta]}").replace("artes/${inv.id}.webp","${ARTES[inv.id]}")
code=code.replace('artes/${art}.webp','${ARTES[art]}')
variantes={p.relative_to(base).with_suffix('').as_posix():data(p) for folder in ['hd','movel'] for p in (base/folder).glob('*.webp')}
code="const VARIANTES="+json.dumps(variantes)+";"+code.replace("nome=>nome+'.webp'","nome=>VARIANTES[nome]")
code='const FUNDOS_IMG='+json.dumps({p.stem:data(p) for p in (base/'cenarios').glob('*.webp')})+';const METAS='+json.dumps(meta)+',IMAGENS='+json.dumps(imgs)+',ARTES='+json.dumps(arts)+';\n'+code
doc=doc.replace('<script src="./phaser.min.js"></script>','<script>'+(base/'phaser.min.js').read_text().replace('</script','<\\/script')+'\n</script>').replace('<script type="module" src="./duelo.js"></script>','<script type="module">'+code+'</script>')
(base/'Jogar.html').write_text(doc)
