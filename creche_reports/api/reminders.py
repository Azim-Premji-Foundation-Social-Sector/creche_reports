"""Pending-utilisation reminder emails.

An admin keeps any number of reminder rules (Creche Reminder Rule). Each one
fires at its own point around a month's due date (a utilisation report for a
month is due on a set day of the next month - Settings' Report Due On, 5 by
default, utils/report_due.py)
with its own subject and message, so a partner can get, say, a friendly nudge
3 days before, a notice on the day and a firmer note every week after.

Who is pending comes from creche_dashboard.get_pending_utilisation_summary,
the same logic the Home "Pending Utilization Submission" card and its popup
use (Active budgets, from the last disbursement, no report filed).

When a rule fires for a partner:
- Before / On due date, and After without repeats: on the exact day for each
  pending month (so once per month and rule).
- After with "repeat every n days": counted from the partner's OLDEST pending
  month, so a partner several months behind gets one email every n days, not
  one per month on scattered days. Repeats stop once that month is filed.
One email per partner and rule and day, listing every pending month; each send
is recorded in Creche Reminder Log, which also stops a second send that day.

The scheduler runs hourly; the first run after Settings' send hour does the
day's batch. Every whitelisted method here is System Manager only (it reads
every partner's pending reports and sends mail). Frontend calls go through
/api/v2 (response_crypto encrypts /api/method/creche_reports.api.*).
"""

import json
from datetime import timedelta

import frappe
from frappe import _
from frappe.utils import (
	add_days,
	cint,
	escape_html,
	get_url,
	getdate,
	now_datetime,
	strip_html,
	validate_email_address,
)
from frappe.utils.jinja import render_template

from creche_reports.utils.report_due import get_report_due_day

ADMIN_ROLE = "System Manager"
TIMINGS = ("Before due date", "On due date", "After due date")
FORECAST_DAYS = 35

# Shown as insert chips in the editor; the keys are the template variables.
PLACEHOLDERS = [
	{"key": "partner_name", "label": "Partner name", "sample": "Seva Mandir"},
	{"key": "month", "label": "Reminded month(s)", "sample": "November 2026"},
	{"key": "due_date", "label": "Due date", "sample": "5 December 2026"},
	{"key": "days_overdue", "label": "Days overdue", "sample": "7"},
	{"key": "months_pending", "label": "No. of months pending", "sample": "2"},
	{"key": "pending_months", "label": "All pending months", "sample": "October 2026, November 2026"},
	{"key": "pending_table", "label": "Pending months table", "sample": ""},
	{"key": "budget_reference_name", "label": "Budget reference(s)", "sample": "SM-2026-01"},
	{"key": "grant_id", "label": "Grant ID(s)", "sample": "G-1042"},
	{"key": "financial_year", "label": "Financial year(s)", "sample": "2026-27"},
	{"key": "app_url", "label": "Link to the app", "sample": ""},
]

DEFAULT_RULES = [
	{
		"rule_name": "Report due soon",
		"timing": "Before due date",
		"days": 3,
		"repeat_every_days": 0,
		"subject": "Utilisation report for {{ month }} is due on {{ due_date }}",
		"message": (
			"<p>Dear {{ partner_name }},</p>"
			"<p>A friendly reminder that the utilisation report for <strong>{{ month }}</strong> "
			"is due on <strong>{{ due_date }}</strong>.</p>"
			"<p>{{ pending_table }}</p>"
			'<p>You can file it in the <a href="{{ app_url }}">Creche Finance MIS</a>.</p>'
			"<p>Regards,<br>Creche Finance team</p>"
		),
	},
	{
		"rule_name": "Report overdue",
		"timing": "After due date",
		"days": 0,
		"repeat_every_days": 3,
		"subject": "Reminder: utilisation report pending for {{ pending_months }}",
		"message": (
			"<p>Dear {{ partner_name }},</p>"
			"<p>The utilisation report for the months below has not been submitted yet "
			"({{ months_pending }} pending).</p>"
			"<p>{{ pending_table }}</p>"
			"<p>Kindly submit it as soon as possible. This reminder repeats every few days "
			"until it is filed.</p>"
			"<p>Regards,<br>Creche Finance team</p>"
		),
	},
]

