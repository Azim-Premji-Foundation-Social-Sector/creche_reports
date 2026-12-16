<template>
	<!-- Compact list placeholder (side panels, cards): short text lines. -->
	<div role="status" aria-label="Loading" class="space-y-2 py-1">
		<Skeleton v-for="i in rows" :key="i" :width="WIDTHS[i % WIDTHS.length]" :height="height" />
	</div>
</template>

<script setup>
import Skeleton from "@/components/Skeleton.vue";

defineProps({
	rows: { type: Number, default: 3 },
	height: { type: String, default: "1rem" },
});

const WIDTHS = ["70%", "85%", "55%", "75%"];
</script>
