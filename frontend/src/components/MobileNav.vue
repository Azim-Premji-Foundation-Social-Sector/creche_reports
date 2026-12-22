<template>
	<!-- Floating tab bar: a compact translucent capsule centred above the home
    indicator, sized to its tabs rather than stretched edge to edge, with the
    page scrolling on beneath it (blurred). One highlight ("lens") sits
    behind the active tab and slides when it changes. Icons only; each tab's
    name is its tooltip and accessible label. Height/offset: 56px pill lifted
    max(12px, safe-area) - MobileShell's bottom padding must clear them. -->
	<nav class="tab-bar" aria-label="Main">
		<span
			class="tab-lens"
			:class="activeIndex < 0 ? 'tab-lens-hidden' : ''"
			:style="{ transform: `translateX(${Math.max(0, activeIndex) * 100}%)` }"
			aria-hidden="true"
		/>
		<template v-for="t in tabs" :key="t.key">
			<!-- Home is the Dashboard, the app's landing page. -->
			<router-link
				v-if="t.key === 'home'"
				:to="{ name: 'Dashboard' }"
				class="tab"
				:class="activeKey === t.key ? 'tab-active' : ''"
				:title="t.label"
				:aria-label="t.label"
				:aria-current="activeKey === t.key ? 'page' : undefined"
			>
				<LucideIcon :name="t.icon" class="tab-icon" />
			</router-link>
			<!-- Flow opens its own chat panel (full screen on a phone); the
        tab is only there when Frappe loaded Flow's launcher (data/flow.js). -->
			<button
				v-else
				type="button"
				class="tab"
				:class="activeKey === t.key ? 'tab-active' : ''"
				:title="t.label"
				:aria-label="t.label"
				:aria-expanded="
					t.key === 'menu'
						? showMenu
						: t.key === 'profile'
						? showProfile
						: t.key === 'flow'
						? flowOpen
						: undefined
				"
				:data-flow-button="t.key === 'flow' ? '' : undefined"
				@click="t.action"
			>
				<!-- Flow: an AI "sparkles" line icon in a teal->blue gradient
          (FlowIcon); the lens moves to it while the panel is open. -->
				<FlowIcon v-if="t.key === 'flow'" class="tab-icon" />
				<!-- Profile: the signed-in user's own avatar, ringed when open. -->
				<span v-else-if="t.key === 'profile'" class="tab-avatar">
					<Avatar
						:image="session.user_image"
						:label="userName"
						size="sm"
						shape="circle"
					/>
				</span>
				<LucideIcon v-else :name="t.icon" class="tab-icon" />
			</button>
		</template>
	</nav>

	<MobileMenuSheet v-model:open="showMenu" />
	<MobileMenuSheet v-model:open="showProfile" section="profile" />
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Avatar } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import FlowIcon from "@/components/FlowIcon.vue";
import MobileMenuSheet from "@/components/MobileMenuSheet.vue";
import { showMobileMenu, showMobileProfile } from "@/data/mobileMenu";
import { session } from "@/data/session";
import { openCommandPalette } from "@/data/commandPalette";
import { flowAvailable, flowOpen, openFlow } from "@/data/flow";
import { useBackButtonClose } from "@/composables/useBackButtonClose";

const route = useRoute();
const showMenu = showMobileMenu;
const showProfile = showMobileProfile;
const userName = computed(() => session.full_name || session.user || "");

// Glyphs chosen for even visual weight and a centred silhouette (Flow draws
// FlowIcon, a gradient AI `sparkles`, instead of its `icon`) and a
// `layout-grid` for the menu of modules (three thin lines read lighter than
// the house beside them).
const tabs = computed(() =>
	[
		// Order asked for by the user: Menu, Search, Flow, Home, Profile.
		{ key: "menu", label: "Menu", icon: "layout-grid", action: () => (showMenu.value = true) },
		{ key: "search", label: "Search", icon: "search", action: openCommandPalette },
		flowAvailable.value && { key: "flow", label: "Flow", icon: "sparkle", action: openFlow },
		{ key: "home", label: "Home", icon: "house" },
		{ key: "profile", label: "Profile", action: () => (showProfile.value = true) },
	].filter(Boolean)
);

// One tab is active at a time: an open overlay (Flow's panel, then a sheet)
// wins over the page under it.
const activeKey = computed(() =>
	flowOpen.value
		? "flow"
		: showMenu.value
		? "menu"
		: showProfile.value
		? "profile"
		: route.name === "Dashboard"
		? "home"
		: null
);
const activeIndex = computed(() => tabs.value.findIndex((t) => t.key === activeKey.value));

