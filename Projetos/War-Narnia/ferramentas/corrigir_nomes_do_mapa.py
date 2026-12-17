"""Corrige as plaquinhas com nome errado no mapa gerado pelo Gemini (docs/referencias/mapa-war-narnia-v2.webp).

Uso: python3 -I ferramentas/corrigir_nomes_do_mapa.py ENTRADA.jpg SAIDA.png

Para cada ponto da lista CORRECOES (coordenadas na imagem de 2576 px de largura), acha a plaquinha clara em
volta, pinta o fundo dela por cima do texto errado e escreve o nome certo em negrito, espremido na largura para
parecer com a letra estreita do mapa.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

im = Image.open(sys.argv[1]).convert('RGB')
a = np.asarray(im).astype(int)
lum = a.mean(-1)
sat = a.max(-1) - a.min(-1)
claro = (lum > 185) & (sat < 90)
rot, _ = ndimage.label(claro)

CORRECOES = [
    ((996, 243), 'Ettinsmoor'),
    ((1566, 255), 'Terras dos Gigantes'),
    ((1426, 368), 'Desfiladeiro\nBranco'),
    ((1023, 872), 'Anvard'),
    ((1269, 896), 'Vale Verde'),
    ((1494, 898), 'Rio das Colinas'),
    ((1691, 893), 'Fortaleza da\nFronteira'),
    ((924, 1152), 'Deserto de\nCalormânia'),
    ((1107, 1270), 'Oásis Dourado'),
    ((1574, 1155), 'Rio Calormeno'),
]
d = ImageDraw.Draw(im)
for (cx, cy), texto in CORRECOES:
    jan = rot[cy - 12:cy + 13, cx - 30:cx + 31]
    ids, n = np.unique(jan[jan > 0], return_counts=True)
    comp = ids[n.argmax()]
    ys, xs = np.nonzero(rot == comp)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    caixa = a[y0:y1 + 1, x0:x1 + 1]
    m = claro[y0:y1 + 1, x0:x1 + 1]
    fundo = tuple(int(v) for v in np.median(caixa[m], axis=0))
    # altura das letras originais: linhas escuras dentro da plaquinha
    escuro = (caixa.mean(-1) < 110).any(1)
    linhas_txt = texto.count('\n') + 1
    alt_txt = escuro.sum() / linhas_txt
    tinta = tuple(int(v) for v in np.median(caixa[caixa.mean(-1) < 90], axis=0))
    d.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=fundo)
    # letra em negrito pela altura da plaquinha e espremida na largura, como a letra estreita do mapa
    fonte = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 64)
    tmp = Image.new('L', (2000, 400), 0)
    ImageDraw.Draw(tmp).multiline_text((10, 10), texto, font=fonte, fill=255, align='center', spacing=6)
    bb = tmp.getbbox()
    tmp = tmp.crop(bb)
    alvo_alt = round((y1 - y0) * (0.62 if linhas_txt == 1 else 0.80))
    alvo_larg = round(tmp.width * alvo_alt / tmp.height * 0.86)
    alvo_larg = min(alvo_larg, round((x1 - x0) * 0.9))
    tmp = tmp.resize((alvo_larg, alvo_alt), Image.LANCZOS)
    cor = Image.new('RGB', tmp.size, tinta)
    im.paste(cor, (round((x0 + x1 - alvo_larg) / 2), round((y0 + y1 - alvo_alt) / 2) + 1), tmp)
    tam = alvo_alt
    print(texto.replace('\n', ' '), (x0, y0, x1, y1), 'fonte', tam, 'tinta', tinta)
im.save(sys.argv[2], quality=95) if sys.argv[2].endswith('.jpg') else im.save(sys.argv[2])
