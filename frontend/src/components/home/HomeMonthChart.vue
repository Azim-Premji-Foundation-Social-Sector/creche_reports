<template>
	<!-- Month by month on one money axis, two forms:
	  cash    - "cash position": budget (approved) so far as a dashed line, and
            released so far vs spent so far as two solid lines,
	            the gap between them shaded green while the partner still holds
	            money and red once more was spent than released (split exactly
	            where the lines cross). Headline numbers above, amounts at the
	            line ends.
	  monthly - each month's approved / released / spent as grouped columns.
	Hover / focus shows a month (crosshair + tooltip); a click opens the same
	popup as a table row. The table view is the accessible fallback (and the
	colour-contrast relief). -->
	<div class="month-viz space-y-3">
		<!-- cash: headline numbers double as the legend -->
		<div v-if="mode === 'cash'" class="flex flex-wrap items-stretch gap-x-6 gap-y-2">
			<div v-for="s in cashSeries" :key="s.key" class="min-w-0">
				<div class="flex items-center gap-1.5 text-sm text-ink-gray-6">
					<span
						class="w-3"
						:class="s.dash ? 'border-t-2 border-dashed' : 'h-0.5 rounded-full'"
						:style="
							s.dash
								? { borderColor: `var(${s.color})` }
								: { background: `var(${s.color})` }
						"
					/>
					{{ s.label }} so far
				</div>
				<div class="type-metric mt-0.5 tabular-nums">{{ money(last.c[s.key]) }}</div>
			</div>
			<div class="min-w-0">
				<div class="text-sm text-ink-gray-6">
					{{ balance >= 0 ? "Still with partner" : "Overspent" }}
				</div>
				<div
					class="type-metric mt-0.5 tabular-nums"
					:class="balance >= 0 ? 'text-ink-green-3' : 'text-ink-red-4'"
				>
					{{ money(Math.abs(balance)) }}
				</div>
			</div>
		</div>
		<div v-else class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-gray-6">
			<span v-for="s in series" :key="s.key" class="inline-flex items-center gap-1.5">
				<span class="size-2.5 rounded-sm" :style="{ background: `var(${s.color})` }" />
				{{ s.label }}
			</span>
		</div>

		<div class="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
			<div
				ref="box"
				class="relative"
				:style="{ minWidth: `${Math.max(560, months.length * 36)}px` }"
				@mouseleave="hover = null"
			>
				<svg
					:width="width"
					:height="H"
					:viewBox="`0 0 ${width} ${H}`"
					role="img"
					:aria-label="ariaLabel"
					class="block select-none"
				>
					<!-- grid + y labels -->
					<g v-for="t in ticks" :key="t">
						<line
							:x1="PAD_L"
							:x2="width - padR"
							:y1="y(t)"
							:y2="y(t)"
							class="stroke-[var(--grid)]"
							:stroke-dasharray="t === 0 ? null : '2 3'"
							stroke-width="1"
						/>
						<text
							:x="PAD_L - 8"
							:y="y(t)"
							text-anchor="end"
							dominant-baseline="middle"
							class="fill-[var(--text-2)] text-[11px] tabular-nums"
						>
							{{ axisMoney(t) }}
						</text>
					</g>

					<!-- cash: the gap between the lines, under everything else -->
					<g v-if="mode === 'cash'" class="pointer-events-none">
						<path
							v-for="(p, k) in gapPolys"
							:key="k"
							:d="p.d"
							:class="p.over ? 'fill-[var(--over)]' : 'fill-[var(--held)]'"
						/>
					</g>

					<g
						v-for="(m, i) in months"
						:key="m.v"
						class="cursor-pointer outline-none"
						tabindex="0"
						role="button"
						:aria-label="monthAria(m)"
						@mouseenter="hover = i"
						@focus="hover = i"
						@blur="hover = null"
						@click="$emit('open', m)"
						@keydown.enter.prevent="$emit('open', m)"
						@keydown.space.prevent="$emit('open', m)"
					>
						<!-- hit area (+ hover band for columns) -->
						<rect
							:x="slotX(i)"
							:y="PAD_T"
							:width="slot"
							:height="plotH"
							rx="4"
							:class="
								hover === i && mode === 'monthly'
									? 'fill-[var(--band)]'
									: 'fill-transparent'
							"
						/>
						<template v-if="mode === 'monthly'">
							<path
								v-for="(s, j) in series"
								:key="s.key"
								:d="barPath(barX(i, j), m[s.key])"
								:style="{ fill: `var(${s.color})` }"
							/>
						</template>
						<text
							:x="cx(i)"
							:y="H - 8"
							text-anchor="middle"
							class="text-[11px]"
							:class="
								hover === i
									? 'fill-[var(--text-1)] font-medium'
									: 'fill-[var(--text-2)]'
							"
						>
							{{ hover === i || showTick(i) ? m.tick : "" }}
						</text>
					</g>

					<!-- cash: lines, crosshair, points and end labels (not catching the mouse) -->
					<g v-if="mode === 'cash'" class="pointer-events-none">
						<line
							v-if="hover != null"
							:x1="cx(hover)"
							:x2="cx(hover)"
							:y1="PAD_T"
							:y2="y(0)"
							class="stroke-[var(--text-3)]"
							stroke-width="1"
						/>
						<path
							v-for="s in cashSeries"
							:key="s.key"
							:d="linePath(s.key)"
							fill="none"
							stroke-width="2"
							stroke-linejoin="round"
							stroke-linecap="round"
							:stroke-dasharray="s.dash ? '5 4' : null"
							:style="{ stroke: `var(${s.color})` }"
						/>
						<circle
							v-for="s in cashSeries"
							:key="'pt' + s.key"
							:cx="cx(hover ?? months.length - 1)"
							:cy="y(months[hover ?? months.length - 1].c[s.key])"
							r="4"
							stroke-width="2"
							class="stroke-[var(--surface)]"
							:style="{ fill: `var(${s.color})` }"
						/>
						<text
							v-for="l in endLabels"
							:key="'lb' + l.key"
							:x="cx(months.length - 1) + 10"
							:y="l.y"
							dominant-baseline="middle"
							class="fill-[var(--text-1)] text-[11px] font-medium tabular-nums"
						>
							{{ money(l.v) }}
						</text>
					</g>
				</svg>

				<!-- tooltip -->
				<div
					v-if="hover != null && months[hover]"
					class="pointer-events-none absolute z-10 w-60 rounded-lg border border-outline-gray-2 bg-surface-white p-2.5 text-sm shadow-lg"
					:style="tipStyle"
				>
					<div class="mb-1.5 flex items-baseline justify-between gap-2">
						<span class="font-medium text-ink-gray-9">{{ months[hover].label }}</span>
						<span v-if="mode === 'cash'" class="text-xs text-ink-gray-5"
							>so far · month</span
						>
					</div>
					<template v-if="mode === 'cash'">
						<div
							v-for="s in cashSeries"
							:key="s.key"
							class="flex items-center gap-2 py-0.5 text-ink-gray-7"
						>
							<span
								class="w-2.5 shrink-0"
								:class="s.dash ? 'border-t-2 border-dashed' : 'h-0.5 rounded-full'"
								:style="
									s.dash
										? { borderColor: `var(${s.color})` }
										: { background: `var(${s.color})` }
								"
							/>
							<span class="flex-1">{{ s.label }}</span>
							<span class="tabular-nums text-ink-gray-9">{{
								money(months[hover].c[s.key])
							}}</span>
							<span class="w-12 text-right text-xs tabular-nums text-ink-gray-5"
								>+{{ money(months[hover][s.key]) }}</span
							>
						</div>
						<div
							class="mt-1.5 flex justify-between border-t border-outline-gray-1 pt-1.5 text-xs"
						>
							<span class="text-ink-gray-6">{{
								held(months[hover]) >= 0 ? "Still with partner" : "Overspent"
							}}</span>
							<span
								class="font-medium tabular-nums"
								:class="
									held(months[hover]) >= 0
										? 'text-ink-green-3'
										: 'text-ink-red-4'
								"
								>{{ money(Math.abs(held(months[hover]))) }}</span
							>
						</div>
					</template>
					<template v-else>
						<div
							v-for="s in series"
							:key="s.key"
							class="flex items-center gap-2 py-0.5 text-ink-gray-7"
						>
							<span
								class="size-2 shrink-0 rounded-sm"
								:style="{ background: `var(${s.color})` }"
							/>
							<span class="flex-1">{{ s.label }}</span>
							<span class="tabular-nums text-ink-gray-9">{{
								money(months[hover][s.key])
							}}</span>
						</div>
					</template>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { money, rangeLabel } from "@/composables/useHomeExplore";