# Starting points offered in the editor for a new reminder.
PRESETS = [
	*DEFAULT_RULES,
	{
		"rule_name": "Escalation",
		"timing": "After due date",
		"days": 30,
		"repeat_every_days": 7,
		"min_months_pending": 2,
		"subject": "Action needed: {{ months_pending }} utilisation reports pending",
		"message": (
			"<p>Dear {{ partner_name }},</p>"
			"<p>Utilisation reports for <strong>{{ months_pending }} months</strong> are now pending, "
			"the oldest by {{ days_overdue }} days. Further disbursements may be held until they are "
			"filed.</p>"
			"<p>{{ pending_table }}</p>"
			"<p>Please submit them this week, or write back if you need help.</p>"
			"<p>Regards,<br>Creche Finance team</p>"
		),
	},
]


def _require_admin():
	if frappe.session.user != "Administrator" and ADMIN_ROLE not in frappe.get_roles():
		frappe.throw(_("Only a System Manager can manage reminders."), frappe.PermissionError)


def _loads(value):
	if isinstance(value, str):
		return json.loads(value) if value else {}
	return value or {}


# ── Templates ────────────────────────────────────────────────────────────


def check_template(template, label):
	"""Throws a readable error for a Jinja syntax error (used by validate)."""
	from frappe.utils.jinja import get_jenv
	from jinja2 import TemplateSyntaxError

	try:
		get_jenv().from_string(template or "")
	except TemplateSyntaxError as e:
		frappe.throw(_("{0}: placeholder error on line {1} ({2}).").format(label, e.lineno, e.message))


def _render(template, context):
	# Templates are written by System Managers only (save_rule) and rendered in
	# Frappe's sandboxed Jinja environment.
	return render_template(template or "", context)  # nosemgrep


def _fmt_date(d):
	return getdate(d).strftime("%-d %B %Y")


def _month_label(m):
	return f"{m['month']} {m['year']}"


CELL = "padding:6px 10px;border:1px solid #d9d9d9;text-align:left"


def _pending_table(budgets):
	def cell(value, tag="td", extra=""):
		return f'<{tag} style="{CELL}{extra}">{value}</{tag}>'

	head = "".join(
		cell(h, "th", ";background:#f5f5f5;white-space:nowrap")
		for h in ("Budget reference", "Grant ID", "Months pending")
	)
	rows = "".join(
		"<tr>"
		+ cell(escape_html(b["budget_reference_name"] or ""))
		+ cell(escape_html(b["grant_id"] or ""))
		+ cell(escape_html(", ".join(_month_label(m) for m in b["missing_months"])))
		+ "</tr>"
		for b in budgets
	)
	return (
		'<table style="border-collapse:collapse;font-size:13px">'
		f"<thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table>"
	)


