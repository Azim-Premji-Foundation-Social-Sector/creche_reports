<template>
	<!-- One figure-strip tile opened up: how the current selection's Total budget / Approved /
	Disbursed / Utilised / Yet to disburse / Expected bank / Reported bank / Bank
	balance gap is
	made up, broken down by a facet you choose, and (for disbursed, utilised
	and reported bank / gap) the entries behind it, each linking to its document.
	"Partners with 85%+ disbursement utilised" lists the partners that qualify, by partner or budget. -->
	<Dialog v-model="open" :options="{ size: '5xl' }">
		<template #body>
			<div v-if="spec" class="flex max-h-[85vh] flex-col">
				<div class="flex items-start gap-3 border-b border-outline-gray-1 px-5 py-4">
					<div class="min-w-0">
						<h3 class="type-section-title">{{ spec.label }}</h3>
						<p class="mt-1 text-sm text-ink-gray-5">{{ scopeLabel }}</p>
					</div>
					<Button
						class="ml-auto shrink-0"
						variant="ghost"
						icon="lucide-x"
						aria-label="Close"
						@click="open = false"
					/>
				</div>

				<div class="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
					<!-- The figure and how it is worked out. -->
					<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
						<span
							class="type-metric"
							:class="
								(spec.tone || ((v) => v < 0))(spec.value(sum))
									? '!text-ink-red-4'
									: ''
							"
							>{{
								spec.value(sum) == null
									? "—"
									: (spec.fmt || money)(spec.value(sum))
							}}</span
						>
						<span class="text-base text-ink-gray-6">{{ spec.formula(sum) }}</span>
					</div>

					<div v-if="options.length > 1" class="flex flex-wrap items-center gap-3">
						<span class="text-sm text-ink-gray-5">Break down by</span>
						<div class="max-w-full overflow-x-auto">
							<TabButtons
								v-model="by"
								:buttons="
									options.map((k) => ({ label: FACETS[k].label, value: k }))
								"
							/>
						</div>
					</div>

					<div v-if="by" class="overflow-x-auto rounded-lg border border-outline-gray-2">
						<table class="w-full min-w-[640px] text-base">
							<thead class="bg-surface-gray-1">
								<tr>
									<th
										class="type-label px-3 py-2 text-left"
										:aria-sort="rowSort.ariaSort('name')"
									>
										<SortHeader
											:label="FACETS[by].label"
											sort-key="name"
											:sort="rowSort.sort.value"
											@sort="rowSort.toggle('name')"
										/>
									</th>
									<th
										v-for="(c, i) in cols"
										:key="c.label"
										class="type-label whitespace-nowrap px-3 py-2 text-right"
										:aria-sort="rowSort.ariaSort(i)"
									>
										<SortHeader
											:label="c.label"
											:sort-key="i"
											:sort="rowSort.sort.value"
											align="right"
											@sort="rowSort.toggle(i)"
										/>
									</th>
									<th
										class="type-label w-40 px-3 py-2 text-left"
										:aria-sort="rowSort.ariaSort('share')"
									>
										<SortHeader
											label="Share"
											sort-key="share"
											:sort="rowSort.sort.value"
											@sort="rowSort.toggle('share')"
										/>
									</th>
								</tr>
							</thead>
							<tbody>
								<tr
									v-for="r in shownRows"
									:key="String(r.v)"
									class="border-t border-outline-gray-1"
								>
									<td class="max-w-[20rem] px-3 py-2.5">
										<div
											class="truncate font-medium text-ink-gray-9"
											:title="String(r.label)"
										>
											{{ r.label }}
										</div>
										<div
											v-if="r.sub"
											class="mt-0.5 truncate text-sm text-ink-gray-5"
										>
											{{ r.sub }}
										</div>
									</td>
									<td
										v-for="c in cols"
										:key="c.label"
										class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums"
										:class="cellClass(c, r)"
									>
										{{ c.show(r) }}
									</td>
									<td class="px-3 py-2.5">
										<div class="flex items-center gap-2">
											<div
												class="h-1.5 flex-1 rounded-full bg-surface-gray-2"
											>
												<div
													class="h-1.5 rounded-full"
													:class="
														rowVal(r) < 0
															? 'bg-red-400'
															: 'bg-blue-400'
													"
													:style="{ width: `${shareOf(r)}%` }"
												/>
											</div>
											<span
												class="w-10 text-right text-sm tabular-nums text-ink-gray-6"
												>{{ shareOf(r) }}%</span
											>
										</div>
									</td>
								</tr>
								<tr v-if="!rows.length" class="border-t border-outline-gray-1">
									<td
										:colspan="cols.length + 2"
										class="px-3 py-6 text-center text-ink-gray-5"
									>
										{{ spec.empty || "Nothing recorded for this selection." }}
									</td>
								</tr>
							</tbody>
							<tfoot v-if="rows.length > 1">
								<tr
									class="border-t border-outline-gray-2 bg-surface-gray-1 font-medium text-ink-gray-9"
								>
									<td class="px-3 py-2.5">Total</td>
									<td
										v-for="c in cols"
										:key="c.label"
										class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums"
										:class="cellClass(c, footSum)"
									>
										{{ c.show(footSum) }}
									</td>
									<td />
								</tr>
							</tfoot>
						</table>
					</div>
					<Button v-if="rows.length > shown" variant="ghost" @click="shown = Infinity"
						>Show all {{ rows.length }}</Button
					>

					<!-- The entries behind the figure. -->
					<section v-if="entries" class="space-y-2">
						<h4 class="type-card-title pt-1">
							{{ entries.title }}
							<span class="ml-1 font-normal text-ink-gray-5">{{
								entries.rows.length
							}}</span>
						</h4>
						<div class="overflow-x-auto rounded-lg border border-outline-gray-2">
							<table class="w-full min-w-[640px] text-base">
								<thead class="bg-surface-gray-1">
									<tr>
										<th
											v-for="(c, i) in entries.cols"
											:key="c"
											class="type-label whitespace-nowrap px-3 py-2"
											:class="
												i >= entries.numFrom ? 'text-right' : 'text-left'
											"
											:aria-sort="entrySort.ariaSort(i)"
										>
											<SortHeader
												:label="c"
												:sort-key="i"
												:sort="entrySort.sort.value"
												:align="i >= entries.numFrom ? 'right' : 'left'"
												@sort="entrySort.toggle(i)"
											/>
										</th>
										<th class="w-8" />
									</tr>
								</thead>
								<tbody>
									<tr
										v-for="e in shownEntries"
										:key="e.key"
										class="border-t border-outline-gray-1"
										:class="
											e.link ? 'cursor-pointer hover:bg-surface-gray-1' : ''
										"
										@click="e.link && go(e.link)"
									>
										<td
											v-for="(cell, i) in e.cells"
											:key="i"
											class="whitespace-nowrap px-3 py-2.5"
											:class="[
												i >= entries.numFrom
													? 'text-right tabular-nums'
													: 'text-left',
												i === 0
													? 'font-medium text-ink-gray-9'
													: 'text-ink-gray-7',
												e.tones?.[i] || '',
											]"
										>
											{{ cell }}
										</td>
										<td class="pr-3 text-right text-ink-gray-4">
											<span
												v-if="e.link"
												class="lucide-arrow-up-right inline-block size-4"
												aria-hidden="true"
											/>
										</td>
									</tr>
									<tr
										v-if="!entries.rows.length"
										class="border-t border-outline-gray-1"
									>
										<td
											:colspan="entries.cols.length + 1"
											class="px-3 py-6 text-center text-ink-gray-5"
										>
											{{ entries.empty }}
										</td>
									</tr>
								</tbody>
							</table>
						</div>
						<Button
							v-if="entries.rows.length > entriesShown"
							variant="ghost"
							@click="entriesShown = Infinity"
							>Show all {{ entries.rows.length }}</Button
						>
					</section>
				</div>
			</div>
		</template>
	</Dialog>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Button, Dialog, TabButtons } from "frappe-ui";
