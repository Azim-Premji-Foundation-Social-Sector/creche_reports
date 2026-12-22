# Copyright (c) 2026, TFSS and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document

# Identity/access and framework-configuration doctypes that can never be a
# sidebar link - they'd be confusing or unsafe to expose as ordinary nav items.
ALWAYS_BLOCKED = {
	"Role",
	"Has Role",
	"DocType",
	"DocField",
	"DocPerm",
	"Custom Field",
	"Custom DocPerm",
	"Role Permission for Page and Report",
	"System Settings",
	"Email Account",
	"Email Domain",
	"OAuth Client",
	"OAuth Bearer Token",
	"API Request Log",
	"Access Log",
	"Error Log",
	"Activity Log",
	"Version",
	"Patch Log",
	"Scheduled Job Type",
	"Server Script",
	"Client Script",
	"App Setting",
}

# User management doctypes: allowed only in an item that only System Managers
# can see (the item's own Allowed Roles, or a group child's Role, is exactly
# System Manager). The link grants nothing - Frappe's own permissions still
# decide what the page shows - but it should not appear in anyone else's nav.
ADMIN_ONLY = {"User", "User Permission"}
ADMIN_ROLE = "System Manager"


class CrecheSidebarItem(Document):
	# begin: auto-generated types
	# This code is auto-generated. Do not modify anything in this block.

	from typing import TYPE_CHECKING

	if TYPE_CHECKING:
		from frappe.types import DF

		from creche_reports.creche_child.doctype.sidebar_item_child.sidebar_item_child import SidebarItemChild

		allowed_roles: DF.TableMultiSelect[DF.HasRole]
		enabled: DF.Check
		group_items: DF.Table[SidebarItemChild]
		icon: DF.Icon | None
		is_group: DF.Check
		item_name: DF.Data
		page_route: DF.Literal[None]
		section_break_group: DF.Data | None
		section_break_roles: DF.Data | None
		sequence_id: DF.Int
		target_doctype: DF.Link | None
	# end: auto-generated types

	def validate(self):
		if self.is_group:
			if self.target_doctype or self.page_route:
				frappe.throw(_("A Group has no link of its own, it's a header for Group Items List below."))
			if not self.group_items:
				frappe.throw(
					_(
						"A Group must contain at least one item in Group Items List - an empty group is just clutter."
					)
				)
		else:
			if self.target_doctype and self.page_route:
				frappe.throw(_("Pick either a Doctype or a Page, not both."))
			if not self.target_doctype and not self.page_route:
				frappe.throw(_("Pick a Doctype or a Page, unless this item is a Group."))
			self._validate_target_doctype(self.target_doctype, ALWAYS_BLOCKED, self._admin_only_roles())

		self._validate_sequence_id()
		self._validate_group_items(ALWAYS_BLOCKED)

	def _admin_only_roles(self):
		return {row.role for row in self.allowed_roles or []} == {ADMIN_ROLE}

	def _validate_target_doctype(self, target_doctype, always_blocked, admin_only=False):
		# Any real doctype is fair game for a Sidebar Item's own generic list/
		# form page now (see api/sidebar.py's _slug_for_doctype) - this is no
		# longer limited to a fixed 6-doctype set, same as janadhikara's own
		# App Module Setting lets an admin point at any doctype. Still refuses
		# the identity/access and framework-configuration doctypes - those would be confusing or actively unsafe to
		# expose as an ordinary nav link too, not just to the assistant.
		if not target_doctype:
			return
		if target_doctype in always_blocked:
			frappe.throw(_("{0} can't be linked to from the sidebar.").format(frappe.bold(target_doctype)))
		if target_doctype in ADMIN_ONLY and not admin_only:
			frappe.throw(
				_("{0} can only be linked to from an item whose Allowed Roles (or Role) is just {1}.").format(
					frappe.bold(target_doctype), frappe.bold(ADMIN_ROLE)
				)
			)

	def _validate_sequence_id(self):
		# Two top-level items tied on the same Sequence ID don't error - they
		# just silently fall back to alphabetical-by-item-name order, which
		# looks like "my sequence change didn't take effect" to an admin who
		# only changed one of the two. Catching the collision here instead
		# makes the actual cause visible immediately, at save time.
		clashing = frappe.get_all(
			"Creche Sidebar Item",
			filters={"sequence_id": self.sequence_id, "name": ["!=", self.name or ""]},
			fields=["name"],
			limit=1,
		)
		if clashing:
			frappe.throw(
				_("Sequence ID {0} is already used by {1} - pick a different number.").format(
					self.sequence_id, frappe.bold(clashing[0].name)
				)
			)

	def _validate_group_items(self, always_blocked):
		seen_sequence_ids = {}
		for row in self.group_items or []:
			if row.target_doctype and row.page_route:
				frappe.throw(
					_("Group Items List row {0}: pick either a Target Doctype or a Page, not both.").format(
						row.idx
					)
				)
			if not row.target_doctype and not row.page_route:
				frappe.throw(_("Group Items List row {0}: pick a Target Doctype or a Page.").format(row.idx))
			self._validate_target_doctype(
				row.target_doctype,
				always_blocked,
				self._admin_only_roles() or row.role == ADMIN_ROLE,
			)
			# Unique within THIS group's own children only - a different
			# group's children are an independent list, so the same number
			# reused there is not a collision.
			if row.sequence_id in seen_sequence_ids:
				frappe.throw(
					_(
						"Group Items List rows {0} and {1} both use Sequence ID {2} - pick different numbers."
					).format(seen_sequence_ids[row.sequence_id], row.idx, row.sequence_id)
				)
			seen_sequence_ids[row.sequence_id] = row.idx

	def on_update(self):
		_bust_sidebar_items_cache()

	def on_trash(self):
		_bust_sidebar_items_cache()


def _bust_sidebar_items_cache():
	# get_sidebar_items() caches per-user under f"{SIDEBAR_ITEMS_CACHE_KEY}:{user}"
	# (its result depends on the signed-in user's roles/permissions) -
	# delete_keys does a prefix-wildcard match, clearing every user's entry
	# at once, since this row's change can affect what ANY user sees, not
	# just whoever saved it. A Sidebar Item Child row only ever changes via
	# its parent Sidebar Item being saved (it's a plain child table row, not
	# independently saveable), so this same on_update also covers every
	# group_items edit - there's no separate child-doctype hook to wire.
	from creche_reports.api.sidebar import SIDEBAR_ITEMS_CACHE_KEY

	frappe.cache().delete_keys(SIDEBAR_ITEMS_CACHE_KEY)
