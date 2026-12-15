<template>
	<!-- A full breadcrumb trail, derived fresh on every render from the
  current route + pageTitle.value - NOT a value computed once and cached,
  which is exactly the bug that got the old hand-built Breadcrumbs.vue
  deleted earlier (it kept showing the previous page's crumb right after
  navigating). breadcrumbItems below is a computed() reading route.name/
  route.params/pageTitle.value directly, same reactivity source the old
  plain `title` computed already used - just reshaped into a crumb array. See
  pageTitle.value reset in router.js's beforeEach, which is what keeps this
  from going stale across navigation. -->
	<div
		class="flex h-[3.25rem] flex-shrink-0 items-center justify-between gap-3 border-b border-outline-gray-1 bg-surface-white px-5"
	>
		<Breadcrumbs class="app-breadcrumbs min-w-0" :items="breadcrumbItems" />
		<div class="flex flex-shrink-0 items-center gap-2">
			<!-- Opens Flow's own chat panel; only shown when Frappe loaded Flow's
      launcher for this user (see data/flow.js). Ctrl/Cmd+I toggles it too. -->
			<Button
				v-if="flowAvailable"
				variant="subtle"
				size="sm"
				tooltip="Flow · Ctrl+I"
				aria-label="Open Flow"
				@click="openFlow"
			>
				<template #prefix>
					<LucideIcon name="sparkles" class="h-4 w-4" />
				</template>
				Flow
			</Button>
			<Button
				variant="ghost"
				:icon="theme === 'dark' ? 'lucide-moon' : 'lucide-sun'"
				:tooltip="
					theme === 'dark'
						? 'Dark theme - switch to light'
						: 'Light theme - switch to dark'
				"
				aria-label="Switch theme"
				class="flex-shrink-0"
				@click="theme = theme === 'dark' ? 'light' : 'dark'"
			/>
		</div>
	</div>
</template>

<style>
/* frappe-ui's own Breadcrumbs.vue hardcodes text-lg on every crumb with no
size prop to override - text-lg/xl/2xl were deliberately left out of
index.css's app-wide 0.8125rem shrink (kept for genuine page titles), but
once everything ELSE in the app shrank to match the sidebar's compact
scale, the breadcrumb trail at the very top of every page stood out as
now-disproportionately large next to it. Scoped to .app-breadcrumbs (this
component's own usage only) rather than widening the global .text-lg
exclusion, so an intentional, still-bigger page heading elsewhere in the
app isn't accidentally shrunk too. Plain unscoped <style>, not scoped +
:deep() - matches AppSidebar.vue's own documented workaround for a Vue/
Vite minifier bug that drops that exact combination from some production
builds. */
.app-breadcrumbs a,
.app-breadcrumbs button {
	font-size: 0.8125rem;
}
</style>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Breadcrumbs, Button } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import { flowAvailable, openFlow } from "@/data/flow";
import { currentTheme } from "@/data/theme";
import { pageTitle } from "@/data/pageTitle";

const route = useRoute();

const theme = computed({
	get: () => currentTheme.value,
	set: (v) => (currentTheme.value = v),
});

// Static label per named route, for anything that doesn't set pageTitle
// itself (DoctypeList/DoctypeForm set it dynamically once their record/
// doctype metadata loads - see data/pageTitle.js) - mirrors MobileShell.vue's
// own ROUTE_LABELS map so desktop and mobile always agree on a page's title.
const ROUTE_LABELS = {
	Dashboard: "Dashboard",
	BudgetUtilisationReport: "Budget Utilisation Report",
	BudgetImportTemplate: "Budget Import Template",
	UtilisationImportTemplate: "Utilisation Import Template",
};
const title = computed(() => pageTitle.value || ROUTE_LABELS[route.name] || route.name || "");

// Breadcrumb trail per route - always derived fresh from route.name/
// route.params/pageTitle.value (a computed, never a value set once and left
// stale - see the template's own comment above for why that matters here).
// Dashboard is the landing page, so it gets no trail at all (just its own
// title, same as every other route's final crumb).
const breadcrumbItems = computed(() => {
	// Already resolved by router.js's beforeEach guard before this route ever
	// renders - reading it here instead of re-deriving from the routable-
	// doctypes map avoids a second lookup for a value already settled.
	const doctype = route.meta.resolvedDoctype || null;

	if (route.name === "Dashboard") {
		return [{ label: "Dashboard" }];
	}

	if (route.name === "DoctypeList") {
		return [
			{ label: "Dashboard", route: { name: "Dashboard" } },
			{ label: doctype || route.params.doctypeRoute },
		];
	}

	if (route.name === "DoctypeForm" || route.name === "DoctypeNew") {
		return [
			{ label: "Dashboard", route: { name: "Dashboard" } },
			{
				label: doctype || route.params.doctypeRoute,
				route: {
					name: "DoctypeList",
					params: { doctypeRoute: route.params.doctypeRoute },
				},
			},
			{
				label:
					pageTitle.value || (route.name === "DoctypeNew" ? "New" : route.params.name),
			},
		];
	}

	// BudgetUtilisationReport / BudgetImportTemplate / UtilisationImportTemplate
	// and anything else named - one level under Dashboard, using the same
	// title this navbar already shows as that page's own label.
	return [{ label: "Dashboard", route: { name: "Dashboard" } }, { label: title.value }];
});
</script>
