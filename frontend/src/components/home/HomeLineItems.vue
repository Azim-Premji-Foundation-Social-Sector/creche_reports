<template>
	<!-- The leaf level of a Home drill-down: approved vs utilised per budget
	line item. Folded at main-head level; clicking a main head opens all of its
	sub heads (quiet group labels with subtotals) and their line items (lighter
	rows on a guide line). Fetched on demand (api/home.py:get_line_items) for
	the record's budgets and months. -->
	<div class="space-y-2">
		<div class="flex flex-wrap items-center gap-3">
			<div class="w-full sm:w-72">
				<TextInput v-model="q" type="search" placeholder="Search line items…">
					<template #prefix
						><span class="lucide-search size-4 text-ink-gray-5" aria-hidden="true"
					/></template>
				</TextInput>
			</div>
			<label class="flex items-center gap-2 text-base text-ink-gray-7">
				<Checkbox v-model="onlyOver" />Only over-utilised
			</label>
			<Button class="ml-auto" variant="ghost" @click="toggleAll">
				{{ allOpen ? "Collapse all" : "Expand all" }}
			</Button>
		</div>

		<ErrorMessage v-if="error" :message="error" />
		<SkeletonTable v-else-if="loading && !items.length" :rows="6" :cols="5" />

		<div v-else class="overflow-x-auto rounded-lg border border-outline-gray-2">
			<table class="w-full min-w-[720px] text-base" :class="loading ? 'opacity-60' : ''">
				<thead class="bg-surface-gray-1">
					<tr>
						<th
							v-for="(c, i) in SORT_COLS"
							:key="c.key"
							class="type-label whitespace-nowrap px-3 py-2"
							:class="i ? 'text-right' : 'text-left'"
							:aria-sort="ariaSort(c.key)"
						>
							<SortHeader
								:label="c.label"
								:sort-key="c.key"
								:sort="sort"
								:align="i ? 'right' : 'left'"
								@sort="toggleSort(c.key)"
							/>
						</th>
					</tr>
				</thead>
				<tbody>
					<template v-for="r in visible" :key="r.key">
						<!-- Main head: the only level you click. Opening it shows every
						sub head and line item under it at once. -->
						<tr
							v-if="r.type === 'main'"
							class="cursor-pointer border-t border-outline-gray-1 hover:bg-surface-gray-1"
							:class="isOpen(r.key) ? 'bg-surface-gray-1' : ''"
							:aria-expanded="isOpen(r.key)"
							tabindex="0"
							@click="toggle(r.key)"
							@keydown.enter.prevent="toggle(r.key)"
							@keydown.space.prevent="toggle(r.key)"
						>
							<td class="max-w-[26rem] py-2.5 pl-3 pr-3">
								<div class="flex items-center gap-2">
									<span
										class="lucide-chevron-right size-4 shrink-0 text-ink-gray-5 transition-transform duration-200"
										:class="isOpen(r.key) ? 'rotate-90' : ''"
										aria-hidden="true"
									/>
									<span
										class="truncate font-semibold text-ink-gray-9"
										:title="r.label"
										>{{ r.label }}</span
									>
									<span class="shrink-0 text-sm text-ink-gray-5"
										>{{ r.count }} {{ r.count === 1 ? "item" : "items" }}</span
									>
								</div>
							</td>
							<td :class="num">{{ money(r.approved) }}</td>
							<td :class="num">{{ money(r.utilised) }}</td>
							<td class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
								<UseBar :row="r" />
							</td>
							<td
								:class="[
									num,
									r.approved - r.utilised < 0 ? '!text-ink-red-4' : '',
								]"
							>
								{{ money(r.approved - r.utilised) }}
							</td>
						</tr>

						<!-- Sub head: a quiet group label with its subtotal, not a row to click. -->
						<tr v-else-if="r.type === 'sub'" class="line-in">
							<td class="pb-1 pl-11 pr-3 pt-3">
								<span class="type-label">{{ r.label }}</span>
							</td>
							<td
								class="px-3 pb-1 pt-3 text-right text-sm tabular-nums text-ink-gray-5"
							>
								{{ money(r.approved) }}
							</td>
							<td
								class="px-3 pb-1 pt-3 text-right text-sm tabular-nums text-ink-gray-5"
							>
								{{ money(r.utilised) }}
							</td>
							<td
								class="px-3 pb-1 pt-3 text-right text-sm tabular-nums"
								:class="over(r) ? 'text-ink-red-4' : 'text-ink-gray-5'"
							>
								{{ pctLabel(r.utilised, r.approved) }}
							</td>
							<td
								class="px-3 pb-1 pt-3 text-right text-sm tabular-nums"
								:class="
									r.approved - r.utilised < 0
										? 'text-ink-red-4'
										: 'text-ink-gray-5'
								"
							>
								{{ money(r.approved - r.utilised) }}
							</td>
						</tr>

						<!-- Line item: lighter, set in on a guide line under its sub head. -->
						<tr v-else class="line-in" :class="r.last ? 'line-last' : ''">
							<td class="max-w-[26rem] py-0 pl-11 pr-3">
								<div
									class="flex items-center gap-2 border-l border-outline-gray-2 py-1.5 pl-3"
								>
									<span class="truncate text-ink-gray-7" :title="r.label">{{
										r.label
									}}</span>
									<Badge
										v-if="!r.approved && r.utilised"
										theme="orange"
										variant="subtle"
										label="Not in budget"
									/>
								</div>
							</td>
							<td :class="numSm">{{ money(r.approved) }}</td>
							<td :class="numSm">{{ money(r.utilised) }}</td>
							<td class="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">
								<UseBar :row="r" small />
							</td>
							<td
								:class="[
									numSm,
									r.approved - r.utilised < 0 ? '!text-ink-red-4' : '',
								]"
							>
								{{ money(r.approved - r.utilised) }}
							</td>
						</tr>
					</template>
					<tr v-if="!visible.length" class="border-t border-outline-gray-1">
						<td colspan="5" class="px-3 py-6 text-center text-ink-gray-5">
							{{
								items.length
									? "No line items match."
									: "No line items approved or utilised in this period."
							}}
						</td>
					</tr>
				</tbody>
				<tfoot v-if="visible.length">
					<tr
						class="border-t border-outline-gray-2 bg-surface-gray-1 font-medium text-ink-gray-9"
					>
						<td class="px-3 py-2.5">Total</td>
						<td class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
							{{ money(totals.approved) }}
						</td>
						<td class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
							{{ money(totals.utilised) }}
						</td>
						<td
							class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums"
							:class="over(totals) ? 'text-ink-red-4' : ''"
						>
							{{ pctLabel(totals.utilised, totals.approved) }}
						</td>
						<td
							class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums"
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
import { Badge, Button, Checkbox, ErrorMessage, TextInput } from "frappe-ui";
import SkeletonTable from "@/components/SkeletonTable.vue";
import SortHeader from "@/components/SortHeader.vue";
import { compareBy } from "@/composables/useTableSort";
import { fetchV2 } from "@/composables/useApiV2";
import { money, pctLabel, pctOf } from "@/composables/useHomeExplore";

