"""Makes public/map/{world,metu}.json for the journey on the home page. Run it only to renew the map:
    python3 scripts/build-map.py FOLDER
FOLDER holds the raw files: land.json, places.json, tr10.json (Natural Earth, public domain: ne_50m_land,
ne_10m_populated_places_simple, ne_10m_admin_0_countries_tur) and ankara.json, campus.json (OpenStreetMap through Overpass,
ODbL, (c) OpenStreetMap contributors; the queries are at the end of this file)."""
import json, math, sys
from pathlib import Path

src, out = Path(sys.argv[1]), Path(__file__).parent.parent / "public" / "map"
load = lambda n: json.loads((src / n).read_text())
LAT, LON, HOME = 39.8935946, 32.7778859, 463852628  # the building of the institute
KX, KY = 6371000 * math.pi / 180 * math.cos(math.radians(LAT)), 6371000 * math.pi / 180

def simple(p, tol):
    """Douglas-Peucker, without recursion."""
    if len(p) < 3: return p
    keep, stack = {0, len(p) - 1}, [(0, len(p) - 1)]
    while stack:
        a, b = stack.pop(); (ax, ay), (bx, by) = p[a], p[b]; dx, dy = bx - ax, by - ay; l = math.hypot(dx, dy); best, at = tol, -1
        for i in range(a + 1, b):
            x, y = p[i][0] - ax, p[i][1] - ay; d = abs(x * dy - y * dx) / l if l > 1e-12 else math.hypot(x, y)
            if d > best: best, at = d, i
        if at > 0: keep.add(at); stack += [(a, at), (at, b)]
    return [p[i] for i in sorted(keep)]
def pack(p, k):
    """Whole numbers, each one as the step from the one before."""
    o, x, y = [], 0, 0
    for a, b in p: a, b = round(a * k), round(b * k); o += [a - x, b - y]; x, y = a, b
    return o
polys = lambda g: g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]

land = []
for f in load("land.json")["features"]:
    for poly in polys(f["geometry"]):
        for ring in poly:
            xs, ys = [p[0] for p in ring], [p[1] for p in ring]; near = max(xs) > 20 and min(xs) < 48 and max(ys) > 32 and min(ys) < 46
            if max(max(xs) - min(xs), max(ys) - min(ys)) < (0.1 if near else 0.5): continue
            r = simple([tuple(p[:2]) for p in ring], 0.015 if near and max(xs) - min(xs) < 60 else 0.05)
            if len(r) > 3: land.append(pack(r, 100))
turkey = [pack(simple([tuple(p[:2]) for p in ring], 0.01), 100) for f in load("tr10.json")["features"] if f["properties"].get("ADM0_A3") == "TUR" for poly in polys(f["geometry"]) for ring in poly if len(ring) > 40]
places = [[round(p["longitude"] * 100), round(p["latitude"] * 100), round(math.log10(max(p["pop_max"], 1000)) * 10)] for p in (f["properties"] for f in load("places.json")["features"])]
out.mkdir(parents=True, exist_ok=True)
write = lambda n, d: (out / n).write_text(json.dumps(d, separators=(",", ":"), ensure_ascii=False))
write("world.json", {"land": land, "turkey": turkey, "places": [v for p in places for v in p]})

xy = lambda g: [((p["lon"] - LON) * KX, (p["lat"] - LAT) * KY) for p in g]
RANK = {"motorway": 3, "trunk": 3, "primary": 2, "secondary": 1, "tertiary": 0}
roads = [[RANK[e["tags"]["highway"]], *pack(simple(xy(e["geometry"]), 9), 1)] for e in load("ankara.json")["elements"]]
campus = load("campus.json")["elements"]
metu = next(e for e in campus if e["id"] == 6899696); outline = max((xy(m["geometry"]) for m in metu["members"] if m.get("geometry") and m["role"] == "outer"), key=len)
def inside(q, p):
    c, j = False, len(p) - 1
    for i in range(len(p)):
        if (p[i][1] > q[1]) != (p[j][1] > q[1]) and q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]: c = not c
        j = i
    return c
buildings, paths, woods, water, home = [], [], [], [], None
for e in campus:
    t, g = e.get("tags", {}), e.get("geometry")
    if not g and e["type"] == "relation": g = next((m["geometry"] for m in e["members"] if m.get("role") == "outer" and m.get("geometry")), None)
    if not g: continue
    p = xy(g)
    if "building" in t:
        try: h = float(t.get("height", "").split()[0])
        except (ValueError, IndexError):
            try: h = float(t["building:levels"]) * 3.4
            except (KeyError, ValueError): h = 0
        if e["id"] == HOME: home = pack(p, 10); continue
        if len(p) > 3: buildings.append([round(h * 10), *pack(simple(p, 0.4), 10)])
    elif "highway" in t: paths.append([0 if t["highway"] in ("footway", "path", "steps", "track", "cycleway", "pedestrian") else 1, *pack(simple(p, 1), 1)])
    elif t.get("natural") == "water": water.append(pack(simple(p, 2), 1))
    elif t.get("natural") == "wood" or t.get("landuse") == "forest": woods.append(pack(simple(p, 3), 1))
NAMES = {"Matematik Bölümü": "Mathematics", "Fizik Bölümü": "Physics", "Enformatik Enstitüsü": "Informatics Institute", "Kimya Bölümü": "Chemistry", "Bilgisayar Mühendisliği Bölümü A Blok": "Computer Engineering", "Biyolojik Bilimler Bölümü": "Biology"}
names = {}
for e in campus:
    n = e.get("tags", {}).get("name", "")
    if n in NAMES and e.get("geometry") and n not in names: p = xy(e["geometry"]); names[n] = [NAMES[n], round(sum(q[0] for q in p) / len(p)), round(sum(q[1] for q in p) / len(p))]
write("metu.json", {"roads": roads, "home": home, "buildings": buildings, "paths": paths, "woods": woods, "water": water, "outline": pack(simple(outline, 5), 1), "names": list(names.values())})
print("rings", len(land), "places", len(places), "turkey", len(turkey), "roads", len(roads), "buildings", len(buildings), "paths", len(paths), "woods", len(woods), "water", len(water), "outline", len(outline), names)
print(sorted({e["tags"]["name"] for e in campus if "building" in e.get("tags", {}) and "name" in e["tags"]})[:150])

# ankara.json: [out:json];way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"](39.80,32.55,40.06,33.02);out geom;
# campus.json: [out:json];(way["building"](B);relation["building"](B);way["highway"](B);way["natural"~"wood|water"](C);
#   way["landuse"="forest"](C);relation["amenity"="university"](39.80,32.70,39.95,32.85););out geom;
#   with B = 39.870,32.760,39.912,32.805 and C = 39.855,32.735,39.915,32.815
