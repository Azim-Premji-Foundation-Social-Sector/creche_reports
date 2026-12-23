<template>
	<!-- India map for the Home geography drill-down: each state shaded by an
	amount (5 equal steps of one blue ramp - the dataviz skill's sequential
	hue, its own dark steps), grey where nothing runs. Hover shows the state
	and its amount; clicking a state with data emits `select`. The `selected`
	state stays full colour while the rest fade. Built on the same vendored
	SVG as the old dashboard's IndiaMap.vue. Pass `svg` (a state's district map
	from assets/district-maps, or a district's block map from assets/block-maps)
	to shade those instead; names are matched
	ignoring case/punctuation, and areas with figures but no shape are listed
	under the map. -->
	<div class="flex h-full min-h-0 flex-col">
		<div
			class="mb-2 flex flex-shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-ink-gray-6"
		>
			<span>{{ format(0) }}</span>
			<span class="flex overflow-hidden rounded-sm" aria-hidden="true">
				<span
					v-for="c in ramp"
					:key="c"
					class="h-2.5 w-6"
					:style="{ backgroundColor: c }"
				/>
			</span>
			<span>{{ format(max) }}</span>
			<span class="ml-2 flex items-center gap-1.5">
				<span class="size-2.5 rounded-sm" :style="{ backgroundColor: empty }" />
				No budgets
			</span>
		</div>
		<div class="relative min-h-0 flex-1">
			<div
				ref="box"
				class="home-india-map mx-auto h-full w-full max-w-xl"
				role="img"
				:aria-label="`Map of ${place}: ${label} by ${unit}`"
				v-html="markup"
				@mouseover="onOver"
				@mouseleave="onLeave"
				@mousemove="onMove"
				@click="onClick"
			/>
			<div
				v-if="hovered"
				ref="tipEl"
				class="map-tip pointer-events-none absolute z-10 w-64 rounded-lg border border-outline-gray-2 bg-surface-white text-ink-gray-8 shadow-xl"
				:style="{ left: tip.x + 'px', top: tip.y + 'px' }"
			>
				<div class="flex items-start justify-between gap-2 px-3 pt-2.5">
					<div class="min-w-0">
						<p class="truncate text-sm font-semibold text-ink-gray-9">{{ hovered }}</p>
						<p class="mt-0.5 text-xs text-ink-gray-5">{{ hoverMeta }}</p>
					</div>
					<span
						v-if="hd?.late"
						class="flex-shrink-0 rounded-full bg-surface-amber-1 px-2 py-0.5 text-xs font-medium text-ink-amber-3"
					>
						{{ hd.late }} late
					</span>
				</div>
				<template v-if="hd">
					<dl class="mt-2 space-y-2 border-t border-outline-gray-1 px-3 py-2.5">
						<div v-for="m in tipRows" :key="m.key">
							<div class="flex items-baseline justify-between gap-2 text-xs">
								<dt
									class="flex items-center gap-1.5"
									:class="
										m.key === metric
											? 'font-semibold text-ink-gray-9'
											: 'text-ink-gray-6'
									"
								>
									<span
										class="size-2 rounded-sm"
										:style="{
											backgroundColor:
												m.key === metric
													? shadeOf(hovered)
													: 'transparent',
										}"
										:class="
											m.key === metric ? '' : 'border border-outline-gray-3'
										"
									/>
									{{ m.label }}
								</dt>
								<dd class="tabular-nums">
									<span
										:class="
											m.key === metric
												? 'font-semibold text-ink-gray-9'
												: 'text-ink-gray-8'
										"
									>
										{{ format(hd[m.key]) }}
									</span>
									<span
										v-if="m.pct"
										class="ml-1"
										:class="m.over ? 'text-ink-red-4' : 'text-ink-gray-5'"
									>
										{{ m.pct }}
									</span>
								</dd>
							</div>
							<div
								v-if="m.ratio != null"
								class="mt-1 h-1 overflow-hidden rounded-full bg-surface-gray-2"
							>
								<div
									class="h-full rounded-full"
									:class="m.over ? 'bg-surface-red-5' : 'bg-surface-gray-6'"
									:style="{ width: Math.min(100, m.ratio * 100) + '%' }"
								/>
							</div>
						</div>
					</dl>
					<div
						class="flex items-center justify-between gap-2 border-t border-outline-gray-1 px-3 py-2 text-xs"
					>
						<span class="text-ink-gray-6">
							Balance with partner
							<span
								class="tabular-nums"
								:class="hd.expectedBank < 0 ? 'text-ink-red-4' : 'text-ink-gray-8'"
							>
								{{ format(hd.expectedBank) }}
							</span>
						</span>
						<span class="tabular-nums text-ink-gray-6">
							Reports {{ hd.reportsIn }}/{{ hd.reportsExpected }}
						</span>
					</div>
					<p
						v-if="childUnit"
						class="rounded-b-lg bg-surface-gray-1 px-3 py-1.5 text-xs text-ink-gray-5"
					>
						{{
							hovered === selected
								? `Showing this ${unit}`
								: `Click to see its ${childUnit}`
						}}
					</p>
				</template>
				<p v-else class="px-3 pb-2.5 pt-1 text-xs text-ink-gray-5">
					No budgets in the selection
				</p>
			</div>
		</div>
		<p v-if="unmapped.length" class="mt-2 flex-shrink-0 text-center text-xs text-ink-gray-5">
			Not on the map: {{ unmapped.join(", ") }}
		</p>
	</div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from "vue";
