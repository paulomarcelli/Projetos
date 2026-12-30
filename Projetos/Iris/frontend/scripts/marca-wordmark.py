# Gera o contorno vetorial do wordmark "IRIS" a partir da Source Serif 4 (peso 600),
# para que os SVGs da marca não dependam da fonte instalada.
import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

src, peso, track = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
f = TTFont(src)
axes = {a.axisTag: a for a in f["fvar"].axes}
loc = {"wght": peso}
if "opsz" in axes:
    loc["opsz"] = axes["opsz"].maxValue
f = instantiateVariableFont(f, loc)
gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
x = 0
partes = []
bb = [1e9, 1e9, -1e9, -1e9]
for ch in "IRIS":
    g = cmap[ord(ch)]
    pen = SVGPathPen(gs)
    gs[g].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
    b = BoundsPen(gs)
    gs[g].draw(b)
    if b.bounds:
        x0, y0, x1, y1 = b.bounds
        bb = [min(bb[0], x + x0), min(bb[1], -y1), max(bb[2], x + x1), max(bb[3], -y0)]
    partes.append(pen.getCommands())
    x += gs[g].width + track * upm
print(upm, bb)
Path("wordmark.path").write_text(" ".join(partes))
Path("wordmark.bbox").write_text(" ".join(str(round(v, 1)) for v in bb))
