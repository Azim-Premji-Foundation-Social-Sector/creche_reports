<template>
	<svg
		v-bind="$attrs"
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<component :is="tag" v-for="(tag, i) in nodeTags" :key="i" v-bind="nodeAttrs[i]" />
	</svg>
</template>

<script setup>
import { computed, shallowRef } from "vue";
import subset from "@/data/lucide-subset.json";

// Renders Lucide icons by name. The icons this app references live in a
// small static map (src/data/lucide-subset.json, ~14 kB; regenerate with
// `node scripts/build_icon_subset.mjs`). The full icon-nodes.json (~450 kB)
// used to be bundled into the shared chunk every page loads; it is now
// fetched lazily, only when a name is NOT in the subset (e.g. an icon typed
// into a Creche Sidebar Item in Desk), so normal pages never pay for it.
//
// Not frappe-ui's `lucide-<name>` Tailwind classes: names that only exist at
// runtime (database values, template-literal names) never reach Tailwind's
// build-time scanner, so no CSS rule would exist for them.
const props = defineProps({ name: { type: String, required: true } });
defineOptions({ inheritAttrs: false });

const full = shallowRef(null);
let fullLoading = null;
function loadFull() {
	fullLoading ??= import("lucide-static/icon-nodes.json").then((m) => {
		full.value = m.default;
	});
	return fullLoading;
}

const node = computed(() => {
	const hit = subset[props.name];
	if (hit) return hit;
	if (!full.value) {
		loadFull();
		return [];
	}
	return full.value[props.name] || [];
});
const nodeTags = computed(() => node.value.map(([tag]) => tag));
const nodeAttrs = computed(() => node.value.map(([, attrs]) => attrs));
</script>
