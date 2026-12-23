"""The day of the next month a month's utilisation report is due on.

Set in Creche Reminder Settings ("Report Due On", 1-28, default 5) and read
by everything that works out a deadline: the reminder rules
(api/reminders.py), the pending-utilisation summary behind Home's "Pending
Utilization Submission" card and popup (creche_dashboard.
get_pending_utilisation_summary) and Home's per-month `due` dates
(api/home.py). Capped at 28 so every month has that day.
"""

import frappe
from frappe.utils import cint

DEFAULT_DUE_DAY = 5


def clamp_due_day(value):
	return min(max(cint(value) or DEFAULT_DUE_DAY, 1), 28)


def get_report_due_day():
	# get_single_value is served from the document cache, so this is cheap.
	try:
		value = frappe.db.get_single_value("Creche Reminder Settings", "report_due_day")
	except Exception:
		value = None  # before the field is migrated
	return clamp_due_day(value)
