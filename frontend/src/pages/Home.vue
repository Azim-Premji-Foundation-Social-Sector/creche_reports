<template>
	<!-- Home: the Explore view, modelled on Budget MIS's Home. Cards across the
	top filter the page; the figure strip sums the current selection; below,
	the India map (click a state = its drill-down) beside month by month. The same page serves partners and the finance
	team: the API returns only the budgets the user may see. -->
	<AppLayout>
		<!-- isolate: the pinned filter bar's z-index stays inside the page, so
		dialogs (frappe-ui's have no z-index) still cover it. -->
		<div class="isolate space-y-4 pb-10">
			<!-- Every filter is one field of one size, in reading order - Start, End,
			then the seven facets (LEVELS order) - then Clear and the display
			controls. Phone: the fields scroll in one edge-bled row, controls below.
			Tablet: an auto-fill grid (as many equal columns as fit). lg: five to a
			row (5 + 4 fields, controls on a third row); xl: six (6 + 3). The
			controls always take the last two cells of the last row. From sm the
			bar stays pinned to the top while the page scrolls (Budget MIS). -->
			<div
				class="home-bar flex flex-col gap-3 sm:sticky sm:-top-4 sm:z-20 sm:-mx-6 sm:px-6 sm:py-2 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-2 lg:grid-cols-5 xl:grid-cols-6"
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
							:ordered="k === 'status'"
							:selected="sel[k]"
							:group-label="FACET_PARENT[k] ? FACETS[FACET_PARENT[k]].label : ''"
							:close-signal="closeSignal"
							@update:selected="(s) => setSel(k, s)"
							@open-change="(v) => onPanel(k, v)"
						/>
					</template>
					<!-- Placeholders the size of the seven facet cards while the data
					loads: without them the toolbar grew by a row when it arrived and
					pushed the whole page down (Lighthouse CLS 0.58). -->
					<template v-else-if="!data && !home.error">
						<div
							v-for="k in LEVELS"
							:key="k"
							class="h-9 w-44 shrink-0 animate-pulse rounded bg-surface-gray-2 motion-reduce:animate-none sm:h-7 sm:w-auto"
							aria-hidden="true"
						/>
					</template>
				</div>
				<div class="flex items-center gap-3 sm:[grid-column:span_2/-1] sm:justify-end">
					<Button
						v-if="!data || data.budgets?.length || anyChosen"
						icon-left="lucide-x"
						:disabled="!data || !anyChosen"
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

			<!-- Same blocks and heights as the loaded page (overview, figures,
			map | months), so nothing jumps when the data replaces it. -->
			<div v-else-if="!data" class="space-y-4" aria-busy="true">
				<!-- The headings are static text, so they show at once. -->
				<section class="space-y-2">
					<h2 class="type-section-title">Operational overview</h2>
					<Skeleton height="4.05rem" />
				</section>
				<section class="space-y-2">
					<h2 class="type-section-title">Financial overview</h2>
					<Skeleton height="4.8rem" />
				</section>
				<div class="grid gap-4 pt-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
					<section class="flex flex-col gap-2">
						<div class="flex min-h-7 items-center">
							<h2 class="type-section-title">States</h2>
						</div>
						<Skeleton height="680px" />
					</section>
					<section class="flex flex-col gap-2 max-lg:hidden">
						<div class="flex min-h-7 items-center">
							<h2 class="type-section-title">Month by month</h2>
						</div>
						<Skeleton height="34rem" />
					</section>
				</div>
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

			<!-- Filters that leave nothing (Budget MIS): say so, offer the way out. -->
			<div
				v-else-if="!filtered.length && anyChosen"
				class="flex flex-col items-center justify-center gap-2 rounded-lg border border-outline-gray-1 py-16 text-center"
			>
				<span class="lucide-filter-x size-8 text-ink-gray-4" aria-hidden="true" />
				<p class="text-base font-medium text-ink-gray-7">Nothing has all of these</p>
				<p class="text-sm text-ink-gray-5">
					No budget between these dates matches every filter you chose.
				</p>
				<Button class="mt-1" icon-left="lucide-x" @click="clearAll"
					>Clear all filters</Button
				>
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
						>Reports are due on the {{ ordinal(data.due_day || 5) }} of the next
						month.</span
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
					<template v-if="anyChosen">
						Nothing has all of these.
						<Button variant="ghost" @click="clearAll">Clear all filters</Button>
					</template>
					<!-- Only the default (Active) filter is on: offer the other statuses. -->
					<template v-else>
						No active budgets between these dates.
						<Button variant="ghost" @click="go((n) => (n.status = new Set()))"
							>Show every budget status</Button
						>
					</template>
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
							:tiles="stripTiles"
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
								class="h-[380px] rounded-lg border border-outline-gray-2 p-3 lg:h-[680px]"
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
						<!-- From lg this column is exactly as tall as the map's (the map sets
						the row; this one is laid over it absolutely), and the month list
						scrolls inside it (user's request). -->
						<div class="min-w-0 lg:relative">
							<div class="flex min-w-0 flex-col gap-4 lg:absolute lg:inset-0">
								<!-- ONE card split into cells like the Financial overview strip
							(user's request), in the user's order: Bank balance gap | Partners
							with 85%+ disbursement utilisation | Pending Utilization Submission.
							Pending follows the Desk Creche Dashboard's card (user's request):
							the number of partners with a submission pending, "partners -
							through <month>" under it, counted by
							get_pending_utilisation_summary under the same filters; a click
							opens its partner-wise drill-down (PendingUtilisationModal).
							Partners have their own late-report banner instead, so they only
							get the gap. Three EQUAL columns from sm (user's request); in the
							narrow lg column the long title / desc wrap instead. Stacked on
							phones. -->
								<div
									class="grid gap-px overflow-hidden rounded-lg border border-outline-gray-2 bg-gray-200 dark:bg-gray-800"
									:class="
										data.is_partner
											? 'grid-cols-1'
											: 'grid-cols-1 sm:grid-cols-3'
									"
								>
									<component
										:is="cellOpens(t) ? 'button' : 'div'"
										v-for="t in cellTiles"
										:key="t.key"
										:type="cellOpens(t) ? 'button' : undefined"
										class="group flex min-w-0 flex-col gap-1 bg-surface-white px-4 py-3 text-left"
										:class="[
											cellOpens(t)
												? 'cursor-pointer outline-none hover:bg-surface-gray-1 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400'
												: '',
										]"
										:title="t.hint"
										@click="openCell(t)"
									>
										<div class="flex items-start gap-1">
											<span
												class="type-card-title !text-ink-gray-5"
												:class="t.wrap ? 'line-clamp-3' : 'truncate'"
												:title="t.label"
												>{{ t.label }}</span
											>
											<span
												v-if="cellOpens(t)"
												class="lucide-chevron-right ml-auto size-4 shrink-0 text-ink-gray-4 transition-colors group-hover:text-ink-gray-7"
												aria-hidden="true"
											/>
										</div>
										<div class="flex items-baseline gap-1.5 whitespace-nowrap">
											<span
												class="type-metric"
												:class="t.tone === 'red' ? '!text-ink-red-4' : ''"
												>{{ t.value }}</span
											>
											<span
												v-if="t.pct"
												class="text-base font-semibold"
												:class="
													t.pctTone === 'green'
														? 'text-ink-green-3'
														: 'text-ink-gray-5'
												"
												>{{ t.pct }}</span
											>
										</div>
										<div
											v-if="t.desc"
											class="line-clamp-2 text-sm text-ink-gray-6"
											:title="t.desc"
										>
											{{ t.desc }}
										</div>
									</component>
								</div>
								<section class="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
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
										class="flex min-h-0 min-w-0 flex-1 flex-col"
										:class="
											monthView !== 'table'
												? 'overflow-auto rounded-lg border border-outline-gray-2 p-3'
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
											fill
											:rows="monthRows"
											:partner="data.is_partner"
											:total="monthTotal"
											@open="(r) => openRecord('month', r)"
										/>
									</div>
								</section>
							</div>
						</div>
					</div>
				</template>
			</template>
		</div>

		<HomeRecordDialog
			v-if="data && (recordOpen || seen.record)"
			v-model="recordOpen"
			:record="record"
			:records="filtered"
			:ctx="ctx"
			:partner-view="data.is_partner"
		/>
		<!-- The old dashboard's strip popup, fed the current selection. Keyed by
		stat: it picks its search fields once, at setup. -->
		<HomeGeoDialog
			v-if="geoOpen || seen.geo"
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
		<PendingUtilisationModal
			v-if="pendingOpen || seen.pending"
			v-model="pendingOpen"
			:partners="pending.data?.partners || []"
			:cutoff="pending.data?.cutoff || ''"
		/>
		<HomeMetricDialog
			v-if="data && (metricOpen || seen.metric)"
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
import { computed, defineAsyncComponent, onBeforeUnmount, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Button, ErrorMessage, DatePicker, Switch, TabButtons, useCall } from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import Skeleton from "@/components/Skeleton.vue";
import HomeFacetCard from "@/components/home/HomeFacetCard.vue";
import HomeOverview from "@/components/home/HomeOverview.vue";
// The four popups are only needed once a tile/row/state is clicked, so
// they (with the line-items tree, district maps glue, etc.) load on first
// open instead of with the page.
const HomeGeoDialog = defineAsyncComponent(() => import("@/components/home/HomeGeoDialog.vue"));
const OverviewStripModal = defineAsyncComponent(() =>
	import("@/components/dashboard/OverviewStripModal.vue")
);
const HomeRecordDialog = defineAsyncComponent(() =>
	import("@/components/home/HomeRecordDialog.vue")
);
const PendingUtilisationModal = defineAsyncComponent(() =>
	import("@/components/dashboard/PendingUtilisationModal.vue")
);
const HomeMetricDialog = defineAsyncComponent(() =>
	import("@/components/home/HomeMetricDialog.vue")
);
import HomeFigures from "@/components/home/HomeFigures.vue";
import HomeTable from "@/components/home/HomeTable.vue";
import HomeMonthChart from "@/components/home/HomeMonthChart.vue";
import HomeIndiaMap from "@/components/home/HomeIndiaMap.vue";
import {
	FACETS,
	FACET_PARENT,
	LEVELS,
	buildRecords,
	facetChoices,
	figureTiles,
	groupRows,
	inPeriod,
	lateReports,
	matches,
	money,
	monthLabel,
	nextDue,
	queryWithSel,
	sameSet,
	selFromQuery,
	DEFAULT_SEL,
	isDefaultSel,
	rangeLabel,
	stateDetails,
	summarise,
} from "@/composables/useHomeExplore";
import { formatDate, showFullNumbers } from "@/composables/useDashboardFormat";
import { routeSlugForDoctype } from "@/data/doctypeRoutes";
import { ordinal } from "@/data/reminders";

const router = useRouter();
const route = useRoute();

// The date range, as in the old dashboard. Start is NOT set by default (user's
// request): empty = from the earliest budget the user can see, and it stays
// blank on screen. End defaults to the end of this month (echoed back).
const DATE_FIELDS = [
	{ key: "start", label: "Start" },
	{ key: "end", label: "End" },
];
// The dates live in the URL too (?from=&to=, Budget MIS): none = the defaults.
const qFrom = computed(() => String(route.query.from || ""));
const qTo = computed(() => String(route.query.to || ""));
const home = useCall({
	url: "/api/v2/method/creche_reports.api.home.get_home_data",
	method: "GET",
	params: () => ({
		...(qFrom.value ? { start_date: qFrom.value } : {}),
		...(qTo.value ? { end_date: qTo.value } : {}),
	}),
	immediate: true,
});
const data = computed(() => home.data || null);
// What the date fields show: End falls back to the default the API echoes.
const range = computed(() => ({
	start: qFrom.value,
	end: qTo.value || data.value?.end_date || "",
}));
watch([qFrom, qTo], () => home.reload());

function setDate(key, v) {
	// Start can be cleared (back to "All"); End always has a date.
	if ((!v && key !== "start") || v === range.value[key]) return;
	let start = key === "start" ? v : range.value.start;
	let end = key === "end" ? v : qTo.value;
	// Keep the range the right way round.
	const endNow = end || data.value?.end_date || "";
	if (start && endNow && start > endNow) {
		if (key === "start") end = v;
		else start = v;
	}
	const query = { ...route.query };
	if (start) query.from = start;
	else delete query.from;
	if (end) query.to = end;
	else delete query.to;
	router.push({ query });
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
	period.from = 0;
	period.thru = Math.max(0, d.months.length - 1);
});

