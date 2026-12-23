"""Repair Creche Budget totals saved without the Desk form's script (see
CrecheBudget.set_totals), and the copies kept on disbursements."""

import frappe


def execute():
	for name in frappe.get_all("Creche Budget", pluck="name"):
		doc = frappe.get_doc("Creche Budget", name)
		doc.set_totals()
		# db_update, not save: old records may fail today's mandatory checks.
		for row in doc.budget_items_list:
			row.db_update()
		doc.db_set("total_budget", doc.total_budget, update_modified=False)
		doc.sync_disbursements()
