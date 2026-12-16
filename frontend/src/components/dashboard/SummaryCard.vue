<template>
	<Tooltip
		:text="
			loading
				? ''
				: isCount
				? Math.round(value).toLocaleString('en-IN')
				: formatInrFull(value)
		"
	>
		<button
			type="button"
			class="flex w-full flex-col rounded-xl border border-outline-gray-1 bg-surface-white p-2 text-left transition hover:-translate-y-0.5 hover:shadow-md"
			@click="$emit('click')"
		>
			<!-- items-start (not items-center) - a long label (e.g. "Partners with
      85%+ Disbursement Utilization") wraps to 2-3 lines on a narrow card,
      and center-aligning against that tall wrapped block left the icon
      floating awkwardly mid-block instead of sitting with the label's own
      first line, which is what items-start gives it. -->
			<span class="flex items-start gap-1.5">
				<span
					v-if="resolvedIcon"
					class="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
					:class="iconBgClass"
				>
					<LucideIcon :name="resolvedIcon" class="h-4 w-4" :class="valueClass" />
				</span>
				<p class="type-card-title pt-1">
					{{ label }}
				</p>
			</span>
			<template v-if="loading">
				<Skeleton class="mt-2" width="40%" height="1.25rem" />
				<Skeleton class="mt-1.5" width="70%" height="0.625rem" />
			</template>
			<template v-else>
				<p class="type-metric mt-1.5" :class="valueClass">
					{{ isCount ? Math.round(value).toLocaleString("en-IN") : formatInr(value) }}
				</p>
				<p class="mt-0.5 text-xs max-sm:text-sm" :class="subtitleClass">{{ subtitle }}</p>
			</template>
		</button>
	</Tooltip>
</template>

<script setup>
import { computed } from "vue";
import { Tooltip } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import Skeleton from "@/components/Skeleton.vue";
import { formatInr, formatInrFull, METRIC_THEME } from "@/composables/useDashboardFormat";

const props = defineProps({
	label: { type: String, required: true },
	value: { type: [Number, String], default: 0 },
	subtitle: { type: String, default: "" },
	tone: { type: String, default: "neutral" }, // neutral | good | warn | bad
	metric: { type: String, default: "" }, // optional METRIC_THEME key for the card's own identity color
	icon: { type: String, default: "" }, // overrides the metric's own icon, for cards with no currency metric
	isCount: { type: Boolean, default: false }, // a plain number (partners, records) - never ₹-formatted
	loading: { type: Boolean, default: false }, // value/subtitle shown as skeleton lines
});
defineEmits(["click"]);

// A card's own metric identity (budget/disbursement/utilisation/bank) wins
// for its headline number when given and the card is otherwise neutral -
// tone still overrides it (bad/warn/good always means something went off
// the rails, which matters more than brand color).
const valueClass = computed(() => {
	if (props.tone !== "neutral") return accentTextClass.value;
	return props.metric
		? METRIC_THEME[props.metric]?.text || "text-ink-gray-9"
		: "text-ink-gray-9";
});

const iconBgClass = computed(() => {
	if (props.tone !== "neutral") return accentBgClass.value;
	return props.metric
		? METRIC_THEME[props.metric]?.bg || "bg-surface-gray-2"
		: "bg-surface-gray-2";
});

const resolvedIcon = computed(
	() => props.icon || (props.metric ? METRIC_THEME[props.metric]?.icon : "")
);

const accentTextClass = computed(() => {
	return {
		good: "text-green-700 dark:text-green-400",
		warn: "text-amber-700 dark:text-amber-400",
		bad: "text-red-700 dark:text-red-400",
	}[props.tone];
});
const accentBgClass = computed(() => {
	return {
		good: "bg-green-100 dark:bg-green-900/40",
		warn: "bg-amber-100 dark:bg-amber-900/40",
		bad: "bg-red-100 dark:bg-red-900/40",
	}[props.tone];
});

const subtitleClass = computed(() => {
	return {
		good: "text-green-600 dark:text-green-400",
		warn: "text-amber-600 dark:text-amber-400",
		bad: "text-red-600 dark:text-red-400",
		neutral: "text-ink-gray-5",
	}[props.tone];
});
</script>
