<!--
  Admin > Users > <user>: one user's page (the directory's old side panel,
  as a full page - user's request). DoctypeFormSwitch.vue shows it at
  /user/<name>; "Edit user" goes on to the generic form at /user/<name>/edit.

  One call, api/users_directory.get_user_profile (System Manager only):
  the directory row (roles, status, creche data access) plus the account
  details and the last sign-ins.

  Layout: a header (photo, name, status, actions), a strip of four facts in
  one card, then the main column (Data access, Roles) beside a rail (Account,
  Recent sign-ins); one column on phones.
-->
<template>
	<AppLayout>
		<ErrorMessage v-if="error" :message="error" class="mb-4" />

		<!-- Loading: the page's shape, nothing above content (no layout shift) -->
		<div v-if="!u && !error" aria-busy="true">
			<div class="up-head">
				<Skeleton width="4.5rem" height="4.5rem" />
				<div class="flex-1 space-y-2">
					<Skeleton width="14rem" height="1.25rem" />
					<Skeleton width="18rem" height="0.85rem" />
				</div>
			</div>
			<Skeleton width="100%" height="5rem" class="mb-5" />
			<div class="up-body">
				<Skeleton width="100%" height="16rem" />
				<Skeleton width="100%" height="16rem" />
			</div>
		</div>

		<template v-else-if="u">
			<!-- Header -->
			<header class="up-head">
				<span class="up-photo" :class="{ off: !u.enabled }">
					<img v-if="u.user_image" :src="u.user_image" alt="" />
					<span v-else aria-hidden="true">{{ initials(u.full_name) }}</span>
				</span>
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-2">
						<h1 class="type-page-title truncate">{{ u.full_name }}</h1>
						<Badge
							variant="subtle"
							:theme="u.enabled ? 'green' : 'gray'"
							:label="u.enabled ? 'Active' : 'Disabled'"
						/>
					</div>
					<p class="mt-1 flex flex-wrap items-center gap-x-2 text-base text-ink-gray-5">
						<span class="truncate">{{ u.email }}</span>
						<span aria-hidden="true">·</span>
						<span>{{ u.user_type }}</span>
						<span aria-hidden="true">·</span>
						<span>Added {{ formatDay(u.created) }}</span>
					</p>
				</div>
				<div class="up-actions">
					<Button label="Reload" tooltip="Reload" :loading="loading" @click="load">
						<LucideIcon name="refresh-cw" class="h-4 w-4" />
					</Button>
					<Button @click="openInDesk">
						<template #prefix>
							<LucideIcon name="external-link" class="h-4 w-4" />
						</template>
						Desk
					</Button>
					<Button
						v-if="u.can_toggle"
						:theme="u.enabled ? 'red' : 'gray'"
						:loading="toggling && !confirmingDisable"
						@click="u.enabled ? askDisable() : setEnabled(true)"
					>
						<template #prefix>
							<LucideIcon
								:name="u.enabled ? 'user-x' : 'user-check'"
								class="h-4 w-4"
							/>
						</template>
						{{ u.enabled ? "Disable" : "Enable" }}
					</Button>
					<Button variant="solid" @click="editUser">
						<template #prefix><LucideIcon name="pencil" class="h-4 w-4" /></template>
						Edit user
					</Button>
				</div>
			</header>

			<ErrorMessage
				v-if="toggleError && !confirmingDisable"
				:message="toggleError"
				class="mb-4"
			/>

			<!-- Facts strip: one card split into cells -->
			<dl class="up-strip">
				<div v-for="f in facts" :key="f.label" class="up-cell">
					<dt class="type-label">{{ f.label }}</dt>
					<dd class="up-cell-value" :title="f.title || f.value">{{ f.value }}</dd>
					<dd class="up-cell-sub">{{ f.sub }}</dd>
				</div>
			</dl>

			<div class="up-body">
				<!-- Main column -->
				<div class="min-w-0 space-y-5">
					<section class="up-card" aria-labelledby="up-access">
						<div class="up-card-head">
							<div class="min-w-0">
								<h2 id="up-access" class="type-section-title">Data access</h2>
								<p class="text-sm text-ink-gray-5">{{ accessText }}</p>
							</div>
							<div v-if="!u.access.all" class="flex flex-wrap gap-2">
								<Button v-if="u.access.count" @click="openAccess">
									<template #prefix>
										<LucideIcon name="user-check" class="h-4 w-4" />
									</template>
									User Permissions
								</Button>
								<Button @click="newAccess">
									<template #prefix>
										<LucideIcon name="plus" class="h-4 w-4" />
									</template>
									Give access
								</Button>
							</div>
						</div>

						<div v-if="u.access.all" class="up-empty">
							<LucideIcon name="shield-check" class="h-5 w-5 text-ink-gray-5" />
							<p>
								<span class="font-medium text-ink-gray-8">All data.</span>
								Their role sees every partner and budget.
							</p>
						</div>
						<div v-else-if="!u.access.count" class="up-empty">
							<LucideIcon name="shield-off" class="h-5 w-5 text-ink-gray-5" />
							<p>
								<span class="font-medium text-ink-gray-8">No data yet.</span>
								Dashboards and reports show nothing until access is given.
							</p>
						</div>
						<div v-else class="up-groups">
							<div v-for="g in u.access.groups" :key="g.doctype" class="up-group">
								<h3 class="up-group-head">
									<span>{{ GROUP_LABELS[g.doctype] }}</span>
									<span class="up-count">{{ g.items.length }}</span>
								</h3>
								<ul>
									<li v-for="item in g.items" :key="item.name" class="up-row">
										<span class="min-w-0 truncate text-ink-gray-8">
											{{ item.label }}
										</span>
										<span
											v-if="item.label !== item.name"
											class="shrink-0 text-ink-gray-5"
											>{{ item.name }}</span
										>
									</li>
								</ul>
							</div>
						</div>
					</section>

					<section class="up-card" aria-labelledby="up-roles">
						<div class="up-card-head">
							<div class="min-w-0">
								<h2 id="up-roles" class="type-section-title">Roles</h2>
								<p class="text-sm text-ink-gray-5">
									{{
										u.role_profiles.length
											? `From role profile ${u.role_profiles.join(", ")}`
											: plural(u.roles.length, "role")
									}}
								</p>
							</div>
						</div>
						<div class="p-4">
							<div v-if="u.roles.length" class="flex flex-wrap gap-1.5">
								<span v-for="r in u.roles" :key="r" class="up-chip">{{ r }}</span>
							</div>
							<p v-else class="text-base text-ink-gray-5">No roles assigned.</p>
						</div>
					</section>
				</div>

				<!-- Rail -->
				<div class="min-w-0 space-y-5">
					<section class="up-card" aria-labelledby="up-account">
						<div class="up-card-head">
							<h2 id="up-account" class="type-section-title">Account</h2>
						</div>
						<dl class="up-facts">
							<template v-for="f in account" :key="f.label">
								<dt>{{ f.label }}</dt>
								<dd :class="{ 'text-ink-gray-4': !f.value }">
									{{ f.value || "—" }}
								</dd>
							</template>
						</dl>
					</section>

					<section class="up-card" aria-labelledby="up-logins">
						<div class="up-card-head">
							<h2 id="up-logins" class="type-section-title">Recent sign-ins</h2>
						</div>
						<ol v-if="u.logins.length" class="up-logins">
							<li v-for="(l, i) in u.logins" :key="i">
								<span
									class="up-dot"
									:class="{ bad: l.status !== 'Success' }"
									aria-hidden="true"
								/>
								<span class="min-w-0 flex-1">
									<span class="block text-ink-gray-8">{{
										formatDate(l.creation)
									}}</span>
									<span class="block text-sm text-ink-gray-5">
										{{ l.status === "Success" ? "Signed in" : "Failed" }}
										<template v-if="l.ip_address">
											· {{ l.ip_address }}</template
										>
									</span>
								</span>
							</li>
						</ol>
						<p v-else class="p-4 text-base text-ink-gray-5">No sign-ins recorded.</p>
					</section>
				</div>
			</div>
		</template>

		<Dialog
			v-if="u"
			v-model="confirmingDisable"
			:options="{ title: `Disable ${u.full_name}?`, size: 'md' }"
		>
			<template #body-content>
				<p class="text-base text-ink-gray-7">
					They will not be able to sign in. Their roles and data access are kept, so you
					can enable them again.
				</p>
				<ErrorMessage v-if="toggleError" :message="toggleError" class="mt-3" />
			</template>
			<template #actions>
				<div class="flex justify-end gap-2">
					<Button @click="confirmingDisable = false">Cancel</Button>
					<Button
						variant="solid"
						theme="red"
						:loading="toggling"
						@click="setEnabled(false)"
					>
						<template #prefix><LucideIcon name="user-x" class="h-4 w-4" /></template>
						Disable user
					</Button>
				</div>
			</template>
		</Dialog>
	</AppLayout>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Badge, Button, Dialog, ErrorMessage, toast } from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import LucideIcon from "@/components/LucideIcon.vue";
