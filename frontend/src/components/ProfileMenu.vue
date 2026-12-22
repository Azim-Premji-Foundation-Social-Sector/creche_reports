<template>
	<!-- The signed-in user, at the right end of TopNavbar. Opens one menu:
  account (profile, password), the app (Desk, reload) and Log out; Help Desk
  and Notifications are at the top of the sidebar. Profile and password use Frappe's own pages:
  the user's Desk record and /update-password (asks for the current one). -->
	<Dropdown :options="options" placement="right" :offset="6">
		<!-- Identity card at the top of the menu: who is signed in. -->
		<template #group-label="{ group }">
			<div
				v-if="group.key === 'me'"
				class="account-header flex w-full flex-col items-center gap-1 rounded-xl px-4 pb-3.5 pt-4 text-center"
			>
				<Avatar
					:image="session.user_image"
					:label="userName"
					size="3xl"
					shape="circle"
					class="account-avatar mb-1 flex-shrink-0"
				/>
				<p class="account-name max-w-full truncate text-ink-gray-9">{{ userName }}</p>
				<p v-if="showEmail" class="max-w-full truncate text-xs text-ink-gray-5">
					{{ session.user }}
				</p>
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

// Same tab by default; a new tab (no opener) for external sites.
function goTo(url, target = "_self") {
	if (target === "_self") window.location.href = url;
	else window.open(url, target, "noopener,noreferrer");
}

const options = computed(() => [
	{
		// The first group's label names the account the menu belongs to.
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
		],
	},
	{
		group: "App",
		items: [
			{
				label: "Switch to Desk",
				icon: "lucide-layout-grid",
				onClick: () => goTo("/app"),
			},
			{
				label: "Reload page",
				icon: "lucide-refresh-cw",
				onClick: () => window.location.reload(),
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

.account-name {
	font-size: 0.8125rem;
	font-weight: 600;
	line-height: 1.25rem;
}
[data-slot="group-label"]:has(.account-header) {
	height: auto;
	padding: 0 0 0.375rem;
}
.dropdown-content:has(.account-header) {
	width: 17rem;
	border-radius: 0.875rem;
	overflow: hidden;
}
/* Soft tinted identity card with a hairline under it. */
.account-header {
	background: linear-gradient(180deg, var(--surface-blue-1, #eff6ff) 0%, transparent 100%);
	border-bottom: 1px solid var(--outline-gray-1, #ededed);
	border-radius: 0.625rem 0.625rem 0 0;
}
.account-avatar {
	box-shadow: 0 0 0 3px var(--surface-white, #fff), 0 0 0 4px var(--outline-gray-2, #e2e2e2);
}
/* Roomier rows inside this menu only. */
.dropdown-content:has(.account-header) [role="menuitem"] {
	min-height: 2.25rem;
	padding: 0 0.625rem;
	font-size: 0.8125rem;
	border-radius: 0.5rem;
}
.dropdown-content:has(.account-header) [data-slot="group"] {
	padding: 0.375rem;
}
</style>
