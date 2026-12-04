import json, glob
import numpy as np
from scipy import ndimage
from rasterio import features
from rasterio.transform import Affine
import shapely
from shapely.geometry import shape, LineString, Point, Polygon
from shapely.ops import nearest_points, unary_union
import gen
from gen import T, W, REGIONS, idx, treg, EDGES, S, GH, GW

seeds = json.load(open("sementes.json"))  # sementes e pesos otimizados por gen.py

lab = np.zeros((GH, GW), np.int16)
for rid, *_ in REGIONS:
    l, ids = gen.assign(rid, seeds[rid]["seeds"], seeds[rid]["weights"], full=True)
    lab[l > 0] = l[l > 0]
for t, m in gen.ISL.items():
    assert not (lab[m] > 0).any(), t
    lab[m] = idx[t]

# polígonos
polys = {}
for geom, v in features.shapes(lab, mask=lab > 0, transform=Affine.scale(S)):
    v = int(v); g = shape(geom)
    polys.setdefault(v, []).append(g)
inv = {v: k for k, v in idx.items()}
P = {}
for v, gs in polys.items():
    g = unary_union(gs)
    assert g.geom_type == "Polygon", (inv[v], g.geom_type)
    P[inv[v]] = g
ids = [t[0] for t in T]
cov = shapely.coverage_simplify([P[t] for t in ids], 3.6)
def chaikin(g, n=2):
    pts = list(g.exterior.coords)[:-1]
    for _ in range(n):
        q = []
        for i in range(len(pts)):
            (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
            q += [(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1), (0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1)]
        pts = q
    return Polygon(pts).simplify(0.4)
P = {t: g for t, g in zip(ids, cov)}

# adjacência no vetor final
reg = {t[0]: t[2] for t in T}
isl = {t[0]: t[5] for t in T}
land = set(); bad = []
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        inter = P[a].boundary.intersection(P[b].boundary)
        L = inter.length if not inter.is_empty else 0
        if not inter.is_empty or P[a].intersection(P[b]).area > 1:
            k = tuple(sorted((a, b)))
            if L >= 30 and P[a].intersection(P[b]).area < 5:
                land.add(k)
            else:
                bad.append((a, b, round(L, 1)))
need_land = {e for e in EDGES if reg[e[0]] == reg[e[1]] and not isl[e[0]] and not isl[e[1]]}
print("terra:", len(land), "esperado:", len(need_land), "faltam", need_land - land, "sobram", land - need_land, "toques ruins", bad)

LANDROUTE = {("Califórnia", "México")}  # placeholder
name2id = {t[3]: t[0] for t in T}
SOLID = [("México", "Venezuela"), ("Moscou", "Omsk"), ("Moscou", "Aral"), ("Moscou", "Oriente Médio"),
         ("Polônia", "Oriente Médio"), ("Egito", "Oriente Médio")]
SOLID = {tuple(sorted((name2id[a], name2id[b]))) for a, b in SOLID}
anch_pre = {t: (lambda c: (c.coords[0][0], c.coords[0][1]))(shapely.maximum_inscribed_circle(P[t], 1)) for t in ids}
routes = []
def samples(g, step=5):
    b = g.exterior; n = max(8, int(b.length / step))
    return [b.interpolate(i / n, normalized=True) for i in range(n)]
others_union = {}
for e in sorted(EDGES - need_land):
    a, b = e
    if {gen.T[idx[a]-1][3], gen.T[idx[b]-1][3]} == {"Alasca", "Vladivostok"}:
        continue
    SA, SB = samples(P[a]), samples(P[b])
    blockers = unary_union([P[t].buffer(4) for t in ids if t not in e])
    best = None
    others = [P[t] for t in ids if t not in e]
    def clear_end(p, own):
        # a ponta precisa ficar longe de qualquer outro território (sem ambiguidade)
        return all(p.distance(o) > 30 for o in others) or own.buffer(-1).contains(p)
    aA, aB = Point(anch_pre[a][:2]), Point(anch_pre[b][:2])
    cand = sorted(((pa.distance(pb) + 0.35 * (pa.distance(aA) + pb.distance(aB)), pa, pb) for pa in SA for pb in SB), key=lambda x: x[0])
    for sc, pa, pb in cand[:20000]:
        d = pa.distance(pb)
        if d < 1:
            continue
        seg = LineString([pa, pb])
        if seg.intersects(blockers):
            continue
        if any(seg.crosses(LineString(r["p"])) for r in routes):
            continue
        if min(pa.distance(o) for o in others) < 26 or min(pb.distance(o) for o in others) < 26:
            continue
        best = (d, pa, pb); break
    if best is None:
        _, pa, pb = cand[0]; d = pa.distance(pb); hits = ["SEM CAMINHO LIVRE"]
    else:
        d, pa, pb = best; hits = []
    u = np.array([pb.x - pa.x, pb.y - pa.y]) / d
    A = (pa.x - u[0] * 20, pa.y - u[1] * 20); B = (pb.x + u[0] * 20, pb.y + u[1] * 20)
    routes.append({"a": a, "b": b, "kind": "terra" if e in SOLID else "vazio", "p": [A, B], "len": round(d), "cruza": hits})
# rota que dá a volta: Alasca sai pela esquerda, Vladivostok entra pela direita
ak, vl = name2id["Alasca"], name2id["Vladivostok"]
ya = P[ak].representative_point().y
minx = P[ak].bounds[0]
xs = [c for c in P[ak].exterior.coords]
left = min(xs, key=lambda c: c[0])
right = max(P[vl].exterior.coords, key=lambda c: c[0])
routes.append({"a": ak, "b": vl, "kind": "orbital", "p": [(left[0] + 14, left[1]), (44, left[1])], "p2": [(1876, right[1]), (right[0] - 14, right[1])], "cruza": []})
for r in routes:
    print(r["kind"], r["a"], r["b"], r.get("len"), "CRUZA" if r["cruza"] else "", r["cruza"])

# folga entre massas de terra (nada pode encostar fora das fronteiras previstas)
masses = [unary_union([P[t] for t in ids if reg[t] == rid and not isl[t]]) for rid, *_ in REGIONS] + [P[t] for t in ids if isl[t]]
gap = min(masses[i].distance(masses[j]) for i in range(len(masses)) for j in range(i + 1, len(masses)))
print("menor folga entre massas:", round(gap, 1))
# âncora: ponto mais interno, puxado para o centro
anch = {}
for t in ids:
    g = P[t]
    a = shapely.maximum_inscribed_circle(g, 1)  # linha centro->borda
    c = a.coords[0]
    anch[t] = (round(c[0]), round(c[1]), round(a.length))

json.dump({"polys": {t: list(P[t].exterior.coords) for t in ids}, "anchors": anch, "routes": routes,
           "regions": {rid: list(unary_union([P[t] for t in ids if reg[t] == rid and not isl[t]]).buffer(0).exterior.coords) for rid, *_ in REGIONS},
           "land": sorted(land)}, open("map.json", "w"))
print("raios", sorted((v[2], k) for k, v in anch.items())[:6])
