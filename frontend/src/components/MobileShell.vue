<template>
	<div class="fixed inset-0 flex flex-col bg-surface-gray-1 pt-[env(safe-area-inset-top)]">
		<!-- No in-app Back button: on a phone the system's own back button/
    gesture does that (and closes overlays first, see useBackButtonClose).
    44px touch targets (Apple's minimum) for the icon buttons. -->
		<div
			class="flex flex-shrink-0 items-center gap-1 border-b border-outline-gray-1 bg-surface-white px-1.5 py-1"
		>
			<h1
				class="min-w-0 flex-1 truncate pl-3 text-[17px] font-semibold tracking-[-0.01em] text-ink-gray-9"
			>
				{{ pageTitle || routeLabel }}
			</h1>
			<button
				type="button"
				class="mobile-icon-btn"
				aria-label="Switch theme"
				@click="theme = theme === 'dark' ? 'light' : 'dark'"
			>
				<LucideIcon :name="theme === 'dark' ? 'moon' : 'sun'" class="h-5 w-5" />
			</button>
		</div>

		<!-- Bottom padding clears the floating tab bar (56px pill lifted
    max(12px, home indicator inset) - see MobileNav.vue), so the last card
    can scroll fully into view. -->
		<main
			class="flex-1 overflow-y-auto px-4 py-4"
			style="padding-bottom: calc(56px + max(12px, env(safe-area-inset-bottom)) + 1.5rem)"
		>
			<slot />
		</main>

		<MobileNav />
	</div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import LucideIcon from "@/components/LucideIcon.vue";
import MobileNav from "@/components/MobileNav.vue";
import { pageTitle } from "@/data/pageTitle";
import { currentTheme } from "@/data/theme";

const route = useRoute();
const theme = computed({
	get: () => currentTheme.value,
	set: (v) => (currentTheme.value = v),
});

// DoctypeList/DoctypeForm/DoctypeNew always set pageTitle themselves, so
// this fallback only ever needs the fixed, non-doctype routes - see
// router.js's beforeEach for where pageTitle gets reset between pages.
// Otherwise the route name, split into words ("BudgetUtilisationReport" ->
// "Budget Utilisation Report").
const ROUTE_LABELS = { Dashboard: "Dashboard" };
const routeLabel = computed(
	() => ROUTE_LABELS[route.name] || String(route.name || "").replace(/([a-z])([A-Z])/g, "$1 $2")
);
</script>

<style scoped>
.mobile-icon-btn {
	display: flex;
	height: 44px;
	width: 44px;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 9999px;
	color: var(--ink-gray-7, #525252);
	-webkit-tap-highlight-color: transparent;
	transition: background-color 120ms ease-out, transform 120ms ease-out;
}
/* feedback on press, not on release */
.mobile-icon-btn:active {
	background-color: var(--surface-gray-2, #f3f3f3);
	transform: scale(0.94);
}
@media (prefers-reduced-motion: reduce) {
	.mobile-icon-btn:active {
		transform: none;
	}
}
</style>