import SortHeader from "@/components/SortHeader.vue";
import { useTableSort } from "@/composables/useTableSort";
import {
	FACETS,
	facetValue,
	groupRows,
	inPeriod,
	money,
	P85,
	partnerFlows,
	monthLabel,
	rangeLabel,
	pctLabel,
	pctOf,
	summarise,
} from "@/composables/useHomeExplore";
import { formatDate } from "@/composables/useDashboardFormat";
import { routeSlugForDoctype } from "@/data/doctypeRoutes";

const props = defineProps({
	modelValue: { type: Boolean, default: false },
	metric: { type: String, default: "" }, // tb | ap | di | ut | yet | exp | bank | gap | p85
	records: { type: Array, required: true }, // the page's filtered records
	ctx: { type: Object, required: true }, // { data, period, today }
	partnerView: { type: Boolean, default: false },
	headFiltered: { type: Boolean, default: false },
	scope: { type: String, default: "" }, // "2 partners · Karnataka" etc.
});
const emit = defineEmits(["update:modelValue"]);
const open = computed({
	get: () => props.modelValue,
	set: (v) => emit("update:modelValue", v),
});
const router = useRouter();

const disbWord = computed(() => (props.partnerView ? "Received" : "Disbursed"));
const disbLower = computed(() => disbWord.value.toLowerCase());

