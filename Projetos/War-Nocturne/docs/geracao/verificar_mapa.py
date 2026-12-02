"""Confere o mapa do WAR: Nocturne contra a estrutura do War tradicional.
Uso: python3 verificar_mapa.py mapa-nocturne.json"""
import json, sys
from shapely.geometry import Polygon, Point, LineString

m = json.load(open(sys.argv[1]))
T = m["territorios"]; R = m["regioes"]
ok = True
def check(cond, msg):
    global ok
    print(("OK   " if cond else "ERRO ") + msg); ok &= cond

check(len(T) == 42, f"42 territórios ({len(T)})")
esperado = {"pyre-desert": 12, "arridian-plain": 9, "mount-deathfire": 7, "tharken-delta": 6, "serpents-fang": 4, "prometheus": 4}
for rid, n in esperado.items():
    c = sum(1 for t in T if t["regiao"] == rid)
    check(c == n, f"{rid}: {c} territórios (esperado {n})")
nomes = [t["nome"] for t in T]; ids = [t["id"] for t in T]
check(len(set(nomes)) == 42 and len(set(ids)) == 42, "nomes e ids sem repetição")
eq = [t["war"] for t in T]
check(len(set(eq)) == 42, "cada território do War aparece uma vez")
from collections import Counter
check(Counter(t["simbolo"] for t in T) == Counter({"triângulo": 14, "quadrado": 14, "círculo": 14}), "símbolos 14/14/14")

# fronteiras do War (lista oficial do pedido)
W = m["war_fronteiras"]
byWar = {t["war"]: t["id"] for t in T}
war_edges = {tuple(sorted((byWar[a], byWar[b]))) for a, ns in W.items() for b in ns}
check(all(a in W[b] for a, ns in W.items() for b in ns), "lista do War é simétrica")
P = {t["id"]: Polygon(t["poligono"]) for t in T}
# terra: fronteira compartilhada de 30 px ou mais
terra = set()
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        inter = P[a].boundary.intersection(P[b].boundary)
        if not inter.is_empty and inter.length > 0:
            if inter.length < 30:
                check(False, f"toque curto {a}-{b} ({inter.length:.1f} px)")
            terra.add(tuple(sorted((a, b))))
rotas = {tuple(sorted((r["a"], r["b"]))) for r in m["rotas"]}
for r in m["rotas"]:
    for seg in r["segmentos"]:
        line = LineString(seg)
        bad = [t for t in ids if t not in (r["a"], r["b"]) and line.intersects(P[t])]
        if bad: check(False, f"rota {r['a']}-{r['b']} passa por {bad}")
    if r["tipo"] != "orbital":
        (x1, y1), (x2, y2) = r["segmentos"][0][0], r["segmentos"][-1][-1]
        ends = {r["a"]: Point(x1, y1), r["b"]: Point(x2, y2)}
        check(all(P[t].contains(p) for t, p in ends.items()), f"rota {r['a']} → {r['b']}: pontas dentro dos dois territórios")
mapa = terra | rotas
check(not (terra & rotas), "nenhuma ligação desenhada duas vezes")
check(mapa == war_edges, f"conexões do mapa = conexões do War ({len(mapa)} = {len(war_edges)}; terra {len(terra)}, rotas {len(rotas)})")
for e in sorted(war_edges - mapa): print("  falta", e)
for e in sorted(mapa - war_edges): print("  sobra", e)
for t in T:
    check(P[t["id"]].contains(Point(t["ancora"])), f"âncora de {t['id']} dentro do território") if not P[t["id"]].contains(Point(t["ancora"])) else None
print("\nRESULTADO:", "tudo certo" if ok else "há erros")
sys.exit(0 if ok else 1)
