<template>
	<!-- Geography drill-down (Working states / Districts / Blocks tiles of the
	Operational overview), in the Home look: the India map shaded by the
	chosen amount, next to the same table as the page (HomeTable). Clicking a
	state (map or row) drills into its districts - the map then shows that
	state's districts (assets/district-maps) - a district into its blocks (the map then
	shows them, assets/block-maps); the breadcrumb steps back. "Filter dashboard" applies the current path as
	the page's filters and closes. -->
	<Dialog v-model="open" :options="{ size: '7xl' }">
		<template #body>
			<div class="flex max-h-[85vh] flex-col">
				<div class="flex items-start gap-3 border-b border-outline-gray-1 px-5 py-4">
					<div class="min-w-0">
						<nav
							class="flex flex-wrap items-center gap-1"
							aria-label="Drill-down path"
						>
							<template v-for="(c, i) in crumbs" :key="i">
								<span
									v-if="i"
									class="lucide-chevron-right size-4 text-ink-gray-4"
									aria-hidden="true"
								/>
								<button
									v-if="i < crumbs.length - 1"
									type="button"
									class="type-section-title rounded !text-ink-gray-5 outline-none hover:!text-ink-gray-8 focus-visible:ring-2 focus-visible:ring-outline-gray-3"
									@click="path = path.slice(0, i)"
								>
									{{ c }}
								</button>
								<h3 v-else class="type-section-title truncate">{{ c }}</h3>
							</template>
						</nav>
						<p class="mt-1 text-sm text-ink-gray-5">
							{{ rows.length }}
							{{
								(rows.length === 1
									? FACETS[level].label
									: FACETS[level].plural
								).toLowerCase()
							}}
							<template v-if="scope"> · {{ scope }}</template>
						</p>
					</div>
					<div class="ml-auto flex shrink-0 items-center gap-2">
						<Button v-if="path.length" icon-left="lucide-filter" @click="applyFilter">
							Filter dashboard
						</Button>
						<Button
							variant="ghost"
							icon="lucide-x"
							aria-label="Close"
							@click="open = false"
						/>
					</div>
				</div>
				<div class="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
					<HomeFigures :tiles="tiles" />
					<div class="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
						<section class="flex flex-col gap-2">
							<div class="flex flex-wrap items-center gap-2">
								<span class="text-sm text-ink-gray-5">Shade by</span>
								<TabButtons v-model="shade" :buttons="SHADES" />
							</div>
							<div class="h-[420px] rounded-lg border border-outline-gray-2 p-3">
								<HomeIndiaMap
									:values="mapValues"
									:label="shadeLabel"
									:format="money"
									:selected="view.selected"
									:details="mapDetails"
									:metric="shade"
									:disb-label="disbWord"
									v-bind="view.map"
									@select="pickArea"
								/>
							</div>
						</section>
						<section class="min-w-0">
							<HomeTable
								:level="level"
								:rows="rows"
								:total="total"
								:partner="partnerView"
								:clickable="level !== 'block'"
								list
								@open="drill"
							/>
						</section>
					</div>
				</div>
			</div>
		</template>
	</Dialog>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { Button, Dialog, TabButtons } from "frappe-ui";
import HomeFigures from "@/components/home/HomeFigures.vue";
import HomeTable from "@/components/home/HomeTable.vue";
import HomeIndiaMap from "@/components/home/HomeIndiaMap.vue";
import {
	FACETS,
	figureTiles,
	groupRows,
	money,
	sortRows,
	stateDetails,
	summarise,
} from "@/composables/useHomeExplore";

const props = defineProps({
	modelValue: { type: Boolean, default: false },
	start: { type: String, default: "state" }, // state | district | block
	records: { type: Array, required: true }, // the page's filtered records
	ctx: { type: Object, required: true }, // { data, period, today }
	partnerView: { type: Boolean, default: false },
	focus: { type: String, default: "" }, // open already drilled into this state
	initialShade: { type: String, default: "ap" },
});
const emit = defineEmits(["update:modelValue", "filter"]);
const open = computed({
	get: () => props.modelValue,
	set: (v) => emit("update:modelValue", v),
});

const NEXT = { state: "district", district: "block" };
const TOP = { state: "All states", district: "All districts", block: "All blocks" };

const shade = ref("ap");
// [{ k: 'state', v: 'Jharkhand' }, { k: 'district', v: '...' }]
const path = ref([]);
watch(
	() => [props.modelValue, props.start],
	([o]) => {
		if (!o) return;
		path.value =
			props.focus && props.start === "state" ? [{ k: "state", v: props.focus }] : [];
		shade.value = props.initialShade;
	},
	{ immediate: true }
);