// What each figure is, how it is worked out, and which columns explain it.
const SPECS = computed(() => ({
	// The full budget of the budgets (active ones unless statuses are chosen), whatever the dates.
	tb: {
		label: "Total budget",
		value: (s) => s.totalBudget,
		formula: (s) =>
			`${s.activeBudgets} ${s.totalWord ?? "active "}budget${
				s.activeBudgets === 1 ? "" : "s"
			} · their full budget, not limited to the dates`,
		cols: [
			col("Total budget", (r) => r.totalBudget),
			col("Up to current month", (r) => r.ap),
			pctCol("Up to current month of total", (r) => [r.ap, r.totalBudget]),
		],
		noHead: true,
		noMonth: true,
	},
	ap: {
		label: "Up to current month",
		value: (s) => s.ap,
		formula: () => "Budget line items prorated to the months in the period",
		cols: [
			col("Approved", (r) => r.ap),
			col(disbWord.value, (r) => r.di, { head: false }),
			pctCol(`${disbWord.value} of approved`, (r) => [r.di, r.ap], { head: false }),
		],
	},
	di: {
		label: disbWord.value,
		value: (s) => s.di,
		formula: (s) => `${pctLabel(s.di, s.ap)} of ${money(s.ap)} approved`,
		cols: [
			col("Approved", (r) => r.ap),
			col(disbWord.value, (r) => r.di),
			pctCol("Of approved", (r) => [r.di, r.ap]),
		],
		noHead: true,
	},
	ut: {
		label: "Utilised",
		value: (s) => s.ut,
		formula: (s) =>
			props.headFiltered
				? `${pctLabel(s.ut, s.ap)} of ${money(s.ap)} approved`
				: `${pctLabel(s.ut, s.di)} of ${money(s.di)} ${disbLower.value}`,
		cols: [
			col("Approved", (r) => r.ap),
			col(disbWord.value, (r) => r.di, { head: false }),
			col("Utilised", (r) => r.ut),
			pctCol(`Of ${disbLower.value}`, (r) => [r.ut, r.di], { head: false, over: true }),
			pctCol("Of approved", (r) => [r.ut, r.ap], { head: true }),
		],
	},
	yet: {
		label: props.partnerView ? "Yet to receive" : "Yet to disburse",
		value: (s) => Math.max(0, s.ap - s.di),
		formula: (s) => `Approved ${money(s.ap)} − ${disbLower.value} ${money(s.di)}`,
		cols: [
			col("Approved", (r) => r.ap),
			col(disbWord.value, (r) => r.di),
			col(props.partnerView ? "Yet to receive" : "Yet to disburse", (r) =>
				Math.max(0, r.ap - r.di)
			),
		],
		noHead: true,
	},
	exp: {
		label: "Expected bank balance",
		value: (s) => s.expectedBank,
		formula: (s) => `${disbWord.value} ${money(s.di)} − utilised ${money(s.ut)}`,
		cols: [
			col(disbWord.value, (r) => r.di),
			col("Utilised", (r) => r.ut),
			col("Expected bank", (r) => r.expectedBank, { neg: true }),
		],
		noHead: true,
		noMonth: true,
	},
	bank: {
		label: "Reported bank balance",
		value: (s) => s.bank,
		formula: (s) =>
			s.bank == null
				? "No utilisation report in this period"
				: s.gap != null && Math.abs(s.gap) >= 1
				? `Each budget's latest report · ${money(Math.abs(s.gap))} ${
						s.gap > 0 ? "more" : "less"
				  } than the expected ${money(s.expectedBank)}`
				: `Each budget's latest report · matches the expected ${money(s.expectedBank)}`,
		cols: [
			col("Expected bank", (r) => r.expectedBank, { neg: true }),
			col("Reported bank", (r) => r.bank),
			{
				label: "Gap",
				get: (r) => (r.gap == null || Math.abs(r.gap) < 1 ? null : Math.abs(r.gap)),
				show: (r) =>
					r.gap == null || Math.abs(r.gap) < 1
						? "—"
						: `${r.gap > 0 ? "+" : "−"}${money(Math.abs(r.gap))}`,
				tone: (r) => (r.gap != null && Math.abs(r.gap) >= 1 ? "text-ink-red-4" : ""),
			},
		],
		noHead: true,
		noMonth: true,
	},
	// Expected − reported, per budget's latest report (user's request: its own tile).
	gap: {
		label: "Bank balance gap",
		value: (s) => s.bankGap,
		tone: (v) => v != null && Math.abs(v) >= 1,
		formula: (s) =>
			s.bank == null
				? "No utilisation report in this period"
				: `Expected ${money(s.expectedBank)} − reported ${money(s.bank)}${
						Math.abs(s.bankGap) < 1
							? " · matches"
							: s.bankGap > 0
							? " · less in the bank than expected"
							: " · more in the bank than expected"
				  }`,
		cols: [
			col("Expected bank", (r) => r.expectedBank, { neg: true }),
			col("Reported bank", (r) => r.bank),
			signedGapCol("Gap", (r) => r.bankGap),
		],
		noHead: true,
		noMonth: true,
		keepZero: true,
	},
	// The old dashboard's "Partners with 85%+ Disbursement Utilization": partners
	// whose utilised is at least 85% of what was disbursed to them in the dates.
	p85: {
		label: "Partners with 85%+ disbursement utilisation",
		value: (s) => s.partners85,
		rowValue: (r) => r.ut,
		fmt: (v) => String(v),
		tone: () => false,
		formula: (s) =>
			`${pctLabel(s.partners85, s.partnersDisbursed)} of ${s.partnersDisbursed} partner${
				s.partnersDisbursed === 1 ? "" : "s"
			} with disbursements · utilised ÷ ${disbLower.value} ≥ 85%`,
		cols: [
			col(disbWord.value, (r) => r.di),
			col("Utilised", (r) => r.ut),
			pctCol(`Utilised of ${disbLower.value}`, (r) => [r.ut, r.di], { over: true }),
		],
		only: ["partner", "budget", "state"],
		empty: "No partner has utilised 85% of what was disbursed in this selection.",
	},
}));

