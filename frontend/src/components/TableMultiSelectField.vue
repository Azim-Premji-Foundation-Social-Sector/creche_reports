<template>
	<div>
		<label class="mb-1.5 block text-sm text-ink-gray-7">{{ field.label }}</label>
		<MultiSelect
			class="w-full [&_button]:w-full"
			:model-value="selectedValues"
			:options="options"
			:placeholder="`Select ${targetDoctype}...`"
			@update:model-value="onUpdate"
		>
			<!-- frappe-ui's own footer (Clear All / Select All), plus Desk's
      "Create a new <DocType>" when the user may create one. -->
			<template #footer="{ clearAll, selectAll, query }">
				<div
					class="flex items-center justify-between gap-2 border-t border-outline-gray-1 px-2 py-1.5"
				>
					<Button
						v-if="canCreate && targetSlug"
						variant="ghost"
						size="sm"
						icon-left="lucide-plus"
						@click="createNew(query)"
						>Create a new {{ targetDoctype }}</Button
					>
					<div class="ml-auto flex items-center gap-1">
						<Button variant="ghost" size="sm" @click="clearAll">Clear All</Button>
						<Button variant="ghost" size="sm" @click="selectAll">Select All</Button>
					</div>
				</div>
			</template>
		</MultiSelect>
	</div>
</template>

<script setup>
import { computed, onBeforeUnmount, watch } from "vue";
import { useRouter } from "vue-router";
import { Button, MultiSelect, useCall } from "frappe-ui";
import { routeSlugForDoctype } from "@/data/doctypeRoutes";

const props = defineProps({
	field: { type: Object, required: true },
	modelValue: { type: Array, default: () => [] },
});
const emit = defineEmits(["update:modelValue"]);

// A Table MultiSelect's own child doctype (field.options) has exactly one
// meaningful field besides the standard ones - that's the Link to the
// doctype actually being selected from. Fetch that child doctype's meta
// once to find it.
const childMetaResource = useCall({
	url: `/api/v2/doctype/${props.field.options}/meta`,
	method: "GET",
	cacheKey: `creche-reports-meta-${props.field.options}`,
});

const linkFieldname = computed(() => {
	const fields = childMetaResource.data?.fields || [];
	const linkField = fields.find((f) => f.fieldtype === "Link");
	return linkField?.fieldname || null;
});

const targetDoctype = computed(() => {
	const fields = childMetaResource.data?.fields || [];
	const linkField = fields.find((f) => f.fieldtype === "Link");
	return linkField?.options || "";
});

// useCall's `url` is passed through Vue's unref() internally, which only
// unwraps a ref/computed - a plain arrow function is returned as-is and
// gets template-string-stringified into the request path, never actually
// invoked. A computed() is what unref() actually resolves.
const targetRecordsUrl = computed(() => `/api/v2/document/${targetDoctype.value}`);

const targetRecordsResource = useCall({
	url: targetRecordsUrl,
	method: "GET",
	// The v2 API has no "unlimited" sentinel (limit: 0 fetches zero rows, not
	// all of them) - this is a multi-select options list, not a paged view,
	// so a large fixed limit stands in for "effectively all".
	params: () => ({ fields: JSON.stringify(["name"]), limit: 1000 }),
	immediate: false,
});

watch(
	targetDoctype,
	(value) => {
		if (value) targetRecordsResource.fetch();
	},
	{ immediate: true }
);

const options = computed(() => {
	const rows = targetRecordsResource.data || [];
	return rows.map((r) => ({ label: r.name, value: r.name }));
});

const selectedValues = computed(() => {
	if (!linkFieldname.value) return [];
	return (props.modelValue || []).map((row) => row[linkFieldname.value]).filter(Boolean);
});

function onUpdate(values) {
	if (!linkFieldname.value) return;
	emit(
		"update:modelValue",
		values.map((v) => ({ [linkFieldname.value]: v }))
	);
}

// Desk offers "Create a new <DocType>" only with create permission on it.
const createPermissionResource = useCall({
	url: "/api/v2/method/frappe.client.has_permission",
	method: "GET",
	params: () => ({ doctype: targetDoctype.value, docname: "", perm_type: "create" }),
	immediate: false,
	transform: (data) => data?.has_permission,
});
watch(
	targetDoctype,
	(value) => {
		if (value) createPermissionResource.fetch();
	},
	{ immediate: true }
);
const canCreate = computed(() => !!createPermissionResource.data);
const targetSlug = computed(() => routeSlugForDoctype(targetDoctype.value));

// Same as LinkField: the full new form in a new tab (no unsaved-changes guard
// on in-app navigation), typed text as its name, options reloaded on return.
const router = useRouter();
function createNew(query) {
	const text = String(query || "").trim();
	const { href } = router.resolve({
		name: "DoctypeNew",
		params: { doctypeRoute: targetSlug.value },
		query: text ? { __newname: text } : {},
	});
	window.open(href, "_blank");
	window.removeEventListener("focus", reloadOptions);
	window.addEventListener("focus", reloadOptions, { once: true });
}
function reloadOptions() {
	if (targetDoctype.value) targetRecordsResource.fetch();
}
onBeforeUnmount(() => window.removeEventListener("focus", reloadOptions));
</script>