// The device's back button/gesture closes the menu first, the way it would
// dismiss any other overlay in a native app, instead of leaving the page.
// (A navigation closes it from router.js's afterEach.)
useBackButtonClose(showMenu);
useBackButtonClose(showProfile);
</script>

<style scoped>
.tab-bar {
	/* 64px tabs, narrower only when five would not fit a small phone */
	--tab-w: min(64px, calc((100vw - 40px) / 5));
	position: fixed;
	z-index: 30;
	left: 50%;
	bottom: max(12px, env(safe-area-inset-bottom));
	transform: translateX(-50%);
	transition: opacity 200ms ease-out, transform 300ms cubic-bezier(0.32, 0.72, 0, 1);
	display: flex;
	height: 56px;
	padding: 4px;
	border-radius: 9999px;
	/* Near-opaque: at 72% a dark block (a screenshot, a chart) scrolling
	   underneath turned the whole bar grey. Keep only a hint of the page
	   showing through, and no saturate() - it pulled colours in. */
	background: color-mix(in srgb, var(--surface-white, #fff) 94%, transparent);
	-webkit-backdrop-filter: blur(24px);
	backdrop-filter: blur(24px);
	/* A hairline that catches the light, then a soft lift: thicker material,
	   deeper shadow, as befits the one floating layer on the page. */
	box-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.5),
		0 0 0 0.5px var(--outline-gray-2, rgba(0, 0, 0, 0.12)), 0 10px 30px rgba(0, 0, 0, 0.14),
		0 2px 8px rgba(0, 0, 0, 0.06);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
	.tab-bar {
		background: var(--surface-white, #fff);
	}
}
@media (prefers-reduced-transparency: reduce) {
	.tab-bar {
		background: var(--surface-white, #fff);
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}
}
@media (prefers-contrast: more) {
	.tab-bar {
		background: var(--surface-white, #fff);
		box-shadow: 0 0 0 1px var(--outline-gray-4, #000);
	}
}

/* 64x48 per tab: well past the 44px touch target, and every icon centred in
   an identical slot so the four share one rhythm. */
.tab {
	position: relative;
	z-index: 1;
	display: flex;
	width: var(--tab-w);
	height: 48px;
	align-items: center;
	justify-content: center;
	border-radius: 9999px;
	color: var(--ink-gray-6, #6b6b6b);
	-webkit-tap-highlight-color: transparent;
	touch-action: manipulation;
	transition: color 200ms ease-out, transform 120ms ease-out;
}
.tab:active {
	transform: scale(0.9);
}
.tab:focus-visible {
	outline: 2px solid var(--outline-gray-4, #999);
	outline-offset: -2px;
}
.tab-icon {
	width: 20px;
	height: 20px;
	stroke-width: 1.75;
	transition: stroke-width 200ms ease-out;
}
/* Active reads by weight as well as colour (Apple's outline -> fill). */
.tab-active {
	color: var(--ink-gray-9, #171717);
}
.tab-active .tab-icon {
	stroke-width: 2.25;
}

/* The avatar sits in the same 20px slot as the icons; open = a ring in the
   active ink, the avatar's version of the icons' heavier stroke. */
.tab-avatar {
	display: flex;
	border-radius: 9999px;
	transition: box-shadow 200ms ease-out;
}
.tab-active .tab-avatar {
	box-shadow: 0 0 0 1.5px var(--surface-white, #fff), 0 0 0 3px var(--ink-gray-9, #171717);
}

/* FlowIcon's gradient stops (AI teal -> blue), lighter on the dark bar.
   Scoped style: the dark rule must be :global([data-theme="dark"] .x). */
.tab-bar {
	--flow-ai-a: #0d9488;
	--flow-ai-b: #2563eb;
}
:global([data-theme="dark"] .tab-bar) {
	--flow-ai-a: #2dd4bf;
	--flow-ai-b: #60a5fa;
}

.tab-lens {
	position: absolute;
	top: 4px;
	left: 4px;
	width: var(--tab-w);
	height: 48px;
	border-radius: 9999px;
	background: var(--surface-gray-3, rgba(0, 0, 0, 0.08));
	/* Critically damped feel: quick out, no overshoot (it isn't thrown). */
	transition: transform 380ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms ease-out;
}
.tab-lens-hidden {
	opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
	.tab,
	.tab-icon,
	.tab-lens {
		transition: opacity 150ms ease;
	}
	.tab:active {
		transform: none;
	}
}
</style>