function signedGapCol(label, get) {
	const has = (r) => get(r) != null && Math.abs(get(r)) >= 1;
	return {
		label,
		get: (r) => (has(r) ? get(r) : null),
		show: (r) => (has(r) ? `${get(r) > 0 ? "+" : "−"}${money(Math.abs(get(r)))}` : "—"),
		tone: (r) => (has(r) ? "text-ink-red-4" : ""),
	};
}

function col(label, get, { head, neg } = {}) {
	return {
		label,
		head,
		get,
		show: (r) => (get(r) == null ? "—" : money(get(r))),
		tone: (r) => (neg && get(r) < 0 ? "text-ink-red-4" : ""),
	};
}
function pctCol(label, get, { head, over } = {}) {
	return {
		label,
		head,
		get: (r) => pctOf(...get(r)),
		show: (r) => pctLabel(...get(r)),
		tone: (r) => {
			const [a, b] = get(r);
			return over && b && a > b ? "font-medium text-ink-red-4" : "";
		},
	};
}

const spec = computed(() => SPECS.value[props.metric] || null);
const rowVal = (r) => (spec.value?.rowValue || spec.value?.value)?.(r);

// 85%+: only the qualifying partners' records feed the breakdown and its total.
const qualified = computed(() => {
	const ok = new Set();
	for (const [p, f] of partnerFlows(props.records))
		if (f.di > 0 && f.ut / f.di >= P85) ok.add(p);
	return ok;
});
const baseRecords = computed(() =>
	props.metric === "p85"
		? props.records.filter((r) => qualified.value.has(r.partner))
		: props.records
);

// The selection's figures, the same way the page sums its strip.
const sum = computed(() =>
	summarise(props.records, {
		...props.ctx,
		budgetIdx: props.headFiltered ? new Set() : undefined,
	})
);

// The Total row: the selection, or (85%+) only the qualifying partners.
const footSum = computed(() =>
	props.metric === "p85" ? summarise(baseRecords.value, props.ctx) : sum.value
);

