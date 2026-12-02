import json, random, sys
import numpy as np
from scipy import ndimage
from rasterio import features
from rasterio.transform import Affine
import shapely
from shapely.geometry import Polygon, shape, Point
from data import REGIONS, T, W, LAND, ISLAND_R, MOON
CRATER = {"mount-deathfire": ((925, 318), (48, 30))}

S = 2  # px por célula
GW, GH = 1920 // S, 1080 // S
rng = np.random.default_rng(7)

def field(sigma, amp):
    f = ndimage.gaussian_filter(rng.standard_normal((GH, GW)), sigma)
    return f / np.abs(f).max() * amp

# deslocamento suave (forma geral) + fino (fronteira serrilhada), em px
DX = field(14, 16) + field(3, 4)
DY = field(14, 16) + field(3, 4)
yy, xx = np.mgrid[0:GH, 0:GW]
PX = xx * S + S / 2 + DX
PY = yy * S + S / 2 + DY

def raster_poly(poly):
    m = features.rasterize([(poly, 1)], out_shape=(GH, GW), transform=Affine.scale(S))
    return m.astype(bool)

def warp_mask(m):
    sx = np.clip(((xx * S + DX) / S).round().astype(int), 0, GW - 1)
    sy = np.clip(((yy * S + DY) / S).round().astype(int), 0, GH - 1)
    return m[sy, sx]

name2id = {t[3]: t[0] for t in T}
tid = [t[0] for t in T]
idx = {t: i + 1 for i, t in enumerate(tid)}
treg = {t[0]: t[2] for t in T}
EDGES = set()
for a, ns in W.items():
    for b in ns:
        assert a in W[b], (a, b)
        EDGES.add(tuple(sorted((name2id[a], name2id[b]))))
assert len(EDGES) == 79, len(EDGES)

# máscaras de terra por região
MASK = {}
for rid, *_ in REGIONS:
    if rid == "prometheus":
        (cx, cy), r = MOON
        m = (xx * S - cx) ** 2 + (yy * S - cy) ** 2 <= r * r  # lua: disco limpo, sem distorção
    else:
        m = warp_mask(raster_poly(Polygon(LAND[rid])))
    l, n = ndimage.label(m)
    if n > 1:
        sizes = ndimage.sum(m, l, range(1, n + 1)); m = l == (1 + int(np.argmax(sizes)))
    m = ndimage.binary_fill_holes(m)
    if rid in CRATER:
        (cx, cy), (rx, ry) = CRATER[rid]
        m &= ~warp_mask(((xx * S - cx) / rx) ** 2 + ((yy * S - cy) / ry) ** 2 <= 1)
    MASK[rid] = m
ISL = {}
for t in T:
    if t[5]:
        (cx, cy) = t[4]; rx, ry = ISLAND_R[t[0]]
        m = ((xx * S - cx) / rx) ** 2 + ((yy * S - cy) / ry) ** 2 <= 1
        ISL[t[0]] = warp_mask(m)

BOX = {}
def box(rid):
    if rid not in BOX:
        ys, xs = np.where(MASK[rid])
        BOX[rid] = (slice(ys.min() - 2, ys.max() + 3), slice(xs.min() - 2, xs.max() + 3))
    return BOX[rid]

def assign(rid, seeds, weights, full=False):
    ids = [t[0] for t in T if t[2] == rid and not t[5]]
    b = (slice(None), slice(None)) if full else box(rid)
    m = MASK[rid][b]
    lab = np.zeros(m.shape, np.int16)
    if rid == "prometheus":
        px, py = (xx * S + S / 2 + DX * 0.35)[b], (yy * S + S / 2 + DY * 0.35)[b]
    else:
        px, py = PX[b], PY[b]
    best = None
    for t in ids:
        x, y = seeds[t]
        d = (px - x) ** 2 + (py - y) ** 2 - weights[t]
        if best is None:
            best = d; lab[:] = idx[t]
        else:
            sel = d < best
            lab[sel] = idx[t]; best = np.minimum(best, d)
    # filtro de maioria 5x5: tira pontas e toques de um pixel
    stack = np.stack([ndimage.uniform_filter((lab == idx[t]).astype(np.float32), 5) for t in ids])
    lab = np.array([idx[t] for t in ids], np.int16)[stack.argmax(0)]
    lab[~m] = 0
    return lab, ids

