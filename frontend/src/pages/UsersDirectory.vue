<!--
  Admin > Users: a people directory in place of the generic record list
  (DoctypeListSwitch.vue picks this page for the User doctype, so the route,
  breadcrumbs and sidebar stay the generic ones and the generic form still
  opens a user for editing). Same design as Budget MIS's Users directory
  (user's request).

  One call (api/users_directory.get_users_directory, System Manager only)
  returns every account with its roles, status, last login and the creche
  data it can see (User Permissions on partners / budgets / states /
  districts / blocks). Search everything and the Name, Email and Role
  filters work on that list in the browser; the Filter popover filters User
  fields on the server. Users show as cards (photo or initials, name, email,
  date added); a card opens the user's own page (pages/UserProfile.vue). Add user opens a
  quick form (components/users/NewUserDialog.vue).
-->
<template>
	<AppLayout>
		<PageHeader>
			<template #title>
				<h1 class="type-page-title">Users</h1>
			</template>
			<template #actions>
				<Button label="Reload" tooltip="Reload" :loading="loading" @click="load">
					<LucideIcon name="refresh-cw" class="h-4 w-4" />
				</Button>
				<Button variant="solid" @click="addUser">
					<template #prefix><LucideIcon name="plus" class="h-4 w-4" /></template>
					Add user
				</Button>
			</template>
		</PageHeader>

		<ErrorMessage v-if="error" :message="error" class="mb-4" />

		<div class="mb-3 flex flex-wrap items-center gap-2">
			<div class="ud-ctl ud-ctl-wide">
				<TextInput
					v-model="search"
					type="search"
					placeholder="Search everything"
					aria-label="Search everything"
				>
					<template #prefix>
						<LucideIcon name="search" class="h-4 w-4 text-ink-gray-5" />
					</template>
				</TextInput>
			</div>
			<div class="ud-ctl">
				<TextInput v-model="nameFilter" type="text" placeholder="Name" aria-label="Name">
					<template #prefix>
						<LucideIcon name="user" class="h-4 w-4 text-ink-gray-5" />
					</template>
				</TextInput>
			</div>
			<!-- Email: picks one user from the list already loaded (no request),
			like a Desk link filter. -->
			<div class="ud-ctl ud-link">
				<Combobox
					open-on-focus
					open-on-click
					:options="emailOptions"
					placeholder="Email"
					:model-value="emailFilter"
					@update:model-value="(v) => (emailFilter = v || '')"
				/>
			</div>
			<div class="ud-ctl">
				<FormControl
					v-model="roleFilter"
					type="select"
					aria-label="Role"
					class="[&_[data-slot=trigger]]:w-full"
					:options="roleOptions"
				/>
			</div>
			<!-- Field / operator / value filters on any User field, the same
			editor as the other list pages; applied on the server. -->
			<Popover v-model:show="showFilterPopover" placement="bottom-start">
				<template #target="{ togglePopover }">
					<Button @click="togglePopover">
						<template #prefix
							><LucideIcon name="list-filter" class="h-4 w-4"
						/></template>
						Filter
						<template v-if="fieldFilterCount" #suffix>
							<span
								class="flex h-4 min-w-4 items-center justify-center rounded-full bg-surface-gray-7 px-1 text-xs text-ink-white"
							>
								{{ fieldFilterCount }}
							</span>
						</template>
					</Button>
				</template>
				<template #body-main>
					<div class="w-[26rem] max-w-[90vw] p-3">
						<FilterEditor
							:fields="userFields"
							:model-value="fieldFilters"
							@update:model-value="applyFieldFilters"
						/>
					</div>
				</template>
			</Popover>
			<Button v-if="isFiltered" variant="ghost" @click="clearFilters">Clear</Button>
			<span v-if="users?.length" class="ml-auto text-sm text-ink-gray-5">
				{{ filtered.length === users.length ? "" : `${filtered.length} of `
				}}{{ plural(users.length, "user") }}
			</span>
		</div>

		<!-- Cards -->
		<div v-if="!users" class="ud-grid" aria-busy="true">
			<div v-for="i in 6" :key="i" class="ud-card">
				<Skeleton width="3.5rem" height="3.5rem" />
				<div class="flex-1 space-y-2">
					<Skeleton width="55%" height="0.8rem" />
					<Skeleton width="75%" height="0.7rem" />
					<Skeleton width="40%" height="0.7rem" />
				</div>
			</div>
		</div>

		<p v-else-if="!filtered.length" class="px-4 py-10 text-center text-sm text-ink-gray-5">
			No users match.
		</p>

		<div v-else class="ud-grid">
			<button
				v-for="u in filtered"
				:key="u.name"
				type="button"
				class="ud-card"
				:class="{ disabled: !u.enabled }"
				@click="open(u)"
			>
				<span class="ud-photo">
					<img v-if="u.user_image" :src="u.user_image" alt="" loading="lazy" />
					<span v-else>{{ initials(u.full_name) }}</span>
				</span>
				<span class="min-w-0 flex-1">
					<span class="ud-name block truncate text-base font-medium text-ink-gray-9">
						{{ u.full_name }}
					</span>
					<span class="block truncate text-sm text-ink-gray-6">{{ u.email }}</span>
					<span class="ud-added block truncate">Added {{ formatDay(u.created) }}</span>
				</span>
				<Badge
					class="ud-flag"
					variant="subtle"
					:theme="u.enabled ? 'green' : 'gray'"
					:label="u.enabled ? 'Active' : 'Disabled'"
				/>
			</button>
		</div>

		<NewUserDialog
			v-if="dialogMounted"
			v-model="showNewUser"
			@created="onCreated"
			@full-form="openFullForm"
		/>
	</AppLayout>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted, ref, shallowRef } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Badge, Button, Combobox, ErrorMessage, FormControl, Popover, TextInput } from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import PageHeader from "@/components/PageHeader.vue";
