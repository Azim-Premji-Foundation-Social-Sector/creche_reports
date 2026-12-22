"""Rename the "Data Import & Templates" sidebar group to "Tools" (user's request).

The group is admin-created (not seeded), and Creche Sidebar Item is named by
`item_name`, so this renames the document (its Group Items List rows follow)
and the label. Skipped where the old group is missing or "Tools" already exists.
"""

import frappe

OLD = "Data Import & Templates"
NEW = "Tools"


def execute():
	if not frappe.db.exists("Creche Sidebar Item", OLD) or frappe.db.exists("Creche Sidebar Item", NEW):
		return
	frappe.rename_doc("Creche Sidebar Item", OLD, NEW, force=True)
	frappe.db.set_value("Creche Sidebar Item", NEW, "item_name", NEW)
