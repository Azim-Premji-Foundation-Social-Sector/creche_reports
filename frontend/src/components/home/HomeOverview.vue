<template>
	<!-- Operational overview: how many partners, budgets, creches, states,
	districts and blocks the current selection covers (the old dashboard's
	strip, brought back as its own section at the user's request). Same card
	design as the Financial overview (HomeFigures, no icons - user's request).
	Follows the dates and filters. A tile opens the old strip's popup
	(OverviewStripModal: the list behind the number with search and export;
	Working states also has the India map). -->
	<HomeFigures compact :tiles="tiles" :clickable="KEYS" @open="(k) => $emit('open', k)" />
</template>

<script setup>
import { computed } from "vue";
import HomeFigures from "@/components/home/HomeFigures.vue";

const props = defineProps({
	// { partner, state, district, block } distinct counts.
	counts: { type: Object, required: true },
	budgets: { type: Number, default: 0 }, // distinct budgets (refs can repeat)
	creches: { type: Number, default: 0 },
});
defineEmits(["open"]); // partners | budgets | creches | states | districts | blocks

const KEYS = ["partners", "budgets", "creches", "states", "districts", "blocks"];

const n = (v) => (v || 0).toLocaleString("en-IN");
const plural = (v, one, many) => `${n(v)} ${v === 1 ? one : many}`;

const tiles = computed(() => {
	const c = props.counts;
	return [
		{
			key: "partners",
			label: "Partners",
			value: n(c.partner),
			desc: `With ${plural(props.budgets, "budget", "budgets")}`,
		},
		{
			key: "budgets",
			label: "Allocated budgets",
			value: n(props.budgets),
			desc: "In this period",
		},
		{
			key: "creches",
			label: "Approved creches",
			value: n(props.creches),
			desc: `Across ${plural(props.budgets, "budget", "budgets")}`,
		},
		{ key: "states", label: "Working states", value: n(c.state), desc: "On the map" },
		{
			key: "districts",
			label: "Districts",
			value: n(c.district),
			desc: `In ${plural(c.state, "state", "states")}`,
		},
		{
			key: "blocks",
			label: "Blocks",
			value: n(c.block),
			desc: `In ${plural(c.district, "district", "districts")}`,
		},
	];
});
</script>
