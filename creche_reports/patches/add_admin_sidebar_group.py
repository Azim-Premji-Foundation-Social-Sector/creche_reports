"""Add an "Admin" sidebar group (System Manager only) with Frappe's User and
User Permission doctypes, so admins can manage users from the Vue app.

A one-off patch rather than an after_migrate step: once it exists, an admin
may rearrange or remove these items in Desk and a later migrate must not put
them back.
"""

import frappe

GROUP = "Admin"
ITEMS = [
	# (label, target doctype, icon)
	("Users", "User", "users"),
	("User Permissions", "User Permission", "user-lock"),
]


def execute():
	represented = set(frappe.get_all("Creche Sidebar Item", pluck="target_doctype")) | set(
		frappe.get_all("Sidebar Item Child", pluck="target_doctype")
	)
	missing = [item for item in ITEMS if item[1] not in represented]
	if not missing:
		return

	if frappe.db.exists("Creche Sidebar Item", GROUP):
		group = frappe.get_doc("Creche Sidebar Item", GROUP)
	else:
		last = max(frappe.get_all("Creche Sidebar Item", pluck="sequence_id"), default=0) or 0
		group = frappe.new_doc("Creche Sidebar Item")
		group.update(
			{
				"item_name": GROUP,
				"is_group": 1,
				"icon": "shield",
				"sequence_id": last + 10,
				"enabled": 1,
			}
		)
		group.append("allowed_roles", {"role": "System Manager"})

	next_seq = max((row.sequence_id or 0 for row in group.group_items), default=0)
	for label, doctype, icon in missing:
		next_seq += 1
		group.append(
			"group_items",
			{
				"item_name": label,
				"target_doctype": doctype,
				"icon": icon,
				"sequence_id": next_seq,
				"enabled": 1,
			},
		)
	group.save(ignore_permissions=True)  # inserts a new doc too; on_update clears the sidebar cache
