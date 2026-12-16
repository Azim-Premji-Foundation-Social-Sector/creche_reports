<template>
	<!-- Flow's mark: one large four-point sparkle and a small one at its top
  right. Filled with the Flow gradient (--flow-a/b/c, set where it is used)
  or, with :plain, with currentColor (e.g. white on the filled "open" state).
  Shared by the navbar button and the phone tab bar. -->
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<defs v-if="!plain">
			<linearGradient :id="gid" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="var(--flow-a, #0f9d8a)" />
				<stop offset="0.55" stop-color="var(--flow-b, #2f6fde)" />
				<stop offset="1" stop-color="var(--flow-c, #f59e0b)" />
			</linearGradient>
		</defs>
		<g :fill="plain ? 'currentColor' : `url(#${gid})`">
			<!-- Drawn to fill and centre in the 24 box (bbox 2..22 both ways). -->
			<path d="M11 4Q12 12 20 13Q12 14 11 22Q10 14 2 13Q10 12 11 4Z" />
			<path
				d="M19 1.5Q19.35 4.15 22 4.5Q19.35 4.85 19 7.5Q18.65 4.85 16 4.5Q18.65 4.15 19 1.5Z"
			/>
		</g>
	</svg>
</template>

<script>
// Each instance needs its own gradient id (ids are document-global).
let seq = 0;
</script>

<script setup>
defineProps({ plain: { type: Boolean, default: false } });
const gid = `flow-mark-grad-${++seq}`;
</script>
