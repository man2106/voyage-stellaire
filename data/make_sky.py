# Construit data/sky.json à partir des tables de hoshi-stars (lues comme texte, jamais exécutées)
import json, math, re, sys
SRC = sys.argv[1]; OUT = sys.argv[2]
def block(fname, name):
    t = open(f"{SRC}/{fname}", encoding="utf-8").read()
    m = re.search(name + r" = `(.*?)`", t, re.S)
    return m.group(1).strip().split("\n")
def const(fname, name):
    t = open(f"{SRC}/{fname}", encoding="utf-8").read()
    m = re.search(name + r' = "?([^";\n]+)"?;', t)
    return m.group(1)

GREEK = {}
named = {}
for row in block("names-named.js", "NAMED_STAR_ROWS"):
    f = row.split("|"); named[int(f[1])] = f[2]

def bv_from_sp(sp):
    sp = (sp or "").strip()
    m = re.match(r"([OBAFGKM])\s*([0-9.]*)", sp)
    if not m: return 0.9
    base = {"O": -0.32, "B": -0.2, "A": 0.05, "F": 0.42, "G": 0.66, "K": 1.1, "M": 1.55}[m.group(1)]
    step = {"O": 0.0, "B": 0.03, "A": 0.035, "F": 0.024, "G": 0.04, "K": 0.045, "M": 0.03}[m.group(1)]
    sub = float(m.group(2)) if m.group(2) not in ("", ".") else 5
    return round(base + step * sub, 2)

stars, far, names = [], [], {}
def r(x, n): return float(f"{x:.{n}g}")
# Étoiles brillantes (Yale BSC)
for row in block("stars.js", "STAR_ROWS"):
    f = row.split("|")
    hr = int(f[0]); ra = int(f[4]) / 10 / 3600 * 15; dec = int(f[5]) / 3600
    v = int(f[8]) / 100; bv = int(f[9]) / 100 if f[9] not in ("",) else bv_from_sp(f[10])
    plx = int(f[11]) / 10 if f[11] else 0; err = int(f[12]) / 10 if f[12] else None
    desig = (f[1] + " " + f[3]) if f[1] else ((f[2] + " " + f[3]) if f[2] else "")
    name = named.get(hr) or ""
    if plx > 1.5 and (err is None or err / plx < 0.5):
        ly = 3261.56 / plx
        M = v + 5 + 5 * math.log10(plx / 1000)
        stars.append([round(ra, 3), round(dec, 3), r(ly, 4), round(M, 2), bv, name or desig, f[10][:6]])
    else:
        far.append([round(ra, 2), round(dec, 2), round(v, 2), bv])
# Étoiles proches (Yale GCTP)
for row in block("nearby.js", "NEARBY_ROWS"):
    f = row.split("|")
    if "x" in f[16]: continue
    ra = int(f[7]) / 100 / 3600; dec = int(f[8]) / 100 / 3600
    plx = int(f[10]) / 10; err = int(f[11]) / 10 if f[11] else None
    if plx <= 1.5 or (err and err / plx > 0.5): continue
    v = int(f[13]) / 100 if f[13] else 12
    ly = 3261.56 / plx; M = v + 5 + 5 * math.log10(plx / 1000)
    common = f[2] if f[2] and not re.match(r"(Trumpler|Melotte|Collinder|NGC|IC |Mel |Cr |Stock|Ruprecht|Pleiad|Hyad)", f[2]) else ""
    nm = common or (("GJ " + f[5]) if f[5] else (f[4].split(";")[0] if f[4] else f[3]))
    stars.append([round(ra, 3), round(dec, 3), r(ly, 4), round(M, 2), bv_from_sp(f[15]), nm, f[15][:6]])
stars.sort(key=lambda s: s[3])  # les plus lumineuses d'abord
# Objets du ciel profond (Messier) + distances
TYPES = ["autre", "galaxie", "amas globulaire", "amas ouvert", "nébuleuse", "nébuleuse planétaire", "rémanent de supernova"]
gal = {}
for row in block("galaxy-distances-messier.js", "MESSIER_DISTANCES"):
    f = row.split("|"); gal[f[0]] = float(f[2]) * 3.26156
HAND = {1:6500,2:37500,3:33900,4:7200,5:24500,6:1600,7:980,8:4100,9:25800,10:14300,11:6200,12:15700,13:22200,14:30300,15:33600,16:7000,17:5500,18:4900,19:28700,20:4100,21:4250,22:10600,23:2150,25:2000,26:5000,27:1360,28:17900,29:4000,30:27100,34:1500,35:2800,36:4100,37:4500,38:4200,39:825,41:2300,42:1344,43:1600,44:577,45:444,46:5400,47:1600,48:1500,50:3200,52:5000,53:58000,54:87400,55:17600,56:32900,57:2300,62:22500,67:2700,68:33300,69:29700,70:29400,71:13000,72:54600,75:67500,76:2500,78:1600,79:41000,80:32600,92:26700,93:3600,97:2030,103:8500,107:20900}
FR = {"Crab Nebula":"Nébuleuse du Crabe","Lagoon Nebula":"Nébuleuse de la Lagune","Orion Nebula":"Grande nébuleuse d'Orion","Pleiades":"Pléiades","Beehive Cluster":"Amas de la Ruche","Andromeda Galaxy":"Galaxie d'Andromède","Whirlpool Galaxy":"Galaxie du Tourbillon","Ring Nebula":"Nébuleuse de l'Anneau","Dumbbell Nebula":"Nébuleuse de l'Haltère","Eagle Nebula":"Nébuleuse de l'Aigle","Omega Nebula":"Nébuleuse Oméga","Trifid Nebula":"Nébuleuse Trifide","Sombrero Galaxy":"Galaxie du Sombrero","Triangulum Galaxy":"Galaxie du Triangle","Bode's Galaxy":"Galaxie de Bode","Cigar Galaxy":"Galaxie du Cigare","Owl Nebula":"Nébuleuse du Hibou","Pinwheel Galaxy":"Galaxie du Moulinet","Black Eye Galaxy":"Galaxie de l'Œil noir","Butterfly Cluster":"Amas du Papillon","Wild Duck Cluster":"Amas du Canard sauvage","Sunflower Galaxy":"Galaxie du Tournesol","Little Dumbbell Nebula":"Petite nébuleuse de l'Haltère","De Mairan's Nebula":"Nébuleuse de De Mairan"}
dso = []
for row in block("messier.js", "MESSIER_ROWS"):
    f = row.split("|"); m = int(f[0]); t = int(f[3])
    d = gal.get(f"M{m}") or HAND.get(m)
    if not d: continue
    en = f[9]; name = FR.get(en, "")
    size = int(f[7]) / 10 if f[7] else 5  # arcmin
    dso.append({"n": f"M{m}", "fr": name, "en": en, "k": TYPES[t], "ra": int(f[4]) / 1e4, "dec": int(f[5]) / 1e4, "ly": round(d), "sz": size, "mag": int(f[6]) / 100 if f[6] else None})
mw = const("milky-way.js", "MILKY_WAY_PACKED")
out = {"source": "Données : Yale Bright Star Catalogue, Yale GCTP, Wikidata, via le paquet hoshi-stars (MIT) de John Morris.",
       "cols": ["ra", "dec", "ly", "absMag", "bv", "nom", "type"], "stars": stars, "far": far, "dso": dso,
       "milkyWay": {"cols": 360, "rows": 120, "lat": 30, "levels": 31, "packed": mw}}
json.dump(out, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
print(len(stars), "étoiles 3D,", len(far), "lointaines,", len(dso), "objets profonds")
