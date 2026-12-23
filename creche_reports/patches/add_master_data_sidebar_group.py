"""Add a "Master Data & Settings" sidebar group (System Manager only) holding
this app's master and settings doctypes, so admins can maintain them from the
Vue app instead of Desk.

Creche Partners was a top-level item; it moves into the group. A one-off patch
rather than an after_migrate step: once it exists, an admin may rearrange or
remove these items in Desk and a later migrate must not put them back.
"""

import frappe

GROUP = "Master Data & Settings"
ITEMS = [
	# (label, target doctype, icon)
	("Creche Partners", "Creche Partners", "briefcase"),
	("States", "State", "map"),
	("Districts", "District", "map-pin"),
	("Blocks", "Block", "map-pinned"),
	("Financial Years", "Financial year", "calendar"),
	("Months", "Months", "calendar-days"),
	("Budget Main Heads", "Budget main head", "layers"),
	("Budget Sub Heads", "Budget sub head", "layers-2"),
	("Budget & Expense Items", "Budget and Expense items list", "list"),
	("Caregiver Batches", "Caregivers Batch", "users-round"),
	("Import Template Settings", "Import Template settings", "file-cog"),
	("Utilisation Reminders", "Creche Reminder Settings", "bell"),
	("Keyboard Shortcuts", "Keyboard Shortcut", "keyboard"),
	("Sidebar Items", "Creche Sidebar Item", "panel-left"),
]


def execute():
	if frappe.db.exists("Creche Sidebar Item", GROUP):
		return

	# Creche Partners moves from the top level into the group.
	for name in frappe.get_all(
		"Creche Sidebar Item", filters={"is_group": 0, "target_doctype": "Creche Partners"}, pluck="name"
	):
		frappe.delete_doc("Creche Sidebar Item", name, ignore_permissions=True)

	nested = set(frappe.get_all("Sidebar Item Child", pluck="target_doctype"))
	items = [item for item in ITEMS if item[1] not in nested and frappe.db.exists("DocType", item[1])]

	# Just above Admin when it exists, else last.
	admin_seq = frappe.db.get_value("Creche Sidebar Item", "Admin", "sequence_id")
	if admin_seq:
		sequence_id = admin_seq - 5
	else:
		sequence_id = (max(frappe.get_all("Creche Sidebar Item", pluck="sequence_id"), default=0) or 0) + 10

	group = frappe.new_doc("Creche Sidebar Item")
	group.update(
		{
			"item_name": GROUP,
			"is_group": 1,
			"icon": "database",
			"sequence_id": sequence_id,
			"enabled": 1,
		}
	)
	group.append("allowed_roles", {"role": "System Manager"})
	for seq, (label, doctype, icon) in enumerate(items, start=1):
		group.append(
			"group_items",
			{
				"item_name": label,
				"link_type": "Doctype",
				"target_doctype": doctype,
				"icon": icon,
				"sequence_id": seq,
				"enabled": 1,
			},
		)
	group.insert(ignore_permissions=True)  # on_update clears the sidebar cache
