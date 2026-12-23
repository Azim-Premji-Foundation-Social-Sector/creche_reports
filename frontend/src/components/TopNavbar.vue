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
		class="relative z-10 flex h-[3.25rem] flex-shrink-0 items-center justify-between gap-3 bg-surface-white px-5"
	>
		<!-- The bar's bottom line. Sidebar open: it starts at the sidebar's edge,
      no divider between the branding and the sidebar below it. Collapsed to
      the rail: it runs the full width, under the branding too, since the
      branding is wider than the rail (both user's requests). -->
		<span
			class="navbar-rule"
			:style="{ left: sidebarCollapsed ? '0' : `${sidebarWidth}px` }"
			aria-hidden="true"
		/>
		<div class="flex min-w-0 flex-1 items-center gap-2 self-stretch">
			<!-- Logo and app name: a plain link to the Dashboard. While the
      sidebar is open this block is exactly as wide as it, with the sidebar's
      edge line carried up through the bar, so the breadcrumbs start on the
      page content's left edge (see .brand-cell below). -->
			<div
				class="flex h-full flex-shrink-0 items-center"
				:class="{ 'brand-cell': !sidebarCollapsed }"
				:style="
					sidebarCollapsed ? undefined : { width: `calc(${sidebarWidth}px - 1.25rem)` }
				"
			>
				<RouterLink
					:to="{ name: 'Dashboard' }"
					class="flex min-w-0 flex-shrink-0 items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-surface-gray-2"
					aria-label="Dashboard"
				>
					<img
						v-if="appLogo"
						:src="appLogo"
						class="h-7 max-w-[7rem] flex-shrink-0 object-contain object-left"
						:style="logoStyle"
						alt=""
						@load="saveLogoRatio($event.target)"
					/>
					<span class="truncate text-base font-semibold text-ink-gray-8">{{
						appName
					}}</span>
				</RouterLink>
			</div>
			<!-- Breadcrumb trail. The logo is the root step (it opens the
      Dashboard); the trail starts with a house icon (also the Dashboard), then
      the module, which links to its first page; the list step links back to the list; the current page is plain
      strong text. On the Dashboard it is just the house and "Dashboard". -->
			<nav
				v-if="breadcrumbItems.length"
				class="navbar-crumbs flex min-w-0 items-center"
				:class="{ aligned: !sidebarCollapsed }"
				aria-label="Breadcrumb"
			>
				<span
					v-if="sidebarCollapsed"
					class="mr-1.5 h-5 w-px flex-shrink-0 bg-outline-gray-3"
					aria-hidden="true"
				/>
				<template v-for="(crumb, idx) in breadcrumbItems" :key="idx">
					<LucideIcon
						v-if="idx > 0"
						name="chevron-right"
						class="crumb-sep mx-0.5 h-3.5 w-3.5 flex-shrink-0"
						aria-hidden="true"
					/>
					<!-- Home: icon only, opens the Dashboard -->
					<RouterLink
						v-if="crumb.home"
						:to="crumb.route"
						class="crumb crumb-link crumb-icon flex-shrink-0"
						title="Dashboard"
						aria-label="Dashboard"
					>
						<LucideIcon name="house" class="h-4 w-4 flex-shrink-0" />
					</RouterLink>
					<!-- Ancestor: a link -->
					<RouterLink
						v-else-if="idx < breadcrumbItems.length - 1"
						:to="crumb.route"
						class="crumb crumb-link flex-shrink-0"
						:title="crumb.label"
					>
						<span class="truncate">{{ crumb.label }}</span>
					</RouterLink>
					<!-- Current page -->
					<span
						v-else
						class="crumb crumb-current"
						:title="crumb.label"
						aria-current="page"
					>
						<span class="truncate">{{ crumb.label }}</span>
					</span>
				</template>
			</nav>
		</div>
		<div class="flex flex-shrink-0 items-center gap-1.5">
			<Button
				variant="ghost"
				icon="lucide-search"
				tooltip="Search · Ctrl+K"
				aria-label="Search"
				@click="openCommandPalette"
			/>
			<!-- Opens Flow's own chat panel; only shown when Frappe loaded Flow's
      launcher for this user (see data/flow.js). Ctrl/Cmd+I toggles it too.
      A frappe-ui "subtle" control (gray fill, like the toolbar's fields) whose
      only colour is the AI sparkles icon (FlowIcon, same as the phone tab
      bar); the shortcut is only in the tooltip. Pressed look (darker fill)
      while the panel is open (flowOpen). -->
			<button
				v-if="flowAvailable"
				type="button"
				class="flow-btn"
				:class="{ 'is-open': flowOpen }"
				:title="`${flowOpen ? 'Close' : 'Ask'} Flow · ${flowShortcut}`"
				:aria-label="flowOpen ? 'Close Flow' : 'Ask Flow'"
				:aria-pressed="flowOpen"
				aria-keyshortcuts="Control+I Meta+I"
				data-flow-button
				@click="openFlow"
			>
				<FlowIcon class="flow-btn-icon" />
				<span>Ask Flow</span>
			</button>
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
			<!-- Modules, profile, Help Desk and Notifications in one panel. -->
			<ProfileMenu />
		</div>
	</div>
</template>

<style>
/* Breadcrumb trail at the app's compact chrome size. Every step that can
be clicked answers the pointer with a soft pill; the current page does not.
Plain unscoped <style> (see AppSidebar.vue for the minifier bug that rules
out scoped + :deep()), so every class is prefixed crumb-. */
.navbar-crumbs {
	font-size: 0.8125rem;
	line-height: 1.25rem;
}
/* Logo block the width of the open sidebar, its right edge continuing the
sidebar's border line. */
.navbar-rule {
	position: absolute;
	right: 0;
	bottom: 0;
	height: 1px;
	background: var(--outline-gray-1);
	pointer-events: none;
}
.brand-cell {
	border-right: 1px solid var(--outline-gray-2, #e2e2e2);
}
/* First crumb (the house icon, 0.375rem inner padding) lands on the page
content's left edge: main's 1.5rem padding, less that padding and the 0.5rem
flex gap already before it. */
.navbar-crumbs.aligned {
	margin-left: 0.625rem;
}
.navbar-crumbs .crumb {
	display: inline-flex;
	min-width: 0;
	max-width: 16rem;
	align-items: center;
	gap: 0.375rem;
	height: 1.75rem;
	padding: 0 0.5rem;
	border-radius: 0.375rem;
}
.navbar-crumbs .crumb-icon {
	padding: 0 0.375rem;
}
.navbar-crumbs .crumb-sep {
	color: var(--ink-gray-3);
}
.navbar-crumbs .crumb-link {
	color: var(--ink-gray-6);
	font-weight: 500;
	transition: background-color 150ms ease, color 150ms ease, transform 100ms ease;
}
.navbar-crumbs .crumb-link:hover {
	background: var(--surface-gray-2);
	color: var(--ink-gray-9);
}
.navbar-crumbs .crumb-link:active {
	transform: scale(0.97);
	background: var(--surface-gray-3);
}
.navbar-crumbs .crumb-link:focus-visible {
	outline: 2px solid var(--outline-gray-4);
	outline-offset: 1px;
}
.navbar-crumbs .crumb-current {
	color: var(--ink-gray-9);
	font-weight: 600;
}
/* Flow (assistant) trigger: frappe-ui subtle button look (h-7, rounded,
gray-2 fill). frappe-ui's tokens are plain colour variables -
var(--surface-gray-2), never rgb(var(...)). FlowIcon's gradient stops are
--flow-ai-a/b, lighter in dark theme (as in MobileNav.vue). */
.flow-btn {
	--flow-ai-a: #0d9488;
	--flow-ai-b: #2563eb;
	display: inline-flex;
	align-items: center;
	gap: 0.375rem;
	height: 1.75rem;
	padding: 0 0.5rem;
	border-radius: 0.375rem;
	background: var(--surface-gray-2);
	color: var(--ink-gray-8);
	font-size: 0.875rem;
	font-weight: 500;
	line-height: 1;
	white-space: nowrap;
	transition: background-color 120ms ease;
}
[data-theme="dark"] .flow-btn {
	--flow-ai-a: #2dd4bf;
	--flow-ai-b: #60a5fa;
}
.flow-btn:hover {
	background: var(--surface-gray-3);
}
.flow-btn:active,
.flow-btn.is-open {
	background: var(--surface-gray-4);
	color: var(--ink-gray-9);
}
.flow-btn:focus-visible {
	outline: 2px solid var(--outline-gray-4);
	outline-offset: 2px;
}
.flow-btn-icon {
	width: 1rem;
	height: 1rem;
	flex-shrink: 0;
	stroke-width: 1.75;
}
@media (prefers-reduced-motion: reduce) {
	.flow-btn {
		transition: none;
	}
}
@media (prefers-reduced-motion: reduce) {
	.navbar-crumbs .crumb-link {
		transition: none;
	}
	.navbar-crumbs .crumb-link:active {
		transform: none;
	}
}
</style>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Button } from "frappe-ui";
import ProfileMenu from "@/components/ProfileMenu.vue";
import LucideIcon from "@/components/LucideIcon.vue";
import FlowIcon from "@/components/FlowIcon.vue";
import { flowAvailable, flowOpen, openFlow } from "@/data/flow";
import { appLogo, appName, readLogoRatio, saveLogoRatio } from "@/data/branding";
import { useNavEntries } from "@/composables/useNavEntries";
import { sidebarCollapsed as pinnedCollapsed, sidebarHover, sidebarWidth } from "@/data/sidebar";
import { openCommandPalette } from "@/data/commandPalette";
import { currentTheme } from "@/data/theme";
import { pageTitle } from "@/data/pageTitle";

// What the sidebar is drawn as: collapsed unless pinned open or hovered
// (DesktopSidebar), so the logo block and the bar's line follow it.
const sidebarCollapsed = computed(() => pinnedCollapsed.value && !sidebarHover.value);

const route = useRoute();

// Shortcut in the Flow button's tooltip: Flow binds Ctrl+I, and Cmd+I on a Mac.
const flowShortcut =
	typeof navigator !== "undefined" &&
	/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
		? "⌘I"
		: "Ctrl I";
const { activeModule } = useNavEntries();

// Width of the logo before it loads (ratio remembered from the last load), so
// the app name and breadcrumbs don't slide right when the image arrives.
// h-7 = 28px tall, max-w-[7rem] = 112px.
const logoStyle = computed(() => {
	const ratio = appLogo.value && readLogoRatio(appLogo.value);
	return ratio ? { width: `${Math.min(112, 28 * ratio)}px` } : undefined;
});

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
	UserGuide: "User Guide",
};
const title = computed(() => pageTitle.value || ROUTE_LABELS[route.name] || route.name || "");

// Breadcrumb trail: a house icon (Dashboard), the module (links to its
// first page), then the list,
// then the record. The logo before it is the Dashboard step. Always derived
// fresh from route + pageTitle (never cached - see the template comment at
// the top).
const breadcrumbItems = computed(() => {
	const trail = [{ label: "Dashboard", home: true, route: { name: "Dashboard" } }];
	if (route.name === "Dashboard") return [...trail, { label: "Dashboard" }];
	const mod = activeModule.value;
	if (mod) trail.push({ label: mod.label, route: mod.items[0]?.to });

	// The guided Data Import page (DataImportPage.vue) owns /data-import/new
	// and /data-import/<name>: same trail as the generic form under its list.
	const isDataImport = route.name === "DataImportNew" || route.name === "DataImportView";
	if (
		route.name === "DoctypeList" ||
		route.name === "DoctypeForm" ||
		route.name === "DoctypeEdit" ||
		route.name === "DoctypeNew" ||
		isDataImport
	) {
		const doctypeRoute = isDataImport ? "data-import" : route.params.doctypeRoute;
		// The menu's label for this list, else the DocType name.
		const navItem = mod?.items.find((i) => i.isActive);
		const listLabel =
			navItem?.label ||
			route.meta.resolvedDoctype ||
			(isDataImport ? "Data Import" : doctypeRoute);
		trail.push({ label: listLabel, route: { name: "DoctypeList", params: { doctypeRoute } } });
		if (route.name !== "DoctypeList") {
			const isNewRecord = route.name === "DoctypeNew" || route.name === "DataImportNew";
			// A page may name its new record itself ("New reminder").
			const recordLabel = isNewRecord
				? pageTitle.value || `New ${listLabel}`
				: pageTitle.value || route.params.name;
			// The edit form of a record with its own page: ... / record / Edit
			if (route.name === "DoctypeEdit") {
				trail.push({
					label: recordLabel,
					route: {
						name: "DoctypeForm",
						params: { doctypeRoute, name: route.params.name },
					},
				});
				trail.push({ label: "Edit" });
			} else trail.push({ label: recordLabel });
		}
		return trail;
	}

	// User Guide: Dashboard / User Guide / topic (the page sets pageTitle to
	// the open topic's title).
	if (route.name === "UserGuide") {
		if (!route.params.topicId) return [...trail, { label: "User Guide" }];
		return [
			...trail,
			{ label: "User Guide", route: { name: "UserGuide" } },
			{ label: pageTitle.value || route.params.topicId },
		];
	}

	// A page (Budget Utilisation Report, import templates, ...).
	trail.push({ label: title.value });
	return trail;
});
</script>
