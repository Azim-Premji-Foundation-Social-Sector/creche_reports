<!--
  One reminder rule (Creche Reminder Rule) on its own page (user's request -
  it was a popup): /reminder-settings/<rule> to edit, /reminder-settings/new
  for a new one (DoctypeFormSwitch maps both for "Creche Reminder Settings").
  The form: name, timing (before / on / after the due date, days, repeat, limit),
  who it applies to, recipients, subject and message with insert-a-field
  chips (Jinja {{ key }} placeholders, see api/reminders.PLACEHOLDERS).
  "Preview" (header, and beside Email) opens a POPUP (user's request): the
  email as a real partner will get it on the next day this rule fires
  (api/reminders.preview_rule, debounced, only while open) and "Send test". The preview
  is drawn in a sandboxed iframe (no scripts) on white, as an email client
  would. Leaving with unsaved changes asks first.
-->
<template>
	<AppLayout>
		<PageHeader>
			<template #title>
				<div class="min-w-0">
					<h1 class="type-page-title truncate">
						{{ creating ? "New reminder" : form.rule_name || "Reminder" }}
					</h1>
					<p v-if="ready" class="mt-0.5 truncate text-sm text-ink-gray-5">
						{{ timingText(form) }}
					</p>
				</div>
			</template>
			<template #actions>
				<Switch
					v-if="ready"
					v-model="enabledModel"
					label="Enabled"
					size="sm"
					label-classes="!font-normal"
				/>
				<Button :disabled="!ready" @click="openPreview">
					<template #prefix><LucideIcon name="eye" class="h-4 w-4" /></template>
					Preview
				</Button>
				<Button label="Cancel" @click="goBack" />
				<Button variant="solid" :loading="saving" :disabled="!ready" @click="save">
					{{ creating ? "Create reminder" : "Save changes" }}
				</Button>
			</template>
		</PageHeader>

		<ErrorMessage v-if="loadError" :message="loadError" class="mb-4" />

		<div v-if="!ready && !loadError" aria-busy="true" class="re-body">
			<div class="space-y-4">
				<Skeleton width="100%" height="2.25rem" />
				<Skeleton width="100%" height="14rem" />
				<Skeleton width="100%" height="9rem" />
				<Skeleton width="100%" height="16rem" />
			</div>
		</div>

		<div v-else-if="ready" class="re-body">
			<!-- form -->
			<form class="re-form re-card" @submit.prevent="save">
				<div v-if="!form.name" class="re-presets">
					<span class="type-label">Start from</span>
					<div class="flex flex-wrap gap-1.5">
						<button
							v-for="p in presets"
							:key="p.rule_name"
							type="button"
							class="re-chip"
							:class="{ on: presetPicked === p.rule_name }"
							@click="usePreset(p)"
						>
							{{ p.rule_name }}
						</button>
					</div>
				</div>

				<FormControl
					v-model="form.rule_name"
					label="Name"
					type="text"
					placeholder="e.g. Second reminder"
					:required="true"
				/>

				<!-- timing -->
				<section class="re-section">
					<h4 class="type-label mb-3">When to send</h4>
					<div class="re-seg" role="radiogroup" aria-label="When to send">
						<button
							v-for="t in timings"
							:key="t.value"
							type="button"
							role="radio"
							:aria-checked="form.timing === t.value"
							:class="{ on: form.timing === t.value }"
							@click="form.timing = t.value"
						>
							<LucideIcon :name="t.icon" class="h-3.5 w-3.5" />
							{{ t.label }}
						</button>
					</div>

					<div class="re-sentence">
						<template v-if="form.timing !== ON">
							<input
								v-model.number="form.days"
								class="re-num"
								type="number"
								min="0"
								max="60"
								aria-label="Days"
							/>
							<span>
								{{ Number(form.days) === 1 ? "day" : "days" }}
								{{ form.timing === BEFORE ? "before" : "after" }} the due date
							</span>
						</template>
						<span v-else
							>On the due date (the {{ ordinal(dueDay) }} of the next month)</span
						>
					</div>

					<div v-if="form.timing !== BEFORE" class="re-sentence">
						<Checkbox v-model="repeatOn" label="Then repeat every" />
						<input
							v-model.number="form.repeat_every_days"
							class="re-num"
							type="number"
							min="1"
							max="60"
							:disabled="!repeatOn"
							aria-label="Repeat every (days)"
						/>
						<span :class="{ 'text-ink-gray-4': !repeatOn }">
							{{ Number(form.repeat_every_days) === 1 ? "day" : "days" }}
							until the report is filed
						</span>
					</div>

					<div class="re-sentence">
						<span>Only when at least</span>
						<input
							v-model.number="form.min_months_pending"
							class="re-num"
							type="number"
							min="1"
							max="36"
							aria-label="Minimum months pending"
						/>
						<span
							>{{
								Number(form.min_months_pending) === 1 ? "month is" : "months are"
							}}
							pending</span
						>
					</div>

					<div v-if="repeatOn" class="re-sentence">
						<span>Stop after</span>
						<input
							v-model.number="form.max_sends"
							class="re-num"
							type="number"
							min="0"
							max="99"
							aria-label="Stop after this many emails"
						/>
						<span>{{ maxSendsText }}</span>
					</div>

					<div class="mt-3 rounded-lg border border-outline-gray-1 px-3 pb-1 pt-3">
						<ReminderTimeline compact :rules="[form]" :due-day="dueDay" />
					</div>
				</section>

				<!-- applies to -->
				<section class="re-section">
					<h4 class="type-label mb-3">Applies to</h4>
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div class="min-w-0">
							<span class="mb-1.5 block text-xs text-ink-gray-5">Partners</span>
							<MultiSelect
								class="w-full [&_button]:w-full"
								:model-value="splitList(form.partners)"
								:options="partnerOptions"
								placeholder="All partners"
								@update:model-value="(v) => (form.partners = v.join(', '))"
							/>
						</div>
						<div class="min-w-0">
							<span class="mb-1.5 block text-xs text-ink-gray-5">States</span>
							<MultiSelect
								class="w-full [&_button]:w-full"
								:model-value="splitList(form.states)"
								:options="stateOptions"
								placeholder="All states"
								@update:model-value="(v) => (form.states = v.join(', '))"
							/>
						</div>
					</div>
					<p class="mt-1.5 text-xs text-ink-gray-5">{{ scopeText }}</p>
				</section>

				<!-- recipients -->
				<section class="re-section">
					<h4 class="type-label mb-3">Recipients</h4>
					<Checkbox v-model="toPartner" label="Send to the partner's email on file" />
					<div class="mt-3 grid grid-cols-1 gap-3">
						<FormControl
							v-model="form.to_emails"
							label="Also send to"
							type="text"
							placeholder="programme.lead@example.org"
						/>
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<FormControl
								v-model="form.cc"
								label="CC"
								type="text"
								placeholder="name@example.org, other@example.org"
							/>
							<FormControl
								v-model="form.bcc"
								label="BCC"
								type="text"
								placeholder="records@example.org"
							/>
						</div>
					</div>
					<p v-if="defaultCc || replyTo" class="mt-1.5 text-xs text-ink-gray-5">
						<template v-if="defaultCc"
							>Every reminder also copies {{ defaultCc }}.
						</template>
						<template v-if="replyTo">Replies go to {{ replyTo }}.</template>
					</p>
				</section>

				<!-- email -->
				<section class="re-section">
					<div class="mb-3 flex items-center justify-between gap-2">
						<h4 class="type-label">Email</h4>
						<Button size="sm" variant="ghost" @click="openPreview">
							<template #prefix><LucideIcon name="eye" class="h-4 w-4" /></template>
							Preview and send a test
						</Button>
					</div>
					<div ref="subjectRef" @focusin="target = 'subject'">
						<FormControl
							v-model="form.subject"
							label="Subject"
							type="text"
							placeholder="Utilisation report for {{ month }} is due"
						/>
					</div>

					<div class="mt-3" @focusin="target = 'message'">
						<div class="mb-1.5 flex items-center justify-between">
							<span class="text-xs text-ink-gray-5">Message</span>
						</div>
						<TextEditor
							:key="editorKey"
							ref="editorRef"
							:content="form.message"
							:editable="true"
							:fixed-menu="menu"
							placeholder="Write the email…"
							editor-class="prose-sm max-w-none min-h-[11rem] rounded-b-lg border border-t-0 border-outline-gray-modals px-3 py-2 dark:prose-invert"
							@change="(v) => (form.message = v)"
						/>
					</div>

					<div class="re-insert">
						<span class="text-xs text-ink-gray-5">
							Insert into {{ target === "subject" ? "subject" : "message" }}:
						</span>
						<button
							v-for="p in placeholders"
							:key="p.key"
							type="button"
							class="re-chip"
							:title="`{{ ${p.key} }}`"
							@mousedown.prevent
							@click="insert(p.key)"
						>
							{{ p.label }}
						</button>
					</div>
				</section>

				<ErrorMessage v-if="error" :message="error" />

				<div v-if="!creating" class="re-danger">
					<div class="min-w-0">
						<p class="text-sm font-medium text-ink-gray-8">Delete this reminder</p>
						<p class="text-xs text-ink-gray-5">Its sent-email history is kept.</p>
					</div>
					<Button
						theme="red"
						variant="subtle"
						:loading="deleting"
						@click="confirmDelete ? remove() : (confirmDelete = true)"
					>
						<template #prefix><LucideIcon name="trash-2" class="h-4 w-4" /></template>
						{{ confirmDelete ? "Click again to delete" : "Delete" }}
					</Button>
				</div>
			</form>
		</div>

		<!-- preview (user's request: a popup, not a column beside the form) -->
		<Dialog v-model="previewOpen" :options="{ size: '2xl', title: 'Preview' }">
			<template #body-content>
				<div class="re-preview-bar">
					<p class="min-w-0 text-sm text-ink-gray-5">
						<template v-if="preview?.date">
							As it would be sent on {{ fmtDay(preview.date, longDay) }}
						</template>
					</p>
					<Select
						v-if="partners.length > 1"
						v-model="previewPartner"
						class="w-60 max-w-full shrink-0"
						:options="partnerChoices"
						aria-label="Preview for partner"
					/>
				</div>

				<div class="re-mail" :class="{ loading: previewing }">
					<dl class="re-meta">
						<div>
							<dt>To</dt>
							<dd>
								<template v-if="preview">
									<span v-if="preview.to">{{ preview.to }}</span>
									<span v-else class="text-ink-amber-3">
										Nobody: {{ preview.partner_name }} has no email on file
									</span>
								</template>
							</dd>
						</div>
						<div v-if="preview?.cc?.length">
							<dt>CC</dt>
							<dd>{{ preview.cc.join(", ") }}</dd>
						</div>
						<div v-if="preview?.bcc?.length">
							<dt>BCC</dt>
							<dd>{{ preview.bcc.join(", ") }}</dd>
						</div>
						<div v-if="preview?.reply_to">
							<dt>Reply-To</dt>
							<dd>{{ preview.reply_to }}</dd>
						</div>
						<div>
							<dt>Subject</dt>
							<dd class="font-medium text-ink-gray-9">
								{{ preview?.subject || "(no subject)" }}
							</dd>
						</div>
					</dl>
					<p v-if="preview?.error" class="px-4 py-3 text-sm text-ink-red-3">
						{{ preview.error }}
					</p>
					<iframe
						v-else
						ref="frameRef"
						class="re-frame"
						title="Email preview"
						sandbox="allow-same-origin"
						:srcdoc="frameDoc"
						@load="fitFrame"
					/>
				</div>
			</template>
			<template #actions>
				<div class="re-test">
					<TextInput
						v-model="testTo"
						type="email"
						placeholder="Send a test to…"
						aria-label="Test email address"
						class="min-w-0 flex-1"
					/>
					<Button :loading="testing" :disabled="!testTo" @click="sendTest">
						<template #prefix><LucideIcon name="send" class="h-4 w-4" /></template>
						Send test
					</Button>
				</div>
			</template>
		</Dialog>
	</AppLayout>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router";
import {
	Button,
	Checkbox,
	Dialog,
	MultiSelect,
	Select,
	ErrorMessage,
	FormControl,
	Switch,
	TextEditor,
	TextInput,
	toast,
} from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import PageHeader from "@/components/PageHeader.vue";
import Skeleton from "@/components/Skeleton.vue";
import LucideIcon from "@/components/LucideIcon.vue";
import ReminderTimeline from "@/components/reminders/ReminderTimeline.vue";
import { fetchV2, postV2 } from "@/composables/useApiV2";
import { pageTitle } from "@/data/pageTitle";
import {
	AFTER,
	BEFORE,
	DEFAULT_DUE_DAY,
	ON,
	blankRule,
	fmtDay,
	ordinal,
	timingText,
} from "@/data/reminders";

const props = defineProps({
	doctype: { type: String, default: "" },
	name: { type: String, default: "" },
	isNew: { type: Boolean, default: false },
});
const route = useRoute();
const router = useRouter();

// The page's data: settings, presets, placeholders, partners (the Reminders
// page's call without its forecast/log), and this rule.
const setup = ref(null);
const loadError = ref("");
const ready = computed(() => !!setup.value);
const creating = computed(() => props.isNew || !props.name);
const listRoute = computed(() => ({
	name: "DoctypeList",
	params: { doctypeRoute: route.params.doctypeRoute || "reminder-settings" },
}));

const timings = [
	{ value: BEFORE, label: "Before due", icon: "calendar-clock" },
	{ value: ON, label: "On due date", icon: "calendar-check" },
	{ value: AFTER, label: "After due", icon: "calendar-x" },
];
const menu = [
	"Paragraph",
	"Separator",
	"Bold",
	"Italic",
	"Underline",
	"Separator",
	"Bullet List",
	"Numbered List",
	"Separator",
	"Link",
	"Horizontal Rule",
	"Separator",
	"Undo",
	"Redo",
];
const longDay = { weekday: "long", day: "numeric", month: "long", year: "numeric" };

const form = reactive(blankRule());
const editorKey = ref(0);
const presetPicked = ref("");
const error = ref("");
const saving = ref(false);
const deleting = ref(false);
const confirmDelete = ref(false);
const target = ref("message");
const testTo = ref("");
const testing = ref(false);

const placeholders = computed(() => setup.value?.placeholders || []);
const presets = computed(() => [
	...(setup.value?.defaults || []),
	{ ...blankRule(), rule_name: "Blank", blank: true },
]);
// The preview picker lists the pending partners this rule reaches (from the
// last preview), else every pending partner.
const partners = computed(() => preview.value?.partners || setup.value?.partners || []);
const partnerOptions = computed(() =>
	(setup.value?.all_partners || []).map((p) => ({
		label: p.label || p.value,
		value: p.value,
		description: p.label && p.label !== p.value ? p.value : undefined,
	}))
);
const stateOptions = computed(() =>
	(setup.value?.all_states || []).map((s) => ({ label: s, value: s }))
);
const partnerChoices = computed(() =>
	partners.value.map((p) => ({ label: p.partner_name, value: p.partner_id }))
);
const replyTo = computed(() => setup.value?.settings?.reply_to || "");
function splitList(v) {
	return String(v || "")
		.split(",")
		.map((x) => x.trim())
		.filter(Boolean);
}
const scopeText = computed(() => {
	const ps = splitList(form.partners).length;
	const ss = splitList(form.states).length;
	if (!ps && !ss) return "Every partner with a pending report.";
	const parts = [];
	if (ps) parts.push(`${ps} chosen partner${ps === 1 ? "" : "s"}`);
	if (ss) parts.push(`budgets in ${ss} state${ss === 1 ? "" : "s"}`);
	return `Only ${parts.join(", and only their ")}.`;
});
const toPartner = computed({
	get: () => form.send_to_partner === undefined || !!Number(form.send_to_partner),
	set: (v) => (form.send_to_partner = v ? 1 : 0),
});
const maxSendsText = computed(() => {
	const n = Number(form.max_sends) || 0;
	if (!n) return "emails (0 = keep going until the report is filed)";
	return `${n === 1 ? "email" : "emails"} to a partner for the same pending report`;
});
const defaultCc = computed(() => setup.value?.settings?.default_cc || "");
const dueDay = computed(() => Number(setup.value?.due_day) || DEFAULT_DUE_DAY);
const previewPartner = ref("");

const enabledModel = computed({
	get: () => !!form.enabled,
	set: (v) => (form.enabled = v ? 1 : 0),
});
const repeatOn = computed({
	get: () => Number(form.repeat_every_days) > 0,
	set: (v) => (form.repeat_every_days = v ? Number(form.repeat_every_days) || 3 : 0),
});

function usePreset(p) {
	presetPicked.value = p.rule_name;
	const { blank, ...rest } = p;
	Object.assign(form, blankRule(), rest, { rule_name: blank ? "" : p.rule_name, enabled: 1 });
	editorKey.value++;
}

// ── Insert a field ──
const subjectRef = ref(null);
const editorRef = ref(null);
function insert(key) {
	const token = `{{ ${key} }}`;
	if (target.value === "subject") {
		const el = subjectRef.value?.querySelector("input");
		const s = form.subject || "";
		const at = el && el.selectionStart != null ? el.selectionStart : s.length;
		const end = el && el.selectionEnd != null ? el.selectionEnd : at;
		form.subject = s.slice(0, at) + token + s.slice(end);
		nextTick(() => {
			el?.focus();
			el?.setSelectionRange(at + token.length, at + token.length);
		});
		return;
	}
	const editor = editorRef.value?.editor;
	if (editor) editor.chain().focus().insertContent(token).run();
	else form.message = (form.message || "") + token;
}

// ── Preview (a popup; only fetched while it is open) ──
const previewOpen = ref(false);
const preview = ref(null);
const previewing = ref(false);
let timer = null;
let skipPreview = false;
let seq = 0;
function schedulePreview(delay = 450) {
	clearTimeout(timer);
	timer = setTimeout(loadPreview, delay);
}
function openPreview() {
	previewOpen.value = true;
	schedulePreview(0);
}
async function loadPreview() {
	if (!ready.value || !previewOpen.value) return;
	const mine = ++seq;
	previewing.value = true;
	try {
		const res = await postV2("creche_reports.api.reminders.preview_rule", {
			rule: { ...form },
			partner_id: previewPartner.value || null,
		});
		if (mine === seq) {
			preview.value = res;
			// The chosen partner may be outside the rule's "Applies to" now:
			// follow the partner the server previewed, without a second fetch.
			if (res?.partner_id && res.partner_id !== previewPartner.value) {
				skipPreview = true;
				previewPartner.value = res.partner_id;
			}
		}
	} catch (e) {
		if (mine === seq) preview.value = { error: e.message };
	} finally {
		if (mine === seq) previewing.value = false;
	}
}
watch(
	() => [
		form.subject,
		form.message,
		form.timing,
		form.days,
		form.repeat_every_days,
		form.cc,
		form.bcc,
		form.to_emails,
		form.send_to_partner,
		form.partners,
		form.states,
		previewPartner.value,
	],
	() => {
		if (skipPreview) {
			skipPreview = false;
			return;
		}
		if (ready.value && previewOpen.value) schedulePreview();
	}
);

const frameRef = ref(null);
const frameDoc = computed(
	() =>
		`<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>
body{margin:0;padding:18px 20px 22px;font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,sans-serif;color:#1f1f1f;background:#fff;overflow-wrap:anywhere}
p{margin:0 0 12px}table{max-width:100%}a{color:#0b63c5}h2,h3{margin:16px 0 8px;line-height:1.3}
</style></head><body>${preview.value?.message || ""}</body></html>`
);
function fitFrame() {
	const el = frameRef.value;
	const doc = el?.contentDocument;
	if (!el || !doc?.body) return;
	el.style.height = `${Math.max(doc.documentElement.scrollHeight, 160)}px`;
}

// Load the setup and the rule, then fill the form.
let saved = "";
const dirty = computed(() => ready.value && JSON.stringify(form) !== saved);
async function load() {
	try {
		const data = await fetchV2("creche_reports.api.reminders.get_reminders", { light: 1 });
		const rule = creating.value ? null : data.rules.find((r) => r.name === props.name);
		if (!creating.value && !rule) {
			// The single's own record URL, or a deleted rule: back to the list.
			router.replace(listRoute.value);
			return;
		}
		setup.value = data;
		Object.assign(form, blankRule(), rule ? { ...rule } : {});
		if (!rule) usePreset(presets.value[0]);
		editorKey.value++;
		testTo.value = data.user_email || "";
		previewPartner.value = partners.value[0]?.partner_id || "";
		pageTitle.value = creating.value ? "New reminder" : form.rule_name;
		// Snapshot once the editor has mounted: TipTap may re-emit the message
		// with normalised HTML, which is not a change by the user.
		await nextTick();
		setTimeout(() => (saved = JSON.stringify(form)), 600);
	} catch (e) {
		loadError.value = e.message;
	}
}
onMounted(load);
watch(
	() => form.rule_name,
	(n) => ready.value && !creating.value && (pageTitle.value = n || "Reminder")
);

function goBack() {
	router.push(listRoute.value);
}
let leaving = false;
onBeforeRouteLeave(() => {
	if (leaving || !dirty.value) return true;
	return window.confirm("Leave without saving? Your changes to this reminder will be lost.");
});

// ── Actions ──
function validate() {
	if (!String(form.rule_name || "").trim()) return "Give the reminder a name.";
	if (!toPartner.value && !String(form.to_emails || "").trim())
		return "Choose who gets it: the partner, or at least one address under Also send to.";
	if (!String(form.subject || "").trim()) return "Write a subject.";
	if (
		!String(form.message || "")
			.replace(/<[^>]+>/g, "")
			.trim()
	)
		return "Write a message.";
	return "";
}

async function save() {
	error.value = validate();
	if (error.value) return;
	saving.value = true;
	try {
		await postV2("creche_reports.api.reminders.save_rule", { rule: { ...form } });
		toast.success(creating.value ? "Reminder created" : "Reminder saved");
		leaving = true;
		router.push(listRoute.value);
	} catch (e) {
		error.value = e.message;
	} finally {
		saving.value = false;
	}
}

async function remove() {
	deleting.value = true;
	try {
		await postV2("creche_reports.api.reminders.delete_rule", { name: form.name });
		toast.success("Reminder deleted");
		leaving = true;
		router.push(listRoute.value);
	} catch (e) {
		error.value = e.message;
	} finally {
		deleting.value = false;
	}
}

async function sendTest() {
	// The form's error line is behind the popup: say it here.
	const problem = validate();
	if (problem) return toast.error(problem);
	testing.value = true;
	try {
		await postV2("creche_reports.api.reminders.send_test", {
			rule: { ...form },
			to: testTo.value,
			partner_id: previewPartner.value || null,
		});
		toast.success(`Test sent to ${testTo.value}`);
	} catch (e) {
		toast.error(e.message);
	} finally {
		testing.value = false;
	}
}
</script>

<style scoped>
.re-body {
	display: flex;
	flex-direction: column;
	gap: 16px;
}
.re-card {
	border-radius: 10px;
	border: 1px solid var(--outline-gray-2);
	background: var(--surface-white);
}
.re-form {
	display: flex;
	flex-direction: column;
	gap: 18px;
	padding: 20px;
}
.re-danger {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	border-top: 1px solid var(--outline-gray-1);
	padding-top: 16px;
}
.re-section {
	min-width: 0;
	border-top: 1px solid var(--outline-gray-1);
	padding-top: 16px;
}
.re-presets {
	display: flex;
	flex-direction: column;
	gap: 6px;
}
.re-chip {
	display: inline-flex;
	height: 26px;
	align-items: center;
	border-radius: 999px;
	border: 1px solid var(--outline-gray-2);
	background: var(--surface-white);
	padding: 0 10px;
	font-size: 0.75rem;
	color: var(--ink-gray-7);
	transition: background-color 120ms ease, border-color 120ms ease, transform 100ms ease-out;
}
.re-chip:hover {
	background: var(--surface-gray-2);
	border-color: var(--outline-gray-3);
}
.re-chip:active {
	transform: scale(0.96);
}
.re-chip.on {
	border-color: var(--outline-gray-5);
	background: var(--surface-gray-2);
	color: var(--ink-gray-9);
	font-weight: 500;
}
.re-chip:focus-visible,
.re-seg button:focus-visible {
	outline: 2px solid var(--outline-gray-4);
	outline-offset: 1px;
}
.re-seg {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 2px;
	border-radius: 8px;
	background: var(--surface-gray-2);
	padding: 2px;
}
.re-seg button {
	display: flex;
	height: 30px;
	align-items: center;
	justify-content: center;
	gap: 6px;
	border-radius: 6px;
	font-size: 0.8125rem;
	color: var(--ink-gray-6);
	transition: background-color 120ms ease, color 120ms ease;
}
.re-seg button:hover {
	color: var(--ink-gray-9);
}
.re-seg button.on {
	background: var(--surface-white);
	color: var(--ink-gray-9);
	font-weight: 500;
	box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
}
.re-sentence {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	margin-top: 12px;
	font-size: 0.875rem;
	color: var(--ink-gray-8);
}
.re-num {
	height: 28px;
	width: 4rem;
	border-radius: 6px;
	border: 1px solid transparent;
	background: var(--surface-gray-2);
	padding: 0 8px;
	text-align: center;
	font-size: 0.875rem;
	font-variant-numeric: tabular-nums;
	color: var(--ink-gray-9);
}
.re-num:hover {
	background: var(--surface-gray-3);
}
.re-num:focus {
	border-color: var(--outline-gray-4);
	background: var(--surface-white);
	outline: none;
	box-shadow: 0 0 0 2px var(--outline-gray-2);
}
.re-num:disabled {
	opacity: 0.5;
}
.re-insert {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
	margin-top: 10px;
}
.re-preview-bar {
	display: flex;
	min-height: 28px;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	margin-bottom: 10px;
}
.re-mail {
	overflow: hidden;
	border-radius: 10px;
	border: 1px solid var(--outline-gray-2);
	background: #fff;
	box-shadow: 0 1px 2px rgb(0 0 0 / 0.04), 0 4px 16px rgb(0 0 0 / 0.04);
	transition: opacity 160ms ease;
}
.re-mail.loading {
	opacity: 0.6;
}
.re-meta {
	display: flex;
	flex-direction: column;
	gap: 4px;
	padding: 12px 16px;
	border-bottom: 1px solid #ededed;
	font-size: 0.8125rem;
	color: #525252;
}
.re-meta > div {
	display: grid;
	grid-template-columns: 3.75rem minmax(0, 1fr);
	gap: 8px;
}
.re-meta dt {
	color: #8f8f8f;
}
.re-meta dd {
	overflow-wrap: anywhere;
}
.re-meta dd.font-medium {
	color: #171717;
}
.re-frame {
	display: block;
	width: 100%;
	height: 220px;
	border: 0;
	background: #fff;
}
.re-test {
	display: flex;
	gap: 8px;
}
</style>
