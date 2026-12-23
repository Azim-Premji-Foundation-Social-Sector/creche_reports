<template>
	<!-- One breakdown: a row per value of the listed facet, with the Total
	underneath (a table from `sm`, a list of cards on a phone). Columns follow the facet: expense heads have no disbursement
	or bank figures (neither is recorded per head), months add a running total. -->
	<!-- Phone: each row is a card - name and report status on top, utilised as
	the headline with its share and a bar, the other figures in a two-column
	grid - and the Total closes the list as a grey summary card. -->
	<!-- `list` (beside the map in HomeGeoDialog, where the table would be
	squeezed - user asked for a list, not cards): from `sm` each row is its name
	with the figures on the line under it, aligned to one header, so nothing
	scrolls sideways. -->
	<!-- Cards have no header row to click, so they get a "Sort by" field and
	a direction toggle instead (same sort state as the table's headers). -->
	<div v-if="rows.length > 1" class="mb-2 flex items-center gap-2 sm:hidden">
		<span class="type-label shrink-0">Sort by</span>
		<Select
			v-model="sortField"
			class="min-w-0 flex-1 sm:max-w-[14rem]"
			:options="sortOptions"
		/>
		<Button
			:aria-label="
				sort?.dir === 'asc'
					? 'Ascending, switch to descending'
					: 'Descending, switch to ascending'
			"
			:title="sort?.dir === 'asc' ? 'Ascending' : 'Descending'"
			:disabled="!sort"
			@click="sort && toggle(sort.key)"
		>
			<template #icon>
				<LucideIcon
					:name="sort?.dir === 'asc' ? 'arrow-up-narrow-wide' : 'arrow-down-wide-narrow'"
					class="size-4"
				/>
			</template>
		</Button>
	</div>
	<ul class="space-y-2 sm:hidden">
		<li
			v-for="r in [...shownRows, ...(total ? [{ ...total, isTotal: true }] : [])]"
			:key="r.isTotal ? '__total' : String(r.v)"
		>
			<component
				:is="clickable && !r.isTotal ? 'button' : 'div'"
				:type="clickable && !r.isTotal ? 'button' : undefined"
				class="block w-full rounded-lg border p-3 text-left"
				:class="[
					r.isTotal
						? 'border-outline-gray-2 bg-surface-gray-1'
						: clickable
						? 'border-outline-gray-2 bg-surface-white transition-colors active:bg-surface-gray-1'
						: 'border-outline-gray-2 bg-surface-white',
				]"
				@click="clickable && !r.isTotal && $emit('open', r)"
			>
				<div class="flex items-start gap-2">
					<div class="min-w-0 flex-1">
						<div class="truncate font-medium text-ink-gray-9" :title="String(r.label)">
							{{ r.isTotal ? "Total" : r.label }}
						</div>
						<div
							v-if="r.sub && !r.isTotal"
							class="truncate text-ink-gray-5 mt-0.5 text-sm"
						>
							{{ r.sub }}
						</div>
					</div>
					<span
						v-if="reportsCol"
						class="shrink-0 tabular-nums text-ink-gray-7 text-base"
					>
						<CellValue :col="reportsCol" :row="r" :max="0" />
					</span>
					<span
						v-if="clickable && !r.isTotal"
						class="lucide-chevron-right shrink-0 text-ink-gray-4 mt-0.5 size-4"
						aria-hidden="true"
					/>
				</div>

				<div class="flex items-end justify-between gap-3 mt-3">
					<div class="min-w-0">
						<div class="type-card-title !text-ink-gray-5">Utilised</div>
						<div class="flex items-baseline gap-2">
							<span class="tabular-nums type-metric">{{ money(r.ut) }}</span>
							<span
								v-if="share && r.share != null"
								class="text-sm tabular-nums text-ink-gray-5"
								>{{ r.share }}% of spend</span
							>
						</div>
					</div>
					<div v-if="hero" class="text-right pb-0.5 text-base">
						<span class="font-semibold tabular-nums" :class="heroTone(r)">{{
							pctLabel(...hero.get(r))
						}}</span>
						<span class="ml-1 text-ink-gray-5 text-sm">{{ hero.of }}</span>
					</div>
					<div v-else-if="hasCum" class="pb-0.5 text-right text-base">
						<span class="font-semibold tabular-nums text-ink-gray-8">{{
							money(r.cum)
						}}</span>
						<span class="ml-1 text-sm text-ink-gray-5">so far this year</span>
					</div>
				</div>
				<div v-if="hero" class="rounded-full bg-surface-gray-2 mt-2 h-1.5">
					<div
						class="h-full rounded-full"
						:class="heroOver(r) ? 'bg-red-400' : 'bg-blue-400'"
						:style="{ width: `${heroWidth(r)}%` }"
					/>
				</div>

				<dl
					v-if="cardCols.length"
					class="grid grid-cols-2 gap-x-4 border-t border-outline-gray-1 mt-3 gap-y-2.5 pt-3"
				>
					<div v-for="c in cardCols" :key="c.key" class="min-w-0">
						<dt class="truncate text-ink-gray-5 text-sm">
							{{ c.label }}
						</dt>
						<dd class="truncate tabular-nums text-ink-gray-8 mt-0.5 text-base">
							<CellValue :col="c" :row="r" :max="0" total /><span
								v-if="c.key === 'bank' && r.gap != null && Math.abs(r.gap) >= 1"
								class="ml-1 text-ink-red-4 text-sm"
								>{{ r.gap > 0 ? "+" : "−" }}{{ money(Math.abs(r.gap)) }} gap</span
							>
						</dd>
					</div>
				</dl>
			</component>
		</li>
	</ul>

	<div v-if="list" class="rounded-lg border border-outline-gray-2 max-sm:hidden">
		<table class="w-full table-fixed text-base">
			<thead class="bg-surface-gray-1">
				<tr>
					<th
						:colspan="listCols.length"
						class="type-label px-3 pt-2 text-left"
						:aria-sort="ariaSort(NAME)"
					>
						<SortHeader
							:label="FACETS[level].label"
							:sort-key="NAME"
							:sort="sort"
							@sort="toggle(NAME)"
						/>
					</th>
				</tr>
				<tr>
					<th
						v-for="c in listCols"
						:key="c.key"
						class="type-label px-3 py-1.5 text-left align-bottom"
						:aria-sort="ariaSort(c.key)"
					>
						<SortHeader
							:label="c.label"
							:sort-key="c.key"
							:sort="sort"
							@sort="toggle(c.key)"
						/>
					</th>
				</tr>
			</thead>
			<tbody
				v-for="r in [...shownRows, ...(total ? [{ ...total, isTotal: true }] : [])]"
				:key="r.isTotal ? '__total' : String(r.v)"
				class="border-t border-outline-gray-2 outline-none"
				:class="
					r.isTotal
						? 'bg-surface-gray-1 font-medium'
						: clickable
						? 'cursor-pointer hover:bg-surface-gray-1 focus-visible:bg-surface-gray-2'
						: ''
				"
				:tabindex="clickable && !r.isTotal ? 0 : undefined"
				@click="clickable && !r.isTotal && $emit('open', r)"
				@keydown.enter="clickable && !r.isTotal && $emit('open', r)"
			>
				<tr>
					<td :colspan="listCols.length" class="px-3 pt-2.5">
						<div class="flex items-center gap-2">
							<span
								class="truncate font-medium text-ink-gray-9"
								:title="String(r.label)"
								>{{ r.isTotal ? "Total" : r.label }}</span
							>
							<span
								v-if="r.sub && !r.isTotal"
								class="min-w-0 truncate text-sm text-ink-gray-5"
								>{{ r.sub }}</span
							>
							<span v-if="reportsCol" class="ml-auto shrink-0">
								<CellValue :col="reportsCol" :row="r" :max="0" />
							</span>
							<span
								v-if="clickable && !r.isTotal"
								class="lucide-chevron-right size-4 shrink-0 text-ink-gray-4"
								:class="reportsCol ? '' : 'ml-auto'"
								aria-hidden="true"
							/>
						</div>
					</td>
				</tr>
				<tr class="align-top tabular-nums text-ink-gray-7">
					<td v-for="c in listCols" :key="c.key" class="px-3 pb-2.5 pt-1">
						<CellValue :col="c" :row="r" :max="0" total />
						<div
							v-if="c.key === 'bank' && r.gap != null && Math.abs(r.gap) >= 1"
							class="text-sm text-ink-red-4"
						>
							{{ r.gap > 0 ? "+" : "−" }}{{ money(Math.abs(r.gap)) }} gap
						</div>
					</td>
				</tr>
			</tbody>
		</table>
	</div>

	<div v-else class="overflow-x-auto rounded-lg border border-outline-gray-2 max-sm:hidden">
		<table class="w-full min-w-[720px] text-base" :class="equal ? 'table-fixed' : ''">
			<thead class="bg-surface-gray-1">
				<tr>
					<th
						:class="['type-label px-3 py-2 text-left', STICKY, 'bg-surface-gray-1']"
						:aria-sort="ariaSort(NAME)"
					>
						<SortHeader
							:label="FACETS[level].label"
							:sort-key="NAME"
							:sort="sort"
							@sort="toggle(NAME)"
						/>
					</th>
					<th
						v-for="c in cols"
						:key="c.key"
						class="type-label px-3 py-2 text-right"
						:class="equal ? '' : 'whitespace-nowrap'"
						:aria-sort="ariaSort(c.key)"
					>
						<SortHeader
							:label="c.label"
							:sort-key="c.key"
							:sort="sort"
							align="right"
							@sort="toggle(c.key)"
						/>
					</th>
					<th v-if="clickable" class="w-8" />
				</tr>
			</thead>
			<tbody>
				<tr
					v-for="r in shownRows"
					:key="String(r.v)"
					class="group border-t border-outline-gray-1"
					:class="clickable ? 'cursor-pointer hover:bg-surface-gray-1' : ''"
					@click="clickable && $emit('open', r)"
				>
					<td
						:class="[
							'max-w-[22rem] px-3 py-2.5 text-left max-md:max-w-[11rem]',
							STICKY,
							'bg-surface-white',
							clickable ? 'group-hover:bg-surface-gray-1' : '',
						]"
					>
						<div class="truncate font-medium text-ink-gray-9" :title="String(r.label)">
							{{ r.label }}
						</div>
						<div v-if="r.sub" class="mt-0.5 truncate text-sm text-ink-gray-5">
							{{ r.sub }}
						</div>
					</td>
					<td
						v-for="c in cols"
						:key="c.key"
						class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-ink-gray-7"
					>
						<CellValue :col="c" :row="r" :max="maxUt" />
					</td>
					<td v-if="clickable" class="pr-3 text-right text-ink-gray-4">
						<LucideIcon name="chevron-right" class="inline h-4 w-4" />
					</td>
				</tr>
			</tbody>
			<tfoot v-if="total">
				<tr
					class="border-t border-outline-gray-2 bg-surface-gray-1 font-medium text-ink-gray-9"
				>
					<td :class="['px-3 py-2.5 text-left', STICKY, 'bg-surface-gray-1']">Total</td>
					<td
						v-for="c in cols"
						:key="c.key"
						class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums"
					>
						<CellValue :col="c" :row="total" :max="0" total />
					</td>
					<td v-if="clickable" />
				</tr>
			</tfoot>
		</table>
	</div>
	<Button v-if="rows.length > shown" class="mt-2" variant="ghost" @click="shown = Infinity">
		Show all {{ rows.length }}
	</Button>
