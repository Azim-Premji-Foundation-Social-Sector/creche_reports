"""Partner-level access: role setup, default "Active only" view, and the
"no edits on a Closed budget" rule.

- Role `Creche Partner` is created/granted idempotently from after_migrate
  (same convention as data_import_setup.py). Row scoping (WHICH partners'
  budgets a user sees) is still done by standard User Permissions - see
  api/permissions.py; this module only adds role + status behaviour.
- A "partner user" is anyone with the Creche Partner role who is NOT an
  unrestricted user (System Manager / Finance Head / Administrator).
- Closed budgets stay READABLE for partner users (they can opt in to see
  them); they just can't be changed, nor can Utilisation / Disbursement
  records under them. Enforced by `has_permission` (hooks.py), which can
  only deny, never grant.
"""

import frappe

from creche_reports.api.permissions import is_unrestricted_user

PARTNER_ROLE = "Creche Partner"

# doctype -> field holding the Creche Budget docname
BUDGET_LINK_FIELD = {
	"Creche Budget": None,  # the doc itself
	"Creche Disbursement": "budget_reference_id",
	"Creche utilisation": "budget_reference_id",
}

# Rights granted to the partner role. Tweak here, then migrate.
PARTNER_DOCPERMS = {
	"Creche Partners": dict(read=1),
	"Creche Budget": dict(read=1, write=1, report=1, export=1),
	"Creche Disbursement": dict(read=1, write=1, report=1, export=1),
	"Creche utilisation": dict(read=1, write=1, create=1, report=1, export=1),
}

# ptypes that change data; everything else (read, report, export, ...) is untouched
WRITE_PTYPES = {"write", "create", "delete", "submit", "cancel", "amend"}


def is_partner_user(user=None) -> bool:
	user = user or frappe.session.user
	return PARTNER_ROLE in frappe.get_roles(user) and not is_unrestricted_user(user)


def get_default_budget_status(user=None) -> list[str]:
	"""Budget Status values the dashboard/lists pre-select for this user."""
	return ["Active"] if is_partner_user(user) else []


@frappe.whitelist()
def get_filter_defaults():
	return {"budget_status": get_default_budget_status()}


def _budget_status(doc) -> str | None:
	if doc.doctype == "Creche Budget":
		# Judge by the STORED status so a partner cannot reopen a closed budget
		# by editing budget_status in the same save.
		if doc.is_new():
			return doc.get("budget_status")
		return frappe.db.get_value("Creche Budget", doc.name, "budget_status")
	budget = doc.get(BUDGET_LINK_FIELD[doc.doctype])
	return frappe.db.get_value("Creche Budget", budget, "budget_status") if budget else None


def has_permission(doc, ptype=None, user=None, debug=False):
	"""Deny changes to a Closed budget (or records under it) for partner users."""
	if ptype not in WRITE_PTYPES:
		return True
	if not is_partner_user(user):
		return True
	return _budget_status(doc) != "Closed"


def ensure_partner_access():
	if not frappe.db.exists("Role", PARTNER_ROLE):
		frappe.get_doc({"doctype": "Role", "role_name": PARTNER_ROLE, "desk_access": 1}).insert(
			ignore_permissions=True
		)

	for doctype, rights in PARTNER_DOCPERMS.items():
		if not frappe.db.exists("DocType", doctype):
			continue
		if frappe.db.exists("Custom DocPerm", {"parent": doctype, "role": PARTNER_ROLE, "permlevel": 0}):
			continue
		frappe.get_doc(
			{
				"doctype": "Custom DocPerm",
				"parent": doctype,
				"parenttype": "DocType",
				"parentfield": "permissions",
				"role": PARTNER_ROLE,
				"permlevel": 0,
				**rights,
			}
		).insert(ignore_permissions=True)
		frappe.clear_cache(doctype=doctype)
