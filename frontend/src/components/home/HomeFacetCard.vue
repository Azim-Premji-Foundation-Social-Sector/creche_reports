<template>
	<!-- One filter card: the whole field opens the dropdown and shows the name,
	then the choice (or "n chosen") with an x to remove it, or a filter icon when
	nothing is chosen. (It had a name half that listed the level in a table below;
	that table was removed - user's request.) -->
	<Popover v-model:show="open" placement="bottom-start" class="min-w-0">
		<template #target="{ togglePopover }">
			<div
				class="flex h-9 w-full min-w-0 items-center overflow-hidden rounded border text-base transition-[background-color,border-color,box-shadow] duration-150 sm:h-7"
				:class="[
					open || active || selected.size
						? 'bg-surface-white shadow-sm'
						: 'bg-surface-gray-2 hover:border-outline-gray-modals',
					open || active || selected.size
						? 'border-outline-gray-3'
						: 'border-[--surface-gray-2]',
				]"
			>
				<button
					type="button"
					class="flex h-full min-w-0 flex-1 items-center gap-2 pl-2.5 pr-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-outline-gray-3"
					:aria-expanded="open"
					aria-haspopup="dialog"
					:aria-label="`Filter by ${label}${selected.size ? `: ${chosenText}` : ''}`"
					:title="selected.size ? chosenText : `Filter by ${label.toLowerCase()}`"
					@click="togglePopover"
				>
					<span
						class="min-w-0 truncate"
						:class="
							selected.size ? 'shrink-[2] text-ink-gray-6' : 'flex-1 text-ink-gray-7'
						"
						>{{ label }}</span
					>
					<span
						v-if="selected.size"
						class="ml-auto min-w-0 truncate border-l border-outline-gray-2 pl-2 font-medium text-ink-gray-9"
						>{{ chosenText }}</span
					>
					<span
						v-else
						class="lucide-list-filter size-4 shrink-0 text-ink-gray-5"
						aria-hidden="true"
					/>
				</button>
				<button
					v-if="selected.size"
					type="button"
					class="flex h-full shrink-0 items-center pr-1.5 text-ink-gray-6 outline-none hover:text-ink-gray-9 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-outline-gray-3"
					:aria-label="`Remove ${label} filter`"
					@click.stop="$emit('update:selected', new Set())"
				>
					<span class="lucide-x size-3.5" aria-hidden="true" />
				</button>
			</div>
		</template>
		<template #body-main>
			<div class="w-72 p-2">
				<div class="px-1 pb-2">
					<span class="type-card-title">{{ label }}</span>
				</div>
				<TextInput v-model="q" size="sm" :placeholder="`Search ${label.toLowerCase()}…`" />
				<!-- Select all and Clear share one row (user's request). Select all
					acts on what the search shows (all options when there is no search)
					and is ticked when every shown option is chosen. -->
				<div class="mt-2 flex items-center gap-2 border-b border-outline-gray-1 pb-1">
					<label
						v-if="choosable.length > 1"
						class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-base hover:bg-surface-gray-2"
					>
						<Checkbox :model-value="allShown" @update:model-value="toggleAll" />
						<span class="min-w-0 flex-1 truncate">{{
							q.trim() ? "Select all matching" : "Select all"
						}}</span>
					</label>
					<span v-else class="flex-1" />
					<!-- A plain button, not frappe-ui's Button, so Clear has the
						same text size and weight as Select all and the options. -->
					<button
						type="button"
						class="shrink-0 rounded px-2 py-1.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-outline-gray-3"
						:class="
							selected.size
								? 'text-ink-gray-8 hover:bg-surface-gray-2'
								: 'cursor-default text-ink-gray-4'
						"
						:disabled="!selected.size"
						@click="$emit('update:selected', new Set())"
					>
						Clear
					</button>
				</div>
				<div class="mt-1 max-h-72 overflow-y-auto">
					<!-- Budget MIS: chosen first, then by approved amount. An option
						the other filters leave empty is greyed out (and only listed
						while searching, or when it is chosen). With `groupLabel` the
						options sit under their parent (district under state ...). -->
					<template v-for="g in groups" :key="g.key">
						<div
							v-if="g.label !== null"
							class="sticky top-0 z-[1] flex items-center gap-2 bg-surface-modal px-2 pb-1 pt-2 text-xs font-medium text-ink-gray-5"
						>
							<span class="min-w-0 flex-1 truncate">{{
								g.label || `No ${groupLabel.toLowerCase()}`
							}}</span>
							<span class="shrink-0 text-ink-gray-4">{{ groupLabel }}</span>
						</div>
						<label
							v-for="o in g.items"
							:key="`${g.key}|${o.v}`"
							class="flex items-center gap-2 rounded px-2 py-1.5 text-base"
							:class="[
								o.has || o.on
									? 'cursor-pointer hover:bg-surface-gray-2'
									: 'cursor-default text-ink-gray-4',
								g.label !== null ? 'pl-3' : '',
							]"
							:title="
								o.has
									? `${o.n} ${o.n === 1 ? 'budget' : 'budgets'}`
									: 'Nothing here with the other filters'
							"
						>
							<Checkbox
								:model-value="o.on"
								:disabled="!o.has && !o.on"
								@update:model-value="toggle(o.v)"
							/>
							<span class="min-w-0 flex-1 truncate">{{ o.v }}</span>
							<span
								class="shrink-0 text-xs tabular-nums"
								:class="o.has ? 'text-ink-gray-5' : 'text-ink-gray-4'"
								>{{ amountText(o) }}</span
							>
						</label>
					</template>
					<p v-if="!filtered.length" class="px-2 py-3 text-sm text-ink-gray-5">
						{{
							q.trim()
								? "Nothing by that name."
								: "Nothing here with the other filters."
						}}
					</p>
				</div>
				<div class="mt-1 flex items-center gap-2 border-t border-outline-gray-1 px-1 pt-2">
					<span class="min-w-0 flex-1 truncate text-xs text-ink-gray-5">{{
						selected.size ? `${selected.size} chosen` : "Amounts are approved budget"
					}}</span>
					<Button variant="solid" size="sm" @click="open = false">Done</Button>
				</div>
			</div>
		</template>
	</Popover>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { Button, Checkbox, Popover, TextInput } from "frappe-ui";