import indiaMapSvg from "@/assets/india-map.svg?raw";
import { currentTheme } from "@/data/theme";

const props = defineProps({
	values: { type: Object, default: () => ({}) }, // { "Karnataka": 1234, ... }
	label: { type: String, default: "Amount" }, // what the values are
	format: { type: Function, default: (v) => String(v) },
	selected: { type: String, default: "" },
	// Optional per-state summary for the hover card: { ap, di, ut, budgets,
	// creches, partners, late, reportsIn, reportsExpected, expectedBank }.
	details: { type: Object, default: () => ({}) },
	metric: { type: String, default: "" }, // ap | di | ut - the shaded figure
	disbLabel: { type: String, default: "Disbursed" },
	svg: { type: String, default: "" }, // another map's markup; default India
	place: { type: String, default: "India" }, // what the map shows, for aria
	unit: { type: String, default: "state" }, // what one shape is
	childUnit: { type: String, default: "districts" }, // what a click opens; "" = nothing
});
const emit = defineEmits(["select"]);

// Sequential blue (dataviz palette.md steps). Light: 150 -> 600. Dark flips
// the anchor: low values sit near the dark surface, high ones get lighter.
const RAMP = {
	light: ["#b6d5f8", "#84b9f3", "#519ced", "#257de0", "#1757ac"],
	dark: ["#0f4a96", "#1b64be", "#257de0", "#519ced", "#9dc8f7"],
};
// Steps dark enough to need white text on them.
const DARK_FILL = {
	light: new Set(["#257de0", "#1757ac"]),
	dark: new Set(["#0f4a96", "#1b64be", "#257de0"]),
};
const EMPTY = { light: "#e5e7eb", dark: "#383838" };
const SURFACE = { light: "#ffffff", dark: "#171717" };

const mode = computed(() => (currentTheme.value === "dark" ? "dark" : "light"));
const ramp = computed(() => RAMP[mode.value]);
const empty = computed(() => EMPTY[mode.value]);
const max = computed(() => Math.max(0, ...Object.values(props.values)));

const markup = computed(() => props.svg || indiaMapSvg);
// Shape names (from the map) -> our names (keys of values/details), matched
// loosely: "East Singhbhum" = "east singhbhum", "&" = "and".
const norm = (s) =>
	String(s || "")
		.toLowerCase()
		.replace(/&/g, "and")
		.replace(/[^a-z0-9]/g, "");
const keyIndex = computed(() => {
	const m = {};
	for (const k of [...Object.keys(props.details), ...Object.keys(props.values)])
		m[norm(k)] ||= k;
	return m;
});
const keyOf = (shape) => keyIndex.value[norm(shape)] || shape;
const unmapped = ref([]);
const box = ref(null);
const hovered = ref("");
const tip = ref({ x: 0, y: 0 });
const tipEl = ref(null);

const hd = computed(() => props.details[hovered.value] || null);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const hoverMeta = computed(() => {
	const d = hd.value;
	if (!d) return "";
	return [
		d.partners && plural(d.partners, "partner"),
		d.budgets && plural(d.budgets, "budget"),
		d.creches && plural(d.creches, "creche"),
	]
		.filter(Boolean)
		.join(" · ");
});
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "");
const tipRows = computed(() => {
	const d = hd.value;
	if (!d) return [];
	return [
		{ key: "ap", label: "Approved" },
		{
			key: "di",
			label: props.disbLabel,
			pct: pct(d.di, d.ap),
			ratio: d.ap ? d.di / d.ap : null,
			over: d.di > d.ap,
		},
		{
			key: "ut",
			label: "Utilised",
			pct: d.di ? `${pct(d.ut, d.di)} of ${props.disbLabel.toLowerCase()}` : "",
			ratio: d.di ? d.ut / d.di : null,
			over: d.ut > d.di,
		},
	];
});
function shadeOf(name) {
	return fillFor(props.values[name]);
}

