<template>
	<!-- A perspective card (Budget MIS Home): the name lists this facet in the
	table below; the right half filters by it. A facet with a single value
	has nothing to list, so its name is dimmed and does nothing. -->
	<div
		class="flex h-9 min-w-0 overflow-hidden rounded border text-base transition-[background-color,border-color,box-shadow] duration-150 sm:h-7"
		:class="
			active
				? 'border-outline-gray-3 bg-surface-white shadow-sm'
				: 'border-[--surface-gray-2] bg-surface-gray-2 hover:border-outline-gray-modals'
		"
	>
		<button
			type="button"
			class="flex min-w-0 flex-1 items-center px-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-outline-gray-3"
			:class="
				active
					? 'font-medium text-ink-gray-9'
					: count > 1
					? 'text-ink-gray-7 hover:text-ink-gray-9'
					: 'cursor-default text-ink-gray-4'
			"
			:title="
				active
					? 'Listed below'
					: count > 1
					? `Show ${label.toLowerCase()}`
					: 'Only one: nothing to list'
			"
			:aria-pressed="active"
			@click="!active && count > 1 && $emit('list')"
		>
			<span class="truncate">{{ label }}</span>
		</button>
		<Popover v-model:show="open" placement="bottom-start">
			<template #target="{ togglePopover }">
				<button
					type="button"
					class="flex h-full shrink-0 items-center gap-1 border-l px-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-outline-gray-3 max-w-[11rem]"
					:class="[
						active ? 'border-outline-gray-2' : 'border-outline-gray-modals',
						selected.size
							? 'bg-surface-gray-4 font-medium text-ink-gray-9'
							: active
							? 'text-ink-gray-5 hover:bg-surface-gray-2'
							: 'text-ink-gray-5 hover:bg-surface-gray-3',
					]"
					:aria-label="`Filter by ${label}`"
					@click="togglePopover"
				>
					<template v-if="selected.size">
						<span class="truncate">{{
							selected.size === 1 ? [...selected][0] : `${selected.size} chosen`
						}}</span>
						<span
							role="button"
							class="lucide-x size-3.5 shrink-0 text-ink-gray-6 hover:text-ink-gray-9"
							aria-label="Remove filter"
							@click.stop="$emit('update:selected', new Set())"
						/>
					</template>
					<template v-else>
						<span class="lucide-list-filter size-4 shrink-0" aria-hidden="true" />
					</template>
				</button>
			</template>
			<template #body-main>
				<div class="w-72 p-2">
					<div class="flex items-center justify-between px-1 pb-2">
						<span class="type-card-title">{{ label }}</span>
						<Button
							variant="ghost"
							size="sm"
							:disabled="!selected.size"
							@click="$emit('update:selected', new Set())"
						>
							Clear
						</Button>
					</div>
					<TextInput
						v-model="q"
						size="sm"
						:placeholder="`Search ${label.toLowerCase()}…`"
					/>
					<div class="mt-2 max-h-72 overflow-y-auto">
						<label
							v-for="o in filtered"
							:key="String(o.v)"
							class="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-base hover:bg-surface-gray-2"
						>
							<Checkbox
								:model-value="selected.has(o.v)"
								@update:model-value="toggle(o.v)"
							/>
							<span class="min-w-0 flex-1 truncate">{{ o.v }}</span>
							<span class="text-xs text-ink-gray-5">{{ o.n }}</span>
						</label>
						<p v-if="!filtered.length" class="px-2 py-3 text-sm text-ink-gray-5">
							Nothing by that name.
						</p>
					</div>
				</div>
			</template>
		</Popover>
	</div>
</template>

<script setup>
import { computed, ref } from "vue";
import { Button, Checkbox, Popover, TextInput } from "frappe-ui";

const props = defineProps({
	label: { type: String, required: true },
	options: { type: Array, required: true }, // [{ v, n }]
	selected: { type: Set, required: true },
	active: { type: Boolean, default: false },
	count: { type: Number, default: 0 },
});
const emit = defineEmits(["list", "update:selected"]);

const open = ref(false);
const q = ref("");
const filtered = computed(() => {
	const s = q.value.trim().toLowerCase();
	return s ? props.options.filter((o) => String(o.v).toLowerCase().includes(s)) : props.options;
});

function toggle(v) {
	const next = new Set(props.selected);
	if (next.has(v)) next.delete(v);
	else next.add(v);
	emit("update:selected", next);
}
</script>