// The URL is the source of truth (Budget MIS): every change goes through it,
// so a filtered view can be shared or reloaded and Back undoes the last change.
watch(
	() => route.query,
	(q) => {
		const next = selFromQuery(q);
		for (const k of LEVELS) if (!sameSet(sel[k], next[k])) sel[k] = next[k];
	},
	{ immediate: true }
);
function go(mutate, { replace = false, dropDates = false } = {}) {
	const next = Object.fromEntries(LEVELS.map((k) => [k, new Set(sel[k])]));
	mutate(next);
	// Applied at once too: the URL updates asynchronously, and a second quick
	// tick must build on this one, not on the old URL.
	for (const k of LEVELS) if (!sameSet(sel[k], next[k])) sel[k] = next[k];
	const query = queryWithSel(next, route.query);
	delete query.by; // the old level list's ?by= (removed - user's request)
	if (dropDates) {
		delete query.from;
		delete query.to;
	}
	return replace ? router.replace({ query }) : router.push({ query });
}
// While a card's dropdown is open each tick replaces the URL; closing it
// turns the whole visit into ONE Back step.
let panelStart = null;
let panelKey = "";
function setSel(k, s) {
	go((n) => (n[k] = s), { replace: panelKey === k });
}
// Browser Back while a dropdown is open closes it without turning its ticks
// into a history entry (Budget MIS).
const closeSignal = ref(0);
function onPop() {
	if (!panelKey) return;
	panelKey = "";
	panelStart = null;
	closeSignal.value += 1;
}
window.addEventListener("popstate", onPop);
onBeforeUnmount(() => window.removeEventListener("popstate", onPop));
function onPanel(k, open) {
	if (open) {
		panelKey = k;
		panelStart = { ...route.query };
		return;
	}
	if (panelKey !== k) return;
	panelKey = "";
	const start = panelStart;
	panelStart = null;
	const now = { ...route.query };
	if (start && JSON.stringify(now) !== JSON.stringify(start))
		router.replace({ query: start }).then(() => router.push({ query: now }));
}