import Skeleton from "@/components/Skeleton.vue";
import { pageTitle } from "@/data/pageTitle";
import { routeSlugForDoctype } from "@/data/doctypeRoutes";
import { fetchV2, postV2 } from "@/composables/useApiV2";

const props = defineProps({
	doctype: { type: String, default: "User" },
	name: { type: String, required: true },
});

const GROUP_LABELS = {
	"Creche Partners": "Partners",
	"Creche Budget": "Budgets",
	State: "States",
	District: "Districts",
	Block: "Blocks",
};

const route = useRoute();
const router = useRouter();

const u = shallowRef(null);
const loading = ref(false);
const error = ref("");

async function load() {
	loading.value = true;
	error.value = "";
	try {
		u.value = await fetchV2("creche_reports.api.users_directory.get_user_profile", {
			user: props.name,
		});
		pageTitle.value = u.value.full_name;
	} catch (e) {
		error.value = e?.message || "Could not load this user.";
	} finally {
		loading.value = false;
	}
}
pageTitle.value = props.name;
onMounted(load);

// ── Text ──
function plural(n, word) {
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}
function parseDate(s) {
	return new Date(String(s).replace(" ", "T"));
}
function formatDay(s) {
	if (!s) return "";
	return parseDate(s).toLocaleDateString(undefined, {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}
function formatDate(s) {
	if (!s) return "Never";
	return parseDate(s).toLocaleString(undefined, {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
}
// "3 hours ago", "5 days ago", else the date
function ago(s) {
	if (!s) return "";
	const mins = Math.round((Date.now() - parseDate(s)) / 60000);
	if (mins < 1) return "Just now";
	if (mins < 60) return `${plural(mins, "minute")} ago`;
	const hours = Math.round(mins / 60);
	if (hours < 24) return `${plural(hours, "hour")} ago`;
	const days = Math.round(hours / 24);
	if (days < 60) return `${plural(days, "day")} ago`;
	return formatDay(s);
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

const accessText = computed(() => {
	const a = u.value.access;
	if (a.all) return "Every partner and budget";
	if (!a.count) return "Nothing granted";
	return a.groups
		.map((g) => plural(g.items.length, GROUP_LABELS[g.doctype].slice(0, -1).toLowerCase()))
		.join(" · ");
});

const facts = computed(() => [
	{
		label: "Data access",
		value: u.value.access.all ? "All data" : u.value.access.count ? accessText.value : "None",
		sub: u.value.access.all ? "Unrestricted role" : plural(u.value.access.count, "grant"),
	},
	{
		label: "Roles",
		value: String(u.value.roles.length),
		sub: u.value.roles[0] || "None assigned",
	},
	{
		label: "Last sign-in",
		value: u.value.last_login ? ago(u.value.last_login) : "Never",
		title: formatDate(u.value.last_login),
		sub: u.value.last_login ? formatDate(u.value.last_login) : "No sign-in yet",
	},
	{
		label: "Last active",
		value: u.value.last_active ? ago(u.value.last_active) : "Never",
		title: formatDate(u.value.last_active),
		sub: u.value.last_active ? formatDate(u.value.last_active) : "—",
	},
]);

const account = computed(() => [
	{ label: "Email", value: u.value.email },
	{ label: "Mobile", value: u.value.mobile_no },
	{ label: "User type", value: u.value.user_type },
	{ label: "Time zone", value: u.value.time_zone },
	{ label: "Language", value: u.value.language },
	{ label: "Last IP", value: u.value.last_ip },
	{ label: "Created", value: formatDate(u.value.created) },
]);

// ── Disable / Enable ──
// Offered only when the server allows it (not Administrator, Guest or
// yourself: api/users_directory.set_user_enabled refuses those too).
const confirmingDisable = ref(false);
const toggling = ref(false);
const toggleError = ref("");
function askDisable() {
	toggleError.value = "";
	confirmingDisable.value = true;
}
async function setEnabled(enabled) {
	toggling.value = true;
	toggleError.value = "";
	try {
		await postV2("creche_reports.api.users_directory.set_user_enabled", {
			user: u.value.name,
			enabled: enabled ? 1 : 0,
		});
		confirmingDisable.value = false;
		toast.success(`${u.value.full_name} ${enabled ? "enabled" : "disabled"}`);
		await load();
	} catch (e) {
		toggleError.value = e?.message || "Could not update the user.";
	} finally {
		toggling.value = false;
	}
}

// ── Navigation ──
function editUser() {
	router.push({
		name: "DoctypeEdit",
		params: { doctypeRoute: route.params.doctypeRoute, name: props.name },
	});
}
function openInDesk() {
	window.open(`/app/user/${encodeURIComponent(props.name)}`, "_blank", "noopener");
}
// The user's User Permission records: this app's list page when the sidebar
// has one (filtered to the user), else Desk's.
function openAccess() {
	const slug = routeSlugForDoctype("User Permission");
	if (slug)
		router.push({
			name: "DoctypeList",
			params: { doctypeRoute: slug },
			query: { filters: JSON.stringify({ user: props.name }) },
		});
	else
		window.open(
			`/app/user-permission?user=${encodeURIComponent(props.name)}`,
			"_blank",
			"noopener"
		);
}
function newAccess() {
	const slug = routeSlugForDoctype("User Permission");
	if (slug)
		router.push({
			name: "DoctypeNew",
			params: { doctypeRoute: slug },
			query: { user: props.name },
		});
	else window.open("/app/user-permission/new", "_blank", "noopener");
}
</script>

<style scoped>
/* Neutral surfaces; colour only for status. */
.up-head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 16px;
	margin-bottom: 20px;
}
.up-photo {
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
}
.up-photo.off {
	opacity: 0.55;
}
.up-photo img {
	width: 100%;
	height: 100%;
	object-fit: cover;
}
.up-actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}

/* One card split into cells (the Home strip's gap-px divider) */
.up-strip {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	gap: 1px;
	overflow: hidden;
	margin-bottom: 20px;
	border: 1px solid var(--outline-gray-2, #e2e2e2);
	border-radius: 10px;
	background: var(--outline-gray-2, #e2e2e2);
}
.up-cell {
	min-width: 0;
	background: var(--surface-white, #fff);
	padding: 12px 16px;
}
.up-cell-value {
	margin-top: 4px;
	overflow: hidden;
	font-size: 1.125rem;
	font-weight: 600;
	line-height: 1.4;
	white-space: nowrap;
	text-overflow: ellipsis;
	color: var(--ink-gray-9, #171717);
	font-variant-numeric: tabular-nums;
}
.up-cell-sub {
	overflow: hidden;
	font-size: 12px;
	white-space: nowrap;
	text-overflow: ellipsis;
	color: var(--ink-gray-5, #7c7c7c);
}

.up-body {
	display: grid;
	grid-template-columns: minmax(0, 1fr) 22rem;
	align-items: start;
	gap: 20px;
}
.up-card {
	overflow: hidden;
	border: 1px solid var(--outline-gray-2, #e2e2e2);
	border-radius: 10px;
	background: var(--surface-white, #fff);
}
.up-card-head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	border-bottom: 1px solid var(--outline-gray-1, #ededed);
	padding: 12px 16px;
}
.up-empty {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 20px 16px;
	font-size: 13px;
	color: var(--ink-gray-6, #5c5c5c);
}

/* Access: one column per granted kind, side by side when there is room */
.up-groups {
	display: grid;
	/* auto-fit: two kinds share the row instead of leaving empty tracks */
	grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
	gap: 1px;
	background: var(--outline-gray-1, #ededed);
}
.up-group {
	min-width: 0;
	background: var(--surface-white, #fff);
}
.up-group ul {
	max-height: 320px;
	overflow-y: auto;
}
.up-group-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	background: var(--surface-gray-1, #f8f8f8);
	padding: 6px 16px;
	font-size: 12px;
	font-weight: 500;
	color: var(--ink-gray-6, #5c5c5c);
}
.up-count {
	border-radius: 999px;
	background: var(--surface-gray-3, #ededed);
	padding: 0 7px;
	font-size: 11px;
	line-height: 18px;
	font-variant-numeric: tabular-nums;
}
.up-row {
	display: flex;
	justify-content: space-between;
	gap: 12px;
	border-top: 1px solid var(--outline-gray-1, #ededed);
	padding: 8px 16px;
	font-size: 13px;
}
.up-row:first-child {
	border-top: 0;
}

.up-chip {
	max-width: 100%;
	overflow: hidden;
	border-radius: 6px;
	background: var(--surface-gray-2, #f3f3f3);
	padding: 3px 9px;
	font-size: 12px;
	line-height: 18px;
	white-space: nowrap;
	text-overflow: ellipsis;
	color: var(--ink-gray-8, #383838);
}

.up-facts {
	display: grid;
	grid-template-columns: 6.5rem minmax(0, 1fr);
	row-gap: 10px;
	column-gap: 12px;
	padding: 14px 16px;
	font-size: 13px;
}
.up-facts dt {
	color: var(--ink-gray-5, #7c7c7c);
}
.up-facts dd {
	overflow-wrap: anywhere;
	color: var(--ink-gray-8, #383838);
}

.up-logins li {
	display: flex;
	align-items: flex-start;
	gap: 10px;
	border-top: 1px solid var(--outline-gray-1, #ededed);
	padding: 9px 16px;
	font-size: 13px;
}
.up-logins li:first-child {
	border-top: 0;
}
.up-dot {
	width: 7px;
	height: 7px;
	flex-shrink: 0;
	margin-top: 6px;
	border-radius: 999px;
	background: var(--ink-gray-9, #171717);
}
.up-dot.bad {
	background: var(--ink-red-4, #e03636);
}

@media (max-width: 1023px) {
	.up-body {
		grid-template-columns: minmax(0, 1fr);
	}
	.up-strip {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
}
/* Phones: actions take the full row under the name */
@media (max-width: 639px) {
	.up-photo {
		width: 56px;
		height: 56px;
		font-size: 20px;
	}
	.up-actions {
		width: 100%;
	}
	.up-actions > :deep(*) {
		flex: 1 1 auto;
	}
	.up-cell {
		padding: 10px 12px;
	}
	.up-cell-value {
		font-size: 15px;
	}
}
</style>
