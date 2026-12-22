"""Admin > Users: the people directory page (frontend pages/UsersDirectory.vue,
modelled on Budget MIS's Users directory). One call returns every account with
its roles, status, last login and a summary of the creche data it can see.

Data access here is the same rule api/permissions.py enforces: unrestricted
roles (System Manager, Creche Finance Head, Administrator) see everything;
everyone else sees only what their User Permission records on Creche
Partners / Creche Budget / State / District / Block grant.

Every method checks System Manager on every call: the list exposes other
people's emails, roles and access.
"""

import frappe
from frappe import _
from frappe.permissions import AUTOMATIC_ROLES

from creche_reports.api.partner_access import PARTNER_ROLE
from creche_reports.api.permissions import PERMISSION_DOCTYPE_MAP, UNRESTRICTED_ROLES

ADMIN_ROLE = "System Manager"

# The User Permission doctypes that scope creche data, in the order the page
# lists them, with each one's label field (None = the docname is the label).
SCOPE_DOCTYPES = {
	"Creche Partners": "partner_name",
	"Creche Budget": "budget_reference_name",
	"State": None,
	"District": None,
	"Block": None,
}
assert set(SCOPE_DOCTYPES) == set(PERMISSION_DOCTYPE_MAP.values())


def _require_system_manager():
	if ADMIN_ROLE not in frappe.get_roles():
		frappe.throw(_("Not permitted"), frappe.PermissionError)


@frappe.whitelist(methods=["GET"])
def get_users_directory(filters: str | dict | None = None):
	"""Every user except Guest, newest first.

	`filters` is the page's Filter popover (FilterEditor.vue): User fields as
	{fieldname: value | [operator, value]}; field names are checked against
	the User table's columns."""
	_require_system_manager()

	filters = frappe.parse_json(filters) if isinstance(filters, str) else filters
	if filters is not None and not isinstance(filters, dict):
		frappe.throw(_("Filters must be an object of field: value"))
	conditions = [["User", "name", "!=", "Guest"]]
	valid_columns = set(frappe.get_meta("User").get_valid_columns())
	for field, value in (filters or {}).items():
		if field not in valid_columns:
			frappe.throw(_("Cannot filter Users by {0}").format(field))
		op, val = value if isinstance(value, list) and len(value) == 2 else ("=", value)
		conditions.append(["User", field, op, val])

	# System Manager only (checked above), so reading every user is intended.
	users = frappe.get_all(
		"User",
		filters=conditions,
		fields=[
			"name",
			"full_name",
			"email",
			"user_image",
			"enabled",
			"user_type",
			"last_login",
			"last_active",
			"creation",
		],
		order_by="creation desc",
	)

	roles_by_user = {}
	for row in frappe.get_all(
		"Has Role",
		filters={"parenttype": "User", "role": ["not in", AUTOMATIC_ROLES]},
		fields=["parent", "role"],
	):
		roles_by_user.setdefault(row.parent, []).append(row.role)

	grants_by_user = {}
	for row in frappe.get_all(
		"User Permission",
		filters={"allow": ["in", list(SCOPE_DOCTYPES)]},
		fields=["user", "allow", "for_value"],
		order_by="allow asc, for_value asc",
	):
		grants_by_user.setdefault(row.user, []).append(row)
	labels = _labels(g for rows in grants_by_user.values() for g in rows)

	out = []
	for u in users:
		roles = sorted(roles_by_user.get(u.name, []), key=_role_order)
		out.append(
			{
				"name": u.name,
				"full_name": u.full_name or u.name,
				"email": u.email or u.name,
				"user_image": u.user_image,
				"enabled": bool(u.enabled),
				"user_type": u.user_type,
				"last_login": u.last_login,
				"last_active": u.last_active,
				"created": u.creation,
				"roles": roles,
				"is_partner": PARTNER_ROLE in roles,
				"access": _access_summary(u.name, roles, grants_by_user.get(u.name, []), labels),
			}
		)
	return out


def _labels(grants):
	"""{(doctype, name): label} for granted partners and budgets (one query
	per doctype), so the panel shows partner names, not their ids."""
	wanted = {}
	for g in grants:
		if SCOPE_DOCTYPES.get(g.allow):
			wanted.setdefault(g.allow, set()).add(g.for_value)
	out = {}
	for doctype, names in wanted.items():
		field = SCOPE_DOCTYPES[doctype]
		for name, label in frappe.get_all(
			doctype, filters={"name": ["in", list(names)]}, fields=["name", field], as_list=True
		):
			out[(doctype, name)] = label or name
	return out


