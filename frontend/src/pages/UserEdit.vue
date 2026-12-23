<!--
  Admin > Users > <user> > Edit: the User edit page, same look as the user's
  page (UserProfile.vue - user's request), in place of the generic form.
  DoctypeFormSwitch.vue shows it at /user/<name>/edit.

  api/users_directory.get_user_edit gives the values and the choices;
  save_user writes only the fields shown here (System Manager only, both).
  Everything else on the User doctype (module access, email settings, ...)
  stays in Desk - "Open in Desk" in the rail.

  Layout: a header (photo, name, Cancel / Save), then the main column
  (Personal details, Roles) beside a rail (Account, Preferences, Password,
  More settings); one column below lg. Ctrl/Cmd+S saves; leaving with
  unsaved changes asks first.
-->
<template>
	<AppLayout>
		<ErrorMessage v-if="loadError" :message="loadError" class="mb-4" />

		<div v-if="!data && !loadError" aria-busy="true">
			<div class="ue-head">
				<Skeleton width="4.5rem" height="4.5rem" />
				<div class="flex-1 space-y-2">
					<Skeleton width="14rem" height="1.25rem" />
					<Skeleton width="18rem" height="0.85rem" />
				</div>
			</div>
			<div class="ue-body">
				<Skeleton width="100%" height="22rem" />
				<Skeleton width="100%" height="22rem" />
			</div>
		</div>

		<form v-else-if="data" novalidate @submit.prevent="save">
			<!-- Header -->
			<header class="ue-head">
				<span class="ue-photo" :class="{ off: !form.enabled }">
					<img v-if="data.user_image" :src="data.user_image" alt="" />
					<span v-else aria-hidden="true">{{ initials(liveName) }}</span>
				</span>
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-2">
						<h1 class="type-page-title truncate">{{ liveName }}</h1>
						<Badge
							v-if="isDirty"
							variant="subtle"
							theme="orange"
							label="Unsaved changes"
						/>
					</div>
					<p class="mt-1 truncate text-base text-ink-gray-5">Editing {{ data.email }}</p>
				</div>
				<div class="ue-actions">
					<Button type="button" @click="cancel">Cancel</Button>
					<Button
						type="submit"
						variant="solid"
						:loading="saving"
						:disabled="!isDirty"
						tooltip="Save (Ctrl+S)"
					>
						<template #prefix><LucideIcon name="check" class="h-4 w-4" /></template>
						Save changes
					</Button>
				</div>
			</header>

			<ErrorMessage v-if="saveError" :message="saveError" class="mb-4" />

			<div class="ue-body">
				<!-- Main column -->
				<div class="min-w-0 space-y-5">
					<section class="ue-card" aria-labelledby="ue-personal">
						<div class="ue-card-head">
							<div>
								<h2 id="ue-personal" class="type-section-title">
									Personal details
								</h2>
								<p class="text-sm text-ink-gray-5">
									How the user shows up in the app
								</p>
							</div>
						</div>
						<div class="ue-grid">
							<div>
								<FormControl
									v-model="form.first_name"
									label="First name *"
									type="text"
									autocomplete="off"
									:class="{ 'ue-invalid': errors.first_name }"
									@input="errors.first_name = ''"
								/>
								<p v-if="errors.first_name" class="ue-error">
									{{ errors.first_name }}
								</p>
							</div>
							<FormControl
								v-model="form.middle_name"
								label="Middle name"
								type="text"
							/>
							<FormControl v-model="form.last_name" label="Last name" type="text" />
							<FormControl v-model="form.username" label="Username" type="text">
								<template #prefix>
									<LucideIcon name="at-sign" class="h-4 w-4 text-ink-gray-5" />
								</template>
							</FormControl>
							<FormControl v-model="form.mobile_no" label="Mobile" type="tel">
								<template #prefix>
									<LucideIcon name="phone" class="h-4 w-4 text-ink-gray-5" />
								</template>
							</FormControl>
							<div>
								<FormControl
									:model-value="data.email"
									label="Email"
									type="email"
									disabled
								>
									<template #prefix>
										<LucideIcon name="lock" class="h-4 w-4 text-ink-gray-5" />
									</template>
								</FormControl>
								<p class="ue-hint">The sign-in ID; it cannot be changed.</p>
							</div>
						</div>
					</section>

					<section class="ue-card" aria-labelledby="ue-roles">
						<div class="ue-card-head">
							<div class="min-w-0">
								<h2 id="ue-roles" class="type-section-title">Roles</h2>
								<p class="text-sm text-ink-gray-5">
									{{
										form.role_profiles.length
											? "Set by the role profile"
											: `${form.roles.length} of ${data.options.roles.length} selected`
									}}
								</p>
							</div>
							<div class="ue-search">
								<TextInput
									v-model="roleSearch"
									type="search"
									placeholder="Search roles"
									aria-label="Search roles"
								>
									<template #prefix>
										<LucideIcon
											name="search"
											class="h-4 w-4 text-ink-gray-5"
										/>
									</template>
								</TextInput>
							</div>
						</div>

						<!-- Role profiles: a profile replaces the roles on save -->
						<div v-if="data.options.role_profiles.length" class="ue-sub">
							<p class="type-label mb-2">Role profile</p>
							<div class="flex flex-wrap gap-1.5">
								<button
									v-for="rp in data.options.role_profiles"
									:key="rp"
									type="button"
									class="ue-pill"
									:aria-pressed="form.role_profiles.includes(rp)"
									@click="toggle(form.role_profiles, rp)"
								>
									<LucideIcon
										v-if="form.role_profiles.includes(rp)"
										name="check"
										class="h-3.5 w-3.5"
									/>
									{{ rp }}
								</button>
							</div>
							<p class="ue-hint">
								{{
									form.role_profiles.length
										? "The roles below are taken from the profile when you save."
										: "Optional. Pick one to give its roles instead of choosing them by hand."
								}}
							</p>
						</div>

						<div
							v-for="g in roleGroups"
							:key="g.label"
							class="ue-sub"
							:class="{ 'ue-locked': form.role_profiles.length }"
						>
							<div class="mb-2 flex items-center justify-between gap-2">
								<p class="type-label">{{ g.label }}</p>
								<span class="text-xs text-ink-gray-5">
									{{ g.roles.filter((r) => form.roles.includes(r)).length }} /
									{{ g.roles.length }}
								</span>
							</div>
							<div class="ue-roles">
								<label
									v-for="r in g.roles"
									:key="r"
									class="ue-role"
									:class="{ on: form.roles.includes(r) }"
								>
									<input
										type="checkbox"
										class="ue-check"
										:checked="form.roles.includes(r)"
										:disabled="!!form.role_profiles.length"
										@change="toggle(form.roles, r)"
									/>
									<span class="truncate" :title="r">{{ r }}</span>
								</label>
							</div>
						</div>
						<p
							v-if="!roleGroups.length"
							class="px-4 py-6 text-center text-sm text-ink-gray-5"
						>
							No roles match "{{ roleSearch }}".
						</p>
					</section>
				</div>

				<!-- Rail -->
				<div class="min-w-0 space-y-5">
					<section class="ue-card" aria-labelledby="ue-account">
						<div class="ue-card-head">
							<h2 id="ue-account" class="type-section-title">Account</h2>
						</div>
						<div class="space-y-4 p-4">
							<Switch
								v-model="form.enabled"
								label="Enabled"
								:description="
									data.can_toggle
										? 'A disabled user cannot sign in.'
										: 'This account cannot be disabled.'
								"
								:disabled="!data.can_toggle"
								class="!p-0"
							/>
							<FormControl
								v-model="form.user_type"
								label="User type"
								type="select"
								:options="USER_TYPES"
								class="[&_[data-slot=trigger]]:w-full"
							/>
						</div>
					</section>

					<section class="ue-card" aria-labelledby="ue-prefs">
						<div class="ue-card-head">
							<h2 id="ue-prefs" class="type-section-title">Preferences</h2>
						</div>
						<div class="space-y-4 p-4">
							<FormControl
								v-model="form.language"
								label="Language"
								type="select"
								:options="languageOptions"
								class="[&_[data-slot=trigger]]:w-full"
							/>
							<div class="ue-combo">
								<span class="ue-label">Time zone</span>
								<Combobox
									open-on-focus
									open-on-click
									:options="timeZoneOptions"
									placeholder="Time zone"
									:model-value="form.time_zone"
									@update:model-value="(v) => (form.time_zone = v || '')"
								/>
							</div>
						</div>
					</section>

					<section class="ue-card" aria-labelledby="ue-password">
						<div class="ue-card-head">
							<h2 id="ue-password" class="type-section-title">Password</h2>
						</div>
						<div class="space-y-4 p-4">
							<div>
								<Password
									v-model="newPassword"
									label="New password"
									placeholder="Leave blank to keep it"
									autocomplete="new-password"
								/>
								<p class="ue-hint">
									Set only when the user cannot reset it themselves.
								</p>
							</div>
							<Switch
								v-model="form.logout_all_sessions"
								label="Sign out everywhere"
								description="On a password change, end the user's other sessions."
								class="!p-0"
							/>
						</div>
					</section>

					<section class="ue-card" aria-labelledby="ue-more">
						<div class="ue-card-head">
							<h2 id="ue-more" class="type-section-title">More settings</h2>
						</div>
						<div class="space-y-3 p-4">
							<p class="text-sm text-ink-gray-6">
								Module access, email, two-factor and other settings are in Desk.
							</p>
							<Button type="button" @click="openInDesk">
								<template #prefix>
									<LucideIcon name="external-link" class="h-4 w-4" />
								</template>
								Open in Desk
							</Button>
						</div>
					</section>
				</div>
			</div>
		</form>
	</AppLayout>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from "vue";
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router";
import {
	Badge,
	Button,
	Combobox,
	ErrorMessage,
	FormControl,
	Password,
	Switch,
	TextInput,
	toast,
} from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import LucideIcon from "@/components/LucideIcon.vue";
import Skeleton from "@/components/Skeleton.vue";
import { pageTitle } from "@/data/pageTitle";
import { fetchV2, postV2 } from "@/composables/useApiV2";

const props = defineProps({
	doctype: { type: String, default: "User" },
	name: { type: String, required: true },
});

const USER_TYPES = [
	{ label: "System User", value: "System User" },
	{ label: "Website User", value: "Website User" },
];

const route = useRoute();
const router = useRouter();

const data = shallowRef(null);
const loadError = ref("");
const form = reactive({ roles: [], role_profiles: [] });
const newPassword = ref("");
let saved = "";

function snapshot() {
	return JSON.stringify({ ...form, roles: [...form.roles].sort(), pw: newPassword.value });
}
const isDirty = computed(() => !!data.value && snapshot() !== saved);

async function load() {
	loadError.value = "";
	try {
		const d = await fetchV2("creche_reports.api.users_directory.get_user_edit", {
			user: props.name,
		});
		Object.assign(form, d.values, {
			roles: [...d.values.roles],
			role_profiles: [...d.values.role_profiles],
		});
		for (const k of [
			"middle_name",
			"last_name",
			"username",
			"mobile_no",
			"language",
			"time_zone",
		])
			form[k] = form[k] || "";
		newPassword.value = "";
		data.value = d;
		saved = snapshot();
		pageTitle.value = d.full_name;
	} catch (e) {
		loadError.value = e?.message || "Could not load this user.";
	}
}
pageTitle.value = props.name;
onMounted(load);

const liveName = computed(
	() =>
		[form.first_name, form.middle_name, form.last_name].filter((s) => s?.trim()).join(" ") ||
		data.value?.full_name ||
		props.name
);

function initials(name) {
	const parts = String(name || "")
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	return (
		((parts[0]?.[0] || "") + (parts.length > 1 ? parts.at(-1)[0] : "")).toUpperCase() || "?"
	);
}
function toggle(list, value) {
	const i = list.indexOf(value);
	if (i === -1) list.push(value);
	else list.splice(i, 1);
}

// ── Choices ──
const languageOptions = computed(() => [
	{ label: "Default", value: "" },
	...data.value.options.languages.map((l) => ({
		label: l.language_name || l.name,
		value: l.name,
	})),
]);
const timeZoneOptions = computed(() =>
	data.value.options.time_zones.map((t) => ({ label: t, value: t }))
);

// Roles in two groups: the ones this app is about (admin and Creche roles,
// listed first by the server), then the rest. The search filters both.
const roleSearch = ref("");
const roleGroups = computed(() => {
	const q = roleSearch.value.trim().toLowerCase();
	const roles = data.value.options.roles.filter((r) => !q || r.toLowerCase().includes(q));
	const app = roles.filter((r) => r === "System Manager" || r.includes("Creche"));
	const other = roles.filter((r) => !app.includes(r));
	return [
		{ label: "Creche Finance", roles: app },
		{ label: "Other roles", roles: other },
	].filter((g) => g.roles.length);
});

// ── Save ──
const saving = ref(false);
const saveError = ref("");
const errors = reactive({ first_name: "" });
async function save() {
	if (!isDirty.value || saving.value) return;
	saveError.value = "";
	if (!form.first_name?.trim()) {
		errors.first_name = "First name is required.";
		return;
	}
	saving.value = true;
	try {
		await postV2("creche_reports.api.users_directory.save_user", {
			user: props.name,
			values: { ...form },
			new_password: newPassword.value || undefined,
		});
		saved = snapshot();
		toast.success("Saved");
		goToProfile();
	} catch (e) {
		saveError.value = e?.message || "Could not save the user.";
	} finally {
		saving.value = false;
	}
}

// ── Leaving ──
function goToProfile() {
	router.push({
		name: "DoctypeForm",
		params: { doctypeRoute: route.params.doctypeRoute, name: props.name },
	});
}
function cancel() {
	goToProfile();
}
function openInDesk() {
	window.open(`/app/user/${encodeURIComponent(props.name)}`, "_blank", "noopener");
}
onBeforeRouteLeave(() => {
	if (isDirty.value && !window.confirm("Leave without saving your changes?")) return false;
});
function onBeforeUnload(e) {
	if (!isDirty.value) return;
	e.preventDefault();
	e.returnValue = "";
}
function onKey(e) {
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
		e.preventDefault();
		save();
	}
}
onMounted(() => {
	window.addEventListener("beforeunload", onBeforeUnload);
	window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
	window.removeEventListener("beforeunload", onBeforeUnload);
	window.removeEventListener("keydown", onKey);
});
</script>