def _context(partner, matched, today):
	"""Template variables for one partner's email. Every value is escaped,
	except pending_table, which is HTML built here from escaped values.
	Lists the months already due on `today`, plus the reminded ones."""
	keep = {(m["financial_year"], m["month"]) for m in matched}
	budgets = []
	for b in partner["budgets"]:
		months = [
			m
			for m in b["missing_months"]
			if getdate(m["deadline"]) <= today or (m["financial_year"], m["month"]) in keep
		]
		if months:
			budgets.append({**b, "missing_months": months})
	all_months = _unique([_month_label(m) for b in budgets for m in b["missing_months"]])
	reminded = _unique([_month_label(m) for m in matched]) or all_months
	deadlines = [getdate(m["deadline"]) for m in matched] or [
		getdate(m["deadline"]) for b in budgets for m in b["missing_months"]
	]
	due = min(deadlines) if deadlines else today
	return {
		"partner_name": escape_html(partner.get("partner_name") or ""),
		"partner_id": escape_html(partner.get("partner_id") or ""),
		"month": escape_html(", ".join(reminded)),
		"due_date": _fmt_date(due),
		"days_overdue": max((today - due).days, 0),
		"months_pending": len(all_months),
		"pending_months": escape_html(", ".join(all_months)),
		"pending_table": _pending_table(budgets),
		"budget_reference_name": escape_html(
			", ".join(_unique([b["budget_reference_name"] or "" for b in budgets]))
		),
		"grant_id": escape_html(", ".join(_unique([b["grant_id"] or "" for b in budgets]))),
		"financial_year": escape_html(
			", ".join(_unique([m["financial_year"] for b in budgets for m in b["missing_months"]]))
		),
		"app_url": get_url("/creche-reports/creche-utilisation"),
		"today": _fmt_date(today),
	}


def _unique(values):
	return list(dict.fromkeys(v for v in values if v))


def _compose(rule, partner, matched, today):
	ctx = _context(partner, matched, today)
	subject = strip_html(_render(rule.get("subject"), ctx)).strip().replace("\n", " ")
	return subject, _render(rule.get("message"), ctx)


# ── Who gets a rule on a day ─────────────────────────────────────────────


def _pending(until):
	"""Pending partners with every unfiled month up to `until`'s month."""
	from creche_reports.api.creche_dashboard import get_pending_utilisation_summary

	return get_pending_utilisation_summary(cutoff_date=str(until)).get("partners") or []


def _matched_months(rule, months, day):
	"""The pending months that make `rule` fire on `day`, or [] (see module doc)."""
	timing = rule.get("timing")
	n = cint(rule.get("days"))
	repeat = cint(rule.get("repeat_every_days"))

	def offset(m):  # days after the due date (negative = before)
		return (day - getdate(m["deadline"])).days

	live = months
	if timing == "Before due date":
		return [m for m in live if offset(m) == -n]
	start = 0 if timing == "On due date" else n
	if repeat > 0:
		overdue = [m for m in live if offset(m) >= start]
		if not overdue:
			return []
		oldest = max(offset(m) for m in overdue)
		return overdue if (oldest - start) % repeat == 0 else []
	return [m for m in live if offset(m) == start]


def _split(value):
	return [v.strip() for v in (value or "").replace(";", ",").replace("\n", ",").split(",") if v.strip()]


def _in_scope(rule, partner):
	"""The partner (with only the budgets in the rule's states), or None when
	the rule's "Applies to" leaves the partner out."""
	allowed = set(_split(rule.get("partners")))
	if allowed and partner.get("partner_id") not in allowed:
		return None
	states = {s.lower() for s in _split(rule.get("states"))}
	if not states:
		return partner
	budgets = [b for b in partner["budgets"] if (b.get("state") or "").strip().lower() in states]
	return {**partner, "budgets": budgets} if budgets else None


def _recipients_for(rule, partners, day):
	"""[(partner, matched months)] for the partners `rule` reaches on `day`."""
	out = []
	min_months = max(cint(rule.get("min_months_pending")) or 1, 1)
	for p in partners:
		p = _in_scope(rule, p)
		if not p:
			continue
		months = [m for b in p["budgets"] for m in b["missing_months"]]
		# A month whose deadline is after `day` is not pending yet on that day,
		# except as the subject of a before-due reminder.
		due_by_day = [m for m in months if getdate(m["deadline"]) <= day]
		matched = _matched_months(rule, months, day)
		if not matched:
			continue
		count = len(set((m["financial_year"], m["month"]) for m in (due_by_day + matched)))
		if count < min_months:
			continue
		out.append((p, matched))
	return out


def _cc(rule, settings):
	return _unique(_split(rule.get("cc")) + _split(settings.default_cc))


