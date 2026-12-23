"""Build src/assets/block-maps/blocks-<state>.json - one block map per district
for the Home geography drill-down (HomeIndiaMap.vue, HomeGeoDialog.vue), in one
file per state: {"<district, lower case, letters and digits only>": "<svg>"}.

Source: LGD block boundaries (mapservice.gov.in), as published by
ramSeraph/indian_admin_boundaries, CC0 1.0 (credit datameet and LGD):
https://github.com/ramSeraph/indian_admin_boundaries/releases/download/blocks/LGD_Blocks.geojsonl.7z

Usage: python3 build_block_maps.py <the extracted LGD_Blocks.geojsonl>

Projected and simplified like build_district_maps.py, but coarser and in whole
units (600 wide), as there are ~7000 blocks.
"""

import json
import math
import pathlib
import re
import sys
from collections import defaultdict

from build_district_maps import MAX_H, WIDTH, area, rings, simplify

TOL, MIN_AREA = 1.2, 4
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "assets" / "block-maps"
# LGD state names whose file name (the district map's) differs from their slug.
STATE_FILE = {
	"andaman-and-nicobar": "andaman-and-nicobar-islands",
	"dadra-nagar-haveli-daman-and-diu": "dnh-and-dd",
}


def slug(s):
	return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("&", "and")).strip("-")


def norm(s):
	"""Same matching as HomeIndiaMap.vue."""
	return re.sub(r"[^a-z0-9]", "", s.lower().replace("&", "and"))


def title(name):
	"""The source is mostly in capitals; keep roman numerals as they are."""
	if not name.isupper():
		return name
	return re.sub(
		r"[A-Za-z]+",
		lambda m: m[0] if re.fullmatch(r"[IVX]+", m[0]) else m[0].capitalize(),
		name,
	)


def district_svg(feats):
	lats = [p[1] for _, g in feats for r in rings(g) for p in r]
	lons = [p[0] for _, g in feats for r in rings(g) for p in r]
	k = math.cos(math.radians((min(lats) + max(lats)) / 2))
	w, h = (max(lons) - min(lons)) * k, max(lats) - min(lats)
	s = min(WIDTH / w, MAX_H / h)

	def proj(p):
		return ((p[0] - min(lons)) * k * s, (max(lats) - p[1]) * s)

	paths = defaultdict(list)
	for name, geom in feats:
		for r in rings(geom):
			pts = simplify([proj(p) for p in r], TOL)
			if len(pts) < 3 or area(pts) < MIN_AREA:
				continue
			paths[name].append("M" + "L".join(f"{x:.0f},{y:.0f}" for x, y in pts) + "Z")
	body = "".join(
		f'<path aria-label="{n.replace("&", "&amp;").replace(chr(34), "&quot;")}" d="{"".join(ds)}"/>'
		for n, ds in sorted(paths.items())
	)
	return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w * s:.0f} {h * s:.0f}">{body}</svg>'


def build(src):
	states = defaultdict(lambda: defaultdict(list))
	# The path is the developer's own command-line argument to this offline
	# build script (semgrep frappe-security-file-traversal).
	with open(src) as f:  # nosemgrep
		for line in f:
			feat = json.loads(line)
			p, geom = feat["properties"], feat.get("geometry")
			state, district = (p.get("state") or "").strip(), (p.get("district") or "").strip()
			block = (p.get("block_name") or "").strip()
			if geom and state and district and block:
				s = slug(state)
				states[STATE_FILE.get(s, s)][norm(district)].append((title(block), geom))
	OUT.mkdir(parents=True, exist_ok=True)
	for state, districts in sorted(states.items()):
		data = {d: district_svg(feats) for d, feats in sorted(districts.items())}
		text = json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n"
		(OUT / f"blocks-{state}.json").write_text(text)
		print(f"{state}: {len(districts)} districts, {len(text) // 1024} KB")


if __name__ == "__main__":
	build(sys.argv[1])
