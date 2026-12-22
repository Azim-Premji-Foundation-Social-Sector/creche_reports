<template>
	<div
		class="space-y-6 [&_input:not([type=checkbox]):not([type=radio])]:h-8 [&_[data-slot=trigger]]:h-8 [&_[data-slot=trigger]]:w-full [&_select]:h-8"
	>
		<div v-for="(section, sIdx) in laidOut" :key="sIdx" v-show="isSectionVisible(section)">
			<h3
				v-if="section.label"
				class="type-section-title"
				:class="section.description ? 'mb-1' : 'mb-3'"
			>
				{{ section.label }}
			</h3>
			<p v-if="section.description" class="mb-3 text-p-xs text-ink-gray-5">
				{{ section.description }}
			</p>
			<!-- One responsive grid per section: 1 column on phones, 2 from sm,
			3 from lg. Fields flow left to right in their declared order; long
			text fields take the whole row. -->
			<div
				class="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3"
				:class="{ 'xl:grid-cols-2 2xl:grid-cols-3': narrow }"
			>
				<div v-if="sIdx === 0 && showNameField" class="min-w-0">
					<FormControl
						type="text"
						label="Name"
						required
						:disabled="!isNew"
						:model-value="isNew ? newDocName : name"
						@update:model-value="$emit('update:newDocName', $event)"
					/>
				</div>
				<div
					v-for="field in section.visibleFields"
					:key="field.fieldname"
					class="min-w-0"
					:class="{ 'col-span-full': isWide(field) }"
				>
					<DynamicField
						:field="field"
						:doctype="doctype"
						:docname="isNew ? null : name"
						:sibling-values="values"
						:model-value="values[field.fieldname]"
						@update:model-value="values[field.fieldname] = $event"
					/>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { FormControl } from "frappe-ui";
import DynamicField from "@/components/DynamicField.vue";
import { computed } from "vue";
import { evaluateDependsOn } from "@/utils/dependsOn";

// Factored out of DoctypeForm.vue so the same section/column rendering can
// be used twice from there without duplicating it verbatim: once for the
// desktop tab switcher's single active tab, and once per tab inside the
// mobile accordion (see DoctypeForm.vue) where every tab's fields need to
// render, just collapsed until expanded.
const props = defineProps({
	sections: { type: Array, required: true },
	doctype: { type: String, required: true },
	name: { type: String, default: null },
	isNew: { type: Boolean, default: false },
	newDocName: { type: String, default: "" },
	values: { type: Object, required: true },
	// Only the Name field for a "prompt" autoname doctype belongs on one
	// specific tab's first section - passed in as a plain boolean rather than
	// recomputed here, since "which tab/section that actually is" is the
	// caller's own layout decision, not this component's.
	showNameField: { type: Boolean, default: false },
	// The Connections rail takes ~18rem beside the form from xl: 2 columns
	// there, 3 again from 2xl.
	narrow: { type: Boolean, default: false },
});
defineEmits(["update:newDocName"]);

// Each section's fields in their declared order (Column Breaks only group
// them in Desk; here the grid decides the columns by screen width). Hidden
// conditional fields are dropped so they leave no gaps.
const laidOut = computed(() =>
	props.sections.map((section) => ({
		...section,
		visibleFields: section.columns
			.flat()
			.filter((f) => evaluateDependsOn(f.depends_on, props.values)),
	}))
);

// Free-text and rich fields need the room: they take a whole row.
const WIDE_FIELDTYPES = new Set([
	"Text",
	"Small Text",
	"Long Text",
	"Text Editor",
	"Markdown Editor",
	"HTML Editor",
	"Code",
	"JSON",
	"Table MultiSelect",
]);
function isWide(field) {
	return WIDE_FIELDTYPES.has(field.fieldtype);
}

// Same depends_on convention as DynamicField.vue's own fields, applied at
// the Section Break level - a section with no condition always shows
// (evaluateDependsOn's own no-expression fallback).
function isSectionVisible(section) {
	return evaluateDependsOn(section.dependsOn, props.values);
}
</script>
