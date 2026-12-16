<template>
	<div
		class="animate-pulse bg-surface-gray-3 motion-reduce:animate-none"
		:class="round ? 'rounded-full' : 'rounded'"
		:style="{ width, height }"
		aria-hidden="true"
	/>
</template>

<script setup>
defineProps({
	width: { type: String, default: "100%" },
	height: { type: String, default: "1rem" },
	round: { type: Boolean, default: false },
});
</script>
