// Shared helpers for the Utilisation reminders page (pages/UtilisationReminders.vue).
// The rules engine itself is server-side (creche_reports/api/reminders.py);
// these only describe a rule's timing for the UI. A month's report is due on
// a set day of the next month: Creche Reminder Settings > Report Due On
// (`due_day` from the API, utils/report_due.py), 5 by default.

export const DEFAULT_DUE_DAY = 5;
export const BEFORE = "Before due date";
export const ON = "On due date";
export const AFTER = "After due date";

export function plural(n, word) {
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// Days after the due date of a rule's first email (negative = before).
export function firstOffset(r) {
	const d = Number(r.days) || 0;
	if (r.timing === BEFORE) return -d;
	if (r.timing === ON) return 0;
	return d;
}

export function repeatEvery(r) {
	return r.timing === BEFORE ? 0 : Number(r.repeat_every_days) || 0;
}

export function timingText(r) {
	const d = Number(r.days) || 0;
	let s;
	if (r.timing === ON || d === 0) s = "On the due date";
	else s = `${plural(d, "day")} ${r.timing === BEFORE ? "before" : "after"} the due date`;
	const rep = repeatEvery(r);
	if (rep) s += rep === 1 ? ", then daily" : `, then every ${plural(rep, "day")}`;
	return s;
}

export function offsetText(o) {
	if (o === 0) return "Due date";
	return o < 0 ? `${-o}d before` : `${o}d after`;
}

export function ordinal(n) {
	const v = n % 100;
	const s = v >= 11 && v <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
	return `${n}${s}`;
}

// The next due date on or after `today`, and the report month it is for.
export function nextDue(today = new Date(), dueDay = DEFAULT_DUE_DAY) {
	const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
	let due = new Date(t.getFullYear(), t.getMonth(), dueDay);
	if (due < t) due = new Date(t.getFullYear(), t.getMonth() + 1, dueDay);
	const month = new Date(due.getFullYear(), due.getMonth() - 1, 1);
	return { due, month };
}

export function addDays(d, n) {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function parseDay(s) {
	const [y, m, d] = String(s).slice(0, 10).split("-").map(Number);
	return new Date(y, m - 1, d);
}

export function fmtDay(d, opts = { day: "numeric", month: "short" }) {
	if (!d) return "";
	return (d instanceof Date ? d : parseDay(d)).toLocaleDateString("en-GB", opts);
}

export function fmtMonth(d) {
	return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export function fmtHour(h) {
	const n = Number(h) || 0;
	return `${String(n).padStart(2, "0")}:00`;
}

export function blankRule() {
	return {
		name: null,
		rule_name: "",
		enabled: 1,
		timing: AFTER,
		days: 0,
		repeat_every_days: 0,
		min_months_pending: 1,
		max_sends: 0,
		partners: "",
		states: "",
		send_to_partner: 1,
		to_emails: "",
		cc: "",
		bcc: "",
		subject: "",
		message: "",
	};
}
