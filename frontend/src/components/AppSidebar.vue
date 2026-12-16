<template>
	<div
		class="app-sidebar relative flex h-full flex-shrink-0"
		:style="embedded ? undefined : { '--sidebar-w': width + 'px' }"
	>
		<!-- Drag handle on the right edge: drag, arrow keys or double-click
    (reset) to size the expanded rail between MIN_W and MAX_W. Hidden when
    collapsed to the icon rail or inside the mobile drawer. -->
		<div
			v-if="!embedded && !collapsed"
			class="sidebar-resizer"
			:class="{ dragging }"
			role="separator"
			aria-orientation="vertical"
			aria-label="Resize sidebar"
			tabindex="0"
			:aria-valuemin="MIN_W"
			:aria-valuemax="MAX_W"
			:aria-valuenow="width"
			@pointerdown.prevent="startDrag"
			@dblclick="setWidth(DEFAULT_W)"
			@keydown.left.prevent="setWidth(width - 16)"
			@keydown.right.prevent="setWidth(width + 16)"
		/>
		<Sidebar v-model:collapsed="collapsed" :disable-collapse="embedded">
			<!-- frappe-ui's own SidebarHeader hardcodes a 32x32 square logo slot -
      too small/square for the Azim Premji Foundation wordmark (icon + full
      "Azim Premji Foundation" text), so this replaces it entirely with a
      wider layout that still keeps the same dropdown-menu behavior. -->
			<template #header>
				<Dropdown :options="menuItems" placement="left">
					<template #default="{ open }">
						<button
							type="button"
							class="flex h-12 w-full items-center gap-2 rounded-md px-2 py-2 duration-300 ease-in-out"
							:class="
								open ? 'bg-surface-white shadow-sm' : 'hover:bg-surface-gray-3'
							"
						>
							<!-- The full wordmark (icon + "Azim Premji Foundation" text)
              only reads properly at a wide aspect ratio - collapsed to the
              12px rail there's no honest way to show it, so collapsed falls
              back to the same initial-letter mark used when no logo is
              configured at all, rather than showing an unreadable sliver of
              a squeezed-down wordmark. -->
							<img
								v-if="appLogo && !collapsed"
								:src="appLogo"
								class="h-8 max-w-[4.5rem] flex-shrink-0 object-contain object-left"
								alt="App logo"
								@click.stop="goHome"
							/>
							<span
								v-else
								class="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded bg-surface-gray-4 text-ink-gray-7"
								@click.stop="goHome"
							>
								{{ appName.charAt(0).toUpperCase() }}
							</span>
							<div
								class="flex flex-1 flex-col truncate text-left duration-300 ease-in-out"
								:class="
									collapsed
										? 'ml-0 w-0 overflow-hidden opacity-0'
										: 'ml-1 w-auto opacity-100'
								"
							>
								<!-- The app's own name, distinct from the account row below
                it (the signed-in user) - the branding button shows both,
                same as it did before the header was widened for the
                wordmark logo. Single line, truncated with an ellipsis if it
                doesn't fit (not wrapped to two lines) - a one-line header
                keeps this row's height fixed/predictable rather than
                varying with however long the configured app name happens to
                be. The Tooltip (disabled unless actually truncated, same
                convention frappe-ui's own SidebarItem uses for its nav
                labels) still surfaces the full name on hover/long-press. -->
								<Tooltip
									:text="appName"
									:disabled="!appNameTruncated"
									hover-delay="0.4"
								>
									<div
										ref="appNameRef"
										class="truncate text-sm font-medium text-ink-gray-8 leading-none"
									>
										{{ appName }}
									</div>
								</Tooltip>
								<div
									class="mt-1 truncate text-[0.6875rem] text-ink-gray-5 leading-none"
								>
									{{ session.full_name || session.user }}
								</div>
							</div>
							<LucideIcon
								name="chevron-down"
								class="h-4 w-4 flex-shrink-0 text-ink-gray-7 duration-300 ease-in-out"
								:class="
									collapsed
										? 'ml-0 w-0 overflow-hidden opacity-0'
										: 'ml-1 w-auto opacity-100'
								"
							/>
						</button>
					</template>
				</Dropdown>

				<!-- Search / Help Desk / Notifications, same shape as Frappe Cloud's
        and Helpdesk's own sidebars: a couple of fixed utility rows right
        under the branding button, a divider, then the doctype-driven nav
        below. Collapsed to the 12px rail there's no room for an inline
        search input, so this whole block hides there instead of rendering
        an unusable half-cut text field. This button no longer manages its
        own dropdown/results - it just opens the one shared CommandPalette
        (mounted once in AppLayout.vue), same as MobileNav's search tab. -->
				<!-- Desktop puts Search / Help Desk / Notifications in the top bar
        (TopNavbar.vue), like Budget MIS, so the sidebar is navigation only;
        the mobile drawer has no top bar, so it keeps them here. -->
				<template v-if="embedded && !collapsed">
					<div class="relative mt-2 flex flex-col gap-0.5">
						<button
							type="button"
							class="sidebar-row hover:bg-surface-gray-2"
							@click="openCommandPalette"
						>
							<LucideIcon name="search" class="size-4 flex-shrink-0" />
							<span class="flex-1 truncate text-left text-sm">Search</span>
							<KeyboardShortcut combo="Mod+K" bg />
						</button>

						<!-- A real <a> rather than SidebarItem's own :on-click +
            window.open() - some browsers' popup blockers can swallow a
            window.open() call made from inside a Vue click handler (it
            isn't always recognized as "the direct result of a user
            gesture" the way a native anchor's own navigation always is),
            which was silently no-opping this link. An anchor sidesteps
            that entirely. -->
						<a
							v-if="helpDeskUrl"
							:href="helpDeskUrl"
							target="_blank"
							rel="noopener noreferrer"
							class="sidebar-row hover:bg-surface-gray-2"
						>
							<LucideIcon :name="'life-buoy'" class="size-4 flex-shrink-0" />
							<span class="flex-1 truncate text-left text-sm">Help Desk</span>
						</a>
						<SidebarItem
							label="Notifications"
							:icon="navIcon('bell')"
							:on-click="() => window.open('/app/notification-log', '_self')"
						/>
					</div>

					<hr class="my-2 border-t border-outline-gray-1" />
				</template>

				<!-- One list in sequence_id order, leaves and groups interleaved
        (see navEntries). Each group is a Budget MIS-style labelled section
        (heading + its items, always open) rather than a collapsible tree;
        on the collapsed icon rail the heading becomes a thin divider.

        This div is the only scrolling area (see the <style> block): frappe-
        ui's Sidebar.vue would otherwise scroll the header and footer away
        together with a long nav list. -->
				<div class="nav-scroll mt-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
					<template v-for="entry in navEntries" :key="entry.label">
						<SidebarItem
							v-if="entry.kind === 'leaf'"
							:label="entry.label"
							:icon="entry.icon"
							:to="entry.to"
							:is-active="entry.isActive"
						/>
						<section v-else class="sidebar-section" :aria-label="entry.label">
							<h3
								v-if="!sidebarCollapsed"
								class="sidebar-section-label"
								:title="entry.label"
							>
								{{ entry.label }}
							</h3>
							<hr v-else class="mx-2 my-2 border-t border-outline-gray-2" />
							<SidebarItem
								v-for="item in entry.items"
								:key="item.label"
								:label="item.label"
								:icon="item.icon"
								:to="item.to"
								:is-active="item.isActive"
							/>
						</section>
					</template>
				</div>
			</template>

			<template #footer-items="{ isCollapsed }">
				<!-- Profile row: only in the mobile drawer. On desktop the profile
        lives in TopNavbar's profile menu (ProfileMenu.vue). -->
				<Dropdown
					v-if="embedded"
					:options="profileMenu"
					placement="left"
					side="top"
					:offset="8"
				>
					<template #default="{ open }">
						<button
							type="button"
							class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-surface-gray-3"
							:class="{ 'justify-center': isCollapsed, 'bg-surface-gray-3': open }"
							aria-label="Account menu"
						>
							<Avatar
								:image="session.user_image"
								:label="session.full_name || session.user"
								size="sm"
								shape="square"
							/>
							<span v-if="!isCollapsed" class="min-w-0 flex-1">
								<span class="block truncate text-sm font-medium text-ink-gray-7">
									{{ session.full_name || session.user }}
								</span>
								<span class="block truncate text-xs text-ink-gray-5">
									{{ session.user }}
								</span>
							</span>
						</button>
					</template>
				</Dropdown>
				<div
					v-if="!isCollapsed"
					class="mt-1 flex items-center justify-center gap-1.5 px-2 text-xs text-ink-gray-4"
				>
					<span class="truncate">{{ appName }}</span>
					<span v-if="appVersion">· {{ appVersion }}</span>
				</div>
			</template>
		</Sidebar>
	</div>
</template>

<style>
/* Plain (unscoped), not scoped + :deep() - that combination was silently
vanishing from the production build's minified CSS (confirmed via direct
compiler testing: Vue's own compileStyleAsync produces correct
scoped+:deep() output for this exact rule, and it IS present in an
unminified dev build, but esbuild's CSS minifier drops it in the real
production build - something about the pairing of a plain class selector
before :deep() in THIS file specifically wasn't surviving minification,
unlike the same pattern in other components, which compiles/minifies
fine). An unscoped class selector reaches into child component markup
without any :deep() wrapper needed at all, sidestepping the bug entirely
rather than continuing to chase its root cause in the Vue/Vite toolchain.

frappe-ui's Sidebar.vue hardcodes its expanded rail to w-60 (240px) with no
prop to configure it - too narrow for the full app name ("Creche Finance
Reports") next to the logo/chevron in the header button, truncating it to
"Creche Financ...". Widened just the expanded state here; the collapsed
w-12 icon-only rail is untouched. MobileNav's embedded copy sizes itself
with w-fit off this same element, so it picks up the new width too instead
of needing a separate change there. 17rem is what the current app name
("Creche Finance MIS") measured as actually needing - at its own text-sm
(13px) size - to fit on one line with zero truncation, plus a small margin
so small cross-browser font-rendering differences can't tip it back into
an ellipsis. Narrower than that reintroduces the truncation this header is
specifically trying to avoid.

This used to also narrow further at 1600px/1366px viewport widths (to
"give back room" on a Windows screen reporting a smaller effective width
under its own 125%/150% display scaling), on the theory that a narrower
sidebar beats a squeezed content area. In practice that just moved the
truncation into the sidebar itself: at the narrower tier, several nav
labels ("Creche Disbursement", "Budget Utilisation Report", "Utilisation
Import Template", ...) no longer fit and were cut off mid-word - reported
in practice as "the sidebar looks broken on Windows". Checked how Frappe's
own desk solves the equivalent problem (frappe/public/scss/desk/
sidebar.scss, frappe-ui's own Sidebar.vue): neither one progressively
narrows an expanded sidebar's width at multiple breakpoints at all - they
only ever use TWO states, a full-width expanded rail or a 48px icon-only
one (frappe-ui's own Sidebar.vue:4, `shouldCollapse ? 'w-12' : 'w-60'`),
auto-switched by viewport width rather than width-tiered. An icon rail
has no "does the label fit" problem in the first place, which is the real
reason that pattern holds up better than progressive narrowing - not a
Windows-specific trick. autoCollapseViewport below reproduces that same
two-state pattern at a wider threshold than frappe-ui's own built-in
640px mobile check, instead of inventing a third/fourth width tier. */
.app-sidebar .w-60 {
	/* 17rem (see this block's own comment above) was measured back when the
  root font-size was always a flat 16px. Now that index.css's html{font-
  size} can genuinely shrink on a narrower/scaled-up screen, the same
  17rem is a smaller absolute pixel width there too - and the branding
  logo image (capped at a fixed max-w-[4.5rem] AT THAT SMALLER ROOT, not
  a fixed px value) leaves proportionally less of that narrower row for
  the app name text than it did at the original 16px measurement,
  reintroducing the "Creche Financ..." truncation this width was
  specifically sized to avoid. A bit of extra margin here restores that
  safety margin across the whole scaling range instead of re-measuring a
  separate width per root font-size. */
	width: var(--sidebar-w, 18.5rem);
}

/* User-resizable width: the handle straddles the sidebar's right edge. */
.app-sidebar .sidebar-resizer {
	position: absolute;
	top: 0;
	right: -3px;
	z-index: 20;
	width: 6px;
	height: 100%;
	cursor: col-resize;
	touch-action: none;
}
.app-sidebar .sidebar-resizer::after {
	content: "";
	position: absolute;
	top: 0;
	bottom: 0;
	left: 2px;
	width: 2px;
	background: transparent;
	transition: background-color 0.15s;
}
.app-sidebar .sidebar-resizer:hover::after,
.app-sidebar .sidebar-resizer:focus-visible::after,
.app-sidebar .sidebar-resizer.dragging::after {
	background: var(--outline-gray-4, #c7c7c7);
}

/* Standard row for every sidebar entry (utility rows, leaves, group
headers, sub-items): 28px tall, text-sm, 16px icon. */
.app-sidebar .sidebar-row {
	display: flex;
	height: 1.75rem;
	width: 100%;
	align-items: center;
	gap: 0.5rem;
	border-radius: 0.25rem;
	padding: 0 0.5rem;
	font-size: 0.875rem;
	color: var(--ink-gray-6, #525252);
}

/* frappe-ui's Sidebar.vue hardcodes overflow-y-auto on its own OUTER root
div (the one with flex h-full flex-col ... p-2), which wraps the branding
header, search/help-desk, the nav list, AND the footer-items/Collapse
block all together - the whole sidebar scrolls as one unit once the nav
list (the only part that can actually grow long - several expanded groups)
exceeds the viewport height, instead of just the nav rows scrolling while
the branding header stays fixed at top and the Auditor/Collapse footer
stays pinned at bottom. Capping the outer root's own overflow here and
letting .nav-scroll (wrapped around the nav entries in the template above)
be the one scrollable area reproduces the same outer-clip/inner-scroll
pattern already used for the dashboard drill-down modals and dialogs
elsewhere in this app. */
.app-sidebar .flex-col.overflow-y-auto {
	overflow: hidden;
}
.app-sidebar .nav-scroll {
	overscroll-behavior: contain;
}

/* Group headings (Budget MIS-style sections). */
.app-sidebar .sidebar-section {
	display: flex;
	flex-direction: column;
	gap: 0.125rem;
	margin-top: 0.625rem;
}
.app-sidebar .sidebar-section-label {
	overflow: hidden;
	padding: 0.25rem 0.5rem;
	font-size: 0.6875rem;
	font-weight: 600;
	letter-spacing: 0.04em;
	text-transform: uppercase;
	text-overflow: ellipsis;
	white-space: nowrap;
	color: var(--ink-gray-5, #7c7c7c);
}

/* frappe-ui's own KeyboardShortcut.vue hardcodes text-[10px] (a literal
px font-size, not a rem class) on its key-cap letters (the "K" in the
Search row's "Mod+K" badge) - the one piece of text in this sidebar that
stayed a fixed pixel size while everything else scaled with the root
font-size fix in index.css. There's no dedicated class/element to target
(frappe-ui renders plain spans, no kbd tag) so this reaches for the exact
utility-class combination its own template emits instead. */
.app-sidebar .font-mono.text-\[10px\] {
	font-size: 0.625rem;
}
</style>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { breakpointsTailwind, useBreakpoints } from "@vueuse/core";
import { Avatar, Dropdown, KeyboardShortcut, Sidebar, SidebarItem, Tooltip } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import navIcon from "@/components/navIcon";
import { session, logoutResource } from "@/data/session";
import { appName, appLogo, appVersion, helpDeskUrl } from "@/data/branding";
import { openCommandPalette } from "@/data/commandPalette";
import { useNavEntries } from "@/composables/useNavEntries";

const props = defineProps({
	// Rendered inside MobileNav's drawer rather than as the persistent
	// desktop rail: no collapse toggle (there's no room to re-expand it
	// without the desktop rail's own click target).
	embedded: { type: Boolean, default: false },
});

const router = useRouter();
const collapsed = ref(false);

// ── Resizable width ──
const MIN_W = 240;
const MAX_W = 420;
const DEFAULT_W = 296;
const STORAGE_KEY = "creche-sidebar-width";
const clampW = (w) => Math.min(MAX_W, Math.max(MIN_W, Math.round(w)));
function loadWidth() {
	try {
		const v = Number(localStorage.getItem(STORAGE_KEY));
		return v ? clampW(v) : DEFAULT_W;
	} catch {
		return DEFAULT_W;
	}
}
const width = ref(loadWidth());
const dragging = ref(false);
function setWidth(w) {
	width.value = clampW(w);
	try {
		localStorage.setItem(STORAGE_KEY, String(width.value));
	} catch {}
}
function startDrag(e) {
	const startX = e.clientX;
	const startW = width.value;
	dragging.value = true;
	const prevCursor = document.body.style.cursor;
	const prevSelect = document.body.style.userSelect;
	document.body.style.cursor = "col-resize";
	document.body.style.userSelect = "none";
	const move = (ev) => {
		width.value = clampW(startW + ev.clientX - startX);
	};
	const up = () => {
		dragging.value = false;
		document.body.style.cursor = prevCursor;
		document.body.style.userSelect = prevSelect;
		window.removeEventListener("pointermove", move);
		window.removeEventListener("pointerup", up);
		setWidth(width.value);
	};
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerup", up);
}

// This used to auto-collapse to the icon-only rail below a 1300px
// viewport width, to avoid nav labels truncating on an in-between-width
// screen (a laptop at Windows' own 125%/150% display scaling commonly
// reports one). Removed per explicit instruction - the sidebar should only
// ever collapse when the user clicks the collapse control themselves,
// never on its own. The truncation problem that auto-collapse was working
// around is now handled differently anyway: index.css's root font-size
// (scaled by both viewport width and devicePixelRatio) shrinks the whole
// UI, including this sidebar's own text, on exactly those narrower/scaled
// screens, instead of changing the layout out from under the user.

// Drives the app-name Tooltip's :disabled above - only actually shows a
// tooltip when the name is genuinely cut off by its own truncate class
// (scrollWidth > clientWidth), not unconditionally on every hover. Checked
// via ResizeObserver (not just once on mount) since the comparison can flip
// either way after mount: collapsing/expanding the rail (including the
// auto-collapse just above) changes this element's own width too.
const appNameRef = ref(null);
const appNameTruncated = ref(false);
let appNameResizeObserver = null;
watch(appNameRef, (el) => {
	appNameResizeObserver?.disconnect();
	if (!el) return;
	const check = () => {
		appNameTruncated.value = el.scrollWidth > el.clientWidth;
	};
	appNameResizeObserver = new ResizeObserver(check);
	appNameResizeObserver.observe(el);
	check();
});
onBeforeUnmount(() => appNameResizeObserver?.disconnect());

// frappe-ui's own Sidebar.vue computes this same thing internally as
// `shouldCollapse` ((isCollapsed || isMobile) && !disableCollapse) and
// provides only the raw v-model `isCollapsed` ref under the
// 'isSidebarCollapsed' injection key - NOT this derived value. A naive
// `inject('isSidebarCollapsed')` (as SidebarSection.vue itself does, and as
// an earlier group-section component of this app copied)
// misses the isMobile/disableCollapse auto-collapse case entirely: on a
// narrow desktop window the rail visually shrinks to w-12 via isMobile
// without the user ever toggling `collapsed`, so that injected value would
// stay false while the rail is actually icon-only - recomputed the same
// way here and passed down explicitly as a prop instead of relying on
// inject for this component's own group sections.
const breakpoints = useBreakpoints(breakpointsTailwind);
const isMobileViewport = breakpoints.smaller("sm");
const sidebarCollapsed = computed(
	() => (collapsed.value || isMobileViewport.value) && !props.embedded
);

// Clicking the logo (not the rest of the header button) goes to the
// Dashboard instead of opening the account menu - @click.stop on the img/
// fallback span keeps this separate from the button's own Dropdown trigger.
function goHome() {
	router.push({ name: "Dashboard" });
}

// Note: frappe-ui's Dropdown menu items only take the fast Lucide CSS-class
// path (see node_modules/frappe-ui's isLucideIconString()) for a string
// prefixed `lucide-`; anything else falls through to frappe-ui's own
// internal (feather-icons-based) FeatherIcon, which this app no longer
// wants to render from.
const menuItems = [
	{
		label: "Go to Desk",
		icon: "lucide-grid",
		onClick: () => window.open("/app", "_self"),
	},
	{
		label: "Logout",
		icon: "lucide-log-out",
		onClick: () => logoutResource.submit(),
	},
];

const profileMenu = [
	{ label: "Reload", icon: "lucide-refresh-cw", onClick: () => window.location.reload() },
	{
		label: "Go to Desk",
		icon: "lucide-layout-grid",
		onClick: () => window.open("/app", "_self"),
	},
	{ label: "Logout", icon: "lucide-log-out", onClick: () => logoutResource.submit() },
];

// Inside a module (desktop) the sidebar lists only that module's items, as in
// Budget MIS; the mobile drawer (embedded) has no Modules menu to switch with,
// so it keeps the whole list.
const { navEntries: allEntries, activeModule } = useNavEntries();
const navEntries = computed(() => {
	if (props.embedded) return allEntries.value;
	return activeModule.value ? [activeModule.value] : [];
});
</script>