import FilterEditor from "@/components/FilterEditor.vue";
import LucideIcon from "@/components/LucideIcon.vue";
import Skeleton from "@/components/Skeleton.vue";
import { useFormFields, useMeta } from "@/data/useMeta";
import { pageTitle } from "@/data/pageTitle";
import { fetchV2 } from "@/composables/useApiV2";

const NewUserDialog = defineAsyncComponent(() => import("@/components/users/NewUserDialog.vue"));

defineProps({ doctype: { type: String, default: "User" } });

const GROUP_LABELS = {
	"Creche Partners": "Partners",
	"Creche Budget": "Budgets",
	State: "States",
	District: "Districts",
	Block: "Blocks",
};

const route = useRoute();
const router = useRouter();
pageTitle.value = "Users";

const users = shallowRef(null);
const loading = ref(false);
const error = ref("");

// Filter popover: User fields from the doctype meta, filters as
// {fieldname: value | [operator, value]}; a change reloads the list.
const userFields = useFormFields(useMeta("User"));
const fieldFilters = ref({});
const showFilterPopover = ref(false);
const fieldFilterCount = computed(() => Object.keys(fieldFilters.value).length);
function applyFieldFilters(filters) {
	fieldFilters.value = filters || {};
	showFilterPopover.value = false;
	load();
}

// Only the latest request may write the list (filters can change while an
// earlier load is still in flight).
let loadSeq = 0;
async function load() {
	const seq = ++loadSeq;
	loading.value = true;
	error.value = "";
	try {
		const list = await fetchV2("creche_reports.api.users_directory.get_users_directory", {
			filters: fieldFilterCount.value ? fieldFilters.value : undefined,
		});
		if (seq !== loadSeq) return;
		users.value = list || [];
	} catch (e) {
		if (seq !== loadSeq) return;
		error.value = e?.message || "Could not load users.";
		if (!users.value) users.value = [];
	} finally {
		if (seq === loadSeq) loading.value = false;
	}
}
onMounted(load);

// ── Filters ──
const search = ref("");
const nameFilter = ref("");
const emailFilter = ref("");
const roleFilter = ref("");

const roleOptions = computed(() => {
	const roles = new Set();
	for (const u of users.value || []) u.roles.forEach((r) => roles.add(r));
	return [
		{ label: "All roles", value: "" },
		...[...roles].sort().map((r) => ({ label: r, value: r })),
	];
});

// Search everything: name, email, roles, status, user type and the
// partners / budgets / places the user can see. Every word typed must match.
const searchIndex = new WeakMap();
function searchText(u) {
	let text = searchIndex.get(u);
	if (text === undefined) {
		text = [
			u.full_name,
			u.email,
			u.user_type,
			u.enabled ? "active" : "disabled",
			accessText(u),
			...u.roles,
			...u.access.groups.flatMap((g) => g.items.flatMap((i) => [i.name, i.label])),
		]
			.join(" ")
			.toLowerCase();
		searchIndex.set(u, text);
	}
	return text;
}

const emailOptions = computed(() => [
	{ label: "All emails", value: "" },
	...(users.value || [])
		.map((u) => ({ label: u.email, value: u.name }))
		.sort((a, b) => a.label.localeCompare(b.label)),
]);

