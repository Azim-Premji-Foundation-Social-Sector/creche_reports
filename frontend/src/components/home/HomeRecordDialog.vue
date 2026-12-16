<template>
	<!-- One row of the Home table opened up (Budget MIS's drill-down popup):
	what needs attention, its own figures, and a breakdown you choose. -->
	<Dialog v-model="open" :options="{ size: '6xl' }">
		<template #body>
			<div v-if="record" class="flex max-h-[85vh] flex-col">
				<div class="flex items-start gap-3 border-b border-outline-gray-1 px-5 py-4">
					<div class="min-w-0">
						<h3 class="type-section-title truncate">{{ record.label }}</h3>
						<p class="mt-1 text-sm text-ink-gray-5">
							{{ FACETS[record.k].label
							}}<template v-if="record.sub"> · {{ record.sub }}</template
							><template v-if="periodLabel"> · {{ periodLabel }}</template>
						</p>
					</div>
					<div class="ml-auto flex shrink-0 items-center gap-2">
						<Button v-if="docLink" icon-right="lucide-arrow-up-right" @click="goToDoc">
							Open {{ FACETS[record.k].label.toLowerCase() }}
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
					<ul
						v-if="alerts.length"
						class="divide-y divide-outline-gray-1 rounded-lg border border-outline-gray-2"
					>
						<li
							v-for="a in alerts"
							:key="a.text"
							class="flex items-start gap-2.5 px-3 py-2 text-base text-ink-gray-8"
						>
							<span
								:class="[
									a.icon,
									a.tone === 'red' ? 'text-ink-red-4' : 'text-ink-amber-3',
								]"
								class="mt-0.5 size-4 shrink-0"
								aria-hidden="true"
							/>{{ a.text }}
						</li>
					</ul>
					<HomeFigures :tiles="tiles" />
					<div class="flex flex-wrap items-center gap-3">
						<span class="text-sm text-ink-gray-5">Break down by</span>
						<div class="max-w-full overflow-x-auto">
							<TabButtons
								v-model="by"
								:buttons="[
									...options.map((k) => ({ label: FACETS[k].label, value: k })),
									{ label: 'Line items', value: LINES },
								]"
							/>
						</div>
					</div>
					<HomeLineItems
						v-if="by === LINES"
						:start-date="ctx.data.start_date"
						:end-date="ctx.data.end_date"
						:budgets="lineBudgets"
						:months="lineMonths"
						:heads="lineHeads"
					/>
					<HomeTable
						v-else-if="by"
						:level="by"
						:rows="rows"
						:total="total"
						:clickable="false"
						:partner="partnerView"
						share
					/>
				</div>
			</div>
		</template>
	</Dialog>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Button, Dialog, TabButtons } from "frappe-ui";
import HomeFigures from "@/components/home/HomeFigures.vue";
import HomeTable from "@/components/home/HomeTable.vue";
import HomeLineItems from "@/components/home/HomeLineItems.vue";
import {
	BREAKDOWNS,
	FACETS,
	facetValue,
	figureTiles,
	groupRows,
	lateReports,
	money,
	monthLabel,
	rangeLabel,
	sortRows,
	summarise,
} from "@/composables/useHomeExplore";
import { routeSlugForDoctype } from "@/data/doctypeRoutes";

const props = defineProps({
	modelValue: { type: Boolean, default: false },
	record: { type: Object, default: null }, // { k, v, label, sub }
	records: { type: Array, required: true }, // the page's filtered records
	ctx: { type: Object, required: true }, // { data, period, today }
	partnerView: { type: Boolean, default: false },
	heads: { type: Array, default: null }, // the page's expense-head filter
});
const emit = defineEmits(["update:modelValue"]);

const open = computed({
	get: () => props.modelValue,
	set: (v) => emit("update:modelValue", v),
});
const router = useRouter();

