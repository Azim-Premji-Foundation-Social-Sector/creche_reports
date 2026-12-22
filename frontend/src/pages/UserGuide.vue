<!--
  User Guide - modelled on Budget MIS's own guide (budget_mis/frontend/src/
  pages/UserGuide.vue): an index of topic cards (icon, title, one-line
  summary) grouped under headings, and one article per topic at its own URL
  (router.js's '/user-guide/:topicId?'), with a screenshot, Previous/Next and
  step dots at the bottom (also Left/Right arrow keys), and an "On this page"
  rail built from the article's own <h3> headings.

  Content lives in data/userGuideContent.js. A topic with a `route` only
  shows if the user's own (role-filtered) sidebar has that page.

  No intro line under the title (app convention, see PageHeader.vue), and
  the Back link is desktop-only like every other page's (phones use the
  system back).
-->
<template>
	<AppLayout>
		<div ref="guideRoot" class="w-full">
			<!-- Index -->
			<template v-if="!activeSection">
				<h1 class="type-page-title">User Guide</h1>

				<SkeletonList v-if="loadingNav" class="mt-4" />
				<div v-else class="mt-4 flex flex-col gap-5">
					<section v-for="group in guideGroups" :key="group.label">
						<div class="mb-2 flex items-center gap-3">
							<h2 class="type-card-title flex-shrink-0 !text-ink-gray-6">
								{{ group.label }}
							</h2>
							<span class="h-px flex-1 bg-surface-gray-3" />
						</div>
						<div
							class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 min-[1600px]:grid-cols-4"
						>
							<RouterLink
								v-for="section in group.sections"
								:key="section.id"
								:to="topicRoute(section.id)"
								class="guide-card group flex items-center gap-3 rounded-lg border border-outline-gray-2 bg-surface-white p-2 pr-3 text-left shadow-sm"
							>
								<span
									class="guide-card-icon flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-surface-gray-2 text-ink-gray-6"
								>
									<LucideIcon
										:name="section.icon || 'file-text'"
										class="h-5 w-5"
									/>
								</span>
								<span class="min-w-0">
									<span class="block text-sm font-semibold text-ink-gray-9">
										{{ section.title }}
									</span>
									<span
										class="mt-0.5 line-clamp-2 block text-xs leading-snug text-ink-gray-5"
									>
										{{ section.summary }}
									</span>
								</span>
							</RouterLink>
						</div>
					</section>
				</div>
			</template>

			<!-- Article -->
			<template v-else>
				<RouterLink
					:to="{ name: 'UserGuide' }"
					class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-gray-6 hover:text-ink-gray-9 max-sm:hidden"
				>
					<LucideIcon name="arrow-left" class="h-4 w-4" />
					Back to guide
				</RouterLink>

				<div
					class="flex flex-col gap-8 sm:mt-5 lg:flex-row lg:items-start lg:gap-14 xl:px-[120px]"
				>
					<article class="min-w-0 flex-1">
						<h1 class="guide-title max-sm:hidden">{{ activeSection.title }}</h1>

						<img
							v-if="activeSection.image"
							:src="activeSection.image"
							:alt="activeSection.title"
							class="guide-hero mt-5 block max-sm:mt-0 w-full rounded-md border border-outline-gray-2"
						/>

						<div
							ref="articleBody"
							class="guide-prose mt-5"
							v-html="activeSection.html"
						></div>

						<!-- Previous / step dots / Next -->
						<div class="mt-12 border-t border-outline-gray-2 pt-8">
							<div class="flex items-center gap-3">
								<button
									type="button"
									class="guide-step-btn"
									:disabled="!previousSection"
									:aria-label="
										previousSection
											? `Previous: ${previousSection.title}`
											: 'No previous topic'
									"
									@click="previousSection && goToTopic(previousSection.id)"
								>
									<LucideIcon name="arrow-left" class="h-4 w-4" />
								</button>

								<div
									class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1.5"
								>
									<button
										v-for="(section, i) in visibleSections"
										:key="section.id"
										type="button"
										class="guide-dot"
										:class="{ current: i === activeIndex }"
										:aria-label="section.title"
										:title="section.title"
										:aria-current="i === activeIndex ? 'step' : undefined"
										@click="goToTopic(section.id)"
									/>
								</div>

								<button
									type="button"
									class="guide-step-btn"
									:disabled="!nextSection"
									:aria-label="
										nextSection
											? `Next: ${nextSection.title}`
											: 'No next topic'
									"
									@click="nextSection && goToTopic(nextSection.id)"
								>
									<LucideIcon name="arrow-right" class="h-4 w-4" />
								</button>
							</div>

							<p class="mt-3 text-center text-xs text-ink-gray-5">
								{{ activeIndex + 1 }} of {{ visibleSections.length }}
								<template v-if="nextSection">
									&middot; Next: {{ nextSection.title }}</template
								>
								<template v-else>
									&middot; You've reached the end of the guide.</template
								>
							</p>
						</div>
					</article>

					<nav
						v-if="onThisPage.length"
						class="hidden shrink-0 lg:sticky lg:top-6 lg:block lg:w-48"
						aria-label="On this page"
					>
						<div class="type-label">On this page</div>
						<ul class="mt-2 flex flex-col gap-1 border-l border-outline-gray-2">
							<li v-for="heading in onThisPage" :key="heading.id">
								<a
									:href="`#${heading.id}`"
									class="-ml-px block border-l-2 border-transparent px-3 py-1 text-sm text-ink-gray-6 hover:border-outline-gray-4 hover:text-ink-gray-9"
									@click.prevent="scrollToHeading(heading.id)"
								>
									{{ heading.text }}
								</a>
							</li>
						</ul>
					</nav>
				</div>
			</template>
		</div>
	</AppLayout>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import AppLayout from "@/layouts/AppLayout.vue";