const filtered = computed(() => {
	const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
	const name = nameFilter.value.trim().toLowerCase();
	return (users.value || []).filter(
		(u) =>
			(!roleFilter.value || u.roles.includes(roleFilter.value)) &&
			(!name || u.full_name.toLowerCase().includes(name)) &&
			(!emailFilter.value || u.name === emailFilter.value) &&
			words.every((w) => searchText(u).includes(w))
	);
});

const isFiltered = computed(
	() =>
		!!(
			search.value ||
			nameFilter.value ||
			emailFilter.value ||
			roleFilter.value ||
			fieldFilterCount.value
		)
);
function clearFilters() {
	search.value = "";
	if (fieldFilterCount.value) applyFieldFilters({});
	nameFilter.value = "";
	emailFilter.value = "";
	roleFilter.value = "";
}

// ── Text helpers ──
function plural(n, word) {
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}
function accessText(u) {
	if (u.access.all) return "All data";
	if (!u.access.count) return "No access";
	return u.access.groups
		.map((g) => plural(g.items.length, GROUP_LABELS[g.doctype].slice(0, -1).toLowerCase()))
		.join(" · ");
}
function parseDate(s) {
	return new Date(String(s).replace(" ", "T"));
}
function formatDay(s) {
	if (!s) return "";
	return parseDate(s).toLocaleDateString(undefined, {
		day: "numeric",
		month: "long",
		year: "numeric",
	});
}
function initials(name) {
	const parts = String(name || "")
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	return (
		((parts[0]?.[0] || "") + (parts.length > 1 ? parts.at(-1)[0] : "")).toUpperCase() || "?"
	);
}

// A card opens the user's own page (pages/UserProfile.vue, /user/<name>).
function open(u) {
	router.push({
		name: "DoctypeForm",
		params: { doctypeRoute: route.params.doctypeRoute, name: u.name },
	});
}

// ── Navigation ──
// Add user: the quick form (loaded the first time it opens); "Edit full
// form" in it goes on to the generic User form.
const showNewUser = ref(false);
const dialogMounted = ref(false);
function addUser() {
	dialogMounted.value = true;
	showNewUser.value = true;
}
function onCreated(user) {
	open(user);
}
function openFullForm() {
	router.push({ name: "DoctypeNew", params: { doctypeRoute: route.params.doctypeRoute } });
}
</script>

<style scoped>
/* Neutral surfaces only (colour only to tell neighbours apart). Motion is
transform/opacity. */
/* Stretch the Combobox to its column. Only widths: making the trigger
display:block broke its flex row and lifted the chevron off-centre. */
.ud-link :deep(> div) {
	display: block;
	width: 100%;
}
.ud-link :deep([data-slot="trigger"]) {
	width: 100%;
}
.ud-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
	gap: 12px;
}
.ud-card {
	display: flex;
	min-width: 0;
	align-items: center;
	gap: 12px;
	border: 1px solid var(--outline-gray-1, #ededed);
	border-radius: 10px;
	background: var(--surface-white, #fff);
	padding: 12px;
	text-align: left;
	transition: background-color 120ms ease, border-color 120ms ease, transform 100ms ease-out;
}
/* Feedback on press, not on release */
.ud-card:active {
	transform: scale(0.985);
}
.ud-card:focus-visible {
	outline: 2px solid var(--outline-gray-4, #a5a5a5);
	outline-offset: 2px;
}
.ud-flag {
	align-self: flex-start;
	flex-shrink: 0;
}
.ud-added {
	margin-top: 2px;
	font-size: 12px;
	color: var(--ink-gray-5, #7c7c7c);
}
/* Filter bar: one height and width for every control, search a bit wider */
.ud-ctl {
	width: 12rem;
	min-width: 0;
}
.ud-ctl-wide {
	width: 16rem;
}
.ud-card:hover {
	border-color: var(--outline-gray-2, #e2e2e2);
	background: var(--surface-gray-1, #f8f8f8);
}
.ud-card.disabled .ud-photo,
.ud-card.disabled .ud-name {
	opacity: 0.55;
}
.ud-photo {
	display: flex;
	width: 56px;
	height: 56px;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	overflow: hidden;
	border-radius: 8px;
	background: var(--surface-gray-2, #f3f3f3);
	font-size: 20px;
	font-weight: 500;
	color: var(--ink-gray-6, #5c5c5c);
}
.ud-photo img {
	width: 100%;
	height: 100%;
	object-fit: cover;
}

/* Phones: cards stack in one column, two filters to a row */
@media (max-width: 639px) {
	.ud-grid {
		grid-template-columns: 1fr;
	}
	.ud-ctl {
		width: calc(50% - 4px);
	}
	.ud-ctl-wide {
		width: 100%;
	}
}
@media (prefers-reduced-motion: reduce) {
	.ud-card:active {
		transform: none;
	}
}
</style>
