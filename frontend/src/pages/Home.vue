<template>
	<!-- Home: the Explore view, modelled on Budget MIS's Home. Cards across the
	top filter the page; the figure strip sums the current selection; below,
	the India map (click a state = its drill-down) beside month by month. The same page serves partners and the finance
	team: the API returns only the budgets the user may see. -->
	<AppLayout>
		<div class="space-y-4 pb-10">
			<!-- Every filter is one field of one size, in reading order - Start, End,
			then the seven facets (LEVELS order) - then Clear and the display
			controls. Phone: the fields scroll in one edge-bled row, controls below.
			Tablet: an auto-fill grid (as many equal columns as fit). lg: five to a
			row (5 + 4 fields, controls on a third row); xl: six (6 + 3). The
			controls always take the last two cells of the last row. -->
			<div
				class="flex flex-col gap-3 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-2 lg:grid-cols-5 xl:grid-cols-6"
			>
				<div class="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:contents">
					<DatePicker
						v-for="f in DATE_FIELDS"
						:key="f.key"
						:model-value="range[f.key]"
						class="w-44 shrink-0 sm:w-auto"
						format="D MMM YYYY"
						placement="bottom-start"
						@update:model-value="(v) => setDate(f.key, v)"
					>
						<template #target="{ togglePopover, displayLabel, isOpen }">
							<button
								type="button"
								class="flex h-9 w-full min-w-0 items-center gap-2 rounded border px-2.5 text-base outline-none transition-[background-color,border-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-outline-gray-3 sm:h-7"
								:class="
									isOpen
										? 'border-outline-gray-3 bg-surface-white shadow-sm'
										: 'border-[--surface-gray-2] bg-surface-gray-2 hover:border-outline-gray-modals'
								"
								:aria-label="`${f.label}: ${displayLabel || 'not set'}`"
								@click="togglePopover"
							>
								<span class="shrink-0 text-ink-gray-5">{{ f.label }}</span>
								<span
									class="min-w-0 flex-1 truncate text-right"
									:class="displayLabel ? 'text-ink-gray-8' : 'text-ink-gray-5'"
									>{{ displayLabel || (f.key === "start" ? "All" : "—") }}</span
								>
								<span
									class="lucide-calendar size-4 shrink-0 text-ink-gray-5"
									aria-hidden="true"
								/>
							</button>
						</template>
					</DatePicker>
					<template v-if="data?.budgets?.length">
						<HomeFacetCard
							v-for="k in LEVELS"
							:key="k"
							class="w-44 shrink-0 sm:w-auto"
							:label="FACETS[k].plural"
							:options="optionsFor(k)"
							:selected="sel[k]"
							:count="counts[k]"
							:listable="false"
							@update:selected="(s) => (sel[k] = s)"
						/>
					</template>
				</div>
				<div class="flex items-center gap-3 sm:[grid-column:span_2/-1] sm:justify-end">
					<Button
						v-if="data?.budgets?.length"
						icon-left="lucide-x"
						:disabled="!anyChosen"
						@click="clearAll"
						>Clear filters</Button
					>
					<Switch
						v-model="showFullNumbers"
						class="ml-auto sm:ml-0"
						label="Full numbers"
						size="sm"
						label-classes="!font-normal"
					/>
					<Button
						icon="lucide-refresh-cw"
						aria-label="Refresh"
						:loading="home.loading"
						@click="home.reload()"
					/>
				</div>
			</div>

			<ErrorMessage v-if="home.error" :message="home.error" />

			<div v-else-if="!data" class="space-y-4">
				<div class="flex gap-3"><Skeleton v-for="i in 6" :key="i" height="2.5rem" /></div>
				<Skeleton height="5.5rem" />
				<SkeletonTable :rows="8" :cols="7" />
			</div>

			<div
				v-else-if="!data.budgets.length"
				class="flex flex-col items-center justify-center gap-2 rounded-lg border border-outline-gray-1 py-16 text-center"
			>
				<span class="lucide-inbox size-8 text-ink-gray-4" aria-hidden="true" />
				<p class="text-base font-medium text-ink-gray-7">No budgets between these dates</p>
				<p class="text-sm text-ink-gray-5">
					Nothing you have access to runs between these dates.
				</p>
			</div>

			<template v-else>
				<!-- A partner's own reports: what is late, or what is due next. -->
				<div
					v-if="data.is_partner && (ownLate.length || ownNext)"
					class="flex flex-wrap items-center gap-3 rounded-lg border px-4 py-2.5 text-base"
					:class="
						ownLate.length
							? 'border-outline-amber-2 bg-surface-amber-1'
							: 'border-outline-gray-2 bg-surface-gray-1'
					"
				>
					<span
						class="lucide-clock size-4"
						:class="ownLate.length ? 'text-ink-amber-3' : 'text-ink-gray-5'"
					/>
					<span v-if="ownLate.length" class="font-medium text-ink-gray-9">
						{{ ownLate.map((x) => monthLabel(data, x.m)).join(", ") }} utilisation
						{{ ownLate.length > 1 ? "reports are" : "report is" }} late.
					</span>
					<span v-else class="font-medium text-ink-gray-9">
						{{ monthLabel(data, ownNext.m) }} utilisation is due by
						{{ formatDate(ownNext.due) }}.
					</span>
					<span class="text-ink-gray-6"
						>Reports are due on the 5th of the next month.</span
					>
					<Button
						v-if="newUtilisationPath"
						class="ml-auto"
						variant="solid"
						@click="router.push(newUtilisationPath)"
					>
						Submit utilisation
					</Button>
				</div>

				<div
					v-if="!filtered.length"
					class="rounded-lg border border-outline-gray-1 py-10 text-center text-base text-ink-gray-6"
				>
					Nothing has all of these.
					<Button variant="ghost" @click="clearAll">Clear all filters</Button>
				</div>

				<template v-else>
					<section class="space-y-2">
						<h2 class="type-section-title">Operational overview</h2>
						<HomeOverview
							:counts="counts"
							:budgets="sum.budgets"
							:creches="sum.creches"
							@open="openOverview"
						/>
					</section>

					<section class="space-y-2">
						<h2 class="type-section-title">Financial overview</h2>
						<HomeFigures
							:tiles="tiles"
							:clickable="METRICS"
							@open="(k) => ((metric = k), (metricOpen = true))"
						/>
					</section>

					<!-- One row (user's request, replacing the partner table): the India
					map shaded by state, and month by month - a chart (cash position by
					default, or each month's figures) with the table one switch away
					(the table is the chart's accessible view). Stacked below lg. -->
					<div class="grid gap-4 pt-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
						<section class="flex min-w-0 flex-col gap-2">
							<div class="flex min-h-7 flex-wrap items-center gap-3">
								<h2 class="type-section-title">States</h2>
								<TabButtons v-model="shade" class="ml-auto" :buttons="shades" />
							</div>
							<div
								class="h-[380px] rounded-lg border border-outline-gray-2 p-3 lg:h-auto lg:min-h-[380px] lg:flex-1"
							>
								<HomeIndiaMap
									:values="mapValues"
									:label="shadeLabel"
									:format="money"
									:details="mapDetails"
									:metric="shade"
									:disb-label="data.is_partner ? 'Received' : 'Disbursed'"
									@select="openState"
								/>
							</div>
						</section>
						<section class="flex min-w-0 flex-col gap-2">
							<div class="flex min-h-7 flex-wrap items-center gap-3">
								<h2 class="type-section-title">
									Month by month · {{ rangeText }}
								</h2>
								<TabButtons
									v-model="monthView"
									class="ml-auto"
									:buttons="MONTH_VIEWS"
								/>
							</div>
							<!-- The charts sit in a bordered box; the list is its own bordered
							table, so it gets no second box around it (user's request). -->
							<div
								class="min-w-0 flex-1"
								:class="
									monthView !== 'table'
										? 'rounded-lg border border-outline-gray-2 p-3'
										: ''
								"
							>
								<HomeMonthChart
									v-if="monthView !== 'table'"
									:rows="monthRows"
									:data="data"
									:partner="data.is_partner"
									:mode="monthView === 'monthly' ? 'monthly' : 'cash'"
									@open="(r) => openRecord('month', r)"
								/>
								<HomeTable
									v-else
									level="month"
									equal
									:rows="monthRows"
									:partner="data.is_partner"
									:total="monthTotal"
									@open="(r) => openRecord('month', r)"
								/>
							</div>
						</section>
					</div>
				</template>
			</template>
		</div>

		<HomeRecordDialog
			v-if="data"
			v-model="recordOpen"
			:record="record"
			:records="filtered"
			:ctx="ctx"
			:partner-view="data.is_partner"
		/>
		<!-- The old dashboard's strip popup, fed the current selection. Keyed by
		stat: it picks its search fields once, at setup. -->
		<HomeGeoDialog
			v-model="geoOpen"
			:start="geoStart"
			:focus="geoFocus"
			:initial-shade="geoShade"
			:records="filtered"
			:ctx="ctx"
			:partner-view="!!data?.is_partner"
			@filter="filterTo"
		/>
		<OverviewStripModal
			v-if="overviewStat"
			:key="overviewStat"
			v-model="overviewOpen"
			:stat="overviewStat"
			:partners="overviewPartners"
		/>
		<HomeMetricDialog
			v-if="data"
			v-model="metricOpen"
			:metric="metric"
			:records="filtered"
			:ctx="ctx"
			:partner-view="data.is_partner"
			:scope="filterScope"
		/>
	</AppLayout>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Button, ErrorMessage, DatePicker, Switch, TabButtons, useCall } from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import Skeleton from "@/components/Skeleton.vue";
import SkeletonTable from "@/components/SkeletonTable.vue";
import HomeFacetCard from "@/components/home/HomeFacetCard.vue";
import HomeOverview from "@/components/home/HomeOverview.vue";
import HomeGeoDialog from "@/components/home/HomeGeoDialog.vue";
import OverviewStripModal from "@/components/dashboard/OverviewStripModal.vue";
import HomeFigures from "@/components/home/HomeFigures.vue";
import HomeTable from "@/components/home/HomeTable.vue";
import HomeMonthChart from "@/components/home/HomeMonthChart.vue";
import HomeIndiaMap from "@/components/home/HomeIndiaMap.vue";
import HomeRecordDialog from "@/components/home/HomeRecordDialog.vue";
import HomeMetricDialog from "@/components/home/HomeMetricDialog.vue";
import {
	FACETS,
	LEVELS,
	buildRecords,
	facetOptions,
	figureTiles,
	groupRows,
	inPeriod,
	lateReports,
	matches,
	money,
	monthLabel,
	nextDue,
	rangeLabel,
	stateDetails,
	summarise,
} from "@/composables/useHomeExplore";
import { formatDate, showFullNumbers } from "@/composables/useDashboardFormat";
import { routeSlugForDoctype } from "@/data/doctypeRoutes";

const router = useRouter();

// The date range, as in the old dashboard. Start is NOT set by default (user's
// request): empty = from the earliest budget the user can see, and it stays
// blank on screen. End defaults to the end of this month (echoed back).
const DATE_FIELDS = [
	{ key: "start", label: "Start" },
	{ key: "end", label: "End" },
];
const range = reactive({ start: "", end: "" });
const home = useCall({
	url: "/api/v2/method/creche_reports.api.home.get_home_data",
	method: "GET",
	params: () => ({
		...(range.start ? { start_date: range.start } : {}),
		...(range.end ? { end_date: range.end } : {}),
	}),
	immediate: true,
});
const data = computed(() => home.data || null);

function setDate(key, v) {
	// Start can be cleared (back to "All"); End always has a date.
	if ((!v && key !== "start") || v === range[key]) return;
	range[key] = v;
	// Keep the range the right way round.
	if (range.start && range.end && range.start > range.end) {
		if (key === "start") range.end = v;
		else range.start = v;
	}
	home.reload();
}
const rangeText = computed(() =>
	data.value ? rangeLabel(data.value, 0, data.value.months.length - 1) : ""
);

// --- selection ------------------------------------------------------------
const sel = reactive(Object.fromEntries(LEVELS.map((k) => [k, new Set()])));
// The list (table) is the default view (user's request); the charts are a
// switch away.
const MONTH_VIEWS = [
	{ label: "List", value: "table" },
	{ label: "Cash position", value: "cash" },
	{ label: "Monthly", value: "monthly" },
];
const monthView = ref("table");
// Every month the API returns is inside the chosen dates, so the period is
// always all of them (the dialogs and helpers still take a { from, thru }).
const period = reactive({ from: 0, thru: 0 });

watch(data, (d, old) => {
	if (!d) return;
	range.end = d.end_date;
	period.from = 0;
	period.thru = Math.max(0, d.months.length - 1);
});

const anyChosen = computed(() => LEVELS.some((k) => sel[k].size));
function clearAll() {
	for (const k of LEVELS) sel[k] = new Set();
}

// --- records --------------------------------------------------------------
const records = computed(() => buildRecords(data.value));
const today = computed(() => data.value?.today || "");
const ctx = computed(() => ({ data: data.value, period: { ...period }, today: today.value }));
const inRange = computed(() => records.value.filter((r) => inPeriod(r.m, period)));
const filtered = computed(() => inRange.value.filter((r) => matches(r, sel)));

// Each card's options honour every OTHER card's filter (Budget MIS behaviour).
function optionsFor(k) {
	const opts = facetOptions(
		inRange.value.filter((r) => matches(r, sel, k)),
		k
	);
	// Budget status lists every choice of the field, with 0 for unused ones.
	if (k !== "status") return opts;
	const have = new Set(opts.map((o) => o.v));
	const all = [
		...opts,
		...(data.value?.statuses || []).filter((s) => !have.has(s)).map((v) => ({ v, n: 0 })),
	];
	const order = data.value?.statuses || [];
	const rank = (v) => (order.includes(v) ? order.indexOf(v) : order.length);
	return all.sort((a, b) => rank(a.v) - rank(b.v));
}
const counts = computed(() =>
	Object.fromEntries(
		LEVELS.map((k) => [
			k,
			new Set(filtered.value.map((r) => r[k]).filter((v) => v !== "")).size,
		])
	)
);

const sum = computed(() => summarise(filtered.value, ctx.value));
const tiles = computed(() => figureTiles(sum.value, money, { partner: data.value?.is_partner }));

// --- map ------------------------------------------------------------------
const shade = ref("ap");
const shades = computed(() => [
	{ label: "Approved", value: "ap" },
	{ label: data.value?.is_partner ? "Received" : "Disbursed", value: "di" },
	{ label: "Utilised", value: "ut" },
]);
const shadeLabel = computed(() => shades.value.find((s) => s.value === shade.value)?.label);
const mapDetails = computed(() => stateDetails(filtered.value, ctx.value));
const mapValues = computed(() =>
	Object.fromEntries(Object.entries(mapDetails.value).map(([k, d]) => [k, d[shade.value]]))
);
// A click on a state opens the geography drill-down already inside it.
function openState(name) {
	geoStart.value = "state";
	geoFocus.value = name;
	geoShade.value = shade.value;
	geoOpen.value = true;
}

// Month by month: every month of the chosen dates, under the same filters.
const monthRows = computed(() =>
	withCumulative(groupRows(filtered.value, "month", ctx.value).sort((a, b) => a.v - b.v))
);
const monthTotal = computed(() => ({ ...sum.value, cum: sum.value.ut }));

function withCumulative(rs) {
	let cum = 0;
	for (const r of rs) {
		cum += r.ut;
		r.cum = cum;
	}
	return rs;
}

// --- record dialog --------------------------------------------------------
const record = ref(null);
const recordOpen = ref(false);
function openRecord(k, r) {
	record.value = { k, v: r.v, label: r.label, sub: r.sub };
	recordOpen.value = true;
}

// --- figure drill-down ----------------------------------------------------
// Clicking a figure tile opens what makes it up for the current selection.
const METRICS = ["ap", "di", "ut", "yet", "exp", "bank"];
// --- operational overview popup -------------------------------------------
const overviewStat = ref("");
const overviewOpen = ref(false);
// Working states / Districts / Blocks open the Home-style geography
// drill-down (map + table); the other tiles the old strip's list popup.
const GEO = { states: "state", districts: "district", blocks: "block" };
const geoOpen = ref(false);
const geoStart = ref("state");
const geoFocus = ref("");
const geoShade = ref("ap");
function openOverview(stat) {
	if (GEO[stat]) {
		geoStart.value = GEO[stat];
		geoFocus.value = "";
		geoShade.value = "ap";
		geoOpen.value = true;
		return;
	}
	overviewStat.value = stat;
	overviewOpen.value = true;
}
// "Filter dashboard" in the drill-down: its path becomes the page's filters.
function filterTo(path) {
	for (const p of path) sel[p.k] = new Set([p.v]);
}
// The budgets behind the current selection, grouped by partner in the shape
// OverviewStripModal was written for (the old dashboard's partner summary).
const overviewPartners = computed(() => {
	const d = data.value;
	if (!d?.budgets) return [];
	const byPartner = new Map();
	for (const i of new Set(filtered.value.map((r) => r.b))) {
		const b = d.budgets[i];
		const key = b.partner_id || b.partner;
		if (!byPartner.has(key))
			byPartner.set(key, {
				partner_id: b.partner_id,
				partner_name: b.partner,
				total_budget: 0,
				budgets: [],
			});
		const p = byPartner.get(key);
		p.total_budget += b.total;
		p.budgets.push({
			budget_reference_name: b.ref,
			grant_id: b.grant,
			financial_year: b.fy,
			state: b.state,
			district: b.district,
			block: b.block,
			no_of_creches: b.creches,
			grant_start: b.start,
			grant_end: b.end,
			budget_status: b.status,
			budget: b.total,
		});
	}
	return [...byPartner.values()].sort((a, b) => a.partner_name.localeCompare(b.partner_name));
});

const metric = ref("");
const metricOpen = ref(false);
const filterScope = computed(() =>
	LEVELS.filter((k) => sel[k].size)
		.map((k) => {
			const vals = [...sel[k]];
			return vals.length > 2
				? `${vals.length} ${FACETS[k].plural.toLowerCase()}`
				: vals.join(", ");
		})
		.join(" · ")
);

// --- partner banner -------------------------------------------------------
const ownBudgets = computed(() => new Set((data.value?.budgets || []).map((_, i) => i)));
const ownLate = computed(() =>
	data.value?.is_partner ? lateReports(data.value, ownBudgets.value) : []
);
const ownNext = computed(() =>
	data.value?.is_partner ? nextDue(data.value, ownBudgets.value) : null
);
const newUtilisationPath = computed(() => {
	const slug = routeSlugForDoctype("Creche utilisation");
	return slug ? `/${slug}/new` : null;
});
</script>