import LucideIcon from "@/components/LucideIcon.vue";
import SkeletonList from "@/components/SkeletonList.vue";
import { pageTitle } from "@/data/pageTitle";
import { sidebarItemsResource } from "@/data/sidebarItems";
import { GUIDE_GROUP_ORDER, GUIDE_SECTIONS } from "@/data/userGuideContent";

const props = defineProps({
	// '/user-guide/:topicId?' - a real, shareable URL per topic.
	topicId: { type: String, default: null },
});

const router = useRouter();
const guideRoot = ref(null);

// Route slugs of every page in the user's own sidebar (already filtered by
// role and permission server-side).
const allowedRoutes = computed(() => {
	const routes = new Set();
	for (const item of sidebarItemsResource.data || []) {
		if (item.is_group) for (const child of item.children || []) routes.add(child.route);
		else routes.add(item.route);
	}
	return routes;
});
const loadingNav = computed(() => !sidebarItemsResource.data && sidebarItemsResource.loading);

const visibleSections = computed(() =>
	GUIDE_SECTIONS.filter((s) => !s.route || allowedRoutes.value.has(s.route))
);

const guideGroups = computed(() => {
	const byLabel = new Map();
	for (const section of visibleSections.value) {
		const label = GUIDE_GROUP_ORDER.includes(section.group) ? section.group : "More";
		if (!byLabel.has(label)) byLabel.set(label, []);
		byLabel.get(label).push(section);
	}
	return [...GUIDE_GROUP_ORDER, "More"]
		.filter((label) => byLabel.has(label))
		.map((label) => ({ label, sections: byLabel.get(label) }));
});

const activeIndex = computed(() => visibleSections.value.findIndex((s) => s.id === props.topicId));
const activeSection = computed(() => visibleSections.value[activeIndex.value] || null);
const previousSection = computed(() =>
	activeIndex.value > 0 ? visibleSections.value[activeIndex.value - 1] : null
);
const nextSection = computed(() =>
	activeIndex.value >= 0 && activeIndex.value < visibleSections.value.length - 1
		? visibleSections.value[activeIndex.value + 1]
		: null
);

// Title for the mobile header bar and the top bar's breadcrumb.
watch(
	activeSection,
	(section) => {
		pageTitle.value = section ? section.title : "User Guide";
	},
	{ immediate: true }
);

function topicRoute(id) {
	return id ? { name: "UserGuide", params: { topicId: id } } : { name: "UserGuide" };
}

// AppLayout's <main> is the scrolling element, not window.
function scrollParent() {
	return guideRoot.value?.closest("main");
}

function goToTopic(id) {
	router.push(topicRoute(id));
	scrollParent()?.scrollTo({ top: 0, behavior: "smooth" });
}

// A plain #hash link would change the route (and the app's history); scroll
// the heading into view instead.
function scrollToHeading(id) {
	document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Left/Right arrow keys move between topics in the article view - not while
// typing in a field, and not while a dialog (search, Flow) has focus.
function handleKeydown(e) {
	if (!activeSection.value || e.altKey || e.ctrlKey || e.metaKey) return;
	const el = document.activeElement;
	if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)))
		return;
	if (el?.closest?.("[role=dialog], flow-launcher")) return;
	if (e.key === "ArrowRight" && nextSection.value) goToTopic(nextSection.value.id);
	if (e.key === "ArrowLeft" && previousSection.value) goToTopic(previousSection.value.id);
}
onMounted(() => {
	document.addEventListener("keydown", handleKeydown);
	if (!sidebarItemsResource.data && !sidebarItemsResource.loading)
		sidebarItemsResource.fetch?.();
});
onUnmounted(() => document.removeEventListener("keydown", handleKeydown));

// The right rail reads the article's own rendered <h3>s rather than a
// hand-kept second copy that could drift.
const articleBody = ref(null);
const onThisPage = ref([]);
watch(
	() => activeSection.value?.id,
	async (id) => {
		onThisPage.value = [];
		if (!id) return;
		await nextTick();
		const headings = articleBody.value?.querySelectorAll("h3") || [];
		onThisPage.value = Array.from(headings).map((h, i) => {
			if (!h.id) h.id = `${id}-heading-${i}`;
			return { id: h.id, text: h.textContent };
		});
	},
	{ immediate: true }
);
</script>