<style scoped>
/* Same cards and header as UserProfile.vue. */
.ue-head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 16px;
	margin-bottom: 20px;
}
.ue-photo {
	display: flex;
	width: 72px;
	height: 72px;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	overflow: hidden;
	border-radius: 12px;
	background: var(--surface-gray-2, #f3f3f3);
	font-size: 26px;
	font-weight: 500;
	color: var(--ink-gray-6, #5c5c5c);
	transition: opacity 150ms ease;
}
.ue-photo.off {
	opacity: 0.55;
}
.ue-photo img {
	width: 100%;
	height: 100%;
	object-fit: cover;
}
.ue-actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}
.ue-body {
	display: grid;
	grid-template-columns: minmax(0, 1fr) 22rem;
	align-items: start;
	gap: 20px;
}
.ue-card {
	overflow: hidden;
	border: 1px solid var(--outline-gray-2, #e2e2e2);
	border-radius: 10px;
	background: var(--surface-white, #fff);
}
.ue-card-head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	border-bottom: 1px solid var(--outline-gray-1, #ededed);
	padding: 12px 16px;
}
.ue-grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 16px;
	padding: 16px;
}
.ue-hint {
	margin-top: 6px;
	font-size: 12px;
	color: var(--ink-gray-5, #7c7c7c);
}
.ue-error {
	margin-top: 6px;
	font-size: 12px;
	color: var(--ink-red-4, #cc2929);
}
.ue-invalid :deep(input) {
	box-shadow: 0 0 0 1px var(--ink-red-3, #e03636);
}
.ue-label {
	display: block;
	margin-bottom: 6px;
	font-size: 12px;
	color: var(--ink-gray-5, #7c7c7c);
}
.ue-combo :deep(> div),
.ue-combo :deep([data-slot="trigger"]) {
	width: 100%;
}
.ue-search {
	width: 14rem;
	max-width: 100%;
}

.ue-sub {
	border-top: 1px solid var(--outline-gray-1, #ededed);
	padding: 14px 16px;
}
.ue-card-head + .ue-sub {
	border-top: 0;
}
.ue-locked .ue-roles {
	opacity: 0.55;
}
.ue-pill {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	border: 1px solid var(--outline-gray-2, #e2e2e2);
	border-radius: 999px;
	padding: 3px 10px;
	font-size: 12px;
	line-height: 18px;
	color: var(--ink-gray-7, #525252);
	transition: background-color 120ms ease, border-color 120ms ease, transform 100ms ease-out;
}
.ue-pill:hover {
	background: var(--surface-gray-1, #f8f8f8);
}
.ue-pill:active {
	transform: scale(0.97);
}
.ue-pill[aria-pressed="true"] {
	border-color: var(--ink-gray-9, #171717);
	background: var(--surface-gray-7, #171717);
	color: var(--ink-white, #fff);
}
.ue-roles {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
	gap: 6px;
}
.ue-role {
	display: flex;
	min-width: 0;
	cursor: pointer;
	align-items: center;
	gap: 8px;
	border: 1px solid var(--outline-gray-1, #ededed);
	border-radius: 8px;
	padding: 7px 10px;
	font-size: 13px;
	color: var(--ink-gray-7, #525252);
	transition: background-color 120ms ease, border-color 120ms ease;
}
.ue-role:hover {
	background: var(--surface-gray-1, #f8f8f8);
}
.ue-role.on {
	border-color: var(--outline-gray-3, #c7c7c7);
	background: var(--surface-gray-2, #f3f3f3);
	color: var(--ink-gray-9, #171717);
}
.ue-locked .ue-role {
	cursor: default;
}
.ue-check {
	width: 14px;
	height: 14px;
	flex-shrink: 0;
	border-radius: 4px;
	accent-color: var(--ink-gray-9, #171717);
}

@media (max-width: 1023px) {
	.ue-body {
		grid-template-columns: minmax(0, 1fr);
	}
}
@media (max-width: 639px) {
	.ue-photo {
		width: 56px;
		height: 56px;
		font-size: 20px;
	}
	.ue-actions {
		width: 100%;
	}
	.ue-actions > :deep(*) {
		flex: 1 1 auto;
	}
	.ue-grid {
		grid-template-columns: minmax(0, 1fr);
	}
	.ue-search {
		width: 100%;
	}
	.ue-role {
		min-height: 44px;
	}
}
@media (prefers-reduced-motion: reduce) {
	.ue-pill:active {
		transform: none;
	}
}
</style>
