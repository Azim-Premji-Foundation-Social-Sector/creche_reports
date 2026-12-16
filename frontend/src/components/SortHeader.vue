<template>
	<!-- A sortable column header's content: put it inside the <th> (which
	carries aria-sort). Right-aligned columns get the arrow on the left so the
	label stays flush with the figures under it. -->
	<button
		type="button"
		class="group/sort inline-flex max-w-full items-center gap-1 rounded uppercase outline-none hover:text-ink-gray-8 focus-visible:ring-2 focus-visible:ring-outline-gray-3"
		:class="[align === 'right' ? 'flex-row-reverse' : '', active ? 'text-ink-gray-8' : '']"
		:title="`Sort by ${label}`"
		@click.stop="$emit('sort')"
	>
		<span class="min-w-0" :class="align === 'right' ? 'text-right' : 'text-left'">{{
			label
		}}</span>
		<LucideIcon
			:name="active ? (dir === 'asc' ? 'arrow-up' : 'arrow-down') : 'arrow-up-down'"
			class="size-3 shrink-0"
			:class="active ? '' : 'text-ink-gray-4 opacity-60 group-hover/sort:opacity-100'"
			aria-hidden="true"
		/>
	</button>
</template>

<script setup>
import { computed } from "vue";
import LucideIcon from "@/components/LucideIcon.vue";

const props = defineProps({
	label: { type: String, required: true },
	sortKey: { type: [String, Number], required: true },
	// The current { key, dir } or null.
	sort: { type: Object, default: null },
	align: { type: String, default: "left" },
});
defineEmits(["sort"]);

const active = computed(() => props.sort?.key === props.sortKey);
const dir = computed(() => props.sort?.dir);
</script>
