<template>
	<!-- The leaf level of a Home drill-down, laid out like the Desk Creche
	Dashboard's "Expense Items Level" (user's request): one table grouped by
	main head (a full-width, clickable divider with its item count and
	subtotals), the line items under it numbered from 1 with their sub head as
	a column, one column per month, then the period's approved / utilised /
	% / balance. "Show months" and "Show line items" fold the month columns
	and every group. Fetched on demand (api/home.py:get_line_items) for the
	record's budgets and months. -->
	<div class="space-y-2">
		<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
			<div class="w-full sm:w-64">
				<TextInput v-model="q" type="search" placeholder="Search line items…">
					<template #prefix
						><span class="lucide-search size-4 text-ink-gray-5" aria-hidden="true"
					/></template>
				</TextInput>
			</div>
			<label class="flex items-center gap-2 text-base text-ink-gray-7">
				<Checkbox v-model="onlyOver" />Only over-utilised
			</label>
			<label class="flex items-center gap-2 text-base text-ink-gray-7">
				<Checkbox v-model="showMonths" />Show months
			</label>
			<label class="flex items-center gap-2 text-base text-ink-gray-7">
				<Checkbox v-model="showItems" />Show line items
			</label>
			<div v-if="showMonths && monthLabels.length" class="flex items-center gap-2">
				<span class="text-sm text-ink-gray-5">Months show</span>
				<TabButtons
					v-model="measure"
					:buttons="[
						{ label: 'Utilised', value: 'ut' },
						{ label: 'Approved', value: 'ap' },
					]"
				/>
			</div>
		</div>
		<p v-if="items.length" class="text-sm text-ink-gray-5">
			{{ lineCount }} line {{ lineCount === 1 ? "item" : "items" }} ·
			{{ monthLabels.length }} {{ monthLabels.length === 1 ? "month" : "months" }}
			<template v-if="monthLabels.length"
				>({{ monthLabels[0]
				}}<template v-if="monthLabels.length > 1">
					– {{ monthLabels[monthLabels.length - 1] }}</template
				>)</template
			>
		</p>

		<ErrorMessage v-if="error" :message="error" />
		<SkeletonTable v-else-if="loading && !items.length" :rows="6" :cols="5" />

		<div
			v-else
			class="max-h-[65vh] overflow-auto rounded-lg border border-outline-gray-2"
			:class="loading ? 'opacity-60' : ''"
		>
			<table class="li-table w-full border-separate border-spacing-0 text-base">
				<thead>
					<tr>
						<th class="li-head type-label li-num sticky left-0 z-30 text-right">#</th>
						<th
							class="li-head type-label li-exp sticky z-30 text-left"
							:aria-sort="ariaSort('label')"
						>
							<SortHeader
								label="Expense type"
								sort-key="label"
								:sort="sort"
								@sort="toggleSort('label')"
							/>
						</th>
						<th
							class="li-head type-label z-20 min-w-[9rem] text-left"
							:aria-sort="ariaSort('sub')"
						>
							<SortHeader
								label="Sub head"
								sort-key="sub"
								:sort="sort"
								@sort="toggleSort('sub')"
							/>
						</th>
						<template v-if="showMonths">
							<th
								v-for="(m, i) in monthLabels"
								:key="m"
								class="li-head type-label z-20 min-w-[6.5rem] text-right"
								:aria-sort="ariaSort(`m${i}`)"
							>
								<SortHeader
									:label="m"
									:sort-key="`m${i}`"
									:sort="sort"
									align="right"
									@sort="toggleSort(`m${i}`)"
								/>
							</th>
						</template>
						<th
							v-for="c in TOTAL_COLS"
							:key="c.key"
							class="li-head type-label z-20 min-w-[7rem] text-right"
							:aria-sort="ariaSort(c.key)"
						>
							<SortHeader
								:label="c.label"
								:sort-key="c.key"
								:sort="sort"
								align="right"
								@sort="toggleSort(c.key)"
							/>
						</th>
					</tr>
				</thead>
				<tbody>
					<template v-for="g in groups" :key="g.key">
						<!-- Main head divider: click folds just this group. -->
						<tr
							class="cursor-pointer bg-surface-gray-1 hover:bg-surface-gray-2"
							:aria-expanded="isOpen(g.key)"
							tabindex="0"
							@click="toggle(g.key)"
							@keydown.enter.prevent="toggle(g.key)"
							@keydown.space.prevent="toggle(g.key)"
						>
							<td colspan="2" class="li-cell li-grp sticky left-0 z-10 bg-inherit">
								<div class="flex items-center gap-2">
									<span
										class="lucide-chevron-down size-4 shrink-0 text-ink-gray-5 transition-transform duration-200"
										:class="isOpen(g.key) ? '' : '-rotate-90'"
										aria-hidden="true"
									/>
									<span class="font-semibold text-ink-gray-9">{{
										g.label
									}}</span>
									<span
										class="shrink-0 rounded-full border border-outline-gray-2 bg-surface-white px-2 text-sm text-ink-gray-5"
										>{{ g.items.length }}
										{{ g.items.length === 1 ? "item" : "items" }}</span
									>
								</div>
							</td>
							<td class="li-cell" />
							<template v-if="showMonths">
								<td
									v-for="(v, i) in g[measure]"
									:key="i"
									class="li-cell li-fig font-semibold"
									:class="monthTone(g, i, true)"
								>
									{{ v ? money(v) : "—" }}
								</td>
							</template>
							<td class="li-cell li-fig font-semibold text-ink-gray-9">
								{{ money(g.approved) }}
							</td>
							<td class="li-cell li-fig font-semibold text-ink-gray-9">
								{{ money(g.utilised) }}
							</td>
							<td class="li-cell li-fig">
								<UseBar :row="g" />
							</td>
							<td
								class="li-cell li-fig font-semibold"
								:class="
									g.approved - g.utilised < 0
										? 'text-ink-red-4'
										: 'text-ink-gray-9'
								"
							>
								{{ money(g.approved - g.utilised) }}
							</td>
						</tr>

						<template v-if="isOpen(g.key)">
							<tr
								v-for="(r, i) in g.items"
								:key="r.key"
								class="li-row group/row bg-surface-white hover:bg-surface-gray-1"
							>
								<td
									class="li-cell li-num sticky left-0 z-10 bg-inherit text-right text-sm text-ink-gray-5"
								>
									{{ i + 1 }}
								</td>
								<td class="li-cell li-exp sticky z-10 bg-inherit">
									<div class="flex items-center gap-2 pl-4">
										<span class="text-ink-gray-8">{{ r.label }}</span>
										<Badge
											v-if="!r.approved && r.utilised"
											theme="orange"
											variant="subtle"
											label="Not in budget"
										/>
									</div>
								</td>
								<td class="li-cell text-ink-gray-7">{{ r.sub }}</td>
								<template v-if="showMonths">
									<td
										v-for="(v, j) in r[measure]"
										:key="j"
										class="li-cell li-fig"
										:class="monthTone(r, j)"
									>
										{{ v ? money(v) : "—" }}
									</td>
								</template>
								<td class="li-cell li-fig text-ink-gray-8">
									{{ money(r.approved) }}
								</td>
								<td class="li-cell li-fig text-ink-gray-8">
									{{ money(r.utilised) }}
								</td>
								<td class="li-cell li-fig"><UseBar :row="r" small /></td>
								<td
									class="li-cell li-fig"
									:class="
										r.approved - r.utilised < 0
											? 'text-ink-red-4'
											: 'text-ink-gray-8'
									"
								>
									{{ money(r.approved - r.utilised) }}
								</td>
							</tr>
						</template>
					</template>
					<tr v-if="!groups.length">
						<td :colspan="colCount" class="li-cell py-6 text-center text-ink-gray-5">
							{{
								items.length
									? "No line items match."
									: "No line items approved or utilised in this period."
							}}
						</td>
					</tr>
				</tbody>
				<tfoot v-if="groups.length">
					<tr class="font-semibold text-ink-gray-9">
						<td colspan="2" class="li-foot li-corner left-0">Total</td>
						<td class="li-foot" />
						<template v-if="showMonths">
							<td
								v-for="(v, i) in totals[measure]"
								:key="i"
								class="li-foot li-fig"
								:class="monthTone(totals, i, true)"
							>
								{{ v ? money(v) : "—" }}
							</td>
						</template>
						<td class="li-foot li-fig">{{ money(totals.approved) }}</td>
						<td class="li-foot li-fig">{{ money(totals.utilised) }}</td>
						<td class="li-foot li-fig" :class="over(totals) ? 'text-ink-red-4' : ''">
							{{ pctLabel(totals.utilised, totals.approved) }}
						</td>
						<td
							class="li-foot li-fig"
							:class="totals.approved - totals.utilised < 0 ? 'text-ink-red-4' : ''"
						>
							{{ money(totals.approved - totals.utilised) }}
						</td>
					</tr>
				</tfoot>
			</table>
		</div>
	</div>
