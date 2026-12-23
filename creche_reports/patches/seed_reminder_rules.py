"""Replace the two hard-coded reminder jobs with Creche Reminder Rules.

The old daily jobs (api/scheduler.py, removed) emailed every budget with a
missing report every 3 days from the 5th, and - when enabled in Creche
Reminder Settings - once near month end. Both become editable rules, so
partners keep getting the same reminders after the upgrade: the shipped
"Report due soon" / "Report overdue" pair (api/reminders.DEFAULT_RULES), the
overdue one matching the old every-3-days job. The old month-end
subject/message, if customised, carries over to a rule of its own, disabled
unless the old switch was on. "Report due soon" is new mail, so it starts
off. A one-off patch: rules are admin data after.
"""

import re

import frappe

from creche_reports.api.reminders import DEFAULT_RULES


def _old(field):
	return frappe.db.get_value(
		"Singles", {"doctype": "Creche Reminder Settings", "field": field}, "value", order_by=None
	)


def _jinja(text):
	return re.sub(r"(?<!\{)\{(\w+)\}(?!\})", r"{{ \1 }}", text or "")


def execute():
	frappe.reload_doc("creche_master", "doctype", "creche_reminder_rule")
	frappe.reload_doc("creche_master", "doctype", "creche_reminder_log")
	frappe.reload_doc("creche_master", "doctype", "creche_reminder_settings")
	if frappe.db.count("Creche Reminder Rule"):
		return

	# Only the overdue rule is on: it is what partners already got. "Due soon"
	# is new mail, so an admin switches it on.
	for rule in DEFAULT_RULES:
		enabled = 1 if rule["timing"] == "After due date" else 0
		frappe.get_doc({"doctype": "Creche Reminder Rule", "enabled": enabled, **rule}).insert(
			ignore_permissions=True
		)

	subject, message = _old("reminder_email_subject"), _old("reminder_email_message")
	if _old("enable_month_end_reminder") == "1" or (message and strip(message)):
		frappe.get_doc(
			{
				"doctype": "Creche Reminder Rule",
				"rule_name": "Month-end reminder",
				"enabled": 1 if _old("enable_month_end_reminder") == "1" else 0,
				"timing": "Before due date",
				# The 5th of next month minus the old "days before month end".
				"days": min(5 + int(_old("days_before_month_end") or 0), 60),
				"subject": _jinja(subject) or "Reminder: submit the utilisation report for {{ month }}",
				"message": _jinja(message) or DEFAULT_RULES[0]["message"],
			}
		).insert(ignore_permissions=True)

	# The sidebar link now opens the Reminders page.
	frappe.db.set_value(
		"Sidebar Item Child",
		{"target_doctype": "Creche Reminder Settings", "item_name": "Reminder Settings"},
		"item_name",
		"Utilisation Reminders",
	)

	settings = frappe.get_single("Creche Reminder Settings")
	settings.enabled = 1
	settings.send_hour = 9
	settings.save(ignore_permissions=True)


def strip(html):
	return re.sub(r"<[^>]+>|&nbsp;|\s", "", html or "")
