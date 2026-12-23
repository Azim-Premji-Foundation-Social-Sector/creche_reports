"""Fill the defaults of the Creche Reminder Settings fields added after the
single was first saved (Frappe does not apply a new field's default to an
existing single): reports due on the 5th, weekend sending on - both what the
app did before these became settings."""

import frappe


def execute():
	frappe.reload_doc("creche_master", "doctype", "creche_reminder_settings")
	stored = set(
		frappe.get_all(
			"Singles", filters={"doctype": "Creche Reminder Settings"}, pluck="field", order_by=None
		)
	)
	for field, value in (("report_due_day", 5), ("send_on_weekends", 1)):
		if field not in stored:
			frappe.db.set_single_value("Creche Reminder Settings", field, value)