<style scoped>
.guide-card {
	transition: transform 150ms ease-out, box-shadow 150ms ease-out, border-color 150ms ease-out;
}
.guide-card:hover {
	transform: translateY(-1px);
	border-color: var(--outline-gray-3);
	box-shadow: 0 4px 12px rgb(0 0 0 / 0.06);
}
.guide-card:active {
	transform: scale(0.99);
}
.guide-card:focus-visible {
	outline: 2px solid var(--ink-gray-8);
	outline-offset: 2px;
}
.guide-card-icon {
	transition: background-color 150ms ease-out, color 150ms ease-out;
}
.guide-card:hover .guide-card-icon {
	background: var(--ink-gray-9);
	color: var(--surface-white);
}

.guide-title {
	font-size: 1.5rem;
	font-weight: 700;
	line-height: 1.25;
	letter-spacing: -0.015em;
	color: var(--ink-gray-9);
}

.guide-step-btn {
	display: flex;
	height: 2.25rem;
	width: 2.25rem;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 999px;
	background: var(--ink-gray-9);
	color: var(--surface-white);
	transition: opacity 120ms ease-out;
}
.guide-step-btn:hover:not(:disabled) {
	opacity: 0.85;
}
.guide-step-btn:disabled {
	cursor: not-allowed;
	background: var(--surface-gray-2);
	color: var(--ink-gray-4);
}
.guide-dot {
	height: 0.625rem;
	width: 0.625rem;
	flex-shrink: 0;
	border-radius: 999px;
	background: var(--surface-gray-4);
	transition: width 150ms ease-out, background-color 150ms ease-out;
}
.guide-dot:hover {
	background: var(--ink-gray-4);
}
.guide-dot.current {
	width: 1.5rem;
	background: var(--ink-gray-9);
}

/* Article body (v-html): a reading scale, not UI density. */
.guide-prose :deep(p),
.guide-prose :deep(li) {
	font-size: 1rem;
	line-height: 1.7;
	color: var(--ink-gray-7);
}
.guide-prose :deep(p) {
	margin-top: 1em;
}
.guide-prose :deep(p:first-child) {
	margin-top: 0;
}
.guide-prose :deep(h3) {
	margin-top: 1.75em;
	margin-bottom: 0.5em;
	font-size: 1.0625rem;
	font-weight: 600;
	letter-spacing: -0.01em;
	color: var(--ink-gray-9);
	scroll-margin-top: 1rem;
}
.guide-prose :deep(ul) {
	margin-top: 1em;
	padding-left: 1.3em;
	list-style: disc;
}
.guide-prose :deep(li) {
	margin-top: 0.4em;
}
.guide-prose :deep(li::marker) {
	color: var(--ink-gray-4);
}
/* A bullet that starts with an icon uses the icon as its marker, with a
hanging indent: wrapped lines stay aligned with the text, not under the icon. */
.guide-prose :deep(li:has(> svg.guide-icon)) {
	position: relative;
	list-style: none;
	margin-left: -1.3em;
	padding-left: 1.7em;
}
.guide-prose :deep(.guide-icon) {
	position: absolute;
	left: 0;
	top: 0.3em;
	width: 1.1em;
	height: 1.1em;
	color: var(--ink-gray-5);
}
/* A phone gets a slightly tighter reading size. */
@media (max-width: 639px) {
	.guide-prose :deep(p),
	.guide-prose :deep(li) {
		font-size: 0.9375rem;
		line-height: 1.6;
	}
}
/* Long unbroken text (an email address) wraps instead of overflowing. */
.guide-prose {
	overflow-wrap: anywhere;
}
.guide-prose :deep(strong) {
	font-weight: 600;
	color: var(--ink-gray-9);
}
.guide-prose :deep(em) {
	font-style: normal;
	font-weight: 500;
	color: var(--ink-gray-8);
}
.guide-prose :deep(.guide-inline-image) {
	display: block;
	width: 100%;
	margin-top: 0.75em;
	margin-bottom: 1.25em;
	border-radius: 0.375rem;
	border: 1px solid var(--outline-gray-2);
}
/* Small or phone screenshots at a readable size, not stretched. */
.guide-prose :deep(.guide-inline-image-narrow) {
	width: auto;
	max-width: min(100%, 22rem);
	margin-left: auto;
	margin-right: auto;
}
/* Phone screenshots side by side, centred, the same width; they stack on a
narrow screen. */
.guide-prose :deep(.guide-shot-row) {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 18rem));
	justify-content: center;
	align-items: start;
	gap: 1.5rem;
	margin-top: 0.75em;
	margin-bottom: 1.25em;
}
.guide-prose :deep(.guide-shot-row .guide-inline-image) {
	width: 100%;
	max-width: none;
	margin: 0;
}
/* Screenshots are captured in light mode - tone them down on a dark page. */
:global([data-theme="dark"] .guide-hero),
:global([data-theme="dark"] .guide-inline-image) {
	filter: brightness(0.88);
}
</style>