def _to(rule, partner):
	"""The rule's To list: the partner's email on file (unless turned off)
	plus its "Also send to" addresses."""
	to = [partner.get("email")] if cint(rule.get("send_to_partner", 1)) and partner.get("email") else []
	return _unique(to + _split(rule.get("to_emails")))


def _episode_start(rule, matched):
	"""Start of the stretch the rule's "stop after n emails" counts in: the
	oldest reminded month's due date (minus the lead time of a before-due rule)."""
	first = min(getdate(m["deadline"]) for m in matched)
	if rule.get("timing") == "Before due date":
		first = add_days(first, -cint(rule.get("days")))
	return first


def _sends_since(rule_name, partner_id, since):
	return frappe.db.count(
		"Creche Reminder Log",
		{
			"rule": rule_name,
			"partner_id": partner_id,
			"status": "Sent",
			"is_test": 0,
			"sent_on": [">=", since],
		},
	)


# ── Sending ──────────────────────────────────────────────────────────────


def _send(rule, partner, matched, today, settings, to=None, is_test=False):
	recipients = [to] if to else _to(rule, partner)
	subject, message = _compose(rule, partner, matched, today)
	cc = [] if is_test else _cc(rule, settings)
	bcc = [] if is_test else _unique(_split(rule.get("bcc")))
	log = frappe.get_doc(
		{
			"doctype": "Creche Reminder Log",
			"rule": rule.get("name") or None,
			"rule_name": rule.get("rule_name"),
			"partner_id": partner.get("partner_id"),
			"partner_name": partner.get("partner_name"),
			"sent_on": getdate() if is_test else today,
			"recipients": ", ".join(recipients),
			"cc": ", ".join(cc),
			"subject": subject,
			"months": ", ".join(_unique(_month_label(m) for m in matched)),
			"is_test": 1 if is_test else 0,
		}
	)
	if not recipients:
		log.status = "No email"
	else:
		try:
			frappe.sendmail(
				recipients=recipients,
				cc=cc,
				bcc=bcc,
				reply_to=settings.reply_to or None,
				subject=("[Test] " if is_test else "") + subject,
				message=message,
				reference_doctype="Creche Reminder Rule" if log.rule else None,
				reference_name=log.rule,
			)
			log.status = "Sent"
		except Exception as e:
			log.status = "Failed"
			log.error = str(e)[:500]
	log.insert(ignore_permissions=True)
	return log


def _hits(rule, partners, days):
	"""Partners the rule reaches on any of `days` (a Monday also covers the
	weekend when weekend sending is off), the reminded months merged."""
	merged = {}
	for day in days:
		for p, matched in _recipients_for(rule, partners, day):
			key = p.get("partner_id")
			if key in merged:
				seen = {(m["financial_year"], m["month"]) for m in merged[key][1]}
				merged[key][1].extend(m for m in matched if (m["financial_year"], m["month"]) not in seen)
			else:
				merged[key] = (p, list(matched))
	return list(merged.values())


def send_days(settings, today):
	"""The days whose reminders go out on `today`: [] on a weekend when
	weekend sending is off, Saturday + Sunday + Monday on that Monday."""
	if cint(settings.send_on_weekends):
		return [today]
	if today.weekday() >= 5:
		return []
	if today.weekday() == 0:
		return [add_days(today, -2), add_days(today, -1), today]
	return [today]