// The dates are filters too (user's request): Clear puts Start back to "All"
// and End back to its default.
// Clear goes back to the defaults (Budget status = Active), not to "nothing".
const anyChosen = computed(
	() => !!(qFrom.value || qTo.value) || LEVELS.some((k) => !isDefaultSel(sel, k))
);
function clearAll() {
	go((n) => LEVELS.forEach((k) => (n[k] = new Set(DEFAULT_SEL[k] || []))), { dropDates: true });
}

// --- records --------------------------------------------------------------
const records = computed(() => buildRecords(data.value));
const today = computed(() => data.value?.today || "");
const ctx = computed(() => ({
	data: data.value,
	period: { ...period },
	today: today.value,
	statuses: new Set(sel.status), // the Total budget tile follows the Budget status filter
}));
const inRange = computed(() => records.value.filter((r) => inPeriod(r.m, period)));
const filtered = computed(() => inRange.value.filter((r) => matches(r, sel)));

// Each card lists every value in the dates, with the approved amount it has
// under every OTHER card's filter; empty ones are greyed (Budget MIS).
function optionsFor(k) {
	const opts = facetChoices(inRange.value, sel, k);
	// Budget status lists every choice of the field, with 0 for unused ones.
	if (k !== "status") return opts;
	const have = new Set(opts.map((o) => o.v));
	const all = [
		...opts,
		...(data.value?.statuses || [])
			.filter((s) => !have.has(s))
			.map((v) => ({ v, ap: 0, n: 0, has: false })),
	];
	const order = data.value?.statuses || [];
	const rank = (v) => (order.includes(v) ? order.indexOf(v) : order.length);
	return all.sort((a, b) => rank(a.v) - rank(b.v));
}
// A district/block name can repeat under another state/district, so count them
// with their parents (as the Desk Creche Dashboard does) - by name alone two
// different blocks called the same were counted once.
const COUNT_KEY = {
	district: (r) => (r.district ? `${r.state}|${r.district}` : ""),
	block: (r) => (r.block ? `${r.state}|${r.district}|${r.block}` : ""),
};
const counts = computed(() =>
	Object.fromEntries(
		LEVELS.map((k) => {
			const key = COUNT_KEY[k] || ((r) => r[k]);
			return [k, new Set(filtered.value.map(key).filter((v) => v !== "")).size];
		})
	)
);

