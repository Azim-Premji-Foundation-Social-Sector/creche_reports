<!--
  Master Data & Settings > Utilisation Reminders: the reminder emails partners
  get while a utilisation report is pending. DoctypeListSwitch.vue shows this
  page for the "Creche Reminder Settings" sidebar link (route
  /reminder-settings) in place of the single's generic form.

  Any number of reminders (Creche Reminder Rule), each with its own timing
  around the due date (Settings' "Report due on" day of the next month, 5th by
  default, also editable on the Schedule card), subject and message - e.g.
  a nudge before, a notice on the day, a firm note every week after. The
  rules engine and sending are server-side (api/reminders.py, hourly job,
  System Manager only); this page lists the rules on a timeline, shows who
  gets what in the next weeks and what was sent, and edits a rule in
  its own page, pages/ReminderRulePage.vue (/reminder-settings/<rule> or /new;
  live preview + test send).
-->
<template>
	<AppLayout>
		<PageHeader>
			<template #title>
				<h1 class="type-page-title">Utilisation reminders</h1>
			</template>
			<template #actions>
				<Button label="Reload" tooltip="Reload" :loading="loading" @click="load">
					<LucideIcon name="refresh-cw" class="h-4 w-4" />
				</Button>
				<Button @click="settingsOpen = true">
					<template #prefix><LucideIcon name="settings-2" class="h-4 w-4" /></template>
					Settings
				</Button>
				<Button variant="solid" :disabled="!data" @click="openRule(null)">
					<template #prefix><LucideIcon name="plus" class="h-4 w-4" /></template>
					New reminder
				</Button>
			</template>
		</PageHeader>

		<ErrorMessage v-if="error" :message="error" class="mb-4" />

		<!-- Loading: the page's shape -->
		<div v-if="!data && !error" aria-busy="true" class="space-y-5">
			<Skeleton width="100%" height="4.5rem" />
			<Skeleton width="100%" height="11rem" />
			<Skeleton width="100%" height="14rem" />
		</div>

		<div v-else-if="data" class="ur space-y-6">
			<!-- Status -->
			<div class="ur-cells">
				<div class="ur-cell">
					<span class="type-card-title !text-ink-gray-5">Scheduled sending</span>
					<div class="flex items-center gap-2">
						<Switch
							v-model="sendingOn"
							:disabled="savingSettings"
							label=""
							size="sm"
							aria-label="Scheduled sending"
						/>
						<span class="type-metric" :class="sendingOn ? '' : '!text-ink-gray-4'">
							{{ sendingOn ? "On" : "Paused" }}
						</span>
					</div>
					<span class="text-xs text-ink-gray-5">
						Daily at {{ fmtHour(data.settings.send_hour)
						}}{{ data.settings.send_on_weekends ? "" : ", weekdays" }}
					</span>
				</div>
				<div class="ur-cell">
					<span class="type-card-title !text-ink-gray-5">Partners overdue</span>
					<span
						class="type-metric"
						:class="data.overdue_partners ? '!text-ink-red-3' : ''"
					>
						{{ data.overdue_partners }}
					</span>
					<span class="text-xs text-ink-gray-5">Report past its due date</span>
				</div>
				<div class="ur-cell">
					<span class="type-card-title !text-ink-gray-5">Next send</span>
					<template v-if="nextSend">
						<span class="type-metric">{{ relDay(nextSend.date) }}</span>
						<span class="truncate text-xs text-ink-gray-5">
							{{ ruleName(nextSend.rule) }} ·
							{{ plural(nextSend.partners.length, "partner") }}
						</span>
					</template>
					<template v-else>
						<span class="type-metric !text-ink-gray-4">None</span>
						<span class="text-xs text-ink-gray-5"
							>Nothing due in {{ FORECAST }} days</span
						>
					</template>
				</div>
				<div class="ur-cell">
					<span class="type-card-title !text-ink-gray-5">Sent, last 30 days</span>
					<span class="type-metric">{{ recent.sent }}</span>
					<span
						class="text-xs"
						:class="recent.missed ? 'text-ink-amber-3' : 'text-ink-gray-5'"
					>
						{{
							recent.missed
								? `${recent.missed} not delivered`
								: "All delivered to the queue"
						}}
					</span>
				</div>
			</div>

			<!-- Timeline -->
			<section class="ur-card">
				<header class="ur-card-head">
					<div class="min-w-0">
						<h2 class="type-section-title">Schedule</h2>
						<p class="mt-0.5 text-sm text-ink-gray-5">
							The {{ fmtMonth(due.month) }} report, due
							{{ fmtDay(due.due, longDay) }}
						</p>
						<div class="ur-dueday">
							<LucideIcon
								name="calendar-check"
								class="h-3.5 w-3.5 text-ink-gray-5"
							/>
							<span>Reports are due on the</span>
							<Select
								class="w-[4.75rem]"
								:model-value="String(dueDay)"
								:options="dueDays"
								:disabled="savingSettings"
								aria-label="Report due day"
								@update:model-value="
									(v) => v && v !== String(dueDay) && setDueDay(v)
								"
							/>
							<span>of the next month</span>
						</div>
					</div>
					<div class="ur-legend" aria-hidden="true">
						<span><i class="dot first" />First email</span>
						<span><i class="dot" />Repeat</span>
						<span><i class="band" />Overdue</span>
					</div>
				</header>
				<div class="px-4 pb-3 pt-2 sm:px-5">
					<ReminderTimeline
						:rules="sortedRules"
						:due-day="dueDay"
						:today="parseDay(data.today)"
						@open="(k) => openRule(rule(k))"
					/>
				</div>
			</section>

			<!-- Rules -->
			<section>
				<div class="mb-3 flex items-center justify-between gap-3">
					<h2 class="type-section-title">
						Reminders
						<span class="ml-1 text-sm font-normal text-ink-gray-5">{{
							data.rules.length
						}}</span>
					</h2>
				</div>

				<div v-if="!data.rules.length" class="ur-empty">
					<LucideIcon name="bell-plus" class="h-6 w-6 text-ink-gray-4" />
					<p class="text-base font-medium text-ink-gray-8">No reminders yet</p>
					<p class="max-w-sm text-sm text-ink-gray-5">
						Add one for each point you want partners to hear from you: before the due
						date, on it, or after it.
					</p>
					<Button variant="solid" class="mt-2" @click="openRule(null)">
						<template #prefix><LucideIcon name="plus" class="h-4 w-4" /></template>
						New reminder
					</Button>
				</div>

				<ul v-else class="ur-rules">
					<li
						v-for="r in sortedRules"
						:key="r.name"
						class="ur-rule"
						:class="{ off: !r.enabled }"
					>
						<span class="ur-when" :class="whenTone(r)">
							<span class="ur-when-n">{{ whenBig(r) }}</span>
							<span class="ur-when-l">{{ whenSmall(r) }}</span>
						</span>

						<button type="button" class="ur-rule-main" @click="openRule(r)">
							<span class="flex min-w-0 items-center gap-2">
								<span class="truncate text-base font-medium text-ink-gray-9">
									{{ r.rule_name }}
								</span>
								<Badge
									v-if="!r.enabled"
									variant="subtle"
									theme="gray"
									size="sm"
									label="Off"
								/>
							</span>
							<span class="truncate text-sm text-ink-gray-6">{{
								timingText(r)
							}}</span>
							<span class="ur-subject">
								<LucideIcon name="mail" class="h-3.5 w-3.5 shrink-0" />
								<span class="truncate" v-html="markTokens(r.subject)" />
							</span>
							<span class="ur-tags">
								<span v-if="r.min_months_pending > 1" class="ur-tag">
									{{ r.min_months_pending }}+ months pending
								</span>
								<span v-if="scopeTag(r)" class="ur-tag" :title="scopeTitle(r)">
									{{ scopeTag(r) }}
								</span>
								<span v-if="!Number(r.send_to_partner)" class="ur-tag ur-tag-warn">
									Not to partners
								</span>
								<span v-if="r.to_emails" class="ur-tag" :title="r.to_emails">
									To +{{ r.to_emails.split(",").length }}
								</span>
								<span v-if="r.cc" class="ur-tag" :title="r.cc">
									CC {{ r.cc.split(",").length }}
								</span>
								<span v-if="r.bcc" class="ur-tag" :title="r.bcc">
									BCC {{ r.bcc.split(",").length }}
								</span>
								<span v-if="r.max_sends && repeatEvery(r)" class="ur-tag">
									Max {{ r.max_sends }} per report
								</span>
								<span class="ur-tag">
									{{ r.sent_count ? `Sent ${r.sent_count}` : "Not sent yet"
									}}<template v-if="r.last_sent_on"
										>, last {{ fmtDay(r.last_sent_on) }}</template
									>
								</span>
							</span>
						</button>

						<div class="ur-rule-side">
							<Switch
								:model-value="!!r.enabled"
								label=""
								size="sm"
								:aria-label="`${r.enabled ? 'Turn off' : 'Turn on'} ${
									r.rule_name
								}`"
								@update:model-value="(v) => setEnabled(r, v)"
							/>
							<Dropdown :options="ruleMenu(r)" placement="right">
								<Button variant="ghost" label="More">
									<LucideIcon name="ellipsis" class="h-4 w-4" />
								</Button>
							</Dropdown>
						</div>
					</li>
				</ul>
			</section>

			<!-- Coming up + history -->
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
				<section class="ur-card">
					<header class="ur-card-head">
						<div>
							<h2 class="type-section-title">Coming up</h2>
							<p class="mt-0.5 text-sm text-ink-gray-5">
								Next {{ FORECAST }} days, if nothing is filed
							</p>
						</div>
					</header>
					<p v-if="!upcoming.length" class="px-5 pb-5 text-sm text-ink-gray-5">
						No reminder is due to go out.
					</p>
					<ol v-else class="ur-up">
						<li
							v-for="g in upcoming.slice(0, upShown)"
							:key="g.date"
							class="ur-up-day"
						>
							<span class="ur-date" :class="{ today: g.date === data.today }">
								<span class="ur-date-d">{{ parseDay(g.date).getDate() }}</span>
								<span class="ur-date-m">{{
									fmtDay(g.date, { month: "short" })
								}}</span>
							</span>
							<div class="min-w-0 flex-1 space-y-1.5">
								<span class="block text-xs text-ink-gray-5">{{
									relDay(g.date)
								}}</span>
								<div v-for="it in g.items" :key="it.rule" class="min-w-0">
									<button
										type="button"
										class="text-left text-sm font-medium text-ink-gray-8 hover:underline"
										@click="openRule(rule(it.rule))"
									>
										{{ ruleName(it.rule) }}
									</button>
									<p
										class="truncate text-sm text-ink-gray-5"
										:title="it.partners.map((p) => p.partner_name).join(', ')"
									>
										{{ partnerText(it.partners) }}
										<span
											v-if="it.partners.some((p) => !p.email)"
											class="text-ink-amber-3"
										>
											·
											{{ it.partners.filter((p) => !p.email).length }}
											without email
										</span>
									</p>
								</div>
							</div>
						</li>
					</ol>
					<div v-if="upcoming.length > upShown" class="px-5 pb-4">
						<Button variant="ghost" @click="upShown += 8">Show more days</Button>
					</div>
				</section>

				<section class="ur-card">
					<header class="ur-card-head">
						<div>
							<h2 class="type-section-title">Sent emails</h2>
							<p class="mt-0.5 text-sm text-ink-gray-5">
								Latest {{ data.log.length }}
							</p>
						</div>
						<TabButtons v-model="logFilter" :buttons="logTabs" />
					</header>
					<p v-if="!logRows.length" class="px-5 pb-5 text-sm text-ink-gray-5">
						Nothing here yet.
					</p>
					<div v-else class="overflow-x-auto">
						<table class="ur-table">
							<thead>
								<tr>
									<th class="w-[5.5rem]">Date</th>
									<th>Partner</th>
									<th class="max-sm:hidden">Reminder</th>
									<th class="w-[6.5rem]">Status</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="l in logRows.slice(0, logShown)" :key="l.name">
									<td class="tabular-nums text-ink-gray-6">
										{{ fmtDay(l.sent_on) }}
									</td>
									<td>
										<span class="block truncate text-ink-gray-8">
											{{ l.partner_name || "—" }}
										</span>
										<span
											class="block truncate text-xs text-ink-gray-5"
											:title="l.subject"
										>
											{{ l.recipients || "No email on file" }}
										</span>
									</td>
									<td class="max-sm:hidden">
										<span class="block truncate text-ink-gray-7">{{
											l.rule_name
										}}</span>
									</td>
									<td>
										<Badge
											variant="subtle"
											size="sm"
											:theme="statusTheme(l)"
											:label="l.is_test ? 'Test' : l.status"
											:title="l.error || ''"
										/>
									</td>
								</tr>
							</tbody>
						</table>
					</div>
					<div v-if="logRows.length > logShown" class="px-5 py-3">
						<Button variant="ghost" @click="logShown += 20">Show more</Button>
					</div>
				</section>
			</div>
		</div>

		<!-- Editor -->
		<!-- Settings -->
		<Dialog v-model="settingsOpen" :options="{ size: 'md', title: 'Reminder settings' }">
			<template #body-content>
				<div v-if="data" class="flex flex-col gap-4">
					<Switch
						v-model="settingsForm.enabled"
						label="Send scheduled reminders"
						description="Off pauses every reminder without changing them."
						size="sm"
					/>
					<div class="grid grid-cols-2 gap-3">
						<div class="min-w-0">
							<span class="mb-1.5 block text-xs text-ink-gray-5">Report due on</span>
							<Select
								v-model="settingsForm.report_due_day"
								class="w-full"
								:options="dueDays"
							/>
						</div>
						<div class="min-w-0">
							<span class="mb-1.5 block text-xs text-ink-gray-5">Send at</span>
							<Select
								v-model="settingsForm.send_hour"
								class="w-full"
								:options="hours"
							/>
						</div>
					</div>
					<p class="-mt-2 text-xs text-ink-gray-5">
						Reports are due on that day of the month after the report month. Reminders,
						days overdue and Home's pending count follow it.
					</p>
					<FormControl
						v-model="settingsForm.default_cc"
						type="text"
						label="Always CC"
						placeholder="finance@example.org"
						description="Copied on every reminder, as well as each reminder's own CC."
					/>
					<FormControl
						v-model="settingsForm.reply_to"
						type="email"
						label="Reply-To"
						placeholder="finance@example.org"
						description="Where partners' replies go. Empty = the sending email account."
					/>
					<Switch
						v-model="settingsForm.send_on_weekends"
						label="Send on Saturdays and Sundays"
						description="Off: weekend reminders go out together on Monday."
						size="sm"
					/>
					<p v-if="data.settings.last_run_on" class="text-xs text-ink-gray-5">
						Last run {{ fmtDay(data.settings.last_run_on, longDay) }}
						<template v-if="data.settings.last_run_summary">
							· {{ data.settings.last_run_summary }}
						</template>
					</p>
					<ErrorMessage v-if="settingsError" :message="settingsError" />
				</div>
			</template>
			<template #actions>
				<div class="flex justify-end gap-2">
					<Button label="Cancel" @click="settingsOpen = false" />
					<Button variant="solid" :loading="savingSettings" @click="saveSettings()"
						>Save</Button
					>
				</div>
			</template>
		</Dialog>
	</AppLayout>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
	Badge,
	Button,
	Dialog,
	Dropdown,
	ErrorMessage,
	FormControl,
	Select,
	Switch,
	TabButtons,
	toast,
} from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import PageHeader from "@/components/PageHeader.vue";
import LucideIcon from "@/components/LucideIcon.vue";
import Skeleton from "@/components/Skeleton.vue";
import ReminderTimeline from "@/components/reminders/ReminderTimeline.vue";
import { pageTitle } from "@/data/pageTitle";
import { fetchV2, postV2 } from "@/composables/useApiV2";
import {
	BEFORE,
	ON,
	firstOffset,
	fmtDay,
	fmtHour,
	fmtMonth,
	DEFAULT_DUE_DAY,
	nextDue,
	ordinal,
	parseDay,
	plural,
	repeatEvery,
	timingText,
} from "@/data/reminders";

defineProps({ doctype: { type: String, default: "" } });

const route = useRoute();
const router = useRouter();
const FORECAST = 35;
const longDay = { weekday: "short", day: "numeric", month: "long", year: "numeric" };

const data = ref(null);
const error = ref("");
const loading = ref(false);

async function load() {
	loading.value = true;
	try {
		data.value = await fetchV2("creche_reports.api.reminders.get_reminders");
		error.value = "";
	} catch (e) {
		error.value = e.message;
	} finally {
		loading.value = false;
	}
}
onMounted(() => {
	pageTitle.value = "Utilisation reminders";
	load();
});

const dueDay = computed(() => Number(data.value?.due_day) || DEFAULT_DUE_DAY);
const due = computed(() =>
	nextDue(data.value ? parseDay(data.value.today) : new Date(), dueDay.value)
);
// 1-28 so every month has the day.
const dueDays = Array.from({ length: 28 }, (_, i) => ({
	label: `${ordinal(i + 1)}`,
	value: String(i + 1),
}));

const sortedRules = computed(() =>
	[...(data.value?.rules || [])].sort(
		(a, b) => firstOffset(a) - firstOffset(b) || b.enabled - a.enabled
	)
);
function rule(name) {
	return data.value?.rules.find((r) => r.name === name) || null;
}
function ruleName(name) {
	return rule(name)?.rule_name || "Reminder";
}

// ── Status ──
const forecast = computed(() => data.value?.forecast || []);
const nextSend = computed(() => forecast.value[0] || null);
const recent = computed(() => {
	const since = new Date();
	since.setDate(since.getDate() - 30);
	const rows = (data.value?.log || []).filter((l) => !l.is_test && parseDay(l.sent_on) >= since);
	return {
		sent: rows.filter((l) => l.status === "Sent").length,
		missed: rows.filter((l) => l.status !== "Sent").length,
	};
});

function relDay(s) {
	const d = parseDay(s);
	const t = parseDay(data.value.today);
	const diff = Math.round((d - t) / 86400000);
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// ── Rule list ──
function whenBig(r) {
	const o = firstOffset(r);
	return o === 0 ? "0" : o > 0 ? `+${o}` : `${o}`;
}
function whenSmall(r) {
	if (r.timing === ON || firstOffset(r) === 0) return "due day";
	return r.timing === BEFORE ? "days before" : "days after";
}
function whenTone(r) {
	const o = firstOffset(r);
	return o < 0 ? "before" : o === 0 ? "on" : "after";
}
// Subject preview with {{ tokens }} shown as pills (escaped first).
function markTokens(s) {
	const esc = String(s || "").replace(
		/[&<>"']/g,
		(c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
	);
	return esc.replace(/\{\{\s*(\w+)\s*\}\}/g, '<span class="ur-token">$1</span>');
}
function listOf(v) {
	return String(v || "")
		.split(",")
		.map((x) => x.trim())
		.filter(Boolean);
}
function scopeTag(r) {
	const ps = listOf(r.partners);
	const ss = listOf(r.states);
	const parts = [];
	if (ps.length) parts.push(ps.length === 1 ? partnerLabel(ps[0]) : `${ps.length} partners`);
	if (ss.length) parts.push(ss.length === 1 ? ss[0] : `${ss.length} states`);
	return parts.join(" · ");
}
function scopeTitle(r) {
	return [listOf(r.partners).map(partnerLabel).join(", "), listOf(r.states).join(", ")]
		.filter(Boolean)
		.join(" · ");
}
function partnerLabel(id) {
	return data.value?.all_partners?.find((p) => p.value === id)?.label || id;
}
function ruleMenu(r) {
	return [
		{ label: "Edit", icon: "lucide-pencil", onClick: () => openRule(r) },
		{ label: "Duplicate", icon: "lucide-copy", onClick: () => duplicate(r) },
	];
}

async function setEnabled(r, v) {
	const before = r.enabled;
	r.enabled = v ? 1 : 0;
	try {
		await postV2("creche_reports.api.reminders.set_rule_enabled", {
			name: r.name,
			enabled: r.enabled,
		});
		toast.success(`${r.rule_name} ${v ? "turned on" : "turned off"}`);
		load();
	} catch (e) {
		r.enabled = before;
		toast.error(e.message);
	}
}

async function duplicate(r) {
	try {
		const { name, last_sent_on, sent_count, modified, ...rest } = r;
		const doc = await postV2("creche_reports.api.reminders.save_rule", {
			rule: { ...rest, rule_name: `${r.rule_name} (copy)`, enabled: 0 },
		});
		toast.success("Copy made, turned off");
		openRule(doc);
	} catch (e) {
		toast.error(e.message);
	}
}

// ── Editor ──
// A reminder opens on its own page (pages/ReminderRulePage.vue).
function openRule(r) {
	const doctypeRoute = route.params.doctypeRoute || "reminder-settings";
	if (r) router.push({ name: "DoctypeForm", params: { doctypeRoute, name: r.name } });
	else router.push({ name: "DoctypeNew", params: { doctypeRoute } });
}

// ── Coming up ──
const upShown = ref(8);
const upcoming = computed(() => {
	const by = new Map();
	for (const f of forecast.value) {
		if (!by.has(f.date)) by.set(f.date, { date: f.date, items: [] });
		by.get(f.date).items.push(f);
	}
	return [...by.values()];
});
function partnerText(ps) {
	const names = ps.map((p) => p.partner_name);
	if (names.length <= 2) return names.join(", ");
	return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}

// ── History ──
const logFilter = ref("all");
const logShown = ref(20);
const logTabs = [
	{ label: "All", value: "all" },
	{ label: "Not sent", value: "missed" },
	{ label: "Tests", value: "test" },
];
const logRows = computed(() => {
	const rows = data.value?.log || [];
	if (logFilter.value === "missed") return rows.filter((l) => !l.is_test && l.status !== "Sent");
	if (logFilter.value === "test") return rows.filter((l) => l.is_test);
	return rows;
});
watch(logFilter, () => (logShown.value = 20));
function statusTheme(l) {
	if (l.is_test) return "blue";
	return l.status === "Sent" ? "green" : l.status === "Failed" ? "red" : "orange";
}

// ── Settings ──
const settingsOpen = ref(false);
const savingSettings = ref(false);
const settingsError = ref("");
const settingsForm = reactive({
	enabled: true,
	send_hour: "9",
	default_cc: "",
	report_due_day: "5",
	reply_to: "",
	send_on_weekends: true,
});
const hours = Array.from({ length: 24 }, (_, h) => ({ label: fmtHour(h), value: String(h) }));
watch(settingsOpen, (open) => {
	if (!open || !data.value) return;
	settingsError.value = "";
	Object.assign(settingsForm, {
		enabled: !!data.value.settings.enabled,
		send_hour: String(data.value.settings.send_hour),
		default_cc: data.value.settings.default_cc,
		report_due_day: String(dueDay.value),
		reply_to: data.value.settings.reply_to,
		send_on_weekends: !!data.value.settings.send_on_weekends,
	});
});
const sendingOn = computed({
	get: () => !!data.value?.settings.enabled,
	set: (v) => saveSettings({ enabled: v ? 1 : 0 }, v ? "Reminders on" : "Reminders paused"),
});
function setDueDay(day) {
	saveSettings(
		{ report_due_day: Number(day) },
		`Reports now due on the ${ordinal(Number(day))}`
	);
}
// `values`: a quick change from the page (only those settings are sent);
// none = the Settings dialog's whole form.
async function saveSettings(values, message) {
	const v = settingsForm;
	const body = values || {
		enabled: v.enabled ? 1 : 0,
		send_hour: Number(v.send_hour),
		report_due_day: Number(v.report_due_day),
		default_cc: v.default_cc || "",
		reply_to: v.reply_to || "",
		send_on_weekends: v.send_on_weekends ? 1 : 0,
	};
	savingSettings.value = true;
	settingsError.value = "";
	try {
		await postV2("creche_reports.api.reminders.save_settings", body);
		if (!values) settingsOpen.value = false;
		toast.success(message || "Settings saved");
		await load();
	} catch (e) {
		if (values) toast.error(e.message);
		else settingsError.value = e.message;
	} finally {
		savingSettings.value = false;
	}
}
</script>

<style scoped>
.ur-cells {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 1px;
	overflow: hidden;
	border-radius: 10px;
	border: 1px solid var(--outline-gray-2);
	background: var(--outline-gray-2);
}
@media (min-width: 1024px) {
	.ur-cells {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
}
.ur-cell {
	display: flex;
	min-width: 0;
	flex-direction: column;
	gap: 4px;
	background: var(--surface-white);
	padding: 12px 16px;
}
.ur-card {
	overflow: hidden;
	border-radius: 10px;
	border: 1px solid var(--outline-gray-2);
	background: var(--surface-white);
}
.ur-card-head {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-start;
	justify-content: space-between;
	gap: 12px;
	padding: 16px 20px 12px;
}
.ur-dueday {
	display: inline-flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
	margin-top: 10px;
	font-size: 0.8125rem;
	color: var(--ink-gray-7);
}
.ur-legend {
	display: flex;
	flex-wrap: wrap;
	gap: 14px;
	font-size: 0.75rem;
	color: var(--ink-gray-5);
}
.ur-legend span {
	display: inline-flex;
	align-items: center;
	gap: 6px;
}
.ur-legend i {
	display: inline-block;
	flex-shrink: 0;
}
.ur-legend .dot {
	width: 8px;
	height: 8px;
	border-radius: 999px;
	border: 2px solid var(--ink-blue-2, #2563eb);
	background: var(--surface-white);
}
.ur-legend .dot.first {
	width: 12px;
	height: 12px;
	background: var(--ink-blue-2, #2563eb);
}
.ur-legend .band {
	width: 14px;
	height: 10px;
	border-radius: 2px;
	background: var(--surface-red-1);
	border-left: 2px solid var(--ink-red-3, #dc2626);
}

/* rules */
.ur-rules {
	display: flex;
	flex-direction: column;
	overflow: hidden;
	border-radius: 10px;
	border: 1px solid var(--outline-gray-2);
	background: var(--surface-white);
}
.ur-rule {
	display: flex;
	align-items: stretch;
	gap: 14px;
	padding: 12px 12px 12px 14px;
	transition: background-color 120ms ease;
}
.ur-rule + .ur-rule {
	border-top: 1px solid var(--outline-gray-1);
}
.ur-rule:hover {
	background: var(--surface-gray-1);
}
.ur-when {
	display: flex;
	width: 4rem;
	flex-shrink: 0;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	border-radius: 8px;
	padding: 8px 4px;
	background: var(--surface-gray-2);
	color: var(--ink-gray-8);
}
.ur-when.before {
	background: var(--surface-blue-1);
	color: var(--ink-blue-3, #1d4ed8);
}
.ur-when.on {
	background: var(--surface-amber-1);
	color: var(--ink-amber-3, #b45309);
}
.ur-when.after {
	background: var(--surface-red-1);
	color: var(--ink-red-4, #b91c1c);
}
.ur-rule.off .ur-when {
	background: var(--surface-gray-2);
	color: var(--ink-gray-5);
}
.ur-when-n {
	font-size: 1.125rem;
	font-weight: 600;
	line-height: 1.1;
	font-variant-numeric: tabular-nums;
}
.ur-when-l {
	margin-top: 2px;
	font-size: 0.6875rem;
	line-height: 1.1;
	text-align: center;
}
.ur-rule-main {
	display: flex;
	min-width: 0;
	flex: 1;
	flex-direction: column;
	align-items: flex-start;
	gap: 3px;
	border-radius: 6px;
	text-align: left;
}
.ur-rule-main:focus-visible {
	outline: 2px solid var(--outline-gray-4);
	outline-offset: 4px;
}
.ur-rule.off .ur-rule-main {
	opacity: 0.75;
}
.ur-subject {
	display: flex;
	max-width: 100%;
	align-items: center;
	gap: 6px;
	font-size: 0.8125rem;
	color: var(--ink-gray-7);
}
.ur-subject :deep(.ur-token) {
	display: inline-block;
	margin: 0 1px;
	border-radius: 4px;
	background: var(--surface-gray-2);
	padding: 0 5px;
	font-size: 0.75rem;
	color: var(--ink-gray-6);
}
.ur-tags {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin-top: 4px;
}
.ur-tag {
	border-radius: 999px;
	background: var(--surface-gray-2);
	padding: 1px 8px;
	font-size: 0.75rem;
	color: var(--ink-gray-6);
}
.ur-tag-warn {
	background: var(--surface-amber-1);
	color: var(--ink-amber-3);
}
.ur-rule-side {
	display: flex;
	flex-shrink: 0;
	align-items: center;
	gap: 4px;
}
.ur-empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
	border-radius: 10px;
	border: 1px dashed var(--outline-gray-3);
	padding: 36px 20px;
	text-align: center;
}

/* coming up */
.ur-up {
	padding: 0 20px 8px;
}
.ur-up-day {
	display: flex;
	gap: 14px;
	padding: 10px 0;
}
.ur-up-day + .ur-up-day {
	border-top: 1px solid var(--outline-gray-1);
}
.ur-date {
	display: flex;
	width: 2.75rem;
	height: 2.75rem;
	flex-shrink: 0;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	border-radius: 8px;
	border: 1px solid var(--outline-gray-2);
	line-height: 1.05;
}
.ur-date.today {
	border-color: var(--ink-gray-9);
	background: var(--ink-gray-9);
	color: var(--ink-white, #fff);
}
.ur-date-d {
	font-size: 1rem;
	font-weight: 600;
	font-variant-numeric: tabular-nums;
}
.ur-date-m {
	font-size: 0.625rem;
	text-transform: uppercase;
	letter-spacing: 0.04em;
	opacity: 0.7;
}

/* history */
.ur-table {
	width: 100%;
	table-layout: fixed;
	font-size: 0.8125rem;
}
.ur-table th {
	padding: 8px 12px;
	background: var(--surface-gray-1);
	text-align: left;
	font-size: 0.6875rem;
	font-weight: 500;
	letter-spacing: 0.03em;
	text-transform: uppercase;
	color: var(--ink-gray-5);
}
.ur-table td {
	padding: 8px 12px;
	border-top: 1px solid var(--outline-gray-1);
	vertical-align: top;
}
.ur-table th:first-child,
.ur-table td:first-child {
	padding-left: 20px;
}

@media (max-width: 639px) {
	.ur-rule {
		gap: 10px;
		padding: 12px 8px 12px 10px;
	}
	.ur-when {
		width: 3.25rem;
	}
	.ur-card-head {
		padding: 14px 14px 10px;
	}
	.ur-up {
		padding: 0 14px 8px;
	}
}
</style>