import { money } from "@/composables/useHomeExplore";

const props = defineProps({
	label: { type: String, required: true },
	options: { type: Array, required: true }, // [{ v, ap, n, has }] from facetChoices
	// Keep the options in the given order (Budget status) instead of
	// chosen-first, then largest amount.
	ordered: { type: Boolean, default: false },
	selected: { type: Set, required: true },
	active: { type: Boolean, default: false },
	// Name of the parent facet the options are grouped under (each option then
	// carries `parents`, from facetChoices); empty = one flat list.
	groupLabel: { type: String, default: "" },
	// Bumped by the page to close the dropdown (browser Back while it is open).
	closeSignal: { type: Number, default: 0 },
});
const emit = defineEmits(["update:selected", "open-change"]);
watch(
	() => props.closeSignal,
	() => (open.value = false)
);
// Approved for the dates; a value with spend but no approved budget there
// shows what was utilised instead (Budget MIS: "x actual").
function amountText(o) {
	if (!o.has) return "none";
	if (!o.ap && o.ut) return `${money(o.ut)} utilised`;
	return money(o.ap);
}

const open = ref(false);
const q = ref("");
// The page turns all the ticks made while this is open into one Back step.
watch(open, (v) => {
	if (!v) q.value = "";
	emit("open-change", v);
});

const sorted = computed(() => {
	const opts = props.options.map((o) => ({ ...o, on: props.selected.has(o.v) }));
	if (props.ordered) return opts;
	return opts.sort(
		(a, b) =>
			b.on - a.on || b.has - a.has || b.ap - a.ap || String(a.v).localeCompare(String(b.v))
	);
});
const filtered = computed(() => {
	const s = q.value.trim().toLowerCase();
	if (s) return sorted.value.filter((o) => String(o.v).toLowerCase().includes(s));
	return sorted.value.filter((o) => o.has || o.on);
});
// Grouped under their parent (an option whose name appears under two parents
// is listed under each; ticking either ticks both). Groups holding a chosen
// option come first, then the largest total.
const groups = computed(() => {
	if (!props.groupLabel) return [{ key: "all", label: null, items: filtered.value }];
	const map = new Map();
	for (const o of filtered.value) {
		const parents = o.parents?.length ? o.parents : [""];
		for (const p of parents) {
			if (!map.has(p)) map.set(p, { key: `g:${p}`, label: p, items: [], ap: 0, on: false });
			const g = map.get(p);
			g.items.push(o);
			g.ap += o.ap;
			g.on = g.on || o.on;
		}
	}
	return [...map.values()].sort(
		(a, b) => b.on - a.on || b.ap - a.ap || String(a.label).localeCompare(String(b.label))
	);
});
const chosenText = computed(() =>
	props.selected.size === 1 ? [...props.selected][0] : `${props.selected.size} chosen`
);

// Select all acts on the options that can be chosen.
const choosable = computed(() => filtered.value.filter((o) => o.has || o.on));

const allShown = computed(
	() => choosable.value.length > 0 && choosable.value.every((o) => props.selected.has(o.v))
);
function toggleAll() {
	const next = new Set(props.selected);
	const all = allShown.value;
	for (const o of choosable.value) {
		if (all) next.delete(o.v);
		else next.add(o.v);
	}
	emit("update:selected", next);
}

function toggle(v) {
	const next = new Set(props.selected);
	if (next.has(v)) next.delete(v);
	else next.add(v);
	emit("update:selected", next);
}
</script>
