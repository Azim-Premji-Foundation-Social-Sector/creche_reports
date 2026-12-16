<template>
	<!-- On a phone the nine filters would fill the whole first screen before
    a single figure shows, so they fold behind one row that says how many
    are active (the common path - reading the numbers - comes first). -->
	<button
		v-if="isMobile"
		type="button"
		class="filter-toggle mb-3 flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-outline-gray-1 bg-surface-white px-3 text-left text-[15px] font-medium text-ink-gray-8"
		:aria-expanded="open"
		aria-controls="dashboard-filters"
		@click="open = !open"
	>
		<LucideIcon name="sliders-horizontal" class="h-4 w-4 text-ink-gray-5" />
		<span class="flex-1">Filters</span>
		<span
			v-if="activeCount"
			class="rounded-full bg-surface-gray-7 px-2 py-0.5 text-xs font-semibold text-ink-white"
		>
			{{ activeCount }}
		</span>
		<LucideIcon
			name="chevron-down"
			class="h-4 w-4 text-ink-gray-5 transition-transform duration-200"
			:class="open ? 'rotate-180' : ''"
		/>
	</button>
	<div
		id="dashboard-filters"
		:class="isMobile ? ['filter-fold', open ? 'is-open' : ''] : ''"
		:inert="isMobile && !open"
	>
		<div :class="isMobile ? 'min-h-0 overflow-hidden' : ''">
			<div
				class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
				:class="isMobile ? 'pb-2' : ''"
			>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5">Partner</label>
					<MultiSelect
						v-model="filters.partner_id"
						:options="partnerOptions"
						:loading="loadingPartnerOptions"
						placeholder="All partners"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5"
						>Budget Reference</label
					>
					<MultiSelect
						v-model="filters.budget_ref"
						:options="budgetRefOptions"
						:loading="dependentOptionsLoading"
						placeholder="All budgets"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5">Grant ID</label>
					<MultiSelect
						v-model="filters.grant_id"
						:options="grantIdOptions"
						:loading="dependentOptionsLoading"
						placeholder="All grants"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5"
						>Budget Status</label
					>
					<MultiSelect
						v-model="filters.budget_status"
						:options="budgetStatusOptions"
						placeholder="All statuses"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5">State</label>
					<MultiSelect
						v-model="filters.state"
						:options="stateOptions"
						:loading="dependentOptionsLoading"
						placeholder="All states"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5">District</label>
					<MultiSelect
						v-model="filters.district"
						:options="districtOptions"
						:loading="dependentOptionsLoading"
						placeholder="All districts"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5">Block</label>
					<MultiSelect
						v-model="filters.block"
						:options="blockOptions"
						:loading="dependentOptionsLoading"
						placeholder="All blocks"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5"
						>Start Date</label
					>
					<DatePicker
						v-model="filters.start_date"
						placeholder="Select date"
						class="w-full"
					/>
				</div>
				<div>
					<label class="mb-1 block text-xs font-medium text-ink-gray-5">End Date</label>
					<DatePicker
						v-model="filters.end_date"
						placeholder="Select date"
						class="w-full"
					/>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed, ref } from "vue";
import { DatePicker, MultiSelect } from "frappe-ui";
import { breakpointsTailwind, useBreakpoints } from "@vueuse/core";
import LucideIcon from "@/components/LucideIcon.vue";

const props = defineProps({
	filters: { type: Object, required: true },
	partnerOptions: { type: Array, default: () => [] },
	loadingPartnerOptions: { type: Boolean, default: false },
	budgetRefOptions: { type: Array, default: () => [] },
	grantIdOptions: { type: Array, default: () => [] },
	budgetStatusOptions: { type: Array, default: () => [] },
	stateOptions: { type: Array, default: () => [] },
	districtOptions: { type: Array, default: () => [] },
	blockOptions: { type: Array, default: () => [] },
	dependentOptionsLoading: { type: Boolean, default: false },
});

// same breakpoint as AppLayout's switch to the mobile shell
const isMobile = useBreakpoints(breakpointsTailwind).smaller("sm");
const open = ref(false);

const activeCount = computed(
	() =>
		Object.values(props.filters).filter((v) => (Array.isArray(v) ? v.length : Boolean(v)))
			.length
);
</script>

<style scoped>
.filter-toggle {
	-webkit-tap-highlight-color: transparent;
	transition: transform 120ms ease-out, background-color 120ms ease-out;
}
.filter-toggle:active {
	transform: scale(0.98);
	background-color: var(--surface-gray-2, #f3f3f3);
}
/* Height animates via a 0fr -> 1fr grid row, with the iOS sheet curve. */
.filter-fold {
	display: grid;
	grid-template-rows: 0fr;
	opacity: 0;
	transition: grid-template-rows 320ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms ease;
}
.filter-fold.is-open {
	grid-template-rows: 1fr;
	opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
	.filter-fold,
	.filter-toggle {
		transition: opacity 150ms ease;
	}
	.filter-toggle:active {
		transform: none;
	}
}
</style>
