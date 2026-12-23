<!--
  The DoctypeNew, DoctypeForm and DoctypeEdit routes' page. A few doctypes
  show pages of their own for a new record (CUSTOM_NEW_PAGES at
  /:doctypeRoute/new), a record (CUSTOM_RECORD_PAGES at /:doctypeRoute/:name)
  and for editing it (CUSTOM_EDIT_PAGES at /:doctypeRoute/:name/edit). Every
  other doctype gets the generic DoctypeForm on all three.
  "Creche Reminder Settings" (a single, /reminder-settings) uses its record
  URLs for its reminder rules: /reminder-settings/<rule>, /reminder-settings/new.
-->
<template>
	<component :is="page" :doctype="doctype" :name="name" :is-new="isNew" />
</template>

<script setup>
import { computed, defineAsyncComponent } from "vue";
import DoctypeForm from "@/pages/DoctypeForm.vue";

const ReminderRulePage = defineAsyncComponent(() => import("@/pages/ReminderRulePage.vue"));

const CUSTOM_RECORD_PAGES = {
	User: defineAsyncComponent(() => import("@/pages/UserProfile.vue")),
	"Creche Reminder Settings": ReminderRulePage,
};
const CUSTOM_NEW_PAGES = {
	"Creche Reminder Settings": ReminderRulePage,
};
const CUSTOM_EDIT_PAGES = {
	User: defineAsyncComponent(() => import("@/pages/UserEdit.vue")),
};

const props = defineProps({
	doctype: { type: String, required: true },
	name: { type: String, default: "" },
	edit: { type: Boolean, default: false },
	isNew: { type: Boolean, default: false },
});
const page = computed(
	() =>
		(props.isNew ? CUSTOM_NEW_PAGES : props.edit ? CUSTOM_EDIT_PAGES : CUSTOM_RECORD_PAGES)[
			props.doctype
		] || DoctypeForm
);
</script>
