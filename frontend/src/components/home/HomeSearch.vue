<template>
	<!-- Budget MIS's Explore search: type two letters, get the matching
	partners, budgets, grants, places and statuses grouped by kind; picking one
	filters the page by it. Arrow keys move, Enter picks, Escape closes. -->
	<div class="relative min-w-0">
		<label
			class="flex h-9 w-full min-w-0 items-center gap-2 rounded border px-2.5 text-base transition-[background-color,border-color,box-shadow] duration-150 focus-within:border-outline-gray-3 focus-within:bg-surface-white focus-within:shadow-sm sm:h-7"
			:class="'border-[--surface-gray-2] bg-surface-gray-2 hover:border-outline-gray-modals'"
		>
			<span class="lucide-search size-4 shrink-0 text-ink-gray-5" aria-hidden="true" />
			<input
				ref="input"
				v-model="q"
				type="search"
				class="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-ink-gray-8 placeholder-ink-gray-5 outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
				placeholder="Search partner, state, grant…"
				autocomplete="off"
				role="combobox"
				aria-label="Search the dashboard"
				aria-autocomplete="list"
				:aria-expanded="showList"
				aria-controls="home-search-list"
				:aria-activedescendant="showList && hits.length ? `home-search-${idx}` : undefined"
				@focus="open = true"
				@blur="open = false"
				@keydown="onKey"
			/>
			<button
				v-if="q"
				type="button"
				class="lucide-x size-3.5 shrink-0 text-ink-gray-5 hover:text-ink-gray-8"
				aria-label="Clear search"
				@mousedown.prevent="q = ''"
			/>
		</label>

		<div
			v-if="showList"
			id="home-search-list"
			role="listbox"
			aria-label="Matches"
			class="absolute left-0 top-full z-30 mt-1 max-h-80 w-full min-w-72 overflow-y-auto rounded-lg border border-outline-gray-2 bg-surface-white p-1 shadow-lg"
		>
			<template v-if="hits.length">
				<div v-for="g in groups" :key="g.k" role="group" :aria-label="FACETS[g.k].plural">
					<div class="px-2 pb-0.5 pt-1.5 text-xs font-medium text-ink-gray-5">
						{{ FACETS[g.k].plural }}
					</div>
					<div
						v-for="h in g.items"
						:id="`home-search-${h.i}`"
						:key="h.i"
						role="option"
						:aria-selected="h.i === idx"
						class="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-base max-sm:min-h-11"
						:class="
							h.i === idx ? 'bg-surface-gray-2 text-ink-gray-9' : 'text-ink-gray-8'
						"
						@mousedown.prevent="pick(h)"
						@mousemove="idx = h.i"
					>
						<span class="min-w-0 flex-1 truncate">{{ h.v }}</span>
						<span class="shrink-0 text-xs text-ink-gray-5">{{
							FACETS[g.k].label
						}}</span>
					</div>
				</div>
			</template>
			<p v-else class="px-2 py-2 text-sm text-ink-gray-5">
				Nothing by that name. Try fewer letters.
			</p>
		</div>
	</div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { FACETS, searchHits } from "@/composables/useHomeExplore";

const props = defineProps({
	// [[facetKey, [values]]] from searchIndex()
	index: { type: Array, required: true },
});
const emit = defineEmits(["pick"]);

const q = ref("");
const open = ref(false);
const idx = ref(0);
const input = ref(null);

const hits = computed(() => searchHits(props.index, q.value));
const showList = computed(() => open.value && q.value.trim().length >= 2);
const groups = computed(() => {
	const out = [];
	for (const h of hits.value) {
		const last = out[out.length - 1];
		if (last && last.k === h.k) last.items.push(h);
		else out.push({ k: h.k, items: [h] });
	}
	return out;
});
watch(q, () => (idx.value = 0));

function onKey(e) {
	const n = hits.value.length;
	if (e.key === "ArrowDown" || e.key === "ArrowUp") {
		e.preventDefault();
		open.value = true;
		if (n) idx.value = (idx.value + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
	} else if (e.key === "Enter" && showList.value && n) {
		e.preventDefault();
		pick(hits.value[idx.value]);
	} else if (e.key === "Escape") {
		if (q.value) q.value = "";
		else input.value?.blur();
		open.value = false;
	}
}

function pick(h) {
	if (!h) return;
	q.value = "";
	open.value = false;
	input.value?.blur();
	emit("pick", { k: h.k, v: h.v });
}
</script>