def boundaries(lab, diag=True):
    keys = []
    for a, b in (((lab[:, :-1], lab[:, 1:]), (lab[:-1, :], lab[1:, :])) + (((lab[:-1, :-1], lab[1:, 1:]), (lab[:-1, 1:], lab[1:, :-1])) if diag else ())):
        sel = (a != b) & (a > 0) & (b > 0)
        pa, pb = a[sel].astype(np.int32), b[sel].astype(np.int32)
        keys.append(np.minimum(pa, pb) * 1000 + np.maximum(pa, pb))
    k = np.concatenate(keys)
    u, c = np.unique(k, return_counts=True)
    return {(int(x) // 1000, int(x) % 1000): int(n) for x, n in zip(u, c)}

MINB = 20   # células (32 px) de fronteira visível
MINR = 19   # raio interno mínimo (38 px) para o rótulo

def score(rid, seeds, weights, detail=False):
    lab, ids = assign(rid, seeds, weights)
    cnt = boundaries(lab)
    ort = boundaries(lab, False)
    bad = 0.0; msgs = []
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            k = (min(idx[a], idx[b]), max(idx[a], idx[b]))
            c = cnt.get(k, 0)
            need = tuple(sorted((a, b))) in EDGES
            if need and ort.get(k, 0) < MINB:
                c = ort.get(k, 0)
                bad += 10 + (MINB - c); msgs.append(f"falta {a}-{b} ({c})")
            if not need and c > 0:
                bad += 10 + c; msgs.append(f"sobra {a}-{b} ({c})")
    for a in ids:
        reg = lab == idx[a]
        ncomp = ndimage.label(reg)[1]
        if ncomp != 1:
            bad += 30 * abs(ncomp - 1) + (30 if ncomp == 0 else 0); msgs.append(f"{a} em {ncomp} partes")
        if reg.any():
            r = ndimage.distance_transform_edt(reg).max()
            if r < MINR:
                bad += (MINR - r) * 2; msgs.append(f"{a} raio {r:.0f}")
    return (bad, msgs, lab) if detail else bad

def optimize(rid, iters):
    ids = [t[0] for t in T if t[2] == rid and not t[5]]
    seeds = {t[0]: t[4] for t in T if t[2] == rid and not t[5]}
    weights = {t: 0.0 for t in ids}
    cur = score(rid, seeds, weights)
    orig = dict(seeds)
    for it in range(iters):
        if cur == 0:
            break
        t = random.choice(ids)
        ns, nw = dict(seeds), dict(weights)
        if random.random() < 0.6:
            x, y = seeds[t]
            ns[t] = (x + random.gauss(0, 12), y + random.gauss(0, 12))
            ox, oy = orig[t]
            if abs(ns[t][0] - ox) > 70 or abs(ns[t][1] - oy) > 70:
                continue
        else:
            nw[t] = weights[t] + random.gauss(0, 1200)
        s = score(rid, ns, nw)
        if s <= cur:
            seeds, weights, cur = ns, nw, s
    return seeds, weights, cur

if __name__ == "__main__":
    random.seed(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
    out = {}
    only = sys.argv[2:] or [r[0] for r in REGIONS]
    for rid in only:
        seeds, weights, s = optimize(rid, 1500)
        bad, msgs, lab = score(rid, seeds, weights, True)
        print(rid, bad, msgs[:8], flush=True)
        out[rid] = {"seeds": seeds, "weights": weights}
    json.dump(out, open("seeds-%s.json" % "_".join(only), "w"), indent=1)
