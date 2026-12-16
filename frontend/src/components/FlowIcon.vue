<template>
	<!-- Flow's phone-tab icon: Lucide's `sparkles` (the usual "AI" glyph),
  drawn as a line icon like the other tabs (stroke width from the parent's
  .tab-icon) but stroked with a teal->blue gradient so the assistant reads as
  AI at a glance. userSpaceOnUse: an objectBoundingBox gradient does not paint
  the zero-width "+" strokes. Colours: --flow-ai-a/b (set in MobileNav.vue,
  lighter steps in dark theme). -->
	<svg
		viewBox="0 0 24 24"
		fill="none"
		:stroke="`url(#${gid})`"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<defs>
			<linearGradient :id="gid" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">
				<stop offset="0" stop-color="var(--flow-ai-a, #0d9488)" />
				<stop offset="1" stop-color="var(--flow-ai-b, #2563eb)" />
			</linearGradient>
		</defs>
		<path
			d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"
		/>
		<path d="M20 2v4" />
		<path d="M22 4h-4" />
		<circle cx="4" cy="20" r="2" />
	</svg>
</template>

<script>
// Gradient ids are document-global: one per instance.
let seq = 0;
</script>

<script setup>
const gid = `flow-ai-grad-${++seq}`;
</script>