</template>

<script setup>
import { computed, defineComponent, h, ref, watch } from "vue";
import { Badge, Button, Select } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import SortHeader from "@/components/SortHeader.vue";
import { FACETS, pctLabel, pctOf, money } from "@/composables/useHomeExplore";
import { useTableSort } from "@/composables/useTableSort";

const props = defineProps({
	level: { type: String, required: true },
	rows: { type: Array, required: true },
	total: { type: Object, default: null },
	clickable: { type: Boolean, default: true },
	// Adds a "Share of spend" column (used inside a record).
	share: { type: Boolean, default: false },
	// A partner's own view says "Received" for what the finance team disbursed.
	partner: { type: Boolean, default: false },
	// A list instead of the wide table from `sm` (beside the state popup's map).
	list: { type: Boolean, default: false },
	// Every column the same width (table-fixed; the chevron column keeps w-8).
	equal: { type: Boolean, default: false },
	// Starting order, { key, dir } (key "name" = the first column, else a
	// column key). Default: months newest first (the End date's month on
	// top - user's request), anything else in the order it was given.
	defaultSort: { type: Object, default: null },
});
defineEmits(["open"]);

// The first column stays put while the figures scroll sideways on narrow
// screens, so every row keeps its name; a hairline marks the edge there.
const STICKY = "sticky left-0 z-[1] max-md:border-r max-md:border-outline-gray-1";

