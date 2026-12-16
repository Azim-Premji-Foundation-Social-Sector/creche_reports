<template>
	<!-- The signed-in user, at the right end of TopNavbar. Opens one menu:
  account (profile, password), the app (Desk, reload) and Log out; Help Desk
  and Notifications are at the top of the sidebar. Profile and password use Frappe's own pages:
  the user's Desk record and /update-password (asks for the current one). -->
	<Dropdown :options="options" placement="right" :offset="6">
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

// Same tab by default; a new tab (no opener) for external sites.
function goTo(url, target = "_self") {
	if (target === "_self") window.location.href = url;
	else window.open(url, target, "noopener,noreferrer");
}

const options = computed(() => [
	{
		// The first group's label names the account the menu belongs to.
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
</style>
