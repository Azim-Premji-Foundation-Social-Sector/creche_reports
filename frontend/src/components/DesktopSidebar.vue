<template>
	<!-- Desktop navigation: an accordion tree. One list in Creche Sidebar Item
  order (sequence_id); a page is a row, a module folds open to its pages
  under a guide line (the current module starts open). Help Desk and
  Notifications sit above them, behind a divider. Collapsible to a
  56px icon rail (starts collapsed on every load). TopNavbar runs full width above
  it with the logo and app name; the mobile drawer keeps AppSidebar (embedded). -->
	<aside
		class="desk-sidebar"
		:class="{ collapsed, dragging }"
		:style="{ width: collapsed ? SIDEBAR_RAIL_WIDTH : `${sidebarWidth}px` }"
		:aria-label="collapsed ? 'Navigation (collapsed)' : 'Navigation'"
		@pointerenter="onEnter"
		@pointerleave="onLeave"
	>
		<!-- Drag handle on the right edge (open sidebar only): drag, arrow keys,
      or double-click to reset the width -->
		<div
			v-if="!collapsed"
			class="sb-resizer"
			role="separator"
			aria-orientation="vertical"
			aria-label="Resize sidebar"
			tabindex="0"
			:aria-valuemin="SIDEBAR_MIN_W"
			:aria-valuemax="SIDEBAR_MAX_W"
			:aria-valuenow="sidebarWidth"
			@pointerdown.prevent="startDrag"
			@dblclick="setSidebarWidth(SIDEBAR_DEFAULT_W)"
			@keydown.left.prevent="setSidebarWidth(sidebarWidth - 16)"
			@keydown.right.prevent="setSidebarWidth(sidebarWidth + 16)"
		/>
		<nav class="sb-list" aria-label="Pages">
			<!-- Support links first (pinned to the top while the list scrolls; no
        heading - user's request), a divider, then the Creche Sidebar Items -->
			<div class="sb-pinned">
				<a
					v-if="helpDeskUrl"
					:href="helpDeskUrl"
					target="_blank"
					rel="noopener noreferrer"
					class="sb-row"
					:title="collapsed ? 'Help Desk (opens in a new tab)' : undefined"
				>
					<LucideIcon name="life-buoy" class="sb-icon" />
					<template v-if="!collapsed">
						<span class="sb-text">Help Desk</span>
						<LucideIcon name="arrow-up-right" class="sb-chevron" />
					</template>
				</a>
				<RouterLink
					:to="{ name: 'UserGuide' }"
					class="sb-row"
					:class="{ active: route.name === 'UserGuide' }"
					:title="collapsed ? 'User Guide' : undefined"
					:aria-current="route.name === 'UserGuide' ? 'page' : undefined"
				>
					<LucideIcon name="book-open" class="sb-icon" />
					<span v-if="!collapsed" class="sb-text">User Guide</span>
				</RouterLink>
				<a
					href="/app/notification-log"
					class="sb-row"
					:title="collapsed ? 'Notifications' : undefined"
				>
					<LucideIcon name="bell" class="sb-icon" />
					<span v-if="!collapsed" class="sb-text">Notifications</span>
				</a>
				<hr class="sb-divider" />
			</div>

			<template v-for="e in navEntries" :key="e.label">
				<RouterLink
					v-if="e.kind === 'leaf'"
					:to="e.to"
					class="sb-row"
					:class="{ active: e.isActive }"
					:title="collapsed ? e.label : undefined"
					:aria-current="e.isActive ? 'page' : undefined"
				>
					<LucideIcon :name="e.iconName" class="sb-icon" />
					<span v-if="!collapsed" class="sb-text">{{ e.label }}</span>
				</RouterLink>

				<div v-else-if="e.items.length">
					<button
						type="button"
						class="sb-row"
						:class="{ 'module-current': e.isActive, active: collapsed && e.isActive }"
						:title="collapsed || truncates(e.label) ? e.label : undefined"
						:aria-expanded="collapsed ? undefined : isOpen(e)"
						@click="onGroup(e)"
					>
						<LucideIcon :name="e.iconName" class="sb-icon" />
						<template v-if="!collapsed">
							<span class="sb-text">{{ e.label }}</span>
							<!-- Your page is inside this closed module -->
							<span
								v-if="e.isActive && !isOpen(e)"
								class="sb-dot"
								aria-hidden="true"
							/>
							<LucideIcon
								name="chevron-right"
								class="sb-chevron"
								:class="{ open: isOpen(e) }"
							/>
						</template>
					</button>
					<div v-if="!collapsed && isOpen(e)" class="sb-sub">
						<RouterLink
							v-for="it in e.items"
							:key="it.label"
							:to="it.to"
							class="sb-row"
							:class="{ active: it.isActive }"
							:title="truncates(it.label) ? it.label : undefined"
							:aria-current="it.isActive ? 'page' : undefined"
						>
							<LucideIcon :name="it.iconName" class="sb-icon" />
							<span class="sb-text">{{ it.label }}</span>
						</RouterLink>
					</div>
				</div>
			</template>
		</nav>

		<!-- Footer: one quiet icon button at the end of the row (the label is its
      tooltip), not a full-width text row - user's request to tidy it -->
		<div class="sb-foot">
			<button
				type="button"
				class="sb-collapse"
				:class="{ pin: sidebarCollapsed && !collapsed }"
				:aria-label="collapseLabel"
				:title="collapseLabel"
				@click="toggleCollapsed"
			>
				<LucideIcon
					:name="
						collapsed
							? 'panel-left-open'
							: sidebarCollapsed
							? 'pin'
							: 'panel-left-close'
					"
					class="sb-icon"
				/>
			</button>
		</div>
	</aside>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from "vue";
import { useRoute } from "vue-router";
import LucideIcon from "@/components/LucideIcon.vue";
import { useNavEntries } from "@/composables/useNavEntries";
import { helpDeskUrl } from "@/data/branding";
import {
	SIDEBAR_DEFAULT_W,
	SIDEBAR_MAX_W,
	SIDEBAR_MIN_W,
	SIDEBAR_RAIL_WIDTH,
	setSidebarWidth,
	sidebarCollapsed,
	sidebarHover,
	sidebarWidth,
	toggleSidebar,
} from "@/data/sidebar";

const route = useRoute();
const { navEntries } = useNavEntries();

// Hovering the icon rail (mouse only) expands it, pushing the page, after a
// short delay so a pass of the pointer doesn't flash it; leaving folds it
// back. `collapsed` is what is drawn; `sidebarCollapsed` (shared with
// TopNavbar) is the pinned state - the footer's pin button keeps it open.
// Same as Budget MIS's DesktopSidebar (user's request).
let hoverTimer = null;
function onEnter(e) {
	if (e.pointerType !== "mouse" || !sidebarCollapsed.value) return;
	clearTimeout(hoverTimer);
	hoverTimer = setTimeout(() => (sidebarHover.value = true), 120);
}
function onLeave() {
	clearTimeout(hoverTimer);
	sidebarHover.value = false;
}
onBeforeUnmount(() => clearTimeout(hoverTimer));
const collapsed = computed(() => sidebarCollapsed.value && !sidebarHover.value);
const toggleCollapsed = toggleSidebar;
const collapseLabel = computed(() =>
	collapsed.value
		? "Expand sidebar"
		: sidebarCollapsed.value
		? "Keep sidebar open"
		: "Collapse sidebar"
);

// ── Drag to resize (saved on release) ──
const dragging = ref(false);
function startDrag(e) {
	const startX = e.clientX;
	const startW = sidebarWidth.value;
	dragging.value = true;
	const prev = [document.body.style.cursor, document.body.style.userSelect];
	document.body.style.cursor = "col-resize";
	document.body.style.userSelect = "none";
	const move = (ev) => setSidebarWidth(startW + ev.clientX - startX, false);
	const up = () => {
		dragging.value = false;
		[document.body.style.cursor, document.body.style.userSelect] = prev;
		window.removeEventListener("pointermove", move);
		window.removeEventListener("pointerup", up);
		setSidebarWidth(sidebarWidth.value);
	};
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerup", up);
}

// ── Which modules are open: the current one by default, then the user's toggles ──
const opened = ref({});
function isOpen(e) {
	return opened.value[e.label] ?? e.isActive;
}
function onGroup(e) {
	// On the rail a module has no room to fold out: expand the sidebar and
	// open that module instead.
	if (collapsed.value) {
		toggleCollapsed();
		opened.value = { ...opened.value, [e.label]: true };
		return;
	}
	opened.value = { ...opened.value, [e.label]: !isOpen(e) };
}
// Long module names get their full text as a tooltip.
const truncates = (label) => label.length > 22;
</script>

<style>
/* Plain (unscoped) styles - see AppSidebar.vue for why. Neutral grays only.
Motion: hover 150ms in / 120ms out, chevron turn 150ms, width 200ms.
The ground is white like the top bar (the branding above it flows into it,
no divider); the current page is a soft gray-filled row. */
.desk-sidebar {
	--ease: cubic-bezier(0.2, 0.8, 0.2, 1);
	--hairline: var(--outline-gray-2, #e2e2e2);
	/* White, the same as the top bar above it (user's request). */
	--sb-ground: var(--surface-white, #fff);
	display: flex;
	height: 100%;
	flex-shrink: 0;
	flex-direction: column;
	position: relative;
	border-right: 1px solid var(--hairline);
	background: var(--sb-ground);
	transition: width 200ms var(--ease);
}
.desk-sidebar.dragging {
	transition: none;
}
.desk-sidebar .sb-resizer {
	position: absolute;
	top: 0;
	right: -3px;
	bottom: 0;
	z-index: 5;
	width: 6px;
	cursor: col-resize;
	touch-action: none;
}
.desk-sidebar .sb-resizer::after {
	content: "";
	position: absolute;
	top: 0;
	bottom: 0;
	left: 2px;
	width: 2px;
	background: transparent;
	transition: background-color 150ms var(--ease);
}
.desk-sidebar .sb-resizer:hover::after,
.desk-sidebar .sb-resizer:focus-visible::after,
.desk-sidebar.dragging .sb-resizer::after {
	background: var(--ink-gray-4, #a3a3a3);
}
.desk-sidebar :focus-visible {
	outline: 2px solid var(--ink-gray-8, #262626);
	outline-offset: -2px;
}
.desk-sidebar .sb-list {
	display: flex;
	min-height: 0;
	flex: 1;
	flex-direction: column;
	gap: 1px;
	overflow-y: auto;
	overscroll-behavior: contain;
	padding: 4px 10px 10px;
}

/* The one row style: pages, modules, sub-pages */
.desk-sidebar .sb-row {
	position: relative;
	display: flex;
	height: 1.75rem;
	width: 100%;
	flex-shrink: 0;
	align-items: center;
	gap: 10px;
	padding: 0 10px;
	border-radius: 6px;
	font-size: 0.8125rem;
	text-align: left;
	color: var(--ink-gray-7, #383838);
	transition: background-color 120ms var(--ease), color 120ms var(--ease),
		box-shadow 120ms var(--ease);
}
.desk-sidebar .sb-icon {
	height: 1rem;
	width: 1rem;
	flex-shrink: 0;
	color: var(--ink-gray-5, #7c7c7c);
	transition: color 120ms var(--ease);
}
.desk-sidebar .sb-row:hover {
	background: color-mix(in srgb, var(--ink-gray-9, #171717) 5%, transparent);
	color: var(--ink-gray-9, #171717);
	transition-duration: 150ms;
}
.desk-sidebar .sb-row:hover .sb-icon {
	color: var(--ink-gray-8, #262626);
}
/* Current page: a soft gray fill (ink at 7% over the ground, so it works in
both themes), bold dark text and a dark icon - no solid block colour */
.desk-sidebar .sb-row.active,
.desk-sidebar .sb-row.active:hover {
	background: color-mix(in srgb, var(--ink-gray-9, #171717) 7%, transparent);
	color: var(--ink-gray-9, #171717);
	font-weight: 600;
}
.desk-sidebar .sb-row.active .sb-icon {
	color: var(--ink-gray-9, #171717);
}
.desk-sidebar .sb-row.module-current:not(.active) .sb-icon {
	color: var(--ink-gray-9, #171717);
}
.desk-sidebar .sb-row.module-current:not(.active) {
	color: var(--ink-gray-9, #171717);
	font-weight: 500;
}
.desk-sidebar .sb-text {
	min-width: 0;
	flex: 1;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.desk-sidebar .sb-dot {
	height: 6px;
	width: 6px;
	flex-shrink: 0;
	border-radius: 999px;
	background: var(--ink-gray-8, #262626);
}
.desk-sidebar .sb-chevron {
	height: 14px;
	width: 14px;
	flex-shrink: 0;
	color: var(--ink-gray-4, #a3a3a3);
	transition: transform 150ms var(--ease);
}
.desk-sidebar .sb-chevron.open {
	transform: rotate(90deg);
}

/* A module's pages, indented under a guide line */
.desk-sidebar .sb-sub {
	display: flex;
	flex-direction: column;
	gap: 1px;
	margin: 2px 0 6px 17px;
	padding-left: 10px;
	border-left: 1px solid var(--hairline);
}
.desk-sidebar .sb-pinned {
	position: sticky;
	top: 0;
	z-index: 1;
	display: flex;
	flex-shrink: 0;
	flex-direction: column;
	gap: 1px;
	background: var(--sb-ground);
}
.desk-sidebar .sb-divider {
	flex-shrink: 0;
	margin: 8px 6px;
	border: 0;
	border-top: 1px solid var(--hairline);
}
.desk-sidebar .sb-foot {
	display: flex;
	flex-shrink: 0;
	justify-content: flex-end;
	padding: 6px 10px 10px;
}
.desk-sidebar .sb-collapse {
	display: grid;
	height: 1.75rem;
	width: 1.75rem;
	place-items: center;
	border-radius: 6px;
	transition: background-color 120ms var(--ease);
}
.desk-sidebar .sb-collapse:hover {
	background: color-mix(in srgb, var(--ink-gray-9, #171717) 5%, transparent);
}
.desk-sidebar .sb-collapse:hover .sb-icon,
.desk-sidebar .sb-collapse.pin .sb-icon {
	color: var(--ink-gray-8, #262626);
}
.desk-sidebar .sb-collapse:focus-visible {
	outline: 2px solid var(--outline-gray-3, #c7c7c7);
	outline-offset: 1px;
}
.desk-sidebar.collapsed .sb-foot {
	justify-content: center;
}
.desk-sidebar.collapsed .sb-collapse {
	height: 2rem;
	width: 2rem;
}
.desk-sidebar.collapsed .sb-list,
.desk-sidebar.collapsed .sb-foot {
	padding-left: 8px;
	padding-right: 8px;
}
.desk-sidebar.collapsed .sb-list {
	padding-top: 10px;
}
.desk-sidebar.collapsed .sb-row {
	height: 2rem;
	justify-content: center;
	padding: 0;
}
@media (prefers-reduced-motion: reduce) {
	.desk-sidebar,
	.desk-sidebar .sb-chevron {
		transition: none;
	}
}
</style>