</template>

<script setup>
import { computed, defineComponent, h, ref, watch } from "vue";
import { Badge, Checkbox, ErrorMessage, TabButtons, TextInput } from "frappe-ui";
import SkeletonTable from "@/components/SkeletonTable.vue";
import SortHeader from "@/components/SortHeader.vue";
import { compareBy } from "@/composables/useTableSort";
import { fetchV2 } from "@/composables/useApiV2";
import { money, pctLabel, pctOf } from "@/composables/useHomeExplore";

const props = defineProps({
	startDate: { type: String, required: true },
	endDate: { type: String, required: true },
	budgets: { type: Array, required: true }, // Creche Budget names
	months: { type: Array, required: true }, // indexes into get_home_data's months
	heads: { type: Array, default: null }, // limit to these main heads
});

const NO_HEAD = "Unclassified"; // api/home.py's label for a line with no head

const items = ref([]);
const monthLabels = ref([]);
const loading = ref(false);
const error = ref("");
let seq = 0;

async function load() {
	const mine = ++seq;
	if (!props.budgets.length) {
		items.value = [];
		monthLabels.value = [];
		return;
	}
	loading.value = true;
	error.value = "";
	try {
		const res = await fetchV2("creche_reports.api.home.get_line_items", {
			start_date: props.startDate,
			end_date: props.endDate,
			budgets: props.budgets,
			months: props.months,
			heads: props.heads?.length ? props.heads : undefined,
		});
		if (mine !== seq) return;
		items.value = res?.items || [];
		monthLabels.value = res?.months || [];
	} catch (e) {
		if (mine === seq) error.value = e.message || "Could not load line items.";
	} finally {
		if (mine === seq) loading.value = false;
	}
}
watch(
	() =>
		JSON.stringify([props.startDate, props.endDate, props.budgets, props.months, props.heads]),
	load,
	{ immediate: true }
);

