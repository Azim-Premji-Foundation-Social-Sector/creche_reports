<template>
	<!-- The mobile menu, as an iOS-style sheet rising from the bottom (where the
  Menu tab that opens it is) rather than a hamburger drawer: an inset grouped
  list like iOS Settings, every row the same 48px, account actions inline
  instead of behind a dropdown. It is driven by hand (Web Animations), so it
  can be grabbed mid-flight and swiped down: it tracks the finger 1:1 and, on
  release, projects the flick's momentum to choose between closing and
  settling back, continuing at the finger's speed. Enter and exit share the
  same path (the bottom edge). -->
	<Transition :css="false" @enter="onEnter" @leave="onLeave">
		<div
			v-if="open"
			class="fixed inset-0 z-40 flex flex-col justify-end"
			role="dialog"
			aria-modal="true"
			:aria-label="isProfile ? 'Profile' : 'Menu'"
			@click.self="close"
		>
			<div class="pointer-events-none absolute inset-0 bg-black/40" />
			<div
				ref="sheet"
				class="sheet relative flex max-h-[92dvh] flex-col rounded-t-[14px] bg-surface-gray-1 shadow-2xl"
				@click.capture="swallowClickAfterDrag"
				@pointerdown="onPointerDown"
				@pointermove="onPointerMove"
				@pointerup="onPointerUp"
				@pointercancel="onPointerUp"
			>
				<!-- grabber + header: dragging here always moves the sheet -->
				<div class="flex-shrink-0 px-4 pb-2 pt-2" data-sheet-handle>
					<div class="mx-auto mb-3 h-[5px] w-9 rounded-full bg-surface-gray-4" />
					<!-- Menu: a plain title. Profile: who is signed in. -->
					<div v-if="!isProfile" class="flex items-center gap-3">
						<p
							class="min-w-0 flex-1 truncate pl-1 text-[17px] font-semibold tracking-[-0.01em] text-ink-gray-9"
						>
							Menu
						</p>
						<button
							type="button"
							class="close-btn"
							aria-label="Close menu"
							@click="close"
						>
							<LucideIcon name="x" class="h-4 w-4" />
						</button>
					</div>
					<div v-else class="flex items-center gap-3">
						<Avatar
							:image="session.user_image"
							:label="userName"
							size="xl"
							shape="circle"
						/>
						<div class="min-w-0 flex-1">
							<p
								class="truncate text-[17px] font-semibold tracking-[-0.01em] text-ink-gray-9"
							>
								{{ userName }}
							</p>
							<p class="truncate text-[13px] text-ink-gray-5">{{ session.user }}</p>
						</div>
						<button
							type="button"
							class="close-btn"
							aria-label="Close profile"
							@click="close"
						>
							<LucideIcon name="x" class="h-4 w-4" />
						</button>
					</div>
				</div>

				<div
					ref="body"
					class="sheet-body min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+16px)]"
				>
					<template v-for="(group, gi) in groups" :key="gi">
						<h3 v-if="group.label" class="group-label">{{ group.label }}</h3>
						<ul class="group" :class="{ 'mt-4': !group.label }">
							<li v-for="row in group.rows" :key="row.label">
								<component
									:is="row.to ? 'router-link' : row.href ? 'a' : 'button'"
									v-bind="rowAttrs(row)"
									class="row"
									:class="{
										'row-active': row.isActive,
										'row-danger': row.danger,
									}"
									:aria-current="row.isActive ? 'page' : undefined"
									@click="onRow(row)"
								>
									<span
										class="row-icon"
										:class="row.danger ? 'row-icon-danger' : ''"
									>
										<LucideIcon :name="row.icon" class="h-[17px] w-[17px]" />
									</span>
									<span class="row-label">{{ row.label }}</span>
									<LucideIcon
										v-if="row.isActive"
										name="check"
										class="h-4 w-4 flex-shrink-0 text-ink-gray-9"
									/>
									<LucideIcon
										v-else-if="row.href || row.external"
										name="arrow-up-right"
										class="h-4 w-4 flex-shrink-0 text-ink-gray-4"
									/>
									<LucideIcon
										v-else-if="!row.danger"
										name="chevron-right"
										class="h-4 w-4 flex-shrink-0 text-ink-gray-4"
									/>
								</component>
							</li>
						</ul>
					</template>
					<p class="mt-5 text-center text-xs text-ink-gray-4">
						{{ appName }}<span v-if="appVersion"> · {{ appVersion }}</span>
					</p>
				</div>
			</div>
		</div>
	</Transition>