const maxUt = computed(() => Math.max(0, ...props.rows.map((r) => r.ut)));

const cols = computed(() => {
	const k = props.level;
	const base =
		k === "head"
			? [
					{ key: "ap", label: "Approved" },
					{ key: "ut", label: "Utilised" },
					{ key: "utAp", label: "Utilised of approved" },
			  ]
			: k === "month"
			? [
					{ key: "ap", label: "Approved" },
					{ key: "di", label: props.partner ? "Received" : "Disbursed" },
					{ key: "ut", label: "Utilised" },
					{ key: "cum", label: "Cumulative utilised" },
					{ key: "reports", label: "Reports in" },
			  ]
			: [
					{ key: "ap", label: "Approved" },
					{ key: "diPct", label: props.partner ? "Received" : "Disbursed" },
					{ key: "ut", label: "Utilised" },
					{
						key: "utDi",
						label: props.partner ? "Utilised of received" : "Utilised of disbursed",
					},
					{ key: "exp", label: "Expected bank" },
					{ key: "bank", label: "Reported bank" },
					{ key: "gap", label: "Bank gap" },
					{ key: "reports", label: "Reports" },
			  ];
	return props.share ? [...base, { key: "share", label: "Share of spend" }] : base;
});

// --- sorting: click a header (table) or pick "Sort by" (cards) -------------
const NAME = "name";
const startSort = () =>
	props.defaultSort || (props.level === "month" ? { key: NAME, dir: "desc" } : null);
