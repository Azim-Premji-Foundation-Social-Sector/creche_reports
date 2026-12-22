// Stand-in for the `feather-icons` package (aliased in vite.config.js).
// frappe-ui's FeatherIcon only reads `feather.icons[name].attrs/.contents`,
// but the real package bundles all ~290 icons (~157 kB) into the chunk every
// page loads. This serves the subset frappe-ui and this app actually name
// (src/data/feather-subset.json, from scripts/build_icon_subset.mjs); an
// unknown name falls back to 'circle', as FeatherIcon already does.
import contents from "@/data/feather-subset.json";

function icon(name) {
	const attrs = {
		xmlns: "http://www.w3.org/2000/svg",
		width: 24,
		height: 24,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": 2,
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		class: `feather feather-${name}`,
	};
	return {
		name,
		contents: contents[name],
		tags: [],
		attrs,
		toSvg(extra = {}) {
			const a = { ...attrs, ...extra, class: `${attrs.class} ${extra.class || ""}`.trim() };
			const s = Object.entries(a)
				.map(([k, v]) => `${k}="${v}"`)
				.join(" ");
			return `<svg ${s}>${contents[name]}</svg>`;
		},
	};
}

const icons = Object.fromEntries(Object.keys(contents).map((n) => [n, icon(n)]));
export { icons };
export default { icons };