const level = computed(() => {
	const last = path.value[path.value.length - 1];
	return last ? NEXT[last.k] : props.start;
});
const recs = computed(() => props.records.filter((r) => path.value.every((p) => r[p.k] === p.v)));
// A district or block name can repeat under another state / district. Unless
// the path already fixes the parent, group within each parent so two areas
// with the same name stay two rows (as the Operational overview counts them),
// and carry the parent so a drill or "Filter dashboard" keeps it.
const PARENTS = { district: ["state"], block: ["state", "district"] };
const rows = computed(() => {
	const k = level.value;
	const parents = (PARENTS[k] || []).filter((p) => !path.value.some((x) => x.k === p));
	if (!parents.length) return sortRows(groupRows(recs.value, k, props.ctx), "largest");
	const groups = new Map();
	for (const r of recs.value) {
		const id = parents.map((p) => r[p]).join("|");
		if (!groups.has(id)) groups.set(id, []);
		groups.get(id).push(r);
	}
	const out = [];
	for (const [id, rs] of groups)
		for (const row of groupRows(rs, k, props.ctx))
			out.push({
				...row,
				key: `${id}|${row.v}`,
				parentPath: parents.map((p) => ({ k: p, v: rs[0][p] })),
			});
	return sortRows(out, "largest");
});
const sum = computed(() => summarise(recs.value, props.ctx));
const total = computed(() => ({ ...sum.value, cum: sum.value.ut }));
const tiles = computed(() => figureTiles(sum.value, money, { partner: props.partnerView }));

const crumbs = computed(() => [TOP[props.start], ...path.value.map((p) => p.v || "—")]);
const scope = computed(() => (path.value.length ? "" : "Click one to go deeper"));

function drill(r) {
	if (!NEXT[level.value]) return;
	path.value = [...path.value, ...(r.parentPath || []), { k: level.value, v: r.v }];
}
function pickArea(name) {
	const { unit } = view.value;
	if (unit === "state") path.value = [{ k: "state", v: name }];
	else if (unit === "district")
		path.value = [...path.value.filter((p) => p.k === "state"), { k: "district", v: name }];
}
function applyFilter() {
	emit("filter", path.value);
	open.value = false;
}

// --- map ------------------------------------------------------------------
const disbWord = computed(() => (props.partnerView ? "Received" : "Disbursed"));
const SHADES = computed(() => [
	{ label: "Approved", value: "ap" },
	{ label: disbWord.value, value: "di" },
	{ label: "Utilised", value: "ut" },
]);
const shadeLabel = computed(() => SHADES.value.find((s) => s.value === shade.value)?.label);

// The open district, and the state the path is in (the Districts tile starts
// below state level, so take it from the district's budgets).
const district = computed(() => path.value.find((p) => p.k === "district")?.v || "");
const state = computed(
	() =>
		path.value.find((p) => p.k === "state")?.v ||
		(district.value ? recs.value[0]?.state || "" : "")
);

// Maps are loaded on demand, one file per state.
const DISTRICT_MAPS = import.meta.glob("../../assets/district-maps/*.svg", {
	query: "?raw",
	import: "default",
});
const BLOCK_MAPS = import.meta.glob("../../assets/block-maps/*.json", { import: "default" });
const slug = (s) =>
	String(s || "")
		.toLowerCase()
		.replace(/&/g, "and")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
const STATE_FILE = {
	"nct-of-delhi": "delhi",
	"dadra-and-nagar-haveli": "dnh-and-dd",
	"daman-and-diu": "dnh-and-dd",
	"dadra-and-nagar-haveli-and-daman-and-diu": "dnh-and-dd",
	orissa: "odisha",
	pondicherry: "puducherry",
	uttaranchal: "uttarakhand",
	"andaman-and-nicobar": "andaman-and-nicobar-islands",
};
const fileOf = (s) => STATE_FILE[slug(s)] || slug(s);

const districtSvg = ref("");
watch(
	state,
	async (s) => {
		districtSvg.value = "";
		const load = s && DISTRICT_MAPS[`../../assets/district-maps/${fileOf(s)}.svg`];
		if (!load) return;
		const svg = await load();
		if (state.value === s) districtSvg.value = svg;
	},
	{ immediate: true }
);
const blockSvg = ref("");
watch(
	() => [state.value, district.value],
	async ([s, d]) => {
		blockSvg.value = "";
		const load = s && d && BLOCK_MAPS[`../../assets/block-maps/blocks-${fileOf(s)}.json`];
		if (!load) return;
		const maps = await load();
		if (state.value !== s || district.value !== d) return;
		// Keys are the district names as HomeIndiaMap matches them.
		blockSvg.value =
			maps[
				d
					.toLowerCase()
					.replace(/&/g, "and")
					.replace(/[^a-z0-9]/g, "")
			] || "";
	},
	{ immediate: true }
);

// The closest map there is to where the path stands: the district's blocks,
// else the state's districts (the open one selected), else India (its state
// selected). The wider maps are not narrowed by the drill path, so the open
// area keeps its context.
const view = computed(() => {
	if (blockSvg.value)
		return {
			unit: "block",
			selected: "",
			map: { svg: blockSvg.value, place: district.value, unit: "block", childUnit: "" },
		};
	if (districtSvg.value)
		return {
			unit: "district",
			selected: district.value,
			map: {
				svg: districtSvg.value,
				place: state.value,
				unit: "district",
				childUnit: "blocks",
			},
		};
	return { unit: "state", selected: state.value, map: {} };
});
const mapDetails = computed(() => {
	const { unit } = view.value;
	if (unit === "block") return stateDetails(recs.value, props.ctx, "block");
	if (unit === "district")
		return stateDetails(
			props.records.filter((r) => r.state === state.value),
			props.ctx,
			"district"
		);
	return stateDetails(props.records, props.ctx);
});
const mapValues = computed(() =>
	Object.fromEntries(Object.entries(mapDetails.value).map(([k, d]) => [k, d[shade.value]]))
);
</script>