</template>

<script setup>
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { Avatar } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import { session, logoutResource } from "@/data/session";
import { appName, appVersion, helpDeskUrl } from "@/data/branding";
import { useNavEntries } from "@/composables/useNavEntries";

const open = defineModel("open", { type: Boolean, default: false });
// "menu" (the Menu tab: pages + support) or "profile" (the Profile tab: who is
// signed in, account actions, log out).
const props = defineProps({ section: { type: String, default: "menu" } });
const isProfile = computed(() => props.section === "profile");
const close = () => (open.value = false);

const userName = computed(() => session.full_name || session.user || "");
const route = useRoute();
const { navEntries } = useNavEntries();

// Menu: consecutive top-level pages share one untitled card; each sidebar
// group is its own titled card; then support. Profile: account, log out.
const groups = computed(() => (isProfile.value ? profileGroups() : menuGroups()));

function menuGroups() {
	const out = [];
	let loose = null;
	for (const entry of navEntries.value) {
		// the Home tab is the Dashboard; don't list it twice
		if (entry.kind === "leaf" && entry.to?.name === "Dashboard") continue;
		if (entry.kind === "leaf") {
			if (!loose) out.push((loose = { label: "", rows: [] }));
			loose.rows.push(navRow(entry));
		} else {
			loose = null;
			out.push({ label: entry.label, rows: entry.items.map(navRow) });
		}
	}
	const support = [];
	if (helpDeskUrl.value)
		support.push({ label: "Help Desk", icon: "life-buoy", href: helpDeskUrl.value });
	support.push({
		label: "User Guide",
		icon: "book-open",
		to: { name: "UserGuide" },
		isActive: route.name === "UserGuide",
	});
	support.push({
		label: "Notifications",
		icon: "bell",
		external: true,
		leaves: true,
		action: () => goTo("/app/notification-log"),
	});
	out.push({ label: "Support", rows: support });
	return out;
}

function profileGroups() {
	const out = [];
	out.push({
		label: "Account",
		rows: [
			{
				label: "My profile",
				icon: "user-round",
				external: true,
				leaves: true,
				action: () => goTo(`/app/user/${encodeURIComponent(session.user)}`),
			},
			{
				label: "Change password",
				icon: "key-round",
				external: true,
				leaves: true,
				action: () => goTo("/update-password"),
			},
			{
				label: "Switch to Desk",
				icon: "layout-grid",
				external: true,
				leaves: true,
				action: () => goTo("/app"),
			},
			{
				label: "Reload page",
				icon: "refresh-cw",
				leaves: true,
				action: () => window.location.reload(),
			},
		],
	});
	out.push({
		label: "",
		rows: [
			{
				label: "Log out",
				icon: "log-out",
				danger: true,
				leaves: true,
				action: () => logoutResource.submit(),
			},
		],
	});
	return out;
}

function navRow(item) {
	return { label: item.label, icon: item.iconName, to: item.to, isActive: item.isActive };
}

function goTo(url) {
	window.location.href = url;
}

function rowAttrs(row) {
	if (row.to) return { to: row.to };
	if (row.href) return { href: row.href, target: "_blank", rel: "noopener noreferrer" };
	return { type: "button" };
}

// A link to another page must NOT close the sheet itself: closing consumes
// the back-button history entry (history.back()), which would cancel the
// navigation still in flight. MobileNav's route watch closes it once the new
// route is in. Everything else - actions, and a link to the page you're
// already on (no route change, so the watch never fires) - closes here.
// Rows that leave the app (a full page load, log out) don't close either:
// the same history.back() could cancel that load, and the page is going away.
function onRow(row) {
	row.action?.();
	if (row.leaves) return;
	if (!row.to || row.isActive) close();
}

// --- Sheet motion ----------------------------------------------------------
const sheet = ref(null);
const body = ref(null);
// iOS's sheet curve. Its opening slope is ~2.25 (progress per unit time),
// which lets a release continue at the finger's exact speed (see animateTo).
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const EASE_SLOPE = 0.72 / 0.32;
const BASE_MS = 420;
let anims = [];
let releaseVelocity = 0;
let drag = null;
let justDragged = false;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The on-screen (presentation) value, so an interrupted animation resumes
// from where the sheet really is, never from its target.
function currentY(el) {
	return new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;
}

