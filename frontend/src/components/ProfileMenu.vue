<template>
	<!-- The signed-in user, at the right end of TopNavbar. A compact menu:
  who is signed in, then account (profile, password), Desk, and Log out.
  Reload was dropped (the browser does it); Help Desk and Notifications are at
  the top of the sidebar. Profile and password use Frappe's own pages: the
  user's Desk record and /update-password (asks for the current one). -->
	<Dropdown :options="options" placement="right" :offset="6">
		<!-- Identity row at the top of the menu. Only the "me" group has a
    label; the others hide theirs (an empty label left a blank gap). -->
		<template #group-label="{ group }">
			<div v-if="group.key === 'me'" class="account-header">
				<Avatar :image="session.user_image" :label="userName" size="lg" />
				<div class="min-w-0">
					<p class="account-name truncate text-ink-gray-9">{{ userName }}</p>
					<p v-if="showEmail" class="truncate text-xs text-ink-gray-5">
						{{ session.user }}
					</p>
				</div>
			</div>
		</template>
		<template #default="{ open }">
			<button
				type="button"
				class="profile-trigger"
				:class="{ open }"
				:aria-label="`Account menu for ${userName}`"
				:title="userName"
			>
				<Avatar :image="session.user_image" :label="userName" size="md" />
			</button>
		</template>
	</Dropdown>
</template>

<script setup>
import { computed } from "vue";
import { Avatar, Dropdown } from "frappe-ui";
import { session, logoutResource } from "@/data/session";

const userName = computed(() => session.full_name || session.user || "");
// Administrator's email is its own name - show it once.
const showEmail = computed(() => !!session.user && session.user !== userName.value);

function goTo(url) {
	window.location.href = url;
}

const options = computed(() => [
	{
		key: "me",
		group: session.user || "Account",
		items: [
			{
				label: "My profile",
				icon: "lucide-user-round",
				onClick: () => goTo(`/app/user/${encodeURIComponent(session.user)}`),
			},
			{
				label: "Change password",
				icon: "lucide-key-round",
				onClick: () => goTo("/update-password"),
			},
			{
				label: "Switch to Desk",
				icon: "lucide-layout-grid",
				onClick: () => goTo("/app"),
			},
		],
	},
	{
		group: "Session",
		hideLabel: true,
		items: [
			{
				label: "Log out",
				icon: "lucide-log-out",
				theme: "red",
				onClick: () => logoutResource.submit(),
			},
		],
	},
]);
</script>

<style>
/* Plain (unscoped) - see AppSidebar.vue for why. */
.profile-trigger {
	display: flex;
	height: 2.25rem;
	align-items: center;
	width: 2.25rem;
	justify-content: center;
	border-radius: 999px;
	transition: background-color 120ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.profile-trigger:hover,
.profile-trigger.open {
	background: var(--surface-gray-2, #f3f3f3);
	transition-duration: 150ms;
}
.profile-trigger:focus-visible {
	outline: 2px solid var(--ink-gray-8, #262626);
	outline-offset: 2px;
}

.dropdown-content:has(.account-header) {
	width: 15rem;
}
[data-slot="group-label"]:has(.account-header) {
	height: auto;
	padding: 0;
}
.account-header {
	display: flex;
	align-items: center;
	gap: 0.625rem;
	width: 100%;
	padding: 0.5rem 0.5rem 0.625rem;
	margin-bottom: 0.25rem;
	border-bottom: 1px solid var(--outline-gray-1, #ededed);
	text-align: left;
}
.account-name {
	font-size: 0.8125rem;
	font-weight: 600;
	line-height: 1.25rem;
}
/* Log out: red text, only a light red wash on hover (red-3 was loud). */
.dropdown-content:has(.account-header) [role="menuitem"][data-highlighted].text-ink-red-3,
.dropdown-content:has(.account-header) [role="menuitem"][data-highlighted]:has(.text-ink-red-3) {
	background: var(--surface-red-1, #fff5f5);
}
</style>