def send_due_reminders(today=None, days=None):
	"""Sends every enabled rule's emails due on `days` (default: `today`),
	dated `today`. Returns a summary dict."""
	today = getdate(today)
	days = days or [today]
	settings = frappe.get_single("Creche Reminder Settings")
	rules = frappe.get_all(
		"Creche Reminder Rule",
		filters={"enabled": 1},
		fields=[
			"name",
			"rule_name",
			"timing",
			"days",
			"repeat_every_days",
			"min_months_pending",
			"max_sends",
			"partners",
			"states",
			"send_to_partner",
			"to_emails",
			"cc",
			"bcc",
			"subject",
			"message",
		],
	)
	totals = {"sent": 0, "no_email": 0, "failed": 0, "limit": 0}
	if not rules:
		return totals
	partners = _pending(today)
	done = set(
		(r.rule, r.partner_id)
		for r in frappe.get_all(
			"Creche Reminder Log",
			filters={"sent_on": today, "is_test": 0},
			fields=["rule", "partner_id"],
		)
	)
	for rule in rules:
		sent = 0
		for partner, matched in _hits(rule, partners, days):
			if (rule.name, partner.get("partner_id")) in done:
				continue
			if cint(rule.max_sends) and _sends_since(
				rule.name, partner.get("partner_id"), _episode_start(rule, matched)
			) >= cint(rule.max_sends):
				totals["limit"] += 1
				continue
			log = _send(rule, partner, matched, today, settings)
			done.add((rule.name, partner.get("partner_id")))
			key = {"Sent": "sent", "No email": "no_email"}.get(log.status, "failed")
			totals[key] += 1
			sent += log.status == "Sent"
		if sent:
			frappe.db.set_value(
				"Creche Reminder Rule",
				rule.name,
				{
					"last_sent_on": now_datetime(),
					"sent_count": cint(frappe.db.get_value("Creche Reminder Rule", rule.name, "sent_count"))
					+ sent,
				},
				update_modified=False,
			)
	return totals


def run_scheduled_reminders():
	"""Hourly scheduler job: the day's batch, once, after the send hour."""
	settings = frappe.get_single("Creche Reminder Settings")
	if not settings.enabled:
		return
	now = now_datetime()
	if now.hour < cint(settings.send_hour):
		return
	if settings.last_run_on and getdate(settings.last_run_on) == now.date():
		return
	days = send_days(settings, now.date())
	if not days:
		return  # weekend, sending off: Monday's run covers it
	settings.db_set("last_run_on", now, update_modified=False)
	# Claim today's run before sending, so an overlapping run cannot send twice.
	frappe.db.commit()  # nosemgrep
	totals = send_due_reminders(now.date(), days)
	settings.db_set(
		"last_run_summary",
		f"{totals['sent']} sent, {totals['no_email']} without an email on file, {totals['failed']} failed"
		+ (f", {totals['limit']} at their email limit." if totals["limit"] else "."),
		update_modified=False,
	)


# ── API for the Reminders page ───────────────────────────────────────────

RULE_FIELDS = (
	"rule_name",
	"enabled",
	"timing",
	"days",
	"repeat_every_days",
	"min_months_pending",
	"max_sends",
	"partners",
	"states",
	"send_to_partner",
	"to_emails",
	"cc",
	"bcc",
	"subject",
	"message",
)