const sum = computed(() => summarise(filtered.value, ctx.value));

const tiles = computed(() =>
	figureTiles(sum.value, money, { partner: data.value?.is_partner, more: true })
);
// Bank balance gap and Partners with 85%+ disbursement utilised sit beside Pending utilisation, not in the strip.
const SIDE = ["gap", "p85"];
const stripTiles = computed(() => tiles.value.filter((t) => !SIDE.includes(t.key)));
const sideTiles = computed(() =>
	tiles.value
		.filter((t) => SIDE.includes(t.key))
		.map((t) => ({ ...t, hint: `See what makes up ${t.label.toLowerCase()}` }))
);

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
const geoOpen = ref(false);
const metricOpen = ref(false);
// once opened, a dialog stays mounted so it can animate closed
const seen = reactive({ record: false, geo: false, metric: false, pending: false });
watch(recordOpen, (v) => v && (seen.record = true));
watch(geoOpen, (v) => v && (seen.geo = true));
watch(metricOpen, (v) => v && (seen.metric = true));
function openRecord(k, r) {
	record.value = { k, v: r.v, label: r.label, sub: r.sub };
	recordOpen.value = true;
}

// --- figure drill-down ----------------------------------------------------
// Clicking a figure tile opens what makes it up for the current selection.
const METRICS = ["tb", "ap", "di", "ut", "yet", "exp", "bank", "gap", "p85"];
// --- operational overview popup -------------------------------------------
const overviewStat = ref("");
const overviewOpen = ref(false);
// Working states / Districts / Blocks open the Home-style geography
// drill-down (map + table); the other tiles the old strip's list popup.
const GEO = { states: "state", districts: "district", blocks: "block" };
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
	go((n) => {
		for (const p of path) n[p.k] = new Set([p.v]);
	});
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