function stopAnims() {
	for (const a of anims) {
		try {
			a.commitStyles();
		} catch {
			// element already gone
		}
		a.cancel();
	}
	anims = [];
}

// Apple's momentum projection: where a flick at this speed would come to rest.
function project(velocity, decelerationRate = 0.998) {
	return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

// Soft boundary: pulling the open sheet further up resists more and more.
function rubberband(overshoot, dimension, c = 0.55) {
	return (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));
}

function animateTo(sheetEl, scrimEl, y, velocity = 0) {
	stopAnims();
	const height = sheetEl.offsetHeight || 1;
	const from = currentY(sheetEl);
	const distance = Math.abs(y - from);
	let duration = BASE_MS;
	// hand off the release speed: pick the duration whose opening slope matches it
	if (Math.abs(velocity) > 50 && distance > 0)
		duration = Math.min(
			BASE_MS,
			Math.max(180, ((EASE_SLOPE * distance) / Math.abs(velocity)) * 1000)
		);
	const toOpacity = 1 - Math.min(Math.max(y, 0), height) / height;
	const timing = { duration, easing: EASE, fill: "forwards" };
	anims = [
		sheetEl.animate(
			[{ transform: `translateY(${from}px)` }, { transform: `translateY(${y}px)` }],
			timing
		),
		scrimEl.animate(
			[{ opacity: getComputedStyle(scrimEl).opacity }, { opacity: toOpacity }],
			timing
		),
	];
	const mine = anims;
	return mine[0].finished.then(
		() => {
			if (anims === mine) stopAnims();
		},
		() => {} // cancelled by a newer animation or a grab
	);
}

// Reduced motion: a short cross-fade instead of a slide.
function fade(sheetEl, scrimEl, to) {
	stopAnims();
	sheetEl.style.transform = "translateY(0px)";
	const timing = { duration: 180, easing: "ease", fill: "forwards" };
	anims = [
		sheetEl.animate([{ opacity: 1 - to }, { opacity: to }], timing),
		scrimEl.animate([{ opacity: 1 - to }, { opacity: to }], timing),
	];
	const mine = anims;
	return mine[0].finished.then(
		() => {
			if (anims === mine) stopAnims();
		},
		() => {}
	);
}

function onEnter(el, done) {
	const sheetEl = el.lastElementChild;
	const scrimEl = el.firstElementChild;
	if (reducedMotion()) return fade(sheetEl, scrimEl, 1).then(done);
	sheetEl.style.transform = `translateY(${sheetEl.offsetHeight}px)`;
	scrimEl.style.opacity = "0";
	animateTo(sheetEl, scrimEl, 0).then(done);
}

function onLeave(el, done) {
	const sheetEl = el.lastElementChild;
	const scrimEl = el.firstElementChild;
	drag = null;
	const velocity = releaseVelocity;
	releaseVelocity = 0;
	if (reducedMotion()) return fade(sheetEl, scrimEl, 0).then(done);
	animateTo(sheetEl, scrimEl, sheetEl.offsetHeight, velocity).then(done);
}

function onPointerDown(event) {
	if (event.button !== 0 || reducedMotion()) return;
	drag = {
		id: event.pointerId,
		x0: event.clientX,
		y0: event.clientY,
		axis: null,
		base: 0,
		// on the list, a downward drag moves the sheet only once it's scrolled to the top
		inBody: !event.target.closest?.("[data-sheet-handle]"),
		history: [{ y: event.clientY, t: event.timeStamp }],
	};
}

function onPointerMove(event) {
	if (!drag || event.pointerId !== drag.id || !sheet.value) return;
	const dx = event.clientX - drag.x0;
	const dy = event.clientY - drag.y0;
	if (!drag.axis) {
		// ~10px of hysteresis before committing to a direction
		if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
		const scrolled = body.value && body.value.scrollTop > 0;
		if (Math.abs(dx) > Math.abs(dy) || (drag.inBody && (dy < 0 || scrolled))) {
			drag = null; // a scroll of the list: leave it to the browser
			return;
		}
		drag.axis = "y";
		stopAnims(); // grab it mid-flight
		// continue from where it is now, so passing the threshold doesn't jump
		drag.base = currentY(sheet.value) - dy;
		try {
			sheet.value.setPointerCapture(event.pointerId);
		} catch {
			// pointer already gone
		}
	}
	const height = sheet.value.offsetHeight;
	let y = drag.base + dy;
	if (y < 0) y = -rubberband(-y, height);
	sheet.value.style.transform = `translateY(${y}px)`;
	sheet.value.previousElementSibling.style.opacity = String(1 - Math.max(y, 0) / height);
	drag.history.push({ y: event.clientY, t: event.timeStamp });
	while (drag.history.length > 2 && event.timeStamp - drag.history[0].t > 100)
		drag.history.shift();
}