@frappe.whitelist()
def get_reminders(light: int | str = 0):
	"""The Reminders page's data. `light`: for the reminder editor page - no
	forecast and no send log (the two slow parts)."""
	_require_admin()
	light = cint(light)
	settings = frappe.get_single("Creche Reminder Settings")
	rules = frappe.get_all(
		"Creche Reminder Rule",
		fields=["name", *RULE_FIELDS, "last_sent_on", "sent_count", "modified"],
		order_by="creation asc",
	)
	today = getdate()
	partners = _pending(add_days(today, FORECAST_DAYS))
	sent_today = set(
		(r.rule, r.partner_id)
		for r in frappe.get_all(
			"Creche Reminder Log", filters={"sent_on": today, "is_test": 0}, fields=["rule", "partner_id"]
		)
	)
	# What the scheduler would send each day, if nothing gets filed: weekend
	# days move to Monday when weekend sending is off, and a rule stops at its
	# "stop after n emails" (counting earlier sends and the forecast's own).
	forecast = []
	planned = {}
	for i in range(0 if light else FORECAST_DAYS):
		day = add_days(today, i)
		days = send_days(settings, day)
		if not days:
			continue
		for rule in rules:
			if not rule.enabled:
				continue
			entries = []
			for p, matched in _hits(rule, partners, days):
				pid = p.get("partner_id")
				if not i and (rule.name, pid) in sent_today:
					continue
				if cint(rule.max_sends):
					since = _episode_start(rule, matched)
					key = (rule.name, pid, since)
					if key not in planned:
						planned[key] = _sends_since(rule.name, pid, since)
					if planned[key] >= cint(rule.max_sends):
						continue
					planned[key] += 1
				entries.append(
					{
						"partner_id": pid,
						"partner_name": p["partner_name"],
						"email": ", ".join(_to(rule, p)),
					}
				)
			if entries:
				forecast.append({"date": str(day), "rule": rule.name, "partners": entries})
	log = (
		[]
		if light
		else frappe.get_all(
			"Creche Reminder Log",
			fields=[
				"name",
				"rule",
				"rule_name",
				"partner_id",
				"partner_name",
				"sent_on",
				"recipients",
				"subject",
				"status",
				"error",
				"is_test",
				"creation",
			],
			order_by="creation desc",
			limit=200,
		)
	)
	overdue = [
		p
		for p in partners
		if any(getdate(m["deadline"]) < today for b in p["budgets"] for m in b["missing_months"])
	]
	return {
		"settings": {
			"enabled": cint(settings.enabled),
			"send_hour": cint(settings.send_hour),
			"report_due_day": get_report_due_day(),
			"default_cc": settings.default_cc or "",
			"reply_to": settings.reply_to or "",
			"send_on_weekends": cint(settings.send_on_weekends),
			"last_run_on": settings.last_run_on,
			"last_run_summary": settings.last_run_summary or "",
		},
		"rules": rules,
		"forecast": forecast,
		"log": log,
		"overdue_partners": len(overdue),
		"partners": [
			{"partner_id": p["partner_id"], "partner_name": p["partner_name"], "email": p.get("email") or ""}
			for p in partners
		],
		"all_partners": frappe.get_all(
			"Creche Partners", fields=["name as value", "partner_name as label"], order_by="partner_name asc"
		),
		"all_states": frappe.get_all("State", pluck="name", order_by="name asc"),
		"placeholders": PLACEHOLDERS,
		"defaults": PRESETS,
		"due_day": get_report_due_day(),
		"today": str(today),
		"user_email": frappe.db.get_value("User", frappe.session.user, "email") or "",
	}


@frappe.whitelist(methods=["POST"])
def save_settings(
	enabled: int | str | None = None,
	send_hour: int | str | None = None,
	default_cc: str | None = None,
	report_due_day: int | str | None = None,
	reply_to: str | None = None,
	send_on_weekends: int | str | None = None,
):
	"""Updates only the settings passed (None = keep)."""
	_require_admin()
	settings = frappe.get_single("Creche Reminder Settings")
	for field, value in (
		("enabled", enabled),
		("send_hour", send_hour),
		("report_due_day", report_due_day),
		("send_on_weekends", send_on_weekends),
	):
		if value is not None:
			settings.set(field, cint(value))
	if default_cc is not None:
		settings.default_cc = default_cc
	if reply_to is not None:
		settings.reply_to = reply_to.strip()
	settings.save()
	return {"ok": True}


@frappe.whitelist(methods=["POST"])
def save_rule(rule: dict | str):
	_require_admin()
	rule = _loads(rule)
	if rule.get("name"):
		doc = frappe.get_doc("Creche Reminder Rule", rule["name"])
	else:
		doc = frappe.new_doc("Creche Reminder Rule")
	for f in RULE_FIELDS:
		if f in rule:
			doc.set(f, rule[f])
	doc.save()
	return doc.as_dict()