const props = defineProps({
	rows: { type: Array, required: true }, // groupRows(…, "month") rows: { v, ap, di, ut, … }
	data: { type: Object, required: true }, // get_home_data: its `months` are the x axis
	partner: { type: Boolean, default: false },
	mode: { type: String, default: "cash" }, // "cash" | "monthly"
});
defineEmits(["open"]);

const H = 240;
const PAD_L = 64;
const PAD_T = 10;
const PAD_B = 28;
const plotH = H - PAD_T - PAD_B;
// Cash mode labels the line ends, so it keeps room on the right.
const padR = computed(() => (props.mode === "cash" ? 64 : 8));

const released = computed(() => (props.partner ? "Received" : "Released"));
const series = computed(() => [
	{ key: "ap", label: "Approved", color: "--s1" },
	{ key: "di", label: props.partner ? "Received" : "Disbursed", color: "--s2" },
	{ key: "ut", label: "Utilised", color: "--s3" },
]);
// Budget (approved, prorated by month) is the plan the other two are read
// against, so it is drawn dashed.
const cashSeries = computed(() => [
	{ key: "ap", label: "Budget", color: "--s1", dash: true },
	{ key: "di", label: released.value, color: "--s2" },
	{ key: "ut", label: "Spent", color: "--s3" },
]);

