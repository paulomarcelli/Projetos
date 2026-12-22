"""Gera o HTML autônomo depois de node build.mjs."""
from pathlib import Path
import base64,re
base=Path('dist/client')
def uri(f):
 return 'data:image/'+f.suffix[1:]+';base64,'+base64.b64encode(f.read_bytes()).decode()
s=(base/'index.html').read_text()
s=re.sub(r'(?:sprites|cenarios)/[a-zA-Z0-9.-]+\.(?:png|webp)',lambda m:uri(base/m.group(0)),s)
s=s.replace("cenarios/'+Math.floor(id%12/4)+'.webp","'+['"+"','".join(uri(base/f'cenarios/{i}.webp') for i in range(3))+"'][Math.floor(id%12/4)]+'")
antes="[online?'exit':'online',online?(online.local?'Sair da partida':'Sair da sala'):'Jogar online',online?'':'Sala com código, de 2 a 6 pessoas']"
assert antes in s,'o menu mudou: atualize a troca do botão online'
s=s.replace(antes,"online&&['exit','Sair da partida']").replace("location.assign('/')","location.reload()")
(base.parent/'Westeros.html').write_text(s)