const q = ref("");
const onlyOver = ref(false);
const showMonths = ref(true);
const showItems = ref(true);
const measure = ref("ut"); // what the month columns show: ut | ap

const TOTAL_COLS = [
	{ key: "approved", label: "Approved" },
	{ key: "utilised", label: "Utilised" },
	{ key: "pct", label: "Utilised of approved" },
	{ key: "balance", label: "Balance" },
];
const colCount = computed(
	() => 3 + (showMonths.value ? monthLabels.value.length : 0) + TOTAL_COLS.length
);

// Click a header to sort: the groups and the items inside each group are
// sorted the same way. Default (no sort): both A-Z, as on the Desk page.
const sort = ref(null);
function toggleSort(key) {
	sort.value =
		sort.value?.key === key
			? { key, dir: sort.value.dir === "asc" ? "desc" : "asc" }
			: { key, dir: key === "label" || key === "sub" ? "asc" : "desc" };
}
const ariaSort = (key) =>
	sort.value?.key === key ? (sort.value.dir === "asc" ? "ascending" : "descending") : "none";
function valueOf(n, key) {
	if (key === "label") return n.label;
	if (key === "sub") return n.sub ?? n.label;
	if (key === "pct") return pctOf(n.utilised, n.approved);
	if (key === "balance") return n.approved - n.utilised;
	if (key[0] === "m") return n[measure.value][+key.slice(1)];
	return n[key];
}
const byLabel = (a, b) =>
	a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" });

const groups = computed(() => {
	const s = q.value.trim().toLowerCase();
	const n = monthLabels.value.length;
	const map = new Map();
	for (const it of items.value) {
		if (onlyOver.value && !(it.utilised > it.approved)) continue;
		if (s && ![it.main, it.sub, it.item].some((x) => x.toLowerCase().includes(s))) continue;
		if (!map.has(it.main)) map.set(it.main, sumNode(it.main, `g:${it.main}`, n));
		const g = map.get(it.main);
		g.items.push({
			key: `${g.key}:${it.sub}:${it.item}:${g.items.length}`,
			label: it.item,
			sub: it.sub,
			approved: it.approved,
			utilised: it.utilised,
			ap: it.ap,
			ut: it.ut,
		});
		addTo(g, it);
	}
	const picked = compareBy(valueOf, sort.value);
	const cmp = picked ? (a, b) => picked(a, b) || byLabel(a, b) : byLabel;
	const out = [...map.values()];
	out.sort((a, b) =>
		a.label === NO_HEAD
			? 1
			: b.label === NO_HEAD
			? -1
			: sort.value?.key === "sub"
			? byLabel(a, b)
			: cmp(a, b)
	);
	for (const g of out) g.items.sort(cmp);
	return out;
});
function sumNode(label, key, n) {
	return {
		label,
		key,
		approved: 0,
		utilised: 0,
		ap: Array(n).fill(0),
		ut: Array(n).fill(0),
		items: [],
	};
}
function addTo(t, it) {
	t.approved += it.approved;
	t.utilised += it.utilised;
	it.ap.forEach((v, i) => (t.ap[i] += v));
	it.ut.forEach((v, i) => (t.ut[i] += v));
}
const lineCount = computed(() => groups.value.reduce((n, g) => n + g.items.length, 0));
const totals = computed(() => {
	const t = sumNode("Total", "total", monthLabels.value.length);
	for (const g of groups.value) addTo(t, g);
	return t;
});

