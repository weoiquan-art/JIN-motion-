"""Build src/postcode/geo.ts: Malaysia's states and the neighbouring coasts as
simplified outlines in film pixels.

    python scripts/postcode/prep-geo.py <ne_10m_admin_1_states_provinces.geojson> <ne_10m_admin_0_countries.geojson>

Data: Natural Earth 1:10m "Admin 1 – States, Provinces" and "Admin 0 – Countries"
(public domain), https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
(downloaded 2026-12-02). The map is a diagram, not a survey.

Projection: equirectangular scaled by cos(lat0), the same as the Butterworth map
(docs/remotion/动画.md §10):  x = (lon − 102) · cos 4° · K,  y = −(lat − 4) · K,
K = 240 px per degree.
"""

import json
import math
import sys
from pathlib import Path

sys.setrecursionlimit(20000)  # Douglas–Peucker recursion on long coastlines
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src/postcode/geo.ts"
LON0, LAT0, K = 102.0, 4.0, 240.0
COS = math.cos(math.radians(LAT0))
BBOX = (96.5, -2.5, 121.0, 9.5)  # lon/lat window kept for the neighbours


def proj(lon, lat):
    return ((lon - LON0) * COS * K, -(lat - LAT0) * K)


def rings_of(geom):
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    for poly in polys:
        for ring in poly[:1]:  # outer rings only; holes are not drawn
            yield ring


def clip(ring, box):
    """Sutherland–Hodgman against a lon/lat rectangle."""
    x0, y0, x1, y1 = box
    edges = [
        (lambda p: p[0] >= x0, lambda a, b: (x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0]))),
        (lambda p: p[0] <= x1, lambda a, b: (x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0]))),
        (lambda p: p[1] >= y0, lambda a, b: (a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0)),
        (lambda p: p[1] <= y1, lambda a, b: (a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1)),
    ]
    pts = [tuple(p[:2]) for p in ring]
    for inside, cross in edges:
        if not pts:
            break
        out = []
        prev = pts[-1]
        for cur in pts:
            if inside(cur):
                if not inside(prev):
                    out.append(cross(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cross(prev, cur))
            prev = cur
        pts = out
    return pts


def simplify(pts, tol):
    """Douglas–Peucker on a closed ring (in pixels)."""
    if len(pts) < 5:
        return pts

    def dp(a, b):
        if b - a < 2:
            return [pts[a]]
        (ax, ay), (bx, by) = pts[a], pts[b]
        dx, dy = bx - ax, by - ay
        n = math.hypot(dx, dy) or 1e-9
        best, bi = -1.0, a
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / n
            if d > best:
                best, bi = d, i
        if best > tol:
            return dp(a, bi) + dp(bi, b)
        return [pts[a]]

    # split the ring at its farthest point from the first point
    far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    return dp(0, far) + dp(far, len(pts) - 1) + [pts[-1]]


def area(pts):
    return 0.5 * sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))


def centroid(pts):
    a = area(pts) or 1e-9
    # same cross product (and sign) as area()
    cx = sum((pts[i - 1][0] + pts[i][0]) * (pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1]) for i in range(len(pts)))
    cy = sum((pts[i - 1][1] + pts[i][1]) * (pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1]) for i in range(len(pts)))
    return (cx / (6 * a), cy / (6 * a))


def flat(pts):
    return [round(v, 1) for p in pts for v in p]


admin1 = json.load(open(sys.argv[1], encoding="utf-8"))
admin0 = json.load(open(sys.argv[2], encoding="utf-8"))

states = []
for f in admin1["features"]:
    p = f["properties"]
    if p.get("adm0_a3") != "MYS":
        continue
    rings = []
    for ring in rings_of(f["geometry"]):
        pts = [proj(lon, lat) for lon, lat in ring]
        if abs(area(pts)) < 6:  # drop specks
            continue
        rings.append(simplify(pts, 0.7))
    big = max(rings, key=lambda r: abs(area(r)))
    xs = [x for r in rings for x, _ in r]
    ys = [y for r in rings for _, y in r]
    states.append({
        "id": p["iso_3166_2"],
        "name": p["name"],
        "rings": [flat(r) for r in rings],
        "anchor": [round(v, 1) for v in centroid(big)],
        "bbox": [round(min(xs), 1), round(min(ys), 1), round(max(xs), 1), round(max(ys), 1)],
    })

neighbours = []
for f in admin0["features"]:
    a3 = f["properties"].get("ADM0_A3")
    if a3 not in ("THA", "SGP", "BRN", "IDN", "PHL"):
        continue
    rings = []
    for ring in rings_of(f["geometry"]):
        c = clip(ring, BBOX)
        if len(c) < 3:
            continue
        pts = [proj(lon, lat) for lon, lat in c]
        if abs(area(pts)) < 40:
            continue
        rings.append(flat(simplify(pts, 1.4)))
    if rings:
        neighbours.append({"id": a3, "rings": rings})

ts = (
    "// Generated by scripts/postcode/prep-geo.py from Natural Earth 1:10m (public domain). Do not edit by hand.\n"
    "// Rings are flat [x0, y0, x1, y1, …] arrays in film pixels (see PROJ); the map is a diagram, not a survey.\n\n"
    f"export const PROJ = {{ lon0: {LON0}, lat0: {LAT0}, k: {K}, cos: {COS:.6f} }} as const;\n"
    "export const project = (lon: number, lat: number): [number, number] => [\n"
    "  (lon - PROJ.lon0) * PROJ.cos * PROJ.k,\n"
    "  -(lat - PROJ.lat0) * PROJ.k,\n"
    "];\n\n"
    f"export const STATES: {{ id: string; name: string; rings: number[][]; anchor: [number, number]; bbox: [number, number, number, number] }}[] = {json.dumps(states, separators=(',', ':'))};\n\n"
    f"export const NEIGHBOURS: {{ id: string; rings: number[][] }}[] = {json.dumps(neighbours, separators=(',', ':'))};\n"
)
OUT.write_text(ts, encoding="utf-8", newline="\n")
n = sum(len(r) // 2 for s in states for r in s["rings"])
m = sum(len(r) // 2 for s in neighbours for r in s["rings"])
print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB): {len(states)} states, {n} points; neighbours {[x['id'] for x in neighbours]}, {m} points")
for s in states:
    print(f"  {s['id']} {s['name']:16s} anchor {s['anchor']} rings {len(s['rings'])}")
