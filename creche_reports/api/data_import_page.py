"""Support for the Vue Data Import page (frontend/src/pages/DataImportPage.vue).

The import itself runs on Frappe core's own Data Import machinery; this only
answers which document types the signed-in user may offer for import.
"""

import frappe


@frappe.whitelist()
def get_importable_doctypes() -> list[str]:
	"""Document types of this app that allow import and that the signed-in user may create.

	DocType metadata is not financial data, so frappe.get_all is fine for the list itself; the
	per-user part is the has_permission check.
	"""
	modules = frappe.get_all("Module Def", filters={"app_name": "creche_reports"}, pluck="name")
	if not modules:
		return []
	names = frappe.get_all(
		"DocType",
		filters={"allow_import": 1, "istable": 0, "module": ["in", modules]},
		pluck="name",
		order_by="name asc",
	)
	return [n for n in names if frappe.has_permission(n, "create")]