@frappe.whitelist(methods=["POST"])
def set_rule_enabled(name: str, enabled: int | str):
	_require_admin()
	doc = frappe.get_doc("Creche Reminder Rule", name)
	doc.enabled = cint(enabled)
	doc.save()
	return {"ok": True}


@frappe.whitelist(methods=["POST"])
def delete_rule(name: str):
	_require_admin()
	# Keep the history: the log rows keep the rule's name as text.
	frappe.db.set_value("Creche Reminder Log", {"rule": name}, "rule", None, update_modified=False)
	frappe.delete_doc("Creche Reminder Rule", name)
	return {"ok": True}


def _scoped(rule, partners):
	return [p for p in (_in_scope(rule, x) for x in partners) if p]


def _sample_partner(partners, partner_id=None):
	if partner_id:
		for p in partners:
			if p["partner_id"] == partner_id:
				return p
	if partners:
		return partners[0]
	today = getdate()
	month_start = today.replace(day=1) - timedelta(days=1)
	return {
		"partner_id": "",
		"partner_name": "Sample Partner",
		"email": "",
		"budgets": [
			{
				"budget_reference_name": "SAMPLE-2026-01",
				"grant_id": "G-0000",
				"missing_months": [
					{
						"financial_year": "2026-27",
						"month": month_start.strftime("%B"),
						"year": month_start.year,
						"deadline": str(today.replace(day=get_report_due_day())),
					}
				],
			}
		],
	}


def _preview_for(rule, partner):
	today = getdate()
	months = [m for b in partner["budgets"] for m in b["missing_months"]]
	# Show the email as it reads on the next day this rule would fire for the
	# partner; failing that, as of today about every pending month.
	for i in range(FORECAST_DAYS + 30):
		day = add_days(today, i)
		matched = _matched_months(rule, months, day)
		if matched:
			return day, matched
	return today, months


@frappe.whitelist(methods=["POST"])
def preview_rule(rule: dict | str, partner_id: str | None = None):
	_require_admin()
	rule = _loads(rule)
	partners = _scoped(rule, _pending(add_days(getdate(), FORECAST_DAYS)))
	partner = _sample_partner(partners, partner_id)
	day, matched = _preview_for(rule, partner)
	try:
		subject, message = _compose(rule, partner, matched, day)
		error = None
	except Exception as e:
		subject, message, error = "", "", str(e)
	return {
		"subject": subject,
		"message": message,
		"error": error,
		"to": ", ".join(_to(rule, partner)),
		"bcc": _unique(_split(rule.get("bcc"))),
		"reply_to": frappe.db.get_single_value("Creche Reminder Settings", "reply_to") or "",
		"partner_name": partner.get("partner_name"),
		"partner_id": partner.get("partner_id"),
		"date": str(day),
		"cc": _cc(rule, frappe.get_single("Creche Reminder Settings")),
		# Pending partners this rule reaches (its "Applies to"), for the picker.
		"partners": [{"partner_id": p["partner_id"], "partner_name": p["partner_name"]} for p in partners],
	}


@frappe.whitelist(methods=["POST"])
def send_test(rule: dict | str, to: str, partner_id: str | None = None):
	_require_admin()
	rule = _loads(rule)
	if not to or not validate_email_address(to):
		frappe.throw(_("Enter a valid email address to send the test to."))
	check_template(rule.get("subject"), _("Subject"))
	check_template(rule.get("message"), _("Message"))
	partners = _scoped(rule, _pending(add_days(getdate(), FORECAST_DAYS)))
	partner = _sample_partner(partners, partner_id)
	day, matched = _preview_for(rule, partner)
	settings = frappe.get_single("Creche Reminder Settings")
	log = _send(rule, partner, matched, day, settings, to=to, is_test=True)
	if log.status != "Sent":
		frappe.throw(_("The test email could not be sent: {0}").format(log.error or log.status))
	return {"sent": True}