def _role_order(role):
	"""The roles this app is about first (admin, then Creche ones), then the
	rest alphabetically, so the first chips are the useful ones."""
	if role == ADMIN_ROLE or role in UNRESTRICTED_ROLES:
		return (0, role)
	if "Creche" in role:
		return (1, role)
	return (2, role)


def _access_summary(user, roles, grants, labels):
	"""What creche data the user can see: everything (unrestricted roles), or
	the partners / budgets / states / districts / blocks their User
	Permissions grant, grouped in SCOPE_DOCTYPES order."""
	if user == "Administrator" or UNRESTRICTED_ROLES & set(roles):
		return {"all": True, "groups": [], "count": 0}
	groups = {doctype: [] for doctype in SCOPE_DOCTYPES}
	for g in grants:
		groups[g.allow].append(
			{"name": g.for_value, "label": labels.get((g.allow, g.for_value), g.for_value)}
		)
	return {
		"all": False,
		"groups": [{"doctype": d, "items": items} for d, items in groups.items() if items],
		"count": len(grants),
	}


def _assignable_roles():
	"""Roles a new user can be given from the quick form: every enabled role
	except the automatic ones (Guest, All, ...) and Administrator."""
	return frappe.get_all(
		"Role",
		filters={"disabled": 0, "name": ["not in", (*AUTOMATIC_ROLES, "Administrator")]},
		pluck="name",
		order_by="name asc",
	)


@frappe.whitelist(methods=["GET"])
def get_new_user_options():
	"""Choices for the Add user quick form: roles and role profiles."""
	_require_system_manager()
	return {
		"roles": sorted(_assignable_roles(), key=_role_order),
		"role_profiles": frappe.get_all("Role Profile", pluck="name", order_by="name asc"),
	}


@frappe.whitelist(methods=["POST"])
def create_user(
	email: str,
	first_name: str,
	last_name: str | None = None,
	roles: str | list | None = None,
	role_profiles: str | list | None = None,
	send_welcome_email: int | bool = 1,
):
	"""The Add user quick form, like Desk's User quick entry: email, name,
	role profiles (or roles) and the welcome email."""
	_require_system_manager()

	email = (email or "").strip().lower()
	first_name = (first_name or "").strip()
	if not first_name:
		frappe.throw(_("First name is required"))
	frappe.utils.validate_email_address(email, throw=True)
	if frappe.db.exists("User", email):
		frappe.throw(_("A user with email {0} already exists").format(email), frappe.DuplicateEntryError)

	roles = frappe.parse_json(roles) if isinstance(roles, str) else roles or []
	role_profiles = (
		frappe.parse_json(role_profiles) if isinstance(role_profiles, str) else role_profiles or []
	)
	allowed_roles = set(_assignable_roles())
	bad = [r for r in roles if r not in allowed_roles]
	if bad:
		frappe.throw(_("Unknown or protected roles: {0}").format(", ".join(bad)))
	for rp in role_profiles:
		if not frappe.db.exists("Role Profile", rp):
			frappe.throw(_("Role Profile {0} not found").format(rp))

	user = frappe.get_doc(
		{
			"doctype": "User",
			"email": email,
			"first_name": first_name,
			"last_name": (last_name or "").strip() or None,
			"send_welcome_email": 1 if frappe.utils.cint(send_welcome_email) else 0,
			# A role profile replaces the roles on save (User.populate_role_profile_roles),
			# so roles picked by hand only apply when no profile is chosen.
			"role_profiles": [{"role_profile": rp} for rp in role_profiles],
			"roles": [] if role_profiles else [{"role": r} for r in roles],
		}
	)
	user.insert()  # normal permission check: System Manager can create users
	return {"name": user.name, "full_name": user.full_name}


# Accounts that must never be switched off from this page: the built-in ones,
# and the admin's own (they would lock themselves out mid-session).
PROTECTED_USERS = {"Administrator", "Guest"}


@frappe.whitelist(methods=["POST"])
def set_user_enabled(user: str, enabled: int | bool):
	"""The side panel's Disable / Enable button. A disabled user cannot sign
	in; their records and permissions are kept, so Enable restores them."""
	_require_system_manager()
	enabled = 1 if frappe.utils.cint(enabled) else 0
	if user in PROTECTED_USERS:
		frappe.throw(_("{0} cannot be disabled").format(user))
	if user == frappe.session.user and not enabled:
		frappe.throw(_("You cannot disable your own account"))

	doc = frappe.get_doc("User", user)
	if doc.enabled != enabled:
		doc.enabled = enabled
		doc.save()  # normal permission check: System Manager can edit users
	return {"name": doc.name, "enabled": bool(doc.enabled)}
