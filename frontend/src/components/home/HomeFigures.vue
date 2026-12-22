<template>
	<!-- The figure strip (Budget MIS Home): joined tiles on a neutral surface,
	so only the figures that need attention carry colour. Laid out in equal
	columns chosen from the strip's OWN width (it also sits inside dialogs):
	all in one row when they fit at ~195px, else 4, else 2 - and the last
	tile spans what is left of its row, so no row ends with a hole or a
	stretched orphan. Tiles named in `clickable` open that figure's drill-down. -->
	<div
		ref="strip"
		class="grid gap-px overflow-hidden rounded-lg border border-outline-gray-2 bg-gray-200 dark:bg-gray-800"
		:style="{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }"
	>
		<component
			:is="canOpen(t) ? 'button' : 'div'"
			v-for="(t, i) in tiles"
			:key="t.label"
			:type="canOpen(t) ? 'button' : undefined"
			class="group flex min-w-0 flex-col bg-surface-white text-left"
			:style="
				i === tiles.length - 1 && lastSpan > 1 ? { gridColumn: `span ${lastSpan}` } : null
			"
			:class="[
				compact ? 'gap-0.5 px-3 py-2' : 'gap-1 px-4 py-3',
				canOpen(t)
					? 'cursor-pointer outline-none hover:bg-surface-gray-1 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400'
					: '',
			]"
			:title="canOpen(t) ? `See what makes up ${t.label.toLowerCase()}` : undefined"
			@click="canOpen(t) && $emit('open', t.key)"
		>
			<div class="flex items-center gap-1">
				<span class="type-card-title truncate !text-ink-gray-5">{{ t.label }}</span>
				<span
					v-if="canOpen(t)"
					class="lucide-chevron-right ml-auto size-4 shrink-0 text-ink-gray-4 transition-colors group-hover:text-ink-gray-7"
					aria-hidden="true"
				/>
			</div>
			<div class="flex items-baseline gap-1.5 whitespace-nowrap">
				<span
					class="type-metric"
					:class="[
						t.tone === 'red' ? '!text-ink-red-4' : '',
						compact ? '!text-[1rem]' : '',
					]"
					>{{ t.value }}</span
				>
				<span
					v-if="t.pct"
					class="text-base font-semibold"
					:class="TONE[t.pctTone] || 'text-ink-gray-5'"
					>{{ t.pct }}</span
				>
			</div>
			<div v-if="t.desc" class="line-clamp-2 text-sm text-ink-gray-6" :title="t.desc">
				{{ t.desc }}
			</div>
		</component>
	</div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps({
	// [{ key, label, value, pct?, pctTone?: 'red'|'green'|'amber', desc?, tone? }]
	tiles: { type: Array, required: true },
	// Tile keys that open a drill-down when clicked.
	clickable: { type: Array, default: () => [] },
	// Tighter padding and a smaller number (the Operational overview strip).
	compact: { type: Boolean, default: false },
});
defineEmits(["open"]);

const TONE = { red: "text-ink-red-4", green: "text-ink-green-3", amber: "text-ink-amber-3" };

const strip = ref(null);
const width = ref(0);
let observer = null;
onMounted(() => {
	// Measure now, not only in the observer's first callback: that comes after
	// the first paint, so the tiles drew 2-up (tall) and then jumped to one row,
	// shoving the page down (most of the dashboard's layout shift). Updating
	// here re-renders in a microtask, before anything is painted.
	width.value = strip.value?.getBoundingClientRect().width || 0;
	observer = new ResizeObserver(([e]) => (width.value = e.contentRect.width));
	observer.observe(strip.value);
});
onBeforeUnmount(() => observer?.disconnect());

// px: the longest label, "UP TO CURRENT MONTH", fits beside its chevron
// (at 150 it was cut to "UP TO CURRENT M...").
const TILE_MIN = 195;
const cols = computed(() => {
	const n = props.tiles.length;
	if (!width.value) return Math.min(n, 2);
	if (width.value >= n * TILE_MIN) return n;
	return width.value >= 4 * TILE_MIN ? Math.min(n, 4) : Math.min(n, 2);
});
const lastSpan = computed(() => {
	const rem = props.tiles.length % cols.value;
	return rem ? cols.value - rem + 1 : 1;
});

// A tile showing "—" (e.g. Disbursed under an expense-head filter) has nothing to open.
function canOpen(t) {
	return props.clickable.includes(t.key) && t.value !== "—";
}
</script>
