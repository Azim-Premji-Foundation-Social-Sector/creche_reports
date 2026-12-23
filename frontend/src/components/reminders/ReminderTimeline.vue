<!--
  One report month on a line: the due date (Settings' due day of the next month) in the
  middle, each reminder rule as a lane with a dot on the day its first email
  goes and smaller dots for its repeats. Shows the admin at a glance how the
  reminders space out around the deadline. Used on the Reminders page (every
  rule, a lane opens it) and in the editor (the rule being edited, live).
-->
<template>
	<div class="rt" :class="{ 'rt-compact': compact }">
		<div class="rt-grid" :style="{ '--rows': lanes.length || 1 }">
			<!-- names -->
			<div class="rt-names">
				<template v-for="l in lanes" :key="l.key">
					<button
						v-if="!compact"
						type="button"
						class="rt-name"
						:class="{ off: !l.enabled, active: l.key === activeKey }"
						:title="`${l.label} · ${l.timing}`"
						@click="$emit('open', l.key)"
					>
						<span class="truncate">{{ l.label }}</span>
					</button>
				</template>
			</div>

			<!-- track -->
			<div class="rt-track" :class="{ 'col-span-2': compact }">
				<span class="rt-overdue" :style="{ left: pct(0) + '%' }" aria-hidden="true" />
				<span class="rt-due" :style="{ left: pct(0) + '%' }" aria-hidden="true" />
				<div v-if="!lanes.length" class="rt-lane">
					<span class="text-sm text-ink-gray-4">No reminders yet</span>
				</div>
				<div
					v-for="l in lanes"
					:key="l.key"
					class="rt-lane"
					:class="{ off: !l.enabled, active: l.key === activeKey }"
				>
					<span
						v-if="l.points.length > 1"
						class="rt-span"
						:style="{
							left: pct(l.points[0]) + '%',
							width: pct(l.points.at(-1)) - pct(l.points[0]) + '%',
						}"
						aria-hidden="true"
					/>
					<span
						v-if="l.more"
						class="rt-more"
						:style="{ left: pct(hi) + '%' }"
						aria-hidden="true"
					/>
					<span
						v-for="(p, i) in l.points"
						:key="p"
						class="rt-dot"
						:class="{ first: i === 0 }"
						:style="{ left: pct(p) + '%', '--i': i }"
						:title="`${l.label}: ${fmtDay(addDays(due, p), dayLong)} (${offsetText(
							p
						)})`"
					/>
				</div>
			</div>
		</div>

		<!-- axis -->
		<div class="rt-axis" :class="{ 'rt-axis-full': compact }">
			<span
				v-for="t in ticks"
				:key="t"
				class="rt-tick"
				:class="{ due: t === 0 }"
				:style="{ left: pct(t) + '%' }"
			>
				<span class="rt-tick-top">{{
					t === 0 ? "Due" : (t > 0 ? "+" : "") + t + "d"
				}}</span>
				<span class="rt-tick-date">{{ fmtDay(addDays(due, t)) }}</span>
			</span>
		</div>
	</div>
</template>

<script setup>
import { computed } from "vue";
import {
	addDays,
	firstOffset,
	fmtDay,
	nextDue,
	offsetText,
	repeatEvery,
	timingText,
} from "@/data/reminders";

const props = defineProps({
	rules: { type: Array, default: () => [] },
	activeKey: { type: [String, Number], default: null },
	compact: { type: Boolean, default: false },
	today: { type: Date, default: () => new Date() },
	dueDay: { type: Number, default: 5 },
});
defineEmits(["open"]);

const dayLong = { weekday: "short", day: "numeric", month: "short" };
const due = computed(() => nextDue(props.today, props.dueDay).due);

// Range in days around the due date: a little either side of every rule's
// first email, and two repeats of a repeating one.
const range = computed(() => {
	let lo = -7;
	let hi = 14;
	for (const r of props.rules) {
		const f = firstOffset(r);
		const rep = repeatEvery(r);
		lo = Math.min(lo, f - 2);
		hi = Math.max(hi, f + (rep ? rep * 3 : 0) + 2);
	}
	return { lo: Math.max(lo, -62), hi: Math.min(hi, 75) };
});
const lo = computed(() => range.value.lo);
const hi = computed(() => range.value.hi);

function pct(o) {
	return ((o - lo.value) / (hi.value - lo.value)) * 100;
}

const lanes = computed(() =>
	props.rules.map((r, i) => {
		const first = firstOffset(r);
		const rep = repeatEvery(r);
		const points = [first];
		if (rep)
			for (let o = first + rep; o <= hi.value && points.length < 40; o += rep)
				points.push(o);
		return {
			key: r.name || `new-${i}`,
			label: r.rule_name || "Untitled reminder",
			enabled: !!r.enabled,
			timing: timingText(r),
			points,
			more: rep > 0,
		};
	})
);

const ticks = computed(() => {
	const span = hi.value - lo.value;
	const step = span > 60 ? 14 : 7;
	const out = [];
	for (let t = Math.ceil(lo.value / step) * step; t <= hi.value; t += step) out.push(t);
	if (!out.includes(0)) out.push(0);
	return out.sort((a, b) => a - b);
});
</script>

<style scoped>
.rt {
	--lane: 36px;
	--accent: var(--ink-blue-2, #2563eb);
	--accent-soft: var(--surface-blue-2, #dbeafe);
	position: relative;
}
.rt-compact {
	--lane: 30px;
}
.rt-grid {
	display: grid;
	grid-template-columns: minmax(0, 9.5rem) minmax(0, 1fr);
	column-gap: 12px;
}
@media (max-width: 639px) {
	.rt-grid {
		grid-template-columns: minmax(0, 6.5rem) minmax(0, 1fr);
	}
}
.rt-compact .rt-grid {
	grid-template-columns: minmax(0, 1fr);
}
.rt-compact .rt-names {
	display: none;
}
.rt-name {
	display: flex;
	height: var(--lane);
	width: 100%;
	align-items: center;
	border-radius: 6px;
	padding: 0 8px;
	text-align: left;
	font-size: 0.8125rem;
	font-weight: 500;
	color: var(--ink-gray-8);
	transition: background-color 120ms ease;
}
.rt-name:hover,
.rt-name.active {
	background: var(--surface-gray-2);
}
.rt-name:focus-visible {
	outline: 2px solid var(--outline-gray-4);
	outline-offset: -2px;
}
.rt-name.off {
	color: var(--ink-gray-4);
}
.rt-track {
	position: relative;
	border-left: 1px solid transparent;
}
.rt-overdue {
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	background: var(--surface-red-1);
	border-radius: 0 6px 6px 0;
}
.rt-due {
	position: absolute;
	top: -4px;
	bottom: -4px;
	width: 0;
	border-left: 2px solid var(--ink-red-3, #dc2626);
	transform: translateX(-1px);
}
.rt-lane {
	position: relative;
	display: flex;
	height: var(--lane);
	align-items: center;
}
.rt-lane::before {
	content: "";
	position: absolute;
	left: 0;
	right: 0;
	top: 50%;
	border-top: 1px dashed var(--outline-gray-2);
}
.rt-span {
	position: absolute;
	top: 50%;
	height: 2px;
	transform: translateY(-50%);
	background: var(--accent);
	opacity: 0.35;
}
.rt-more {
	position: absolute;
	top: 50%;
	width: 0;
	height: 0;
	transform: translate(-100%, -50%);
	border-top: 4px solid transparent;
	border-bottom: 4px solid transparent;
	border-left: 6px solid var(--accent);
	opacity: 0.5;
}
.rt-dot {
	position: absolute;
	top: 50%;
	width: 8px;
	height: 8px;
	border-radius: 999px;
	background: var(--surface-white);
	border: 2px solid var(--accent);
	transform: translate(-50%, -50%);
	transition: transform 140ms ease-out;
	animation: rt-pop 260ms ease-out both;
	animation-delay: calc(var(--i) * 30ms);
}
.rt-dot.first {
	width: 14px;
	height: 14px;
	background: var(--accent);
	box-shadow: 0 0 0 3px var(--surface-white);
}
.rt-dot:hover {
	transform: translate(-50%, -50%) scale(1.25);
}
.rt-lane.off {
	--accent: var(--ink-gray-4);
}
.rt-lane.off .rt-dot {
	border-style: dashed;
}
@keyframes rt-pop {
	from {
		opacity: 0;
		transform: translate(-50%, -50%) scale(0.4);
	}
}
@media (prefers-reduced-motion: reduce) {
	.rt-dot {
		animation: none;
		transition: none;
	}
}
.rt-axis {
	position: relative;
	height: 34px;
	margin-left: calc(9.5rem + 12px);
	margin-top: 6px;
	border-top: 1px solid var(--outline-gray-2);
}
@media (max-width: 639px) {
	.rt-axis {
		margin-left: calc(6.5rem + 12px);
	}
}
.rt-axis-full,
.rt-compact .rt-axis {
	margin-left: 0;
}
.rt-tick {
	position: absolute;
	top: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
	transform: translateX(-50%);
	padding-top: 4px;
	white-space: nowrap;
	line-height: 1.2;
}
.rt-tick::before {
	content: "";
	position: absolute;
	top: -1px;
	height: 5px;
	border-left: 1px solid var(--outline-gray-3);
}
.rt-tick-top {
	font-size: 0.6875rem;
	font-weight: 500;
	color: var(--ink-gray-6);
}
.rt-tick-date {
	font-size: 0.6875rem;
	color: var(--ink-gray-4);
}
.rt-tick.due .rt-tick-top {
	color: var(--ink-red-3, #dc2626);
	font-weight: 600;
}
</style>
