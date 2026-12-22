<template>
	<!-- The creche programme as background decoration: Foundation, Partner NGO, Creche
  and Children as icons only - no labels, no connecting routes (user's requests).
  They move like Budget MIS's login icons (user's request): a fade-in, then a slow
  drift + tilt, each icon on its own speed and phase. Icons sit at the sides so the
  form stays clear; the viewBox scales with "meet", so it never crops. Login shows
  it from lg. -->
	<svg
		class="programme-flow"
		viewBox="0 0 1440 900"
		preserveAspectRatio="xMidYMid meet"
		aria-hidden="true"
		focusable="false"
	>
		<g v-for="n in nodes" :key="n.id" :transform="`translate(${n.x} ${n.y})`">
			<g class="pf-float" :style="{ '--dur': `${n.dur}s`, '--delay': `${n.delay}s` }">
				<circle r="34" class="pf-node" />
				<LucideIcon
					:name="n.icon"
					class="pf-icon"
					x="-14"
					y="-14"
					width="28"
					height="28"
					stroke-width="1.75"
				/>
			</g>
		</g>
	</svg>
</template>

<script setup>
import LucideIcon from "@/components/LucideIcon.vue";

// dur/delay as in Budget MIS's floatingIcons: 9-13s drifts, negative delays so
// they are already out of step on load.
const nodes = [
	{ id: "foundation", x: 170, y: 170, icon: "landmark", dur: 9, delay: 0 },
	{ id: "ngo-a", x: 300, y: 500, icon: "heart-handshake", dur: 11, delay: -3 },
	{ id: "ngo-b", x: 1190, y: 210, icon: "heart-handshake", dur: 10, delay: -5 },
	{ id: "creche-a", x: 150, y: 760, icon: "house-heart", dur: 12, delay: -2 },
	{ id: "creche-b", x: 1290, y: 530, icon: "house-heart", dur: 9, delay: -6 },
	{ id: "kids-a", x: 430, y: 790, icon: "baby", dur: 10, delay: -4 },
	{ id: "kids-b", x: 1110, y: 790, icon: "baby", dur: 13, delay: -7 },
];
</script>

<style scoped>
.programme-flow {
	--pf-line: rgb(30 95 168 / 0.22);
	--pf-ink: #1e5fa8;
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
}
:global([data-theme="dark"] .programme-flow) {
	--pf-line: rgb(147 197 253 / 0.22);
	--pf-ink: #93c5fd;
}

.pf-node {
	fill: var(--surface-white);
	stroke: var(--pf-line);
	stroke-width: 1.5;
}
.pf-icon {
	color: var(--pf-ink);
	opacity: 0.75;
}

/* Budget MIS's login-float: fade in once, then drift and tilt. */
.pf-float {
	opacity: 0;
	transform-box: fill-box;
	transform-origin: center;
	animation: pf-in 1s ease-out 0.4s forwards,
		pf-drift var(--dur, 10s) ease-in-out var(--delay, 0s) infinite;
}
@keyframes pf-in {
	to {
		opacity: 1;
	}
}
@keyframes pf-drift {
	0%,
	100% {
		transform: translate(0, 0) rotate(-4deg);
	}
	50% {
		transform: translate(8px, -18px) rotate(6deg);
	}
}

@media (prefers-reduced-motion: reduce) {
	.pf-float {
		animation: none;
		opacity: 1;
	}
}
</style>
