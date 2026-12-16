<template>
	<!-- Table-shaped placeholder: a header strip, then rows of cells with
  varied widths so it reads as data rather than a stack of grey bars. -->
	<div
		role="status"
		aria-label="Loading"
		class="overflow-hidden rounded-lg border border-outline-gray-1"
	>
		<div v-if="header" class="flex gap-4 bg-surface-gray-2 px-4 py-3">
			<Skeleton v-for="c in cols" :key="c" :width="cellWidth(0, c)" height="0.625rem" />
		</div>
		<div
			v-for="r in rows"
			:key="r"
			class="flex items-center gap-4 border-t border-outline-gray-1 px-4"
			:class="dense ? 'py-2.5' : 'py-3.5'"
		>
			<Skeleton v-for="c in cols" :key="c" :width="cellWidth(r, c)" height="0.75rem" />
		</div>
	</div>
</template>

<script setup>
import Skeleton from "@/components/Skeleton.vue";

defineProps({
	rows: { type: Number, default: 6 },
	cols: { type: Number, default: 4 },
	header: { type: Boolean, default: true },
	dense: { type: Boolean, default: false },
});

// Deterministic pseudo-random widths (stable across re-renders).
const WIDTHS = ["55%", "80%", "40%", "70%", "60%", "90%", "45%", "75%"];
function cellWidth(r, c) {
	return WIDTHS[(r * 3 + c * 5) % WIDTHS.length];
}
</script>
