<!--
  The DoctypeForm and DoctypeEdit routes' page. A few doctypes show pages of
  their own for a record (CUSTOM_RECORD_PAGES at /:doctypeRoute/:name) and
  for editing it (CUSTOM_EDIT_PAGES at /:doctypeRoute/:name/edit). Every
  other doctype gets the generic DoctypeForm on both.
-->
<template>
	<component :is="page" :doctype="doctype" :name="name" />
</template>

<script setup>
import { computed, defineAsyncComponent } from "vue";
import DoctypeForm from "@/pages/DoctypeForm.vue";

const CUSTOM_RECORD_PAGES = {
	User: defineAsyncComponent(() => import("@/pages/UserProfile.vue")),
};
const CUSTOM_EDIT_PAGES = {
	User: defineAsyncComponent(() => import("@/pages/UserEdit.vue")),
};

const props = defineProps({
	doctype: { type: String, required: true },
	name: { type: String, required: true },
	edit: { type: Boolean, default: false },
});
const page = computed(
	() => (props.edit ? CUSTOM_EDIT_PAGES : CUSTOM_RECORD_PAGES)[props.doctype] || DoctypeForm
);
</script>