// Facets worth breaking down by: those that split the selection into more
// than one value (budget always, so a single budget still shows a row).
const options = computed(() => {
	const s = spec.value;
	if (!s) return [];
	if (s.only) return s.only;
	return ["budget", "partner", "state", "district", "block", "month", "head"].filter((k) => {
		if (k === "head" && s.noHead) return false;
		if (k === "month" && s.noMonth) return false;
		if (k === "budget") return true;
		const vals = new Set(
			props.records.map((r) => facetValue(r, k)).filter((v) => v !== "" && v != null)
		);
		return vals.size > 1;
	});
});
const by = ref(options.value[0] || "budget");
watch(
	[() => props.metric, options],
	() => {
		if (!options.value.includes(by.value)) by.value = options.value[0] || "";
	},
	{ immediate: true }
);
watch(
	() => props.modelValue,
	(v) => {
		if (v) {
			by.value = options.value[0] || "";
			shown.value = 25;
			entriesShown.value = 25;
		}
	}
);

// Under an expense-head breakdown (or filter) disbursement columns mean nothing.
const byHead = computed(() => by.value === "head" || props.headFiltered);
const cols = computed(() =>
	(spec.value?.cols || []).filter((c) => c.head === undefined || c.head === byHead.value)
);
function cellClass(c, r) {
	return c.tone?.(r) || "text-ink-gray-7";
}

const rows = computed(() => {
	if (!spec.value || !by.value) return [];
	const v = rowVal;
	return groupRows(baseRecords.value, by.value, props.ctx)
		.filter(
			(r) =>
				v(r) != null &&
				(v(r) !== 0 ||
					spec.value.keepZero ||
					props.metric === "di" ||
					props.metric === "yet")
		)
		.sort((a, b) =>
			by.value === "month" ? a.v - b.v : Math.abs(v(b) ?? 0) - Math.abs(v(a) ?? 0)
		);
});
// Click a header to sort; months start newest first (user's request), any
// other breakdown largest first (the order `rows` comes in).
const rowSort = useTableSort(
	rows,
	(r, k) =>
		k === "name"
			? by.value === "month"
				? r.v
				: String(r.label ?? "")
			: k === "share"
			? Math.abs(rowVal(r) ?? 0)
			: cols.value[k]?.get?.(r),
	{
		initial: () => (by.value === "month" ? { key: "name", dir: "desc" } : null),
		firstDir: (k) => (k === "name" && by.value !== "month" ? "asc" : "desc"),
	}
);
watch([() => props.metric, by, () => props.modelValue], () => rowSort.reset());
const shown = ref(25);
const shownRows = computed(() => rowSort.sorted.value.slice(0, shown.value));
const shareBase = computed(() => rows.value.reduce((n, r) => n + Math.abs(rowVal(r) ?? 0), 0));
function shareOf(r) {
	const base = shareBase.value;
	return base ? Math.round((Math.abs(rowVal(r) ?? 0) / base) * 100) : 0;
}

const periodLabel = computed(() => {
	const { data, period } = props.ctx;
	return rangeLabel(data, period.from, period.thru);
});
const scopeLabel = computed(() =>
	[periodLabel.value, props.scope || "Everything you can see"].filter(Boolean).join(" · ")
);

// --- entries behind the figure ---------------------------------------------
const budgetSet = computed(() => new Set(props.records.map((r) => r.b)));
const budgetOf = (b) => props.ctx.data.budgets[b];
const budgetCell = (b) => {
	const x = budgetOf(b);
	return props.partnerView ? x.ref : `${x.ref} · ${x.partner}`;
};
const reportName = computed(() => {
	const map = new Map();
	for (const [b, m, , , name] of props.ctx.data.reports || []) map.set(`${b}:${m}`, name);
	return map;
});
function link(doctype, name) {
	const slug = name && routeSlugForDoctype(doctype);
	return slug ? `/${slug}/${encodeURIComponent(name)}` : null;
}