const recs = computed(() =>
	props.record
		? props.records.filter((r) => facetValue(r, props.record.k) === props.record.v)
		: []
);
const months = computed(() =>
	props.record?.k === "month" ? new Set([props.record.v]) : undefined
);
const isHead = computed(() => props.record?.k === "head");
const sum = computed(() =>
	summarise(recs.value, {
		...props.ctx,
		months: months.value,
		budgetIdx: isHead.value ? new Set() : undefined,
	})
);
const tiles = computed(() =>
	figureTiles(sum.value, money, { partner: props.partnerView, headFiltered: isHead.value })
);

// Breakdowns that actually split this record into more than one row.
const options = computed(() =>
	BREAKDOWNS.filter(
		(k) => k !== props.record?.k && new Set(recs.value.map((r) => facetValue(r, k))).size > 1
	)
);
const by = ref("");

// The leaf level: budget line items for this record's budgets and months.
const LINES = "lines";
const lineBudgets = computed(() =>
	[...new Set(recs.value.map((r) => r.b))].map((b) => props.ctx.data.budgets[b].id)
);
const lineMonths = computed(() => {
	if (months.value) return [...months.value];
	const { from, thru } = props.ctx.period;
	return Array.from({ length: thru - from + 1 }, (_, i) => from + i);
});
// Each record opens on its first breakdown, not on whatever the last one showed.
watch(
	() => props.record,
	() => (by.value = options.value[0] || LINES)
);
const lineHeads = computed(() => (isHead.value ? [props.record.v] : props.heads));
watch(
	options,
	(o) => {
		if (!(by.value === LINES && o.length) && !o.includes(by.value)) by.value = o[0] || LINES;
	},
	{ immediate: true }
);

const rows = computed(() => {
	if (!by.value || by.value === LINES) return [];
	const rs = sortRows(
		groupRows(recs.value, by.value, { ...props.ctx, months: months.value }),
		"largest",
		by.value
	);
	const spend = sum.value.ut || 1;
	let cum = 0;
	for (const r of rs) {
		r.share = Math.round((r.ut / spend) * 100);
		cum += r.ut;
		r.cum = cum;
	}
	return rs;
});
const total = computed(() => ({ ...sum.value, cum: sum.value.ut, share: 100 }));

const periodLabel = computed(() => {
	const { data, period } = props.ctx;
	// A month is its own period (its title already says which).
	if (props.record?.k === "month") return "";
	return rangeLabel(data, period.from, period.thru);
});

const alerts = computed(() => {
	const s = sum.value;
	const out = [];
	if (!isHead.value && s.ut > s.di + 1)
		out.push({
			tone: "red",
			icon: "lucide-triangle-alert",
			text: `Utilised ${money(s.ut - s.di)} more than ${
				props.partnerView ? "received" : "disbursed"
			} - check for unrecorded releases.`,
		});
	if (s.gap != null && Math.abs(s.gap) >= 1)
		out.push({
			tone: "red",
			icon: "lucide-landmark",
			text: `Reported bank ${money(s.bank)} vs expected ${money(
				s.expectedBank
			)} - gap ${money(Math.abs(s.gap))}.`,
		});
	if (!isHead.value) {
		const budgets = new Set(recs.value.map((r) => r.b));
		const late = lateReports(props.ctx.data, budgets, props.ctx.period).filter(
			(x) => !months.value || months.value.has(x.m)
		);
		if (late.length)
			out.push({
				tone: "amber",
				icon: "lucide-clock",
				text: `Utilisation report${late.length > 1 ? "s" : ""} not in: ${late
					.map((x) => monthLabel(props.ctx.data, x.m))
					.join(", ")}.`,
			});
	}
	return out;
});

// "Open budget" / "Open partner" goes to the record in the app.
const docLink = computed(() => {
	const r = props.record;
	if (!r || !recs.value.length) return null;
	const bud = props.ctx.data.budgets[recs.value[0].b];
	const target =
		r.k === "budget"
			? { doctype: "Creche Budget", name: bud.id }
			: r.k === "partner" && bud.partner_id
			? { doctype: "Creche Partners", name: bud.partner_id }
			: null;
	const slug = target && routeSlugForDoctype(target.doctype);
	return slug ? { ...target, slug } : null;
});
function goToDoc() {
	const { slug, name } = docLink.value;
	open.value = false;
	router.push(`/${slug}/${encodeURIComponent(name)}`);
}
</script>