function sortValue(r, key) {
	switch (key) {
		case NAME:
			// Months sort by date, not by their label's text.
			return props.level === "month" ? r.v : String(r.label ?? "");
		case "diPct":
			return r.di;
		case "utAp":
			return pctOf(r.ut, r.ap);
		case "utDi":
			return pctOf(r.ut, r.di);
		case "exp":
			return r.expectedBank;
		case "gap":
			return r.gap == null || Math.abs(r.gap) < 1 ? null : Math.abs(r.gap);
		case "reports":
			// "Reports in" counts what came in; the badge column ranks late first.
			return props.level === "month" ? r.reportsIn : r.reportsExpected ? r.late : null;
		default:
			return r[key];
	}
}
const { sort, toggle, reset, sorted, ariaSort } = useTableSort(() => props.rows, sortValue, {
	initial: startSort,
	// Names A-Z (months newest first), figures largest first.
	firstDir: (key) => (key === NAME && props.level !== "month" ? "asc" : "desc"),
});
// Another breakdown (e.g. drilling state -> district) starts from its own
// default again; a column it no longer has is dropped.
watch(
	() => props.level,
	() => reset()
);
watch(cols, () => {
	if (sort.value && sort.value.key !== NAME && !cols.value.some((c) => c.key === sort.value.key))
		reset();
});
const sortOptions = computed(() => [
	// Only lists that start in the given order can go back to it.
	...(startSort() ? [] : [{ label: "Default order", value: "" }]),
	{ label: FACETS[props.level].label, value: NAME },
	...cols.value.map((c) => ({ label: c.label, value: c.key })),
]);
const sortField = computed({
	get: () => sort.value?.key || "",
	set: (k) => {
		if (!k) sort.value = null;
		else if (sort.value?.key !== k) toggle(k);
	},
});

const shown = ref(25);
const shownRows = computed(() => sorted.value.slice(0, shown.value));