// --- pending utilisation (Desk Creche Dashboard's card) ---------------------
// The server counts it (from the last disbursement to the month before the
// End date, Active budgets only), so the filters are sent as the Desk page's
// filter dict: partner names map to their ids via the budgets in the payload.
const pendingOpen = ref(false);
watch(pendingOpen, (v) => v && (seen.pending = true));
const pendingFilters = computed(() => {
	const d = data.value;
	const ids = new Set();
	if (sel.partner.size)
		for (const b of d?.budgets || []) if (sel.partner.has(b.partner)) ids.add(b.partner_id);
	return {
		partner_id: [...ids],
		budget_ref: [...sel.budget],
		grant_id: [...sel.grant],
		state: [...sel.state],
		district: [...sel.district],
		block: [...sel.block],
		...(qTo.value ? { end_date: qTo.value } : {}),
	};
});
const pending = useCall({
	url: "/api/v2/method/creche_reports.api.creche_dashboard.get_pending_utilisation_summary",
	method: "GET",
	params: () => ({ filters: JSON.stringify(pendingFilters.value) }),
	immediate: false,
});
watch(
	() => (data.value && !data.value.is_partner ? JSON.stringify(pendingFilters.value) : null),
	(v) => v && pending.reload(),
	{ immediate: true }
);
// The Desk Creche Dashboard's "Pending Utilization Submission" card: how many
// partners have a submission pending, through the month before End.
const pendingTile = computed(() => {
	const list = pending.data?.partners;
	const cutoff = pending.data?.cutoff;
	if (!list)
		return {
			key: "pending",
			label: "Pending Utilization Submission",
			wrap: true,
			value: "…",
			desc: "Loading",
		};
	const n = list.length;
	const through = cutoff
		? new Date(cutoff).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
		: "";
	return {
		key: "pending",
		label: "Pending Utilization Submission",
		wrap: true,
		value: String(n),
		tone: n ? "red" : "",
		desc: `partner${n === 1 ? "" : "s"}${through ? ` — through ${through}` : ""}`,
		hint: "See who has reports pending",
	};
});
// In the user's order: Bank balance gap, 85%+, Pending Utilization Submission.
const cellTiles = computed(() => [
	...sideTiles.value,
	...(data.value?.is_partner ? [] : [pendingTile.value]),
]);
const cellOpens = (t) => t.value !== "—" && t.value !== "…";
function openCell(t) {
	if (!cellOpens(t)) return;
	if (t.key === "pending") pendingOpen.value = true;
	else {
		metric.value = t.key;
		metricOpen.value = true;
	}
}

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

<style scoped>
/* The pinned filter bar: frosted page colour, a hairline under it. */
@media (min-width: 640px) {
	.home-bar {
		background: color-mix(in srgb, var(--surface-white) 88%, transparent);
		backdrop-filter: saturate(180%) blur(16px);
		-webkit-backdrop-filter: saturate(180%) blur(16px);
		border-bottom: 1px solid var(--outline-gray-1);
	}
}
</style>