const props = defineProps({
	startDate: { type: String, required: true },
	endDate: { type: String, required: true },
	budgets: { type: Array, required: true }, // Creche Budget names
	months: { type: Array, required: true }, // FY month indexes, 0 = April
	heads: { type: Array, default: null }, // limit to these main heads
});

const items = ref([]);
const loading = ref(false);
const error = ref("");
let seq = 0;

async function load() {
	const mine = ++seq;
	if (!props.budgets.length) {
		items.value = [];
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
		if (mine === seq) items.value = res?.items || [];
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

// Click a header to sort: every level (main heads, the sub heads under each,
// the line items under each) is sorted the same way. Default: largest
// approved first.
const SORT_COLS = [
	{ key: "label", label: "Line item", get: (n) => n.label },
	{ key: "approved", label: "Approved", get: (n) => n.approved },
	{ key: "utilised", label: "Utilised", get: (n) => n.utilised },
	{ key: "pct", label: "Utilised of approved", get: (n) => pctOf(n.utilised, n.approved) },
	{ key: "balance", label: "Balance", get: (n) => n.approved - n.utilised },
];
const sort = ref(null);
function toggleSort(key) {
	sort.value =
		sort.value?.key === key
			? { key, dir: sort.value.dir === "asc" ? "desc" : "asc" }
			: { key, dir: key === "label" ? "asc" : "desc" };
}
const ariaSort = (key) =>
	sort.value?.key === key ? (sort.value.dir === "asc" ? "ascending" : "descending") : "none";

// main head > sub head > line item, each level summed from its leaves.
const tree = computed(() => {
	const s = q.value.trim().toLowerCase();
	const mains = new Map();
	for (const it of items.value) {
		if (onlyOver.value && !(it.utilised > it.approved)) continue;
		if (s && ![it.main, it.sub, it.item].some((x) => x.toLowerCase().includes(s))) continue;
		if (!mains.has(it.main)) mains.set(it.main, node(it.main, `m:${it.main}`, 0));
		const m = mains.get(it.main);
		const subKey = `s:${it.main}:${it.sub}`;
		let sub = m.children.find((c) => c.key === subKey);
		if (!sub) m.children.push((sub = node(it.sub, subKey, 1)));
		sub.children.push({
			...node(it.item, `i:${subKey}:${it.item}:${sub.children.length}`, 2),
			approved: it.approved,
			utilised: it.utilised,
		});
		for (const n of [m, sub]) {
			n.approved += it.approved;
			n.utilised += it.utilised;
		}
	}
	const byAp = (a, b) => b.approved - a.approved || b.utilised - a.utilised;
	const picked = compareBy((n, k) => SORT_COLS.find((c) => c.key === k).get(n), sort.value);
	const cmp = picked ? (a, b) => picked(a, b) || byAp(a, b) : byAp;
	const out = [...mains.values()].sort(cmp);
	for (const m of out) {
		m.children.sort(cmp);
		for (const sub of m.children) sub.children.sort(cmp);
	}
	return out;
});
function node(label, key, depth) {
	return { label, key, depth, approved: 0, utilised: 0, children: [] };
}

// Everything starts folded at main-head level; a main head opens to show
// all of its sub heads and line items. A search or "Only over-utilised"
// opens every main head that still has matches.
const opened = ref(new Set());
const filtering = computed(() => !!q.value.trim() || onlyOver.value);
const isOpen = (k) => opened.value.has(k) || filtering.value;
function toggle(k) {
	const s = new Set(opened.value);
	s.has(k) ? s.delete(k) : s.add(k);
	opened.value = s;
}
const allKeys = computed(() => tree.value.map((m) => m.key));
const allOpen = computed(
	() => allKeys.value.length && allKeys.value.every((k) => opened.value.has(k))
);
function toggleAll() {
	opened.value = allOpen.value ? new Set() : new Set(allKeys.value);
}
// A new set of lines (another record, period or year) starts folded again.
watch(items, () => (opened.value = new Set()));

const visible = computed(() => {
	const rows = [];
	for (const m of tree.value) {
		const count = m.children.reduce((n, s) => n + s.children.length, 0);
		rows.push({ ...m, type: "main", count });
		if (!isOpen(m.key)) continue;
		for (const s of m.children) {
			rows.push({ ...s, type: "sub" });
			s.children.forEach((it, i) =>
				rows.push({ ...it, type: "item", last: i === s.children.length - 1 })
			);
		}
	}
	return rows;
});
const num = "whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-ink-gray-8";
const numSm = "whitespace-nowrap px-3 py-1.5 text-right text-sm tabular-nums text-ink-gray-6";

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
							p.small ? "h-1 w-12" : "h-1.5 w-16",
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
							over(p.row) ? "font-medium text-ink-red-4" : "text-ink-gray-7",
						],
					},
					pctLabel(p.row.utilised, p.row.approved)
				),
			]);
	},
});
const totals = computed(() =>
	tree.value.reduce(
		(t, m) => ({ approved: t.approved + m.approved, utilised: t.utilised + m.utilised }),
		{ approved: 0, utilised: 0 }
	)
);

const over = (r) => r.utilised > r.approved + 0.5;
function barWidth(r) {
	if (!r.approved) return r.utilised ? 100 : 0;
	return Math.min(100, Math.round((r.utilised / r.approved) * 100));
}
</script>

<style scoped>
/* Opened rows settle in once (not on scroll); none of it under reduced motion. */
.line-in {
	animation: line-in 180ms ease-out both;
}
.line-last td {
	padding-bottom: 0.5rem;
}
@keyframes line-in {
	from {
		opacity: 0;
		transform: translateY(-2px);
	}
}
@media (prefers-reduced-motion: reduce) {
	.line-in {
		animation: none;
	}
}
</style>