// Phone cards: utilised is the headline, measured against what it is
// judged by (disbursed, or approved for an expense head); reports sit in the
// card's top row; every other column goes into the figures grid.
const HERO = {
	utDi: { get: (r) => [r.ut, r.di] },
	utAp: { get: (r) => [r.ut, r.ap] },
};
const hero = computed(() => {
	const c = cols.value.find((x) => HERO[x.key]);
	if (!c) return null;
	const of = c.key === "utAp" ? "of approved" : props.partner ? "of received" : "of disbursed";
	return { ...HERO[c.key], of };
});
const reportsCol = computed(() => cols.value.find((c) => c.key === "reports") || null);
// The bank gap rides on the reported balance, a month's running total and
// a row's share of spend on its headline, so the grid stays in full pairs.
// The list's figure columns: reports sit on the name line, the gap under
// the reported bank.
const listCols = computed(() =>
	cols.value
		.filter((c) => !["reports", "gap"].includes(c.key))
		.map((c) => (c.key === "utDi" || c.key === "utAp" ? { ...c, label: "Utilised %" } : c))
);
const hasCum = computed(() => cols.value.some((c) => c.key === "cum"));
const cardCols = computed(() =>
	cols.value.filter(
		(c) => !["ut", "utDi", "utAp", "reports", "gap", "cum", "share"].includes(c.key)
	)
);
function heroRatio(r) {
	const [part, whole] = hero.value.get(r);
	return whole ? part / whole : part ? Infinity : 0;
}
const heroOver = (r) => heroRatio(r) > 1;
const heroWidth = (r) => Math.min(100, Math.round(heroRatio(r) * 100));
function heroTone(r) {
	const v = heroRatio(r);
	return v > 1 ? "text-ink-red-4" : v >= 0.85 ? "text-ink-green-3" : "text-ink-gray-8";
}

// One cell. Colour only where it carries meaning: over 100% utilised of
// disbursed, 85%+ (eligible for the next tranche), a bank gap, late reports.
const CellValue = defineComponent({
	props: { col: Object, row: Object, max: Number, total: Boolean },
	setup(p) {
		return () => {
			const r = p.row;
			const muted = (t) => h("span", { class: "text-ink-gray-4" }, t);
			switch (p.col.key) {
				case "ap":
					return money(r.ap);
				case "di":
					return r.di ? money(r.di) : muted("—");
				case "diPct":
					return [
						money(r.di),
						h("span", { class: "ml-1 text-ink-gray-5" }, `· ${pctLabel(r.di, r.ap)}`),
					];
				case "ut":
					return [
						!p.total && p.max && r.ut > 0
							? h("span", {
									class: "mr-2 inline-block h-1.5 rounded-full bg-surface-gray-4 align-middle",
									style: {
										width: `${Math.max(2, Math.round((60 * r.ut) / p.max))}px`,
									},
							  })
							: null,
						money(r.ut),
					];
				case "cum":
					return money(r.cum);
				case "utAp":
					return pct(r.ut, r.ap);
				case "utDi":
					return pct(r.ut, r.di);
				case "exp":
					return h(
						"span",
						{ class: r.expectedBank < 0 ? "text-ink-red-4" : "" },
						money(r.expectedBank)
					);
				case "bank":
					return r.bank == null ? muted("—") : money(r.bank);
				case "gap":
					return r.gap == null || Math.abs(r.gap) < 1
						? muted("—")
						: h("span", { class: "text-ink-red-4" }, money(Math.abs(r.gap)));
				case "share":
					return r.share == null ? "" : `${r.share}%`;
				case "reports":
					if (!r.reportsExpected) return muted("—");
					// A fixed-width dot lane marks late months; the count stays neutral.
					if (p.col.label === "Reports in")
						return h("span", { class: "inline-flex items-center gap-2" }, [
							h("span", {
								class: [
									"size-1.5 shrink-0 rounded-full",
									r.late ? "bg-amber-500" : "bg-transparent",
								],
								title: r.late ? `${r.late} late` : undefined,
							}),
							`${r.reportsIn} / ${r.reportsExpected}`,
						]);
					return r.late
						? h(Badge, { theme: "orange", variant: "subtle", label: `${r.late} late` })
						: h(Badge, { theme: "green", variant: "subtle", label: "Up to date" });
			}
			return "";
		};
		function pct(part, whole) {
			const label = pctLabel(part, whole);
			const v = whole ? (part / whole) * 100 : 0;
			const cls =
				v > 100
					? "font-medium text-ink-red-4"
					: v >= 85
					? "font-medium text-ink-green-3"
					: "";
			return h("span", { class: cls }, label);
		}
	},
});
</script>