const entries = computed(() => {
	const { data, period } = props.ctx;
	const m = props.metric;
	if (m === "di") {
		const rows = (data.disbursements || [])
			.filter(([b, mm]) => budgetSet.value.has(b) && inPeriod(mm, period))
			.map(([b, , on, amount, name], i) => ({
				key: `${name}:${i}`,
				cells: [formatDate(on), budgetCell(b), money(amount)],
				vals: [on, budgetCell(b), amount],
				link: link("Creche Disbursement", name),
			}));
		return {
			title: props.partnerView ? "Releases received" : "Disbursement entries",
			cols: ["Date", "Budget", "Amount"],
			numFrom: 2,
			rows,
			empty: `Nothing ${disbLower.value} in this period.`,
		};
	}
	if (m === "ut") {
		const cells = new Map();
		for (const r of props.records) {
			if (!r.ut) continue;
			const k = `${r.b}:${r.m}`;
			cells.set(k, (cells.get(k) || 0) + r.ut);
		}
		const rows = [...cells]
			.map(([k, ut]) => {
				const [b, mm] = k.split(":").map(Number);
				return { b, mm, ut, name: reportName.value.get(k) };
			})
			.sort((a, b) => a.mm - b.mm || b.ut - a.ut)
			.map((x) => ({
				key: `${x.b}:${x.mm}`,
				cells: [monthLabel(data, x.mm), budgetCell(x.b), money(x.ut)],
				vals: [x.mm, budgetCell(x.b), x.ut],
				link: link("Creche utilisation", x.name),
			}));
		return {
			title: "Utilisation reports",
			cols: ["Month", "Budget", "Utilised"],
			numFrom: 2,
			rows,
			empty: "No utilisation reported in this period.",
		};
	}
	if (m === "tb") {
		const rows = [...budgetSet.value]
			.map((b) => ({ b, x: budgetOf(b) }))
			.filter(({ x }) => x && x.status !== "Closed")
			.map(({ b, x }) => ({
				key: String(b),
				cells: [
					budgetCell(b),
					x.start && x.end ? `${formatDate(x.start)} – ${formatDate(x.end)}` : "—",
					money(x.total || 0),
				],
				vals: [budgetCell(b), x.start || "", x.total || 0],
				link: link("Creche Budget", x.id),
			}));
		return {
			title: "Active budgets",
			cols: ["Budget", "Runs", "Total budget"],
			numFrom: 2,
			rows,
			empty: "No active budgets in this selection.",
		};
	}
	if (m === "bank" || m === "gap") {
		// Each budget's latest report in the period vs what its own flows predict.
		const latest = new Map();
		for (const [b, mm, balance, , name] of data.reports || []) {
			if (!budgetSet.value.has(b) || !inPeriod(mm, period)) continue;
			if (!latest.has(b) || mm > latest.get(b).mm) latest.set(b, { mm, balance, name });
		}
		const flows = new Map();
		for (const r of props.records) flows.set(r.b, (flows.get(r.b) || 0) + r.di - r.ut);
		const rows = [...budgetSet.value]
			.map((b) => ({ b, rep: latest.get(b), expected: flows.get(b) || 0 }))
			.sort(
				(a, b) =>
					(a.rep ? 0 : 1) - (b.rep ? 0 : 1) ||
					budgetCell(a.b).localeCompare(budgetCell(b.b))
			)
			.map(({ b, rep, expected }) => {
				// Reported bank shows reported − expected; the gap tile expected − reported.
				const gap = rep ? (rep.balance - expected) * (m === "gap" ? -1 : 1) : null;
				const hasGap = gap != null && Math.abs(gap) >= 1;
				return {
					key: String(b),
					cells: [
						budgetCell(b),
						rep ? monthLabel(data, rep.mm) : "No report",
						money(expected),
						rep ? money(rep.balance) : "—",
						hasGap ? `${gap > 0 ? "+" : "−"}${money(Math.abs(gap))}` : "—",
					],
					vals: [
						budgetCell(b),
						rep ? rep.mm : null,
						expected,
						rep ? rep.balance : null,
						hasGap ? Math.abs(gap) : null,
					],
					tones: [
						"",
						rep ? "" : "text-ink-amber-3",
						expected < 0 ? "text-ink-red-4" : "",
						"",
						hasGap ? "text-ink-red-4" : "text-ink-gray-4",
					],
					link: link("Creche utilisation", rep?.name),
				};
			});
		return {
			title: "Latest report per budget",
			cols: ["Budget", "As of", "Expected", "Reported", "Gap"],
			numFrom: 2,
			rows,
			empty: "No budgets in this selection.",
		};
	}
	return null;
});
// Each entry row carries `vals`, the raw value behind each cell, to sort on.
const entrySort = useTableSort(
	() => entries.value?.rows || [],
	(e, i) => e.vals?.[i],
	{
		// Disbursements and reports start newest first.
		initial: () =>
			props.metric === "di" || props.metric === "ut" ? { key: 0, dir: "desc" } : null,
		// Figures and dates largest/newest first, names A-Z.
		firstDir: (i) =>
			typeof entries.value?.rows[0]?.vals?.[i] === "number" ||
			(i === 0 && (props.metric === "di" || props.metric === "ut"))
				? "desc"
				: "asc",
	}
);
watch([() => props.metric, () => props.modelValue], () => entrySort.reset());
const entriesShown = ref(25);
const shownEntries = computed(() => entrySort.sorted.value.slice(0, entriesShown.value) || []);

function go(path) {
	open.value = false;
	router.push(path);
}
</script>
