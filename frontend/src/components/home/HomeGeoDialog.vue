<template>
	<!-- Geography drill-down (Working states / Districts / Blocks tiles of the
	Operational overview), in the Home look: the India map shaded by the
	chosen amount, next to the same table as the page (HomeTable). Clicking a
	state (map or row) drills into its districts - the map then shows that
	state's districts (assets/district-maps) - a district into its blocks;
	the breadcrumb steps back. "Filter dashboard" applies the current path as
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
					<div
						class="grid gap-4"
						:class="showMap ? 'xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : ''"
					>
						<section v-if="showMap" class="flex flex-col gap-2">
							<div class="flex flex-wrap items-center gap-2">
								<span class="text-sm text-ink-gray-5">Shade by</span>
								<TabButtons v-model="shade" :buttons="SHADES" />
							</div>
							<div class="h-[420px] rounded-lg border border-outline-gray-2 p-3">
								<HomeIndiaMap
									:values="mapValues"
									:label="shadeLabel"
									:format="money"
									:selected="districtSvg ? '' : path[0]?.v || ''"
									:details="mapDetails"
									:metric="shade"
									:disb-label="disbWord"
									v-bind="
										districtSvg
											? {
													svg: districtSvg,
													place: path[0].v,
													unit: 'district',
													childUnit: 'blocks',
											  }
											: {}
									"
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
								:cards="showMap"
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
const rows = computed(() => sortRows(groupRows(recs.value, level.value, props.ctx), "largest"));
const sum = computed(() => summarise(recs.value, props.ctx));
const total = computed(() => ({ ...sum.value, cum: sum.value.ut }));
const tiles = computed(() => figureTiles(sum.value, money, { partner: props.partnerView }));

const crumbs = computed(() => [TOP[props.start], ...path.value.map((p) => p.v || "—")]);
const scope = computed(() => (path.value.length ? "" : "Click one to go deeper"));

function drill(r) {
	if (!NEXT[level.value]) return;
	path.value = [...path.value, { k: level.value, v: r.v }];
}
function pickArea(name) {
	if (districtSvg.value) drill({ v: name });
	else path.value = [{ k: "state", v: name }];
}
function applyFilter() {
	emit("filter", path.value);
	open.value = false;
}

// --- map ------------------------------------------------------------------
const showMap = computed(
	() => props.start === "state" && path.value.length <= 1 && level.value !== "block"
);
const disbWord = computed(() => (props.partnerView ? "Received" : "Disbursed"));
const SHADES = computed(() => [
	{ label: "Approved", value: "ap" },
	{ label: disbWord.value, value: "di" },
	{ label: "Utilised", value: "ut" },
]);
const shadeLabel = computed(() => SHADES.value.find((s) => s.value === shade.value)?.label);
// One state open: its district map (loaded on demand, one file per state),
// shaded by that state's districts. Otherwise - or for a state with no
// district map - India, shaded by every state in the selection (not narrowed
// by the drill path, so the open state keeps its context).
const DISTRICT_MAPS = import.meta.glob("../../assets/district-maps/*.svg", {
	query: "?raw",
	import: "default",
});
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
const districtSvg = ref("");
watch(
	() => (path.value.length === 1 ? path.value[0].v : ""),
	async (state) => {
		districtSvg.value = "";
		const s = slug(state);
		const load =
			state && DISTRICT_MAPS[`../../assets/district-maps/${STATE_FILE[s] || s}.svg`];
		if (!load) return;
		const svg = await load();
		if (path.value.length === 1 && path.value[0].v === state) districtSvg.value = svg;
	},
	{ immediate: true }
);
const mapDetails = computed(() =>
	districtSvg.value
		? stateDetails(recs.value, props.ctx, "district")
		: stateDetails(props.records, props.ctx)
);
const mapValues = computed(() =>
	Object.fromEntries(Object.entries(mapDetails.value).map(([k, d]) => [k, d[shade.value]]))
);
</script>