const SHORT = {
	"Andaman and Nicobar Islands": "A&N Islands",
	"Arunachal Pradesh": "Arunachal Pr.",
	"Dadra and Nagar Haveli": "D&N Haveli",
	"Daman and Diu": "Daman & Diu",
	"Himachal Pradesh": "H.P.",
	"Jammu and Kashmir": "J&K",
	"Madhya Pradesh": "M.P.",
	"NCT of Delhi": "Delhi",
	"Uttar Pradesh": "U.P.",
	"West Bengal": "W. Bengal",
};

function fillFor(v) {
	if (!v || v <= 0 || !max.value) return empty.value;
	const i = Math.min(4, Math.floor((v / max.value) * 5));
	return ramp.value[i];
}

function paint() {
	const el = box.value;
	if (!el) return;
	const root = el.querySelector("svg");
	el.querySelectorAll(".home-map-label").forEach((t) => t.remove());
	const seen = new Set();
	for (const path of el.querySelectorAll("path[aria-label]")) {
		const shape = path.getAttribute("aria-label");
		const name = keyOf(shape);
		seen.add(name);
		const v = props.values[name];
		const fill = fillFor(v);
		const faded = props.selected && props.selected !== name;
		path.style.fill = fill;
		path.style.stroke = SURFACE[mode.value];
		path.style.strokeWidth = name === props.selected ? "1.5" : "0.5";
		path.style.opacity = faded ? "0.35" : "1";
		path.style.cursor = v && props.childUnit ? "pointer" : "default";
		path.style.transition = "opacity 0.15s";
		if (!root) continue;
		let b;
		try {
			b = path.getBBox();
		} catch {
			continue;
		}
		if (b.width * b.height < 20) continue;
		const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
		t.setAttribute("class", "home-map-label");
		t.setAttribute("x", b.x + b.width / 2);
		t.setAttribute("y", b.y + b.height / 2);
		t.setAttribute("text-anchor", "middle");
		t.setAttribute("dominant-baseline", "middle");
		t.setAttribute("font-size", Math.max(3, Math.min(7, Math.sqrt(b.width * b.height) / 6)));
		const onDark = DARK_FILL[mode.value].has(fill);
		t.setAttribute(
			"fill",
			onDark ? "#ffffff" : mode.value === "dark" && v ? "#0e3d7e" : v ? "#1f2937" : "#9ca3af"
		);
		t.style.pointerEvents = "none";
		t.style.fontWeight = v ? "600" : "400";
		t.style.opacity = faded ? "0.35" : "1";
		t.textContent = SHORT[shape] || shape;
		root.appendChild(t);
	}
	unmapped.value = Object.keys(props.values)
		.filter((k) => props.values[k] > 0 && !seen.has(k))
		.sort();
}

function nameAt(e) {
	if (e.target?.tagName !== "path") return "";
	const shape = e.target.getAttribute("aria-label");
	return shape ? keyOf(shape) : "";
}
function onOver(e) {
	hovered.value = nameAt(e);
}
function onLeave() {
	hovered.value = "";
}
// Follow the pointer, flipping to the other side near the map's right or
// bottom edge so the card never leaves the panel.
function onMove(e) {
	const r = box.value.getBoundingClientRect();
	const x = e.clientX - r.left;
	const y = e.clientY - r.top;
	const w = tipEl.value?.offsetWidth || 256;
	const h = tipEl.value?.offsetHeight || 200;
	const gap = 14;
	tip.value = {
		x: x + gap + w > r.width ? Math.max(0, x - gap - w) : x + gap,
		y: y + gap + h > r.height ? Math.max(0, y - gap - h) : y + gap,
	};
}
function onClick(e) {
	const name = nameAt(e);
	if (name && props.values[name]) emit("select", name);
}

watch(() => [props.values, props.selected, mode.value], paint, { deep: true });
watch(markup, async () => {
	hovered.value = "";
	await nextTick();
	paint();
});
onMounted(async () => {
	await nextTick();
	paint();
});
</script>

<style scoped>
.home-india-map :deep(svg) {
	width: 100%;
	height: 100%;
}
</style>
