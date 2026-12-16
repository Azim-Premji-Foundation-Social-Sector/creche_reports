"""Build src/assets/district-maps/<state>.svg - one district map per state for
the Home geography drill-down (HomeIndiaMap.vue, HomeGeoDialog.vue).

Source: udit-001/india-maps-data (district boundaries, 2011 census, derived
from DataMeet's maps), GeoJSON per state:
https://cdn.jsdelivr.net/gh/udit-001/india-maps-data@2884453/geojson/states/<slug>.geojson

Usage: python3 build_district_maps.py <folder with the downloaded .geojson files>

Each district becomes one <path aria-label="District name">, projected
equirectangular (x scaled by cos of the mid latitude), fitted to 600 units
wide (or 640 high), simplified (Douglas-Peucker, 0.5 unit) and rounded to
0.1 unit, so the files stay small.
"""

import json
import math
import pathlib
import sys

WIDTH, MAX_H, TOL, MIN_AREA = 600.0, 640.0, 0.5, 0.15
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "assets" / "district-maps"


def rings(geom):
	if geom["type"] == "Polygon":
		yield from geom["coordinates"]
	elif geom["type"] == "MultiPolygon":
		for poly in geom["coordinates"]:
			yield from poly


def simplify(pts, tol):
	if len(pts) < 3:
		return pts
	keep = [False] * len(pts)
	keep[0] = keep[-1] = True
	stack = [(0, len(pts) - 1)]
	while stack:
		a, b = stack.pop()
		(ax, ay), (bx, by) = pts[a], pts[b]
		dx, dy = bx - ax, by - ay
		norm = math.hypot(dx, dy) or 1e-12
		best, idx = 0.0, -1
		for i in range(a + 1, b):
			px, py = pts[i]
			if dx == 0 and dy == 0:
				d = math.hypot(px - ax, py - ay)
			else:
				d = abs(dy * px - dx * py + bx * ay - by * ax) / norm
			if d > best:
				best, idx = d, i
		if best > tol and idx > 0:
			keep[idx] = True
			stack += [(a, idx), (idx, b)]
	return [p for p, k in zip(pts, keep, strict=True) if k]


def area(pts):
	return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1], strict=True))) / 2


def build(src):
	data = json.loads(src.read_text())
	feats = [f for f in data["features"] if f.get("geometry")]
	lats = [p[1] for f in feats for r in rings(f["geometry"]) for p in r]
	lons = [p[0] for f in feats for r in rings(f["geometry"]) for p in r]
	k = math.cos(math.radians((min(lats) + max(lats)) / 2))
	w, h = (max(lons) - min(lons)) * k, max(lats) - min(lats)
	s = min(WIDTH / w, MAX_H / h)
	vw, vh = round(w * s, 1), round(h * s, 1)

	def proj(p):
		return ((p[0] - min(lons)) * k * s, (max(lats) - p[1]) * s)

	paths = {}
	for f in feats:
		name = (f["properties"].get("district") or "").strip()
		if not name:
			continue
		for r in rings(f["geometry"]):
			pts = simplify([proj(p) for p in r], TOL)
			if len(pts) < 3 or area(pts) < MIN_AREA:
				continue
			d = "M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z"
			paths.setdefault(name, []).append(d)
	body = "\n".join(
		f'\t<path aria-label="{n.replace("&", "&amp;").replace(chr(34), "&quot;")}" d="{"".join(ds)}"/>'
		for n, ds in sorted(paths.items())
	)
	return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw} {vh}">\n{body}\n</svg>\n'


if __name__ == "__main__":
	OUT.mkdir(parents=True, exist_ok=True)
	for src in sorted(pathlib.Path(sys.argv[1]).glob("*.geojson")):
		svg = build(src)
		(OUT / f"{src.stem}.svg").write_text(svg)
		print(f"{src.stem}: {len(svg) // 1024} KB")