// Every group starts open ("Show line items" on); the checkbox opens or folds
// all of them, a click on a divider folds just that one. A search or "Only
// over-utilised" shows every group that still has matches.
const collapsed = ref(new Set());
const filtering = computed(() => !!q.value.trim() || onlyOver.value);
const isOpen = (k) => filtering.value || !collapsed.value.has(k);
function toggle(k) {
	const s = new Set(collapsed.value);
	s.has(k) ? s.delete(k) : s.add(k);
	collapsed.value = s;
}
function applyShowItems() {
	collapsed.value = showItems.value ? new Set() : new Set(groups.value.map((g) => g.key));
}
watch(showItems, applyShowItems);
watch(items, applyShowItems);

// A month's utilised over that month's approved is red.
function monthTone(r, i, strong) {
	if (measure.value === "ut" && r.ut[i] > r.ap[i] + 0.5) return "text-ink-red-4";
	if (!r[measure.value][i]) return "text-ink-gray-4";
	return strong ? "text-ink-gray-9" : "text-ink-gray-8";
}

// Utilised-of-approved: a thin bar and the percentage, red past 100%.
const UseBar = defineComponent({
	props: { row: Object, small: Boolean },
	setup(p) {
		return () =>
			h("div", { class: "flex items-center justify-end gap-2" }, [
				h(
					"div",
					{
						class: [
							"rounded-full bg-surface-gray-2",
							p.small ? "h-1 w-12" : "h-1.5 w-14",
						],
					},
					[
						h("div", {
							class: [
								"rounded-full",
								p.small ? "h-1" : "h-1.5",
								over(p.row) ? "bg-red-400" : "bg-blue-400",
							],
							style: { width: `${barWidth(p.row)}%` },
						}),
					]
				),
				h(
					"span",
					{
						class: [
							"w-12",
							p.small ? "text-sm" : "",
							over(p.row)
								? "font-medium text-ink-red-4"
								: p.small
								? "text-ink-gray-7"
								: "font-semibold text-ink-gray-9",
						],
					},
					pctLabel(p.row.utilised, p.row.approved)
				),
			]);
	},
});

const over = (r) => r.utilised > r.approved + 0.5;
function barWidth(r) {
	if (!r.approved) return r.utilised ? 100 : 0;
	return Math.min(100, Math.round((r.utilised / r.approved) * 100));
}
</script>

<style scoped>
/* Sticky header, # and Expense type columns, and total row while the table
scrolls both ways inside its box. Sticky cells need their own background;
`bg-inherit` takes the row's (white, gray on hover, gray-1 for a group). */
.li-head {
	position: sticky;
	top: 0;
	padding: 0.5rem 0.75rem;
	white-space: nowrap;
	background: var(--surface-gray-1);
	border-bottom: 1px solid var(--outline-gray-2);
}
.li-cell {
	padding: 0.5rem 0.75rem;
	border-bottom: 1px solid var(--outline-gray-1);
}
.li-grp {
	padding-top: 0.625rem;
	padding-bottom: 0.625rem;
}
.li-fig {
	text-align: right;
	white-space: nowrap;
	font-variant-numeric: tabular-nums;
}
.li-num {
	left: 0;
	width: 3rem;
	min-width: 3rem;
}
.li-exp {
	left: 3rem;
	min-width: 17rem;
	max-width: 24rem;
	border-right: 1px solid var(--outline-gray-2);
}
.li-foot {
	position: sticky;
	bottom: 0;
	z-index: 20;
	padding: 0.625rem 0.75rem;
	background: var(--surface-gray-1);
	border-top: 1px solid var(--outline-gray-2);
}
.li-corner {
	z-index: 30;
}
@media (max-width: 639px) {
	.li-exp {
		min-width: 10rem;
	}
}
</style>