// Every month of the chosen dates, zero where nothing was recorded, with its
// running totals. The first month and each January carry the year ("Jan '27").
const months = computed(() => {
	const by = new Map(props.rows.map((r) => [r.v, r]));
	const run = { ap: 0, di: 0, ut: 0 };
	return (props.data.months || []).map((mo, v) => {
		const r = by.get(v);
		const withYear = v === 0 || mo.short === "Jan";
		for (const k in run) run[k] += Math.max(0, r?.[k] || 0);
		return {
			...(r || {}),
			c: { ...run },
			v,
			label: mo.label,
			tick: withYear ? `${mo.short} '${mo.key.slice(2, 4)}` : mo.short,
			withYear,
			ap: Math.max(0, r?.ap || 0),
			di: Math.max(0, r?.di || 0),
			ut: Math.max(0, r?.ut || 0),
		};
	});
});
const last = computed(
	() => months.value[months.value.length - 1] || { c: { ap: 0, di: 0, ut: 0 } }
);
const held = (m) => m.c.di - m.c.ut;
const balance = computed(() => held(last.value));
// Thin out the month names when the slots get narrow; year marks always show.
const showTick = (i) => months.value[i].withYear || slot.value >= 40 || i % 2 === 0;

// --- geometry ------------------------------------------------------------
const box = ref(null);
const width = ref(800);
let ro;
onMounted(() => {
	ro = new ResizeObserver(
		([e]) => (width.value = Math.max(320, Math.round(e.contentRect.width)))
	);
	ro.observe(box.value);
});
onBeforeUnmount(() => ro?.disconnect());

const slot = computed(() => (width.value - PAD_L - padR.value) / Math.max(1, months.value.length));
const slotX = (i) => PAD_L + i * slot.value;
const cx = (i) => slotX(i) + slot.value / 2;
const GAP = 2;
const barW = computed(() => Math.max(3, Math.min(24, (slot.value * 0.72 - 2 * GAP) / 3)));
function barX(i, j) {
	const group = 3 * barW.value + 2 * GAP;
	return slotX(i) + (slot.value - group) / 2 + j * (barW.value + GAP);
}