function onPointerUp(event) {
	const d = drag;
	drag = null;
	if (!d || d.axis !== "y" || event.pointerId !== d.id || !sheet.value) return;
	justDragged = true;
	setTimeout(() => (justDragged = false), 0);
	// speed over the last 100ms before release; a finger that stopped before
	// lifting has none, however fast it moved earlier
	const recent = [...d.history, { y: event.clientY, t: event.timeStamp }].filter(
		(h) => event.timeStamp - h.t <= 100
	);
	const first = recent[0];
	const last = recent[recent.length - 1];
	const dt = last.t - first.t;
	const velocity = recent.length > 1 && dt > 0 ? ((last.y - first.y) / dt) * 1000 : 0;
	const height = sheet.value.offsetHeight;
	const y = currentY(sheet.value);
	// decide from where the flick is heading, not where the finger let go
	if (y + project(velocity) > height / 2) {
		releaseVelocity = velocity;
		close();
	} else {
		animateTo(sheet.value, sheet.value.previousElementSibling, 0, velocity);
	}
}

// A swipe that ended over a row must not also open it.
function swallowClickAfterDrag(event) {
	if (!justDragged) return;
	event.preventDefault();
	event.stopPropagation();
}
</script>

<style scoped>
/* Horizontal pans and the list's own vertical scroll stay native. */
.sheet {
	touch-action: pan-y;
}
.sheet-body {
	overscroll-behavior: contain;
}

.close-btn {
	display: flex;
	height: 30px;
	width: 30px;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 9999px;
	background: var(--surface-gray-3, #ededed);
	color: var(--ink-gray-6, #6b6b6b);
	-webkit-tap-highlight-color: transparent;
	/* a 44px hit area around the 30px disc */
	box-shadow: 0 0 0 7px transparent;
	transition: transform 120ms ease-out;
}
.close-btn:active {
	transform: scale(0.9);
}

.group-label {
	margin: 22px 16px 6px;
	font-size: 12px;
	font-weight: 500;
	letter-spacing: 0.02em;
	text-transform: uppercase;
	color: var(--ink-gray-5, #7c7c7c);
}
.group {
	overflow: hidden;
	border-radius: 12px;
	background: var(--surface-white, #fff);
}

.row {
	position: relative;
	display: flex;
	min-height: 48px;
	width: 100%;
	align-items: center;
	gap: 12px;
	padding: 0 14px;
	text-align: left;
	-webkit-tap-highlight-color: transparent;
	transition: background-color 80ms ease-out;
}
/* hairline between rows, inset to the label like iOS */
li + li .row::before {
	content: "";
	position: absolute;
	top: 0;
	right: 0;
	left: 54px;
	border-top: 0.5px solid var(--outline-gray-2, rgba(0, 0, 0, 0.12));
}
/* feedback on press, not on release */
.row:active {
	background: var(--surface-gray-2, #f3f3f3);
}

.row-icon {
	display: flex;
	height: 28px;
	width: 28px;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 7px;
	background: var(--surface-gray-2, #f3f3f3);
	color: var(--ink-gray-7, #525252);
}
.row-active .row-icon {
	background: var(--surface-gray-7, #171717);
	color: var(--ink-white, #fff);
}
.row-icon-danger {
	background: var(--surface-red-2, #fde8e8);
	color: var(--ink-red-4, #e03636);
}

.row-label {
	min-width: 0;
	flex: 1;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	font-size: 15px;
	color: var(--ink-gray-8, #262626);
}
.row-active .row-label {
	font-weight: 600;
	color: var(--ink-gray-9, #171717);
}
.row-danger .row-label {
	color: var(--ink-red-4, #e03636);
}
</style>