function niceStep(max) {
	const raw = max / 4;
	const p = Math.pow(10, Math.floor(Math.log10(raw)));
	const f = raw / p;
	return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
const top = computed(() => {
	const vals =
		props.mode === "cash"
			? months.value.flatMap((m) => [m.c.ap, m.c.di, m.c.ut])
			: months.value.flatMap((m) => [m.ap, m.di, m.ut]);
	const max = Math.max(0, ...vals);
	if (!max) return 1;
	const s = niceStep(max);
	return Math.ceil((max * 1.05) / s) * s;
});
const ticks = computed(() => {
	const s = top.value === 1 ? 0.25 : niceStep(top.value * 0.999);
	const out = [];
	for (let t = 0; t <= top.value + s / 2; t += s) out.push(+t.toFixed(6));
	return out;
});
const y = (v) => PAD_T + plotH - (v / top.value) * plotH;

// Column with a 4px rounded top, square at the baseline.
function barPath(x, v) {
	const w = barW.value;
	const base = y(0);
	const h = Math.max(0, base - y(v));
	if (h < 0.5) return "";
	const r = Math.min(4, w / 2, h);
	const t = base - h;
	return `M${x},${base}V${t + r}Q${x},${t} ${x + r},${t}H${x + w - r}Q${x + w},${t} ${x + w},${
		t + r
	}V${base}Z`;
}

function linePath(k) {
	return months.value
		.map((m, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)},${y(m.c[k]).toFixed(1)}`)
		.join("");
}

// The band between released and spent, one polygon per stretch of the same
// sign, split where the two lines cross.
const gapPolys = computed(() => {
	const ms = months.value;
	const out = [];
	const poly = (pts, over) =>
		out.push({
			over,
			d:
				pts
					.map(([px, py], k) => `${k ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`)
					.join("") + "Z",
		});
	for (let i = 0; i < ms.length - 1; i++) {
		const [a, b] = [ms[i].c, ms[i + 1].c];
		const [x0, x1] = [cx(i), cx(i + 1)];
		const g0 = a.di - a.ut;
		const g1 = b.di - b.ut;
		if (g0 * g1 >= 0) {
			if (g0 || g1)
				poly(
					[
						[x0, y(a.di)],
						[x1, y(b.di)],
						[x1, y(b.ut)],
						[x0, y(a.ut)],
					],
					g0 + g1 < 0
				);
			continue;
		}
		const t = g0 / (g0 - g1);
		const xm = x0 + t * (x1 - x0);
		const ym = y(a.di + t * (b.di - a.di));
		poly(
			[
				[x0, y(a.di)],
				[xm, ym],
				[x0, y(a.ut)],
			],
			g0 < 0
		);
		poly(
			[
				[xm, ym],
				[x1, y(b.di)],
				[x1, y(b.ut)],
			],
			g1 < 0
		);
	}
	return out;
});

// Amounts at the right end of each line, nudged apart when they'd touch.
const endLabels = computed(() => {
	const ls = cashSeries.value
		.map((s) => ({ key: s.key, v: last.value.c[s.key], y: y(last.value.c[s.key]) }))
		.sort((p, q) => p.y - q.y);
	// Push each label down until it clears the one above, then shift the whole
	// stack back up if that ran it past the baseline.
	for (let k = 1; k < ls.length; k++) ls[k].y = Math.max(ls[k].y, ls[k - 1].y + 14);
	const over = ls.length ? ls[ls.length - 1].y - y(0) : 0;
	if (over > 0) for (const l of ls) l.y -= over;
	return ls;
});

// --- labels ----------------------------------------------------------------
function axisMoney(v) {
	if (!v) return "₹0";
	const trim = (n) => String(+n.toFixed(n < 10 ? 1 : 0));
	if (v >= 1e7) return `₹${trim(v / 1e7)} Cr`;
	if (v >= 1e5) return `₹${trim(v / 1e5)} L`;
	if (v >= 1e3) return `₹${trim(v / 1e3)} K`;
	return `₹${trim(v)}`;
}
function monthAria(m) {
	if (props.mode === "cash")
		return `${m.label}: budget so far ${money(
			m.c.ap
		)}, ${released.value.toLowerCase()} so far ${money(m.c.di)}, spent so far ${money(
			m.c.ut
		)}. Open the month.`;
	return `${m.label}: ${series.value
		.map((s) => `${s.label} ${money(m[s.key])}`)
		.join(", ")}. Open the month.`;
}
const ariaLabel = computed(() => {
	const span = rangeLabel(props.data, 0, months.value.length - 1);
	return props.mode === "cash"
		? `Budget, ${released.value.toLowerCase()} and spent so far, by month, ${span}`
		: `Approved, ${series.value[1].label.toLowerCase()} and utilised by month, ${span}`;
});

const hover = ref(null);
const tipStyle = computed(() => {
	const c = cx(hover.value);
	const tipW = 240;
	const left = c + tipW + 16 > width.value ? c - tipW - 12 : c + 12;
	return { left: `${Math.max(0, left)}px`, top: `${PAD_T}px` };
});
</script>

<style scoped>
/* Categorical slots 1-3 of the validated reference palette (light / dark
   steps), recessive grid and text inks, and the two gap tints. */
.month-viz {
	--s1: #257de0;
	--s2: #f47230;
	--s3: #00b894;
	--held: rgba(0, 184, 148, 0.14);
	--over: rgba(236, 70, 71, 0.16);
	--grid: #e8e8e8;
	--band: rgba(0, 0, 0, 0.04);
	--text-1: #191919;
	--text-2: #666666;
	--text-3: #a8a8a8;
	--surface: #ffffff;
}
:global([data-theme="dark"] .month-viz) {
	--s1: #338ced;
	--s2: #e76624;
	--s3: #00a888;
	--held: rgba(0, 168, 136, 0.2);
	--over: rgba(235, 98, 99, 0.22);
	--grid: #343434;
	--band: rgba(255, 255, 255, 0.06);
	--text-1: #efefef;
	--text-2: #9c9c9c;
	--text-3: #666666;
	--surface: #171717;
}
g:focus-visible > rect:first-child {
	stroke: var(--text-2);
	stroke-width: 1.5;
}
</style>
